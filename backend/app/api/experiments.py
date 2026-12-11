import asyncio
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app import store
from app.api.servers import get_server
from app.engines.execution.sandbox import run_schedule
from app.engines.verification.verifier import verify

router = APIRouter(tags=["Experiments"])
_BACKGROUND: set = set()  # keeps run tasks referenced until they finish


class RunRequest(BaseModel):
    scenario_ids: Optional[List[str]] = Field(None, max_length=200)


async def execute(server: Dict[str, Any], steps: List[Dict[str, Any]]) -> Dict[str, Any]:
    target = store.TARGETS[server["id"]]
    raw = await run_schedule(target, steps)
    read_only = {k: v["read_only"] for k, v in server["contracts"].items()}
    return {**raw, "verification": verify(raw["state"], raw["events"], target.invariants, read_only)}


async def run_one(server: Dict[str, Any], scenario: Dict[str, Any], run_id: Optional[str]) -> Dict[str, Any]:
    res = await execute(server, scenario["steps"])
    eid = f"EXP-{uuid.uuid4().hex[:6].upper()}"
    exp = {
        "id": eid, "run_id": run_id, "server_id": server["id"], "scenario_id": scenario["id"],
        "scenario_name": scenario["name"], "pattern": scenario["pattern"], "tools": scenario["tools"],
        "seed": scenario["seed"], "steps": scenario["steps"],
        "outcome_class": res["verification"]["outcome_class"],
        "reproducibility_token": f"{server['id']}:{scenario['id']}:seed{scenario['seed']}",
        "created_at": datetime.now(timezone.utc).isoformat(), **res,
    }
    store.EXPERIMENTS[eid] = exp
    return exp


def _summary(e: Dict[str, Any]) -> Dict[str, Any]:
    return {k: e[k] for k in ("id", "scenario_id", "scenario_name", "pattern", "tools", "outcome_class", "duration_ms")}


async def _run_all(run: Dict[str, Any], server: Dict[str, Any], scenarios: List[Dict[str, Any]]) -> None:
    try:
        for sc in scenarios:
            run["current"] = sc["id"]
            try:
                exp = await run_one(server, sc, run["id"])
                run["experiments"].append(_summary(exp))
            except Exception as exc:  # one broken schedule must not stop the run
                run["errors"].append({"scenario_id": sc["id"], "error": repr(exc)})
        run["status"] = "completed"
    except asyncio.CancelledError:
        run["status"] = "cancelled"
        raise
    finally:
        run["current"] = None
        run["finished_at"] = datetime.now(timezone.utc).isoformat()


@router.post("/servers/{server_id}/runs")
async def start_run(server_id: str, req: RunRequest):
    server = get_server(server_id)
    wanted = set(req.scenario_ids) if req.scenario_ids else None
    scenarios = [s for s in server["scenarios"] if wanted is None or s["id"] in wanted]
    if not scenarios:
        raise HTTPException(422, "no scenarios to run")
    rid = f"RUN-{uuid.uuid4().hex[:6].upper()}"
    run = {"id": rid, "server_id": server_id, "status": "running", "total": len(scenarios), "current": None,
           "experiments": [], "errors": [], "started_at": datetime.now(timezone.utc).isoformat(), "finished_at": None}
    store.RUNS[rid] = run
    task = asyncio.create_task(_run_all(run, server, scenarios))
    _BACKGROUND.add(task)
    task.add_done_callback(_BACKGROUND.discard)
    return run


@router.get("/runs/{run_id}")
async def get_run(run_id: str):
    if run_id not in store.RUNS:
        raise HTTPException(404, f"run {run_id} not found")
    return store.RUNS[run_id]


def get_experiment(experiment_id: str) -> Dict[str, Any]:
    if experiment_id not in store.EXPERIMENTS:
        raise HTTPException(404, f"experiment {experiment_id} not found")
    return store.EXPERIMENTS[experiment_id]


@router.get("/servers/{server_id}/experiments")
async def list_experiments(server_id: str):
    get_server(server_id)
    return [_summary(e) | {"run_id": e["run_id"], "created_at": e["created_at"]}
            for e in store.EXPERIMENTS.values() if e["server_id"] == server_id]


@router.get("/experiments/{experiment_id}")
async def experiment_detail(experiment_id: str):
    return get_experiment(experiment_id)


@router.post("/experiments/{experiment_id}/replay")
async def replay(experiment_id: str):
    """Runs the same schedule again on a fresh sandbox and compares the outcome and the ledger hash chain."""
    exp = get_experiment(experiment_id)
    res = await execute(store.SERVERS[exp["server_id"]], exp["steps"])
    digest = lambda r: (r.get("state") or {}).get("ledger_digest")
    return {
        "experiment_id": experiment_id,
        "original": {"outcome_class": exp["outcome_class"], "ledger_digest": digest(exp)},
        "replay": {"outcome_class": res["verification"]["outcome_class"], "ledger_digest": digest(res)},
        "outcome_reproduced": res["verification"]["outcome_class"] == exp["outcome_class"],
        "ledger_identical": digest(res) == digest(exp),
    }


@router.post("/experiments/{experiment_id}/reduce")
async def reduce(experiment_id: str):
    """Greedy counterexample reduction: drop steps while the failure persists, then check whether it needs concurrency."""
    exp = get_experiment(experiment_id)
    if exp["outcome_class"] != "invariant_violation":
        raise HTTPException(422, "only a failing experiment can be reduced")
    server = store.SERVERS[exp["server_id"]]
    trials = []

    async def fails(steps: List[Dict[str, Any]]) -> bool:
        res = await execute(server, steps)
        bad = res["verification"]["outcome_class"] == "invariant_violation"
        trials.append({"steps": [s["tool"] for s in steps], "fails": bad})
        return bad

    steps = list(exp["steps"])
    changed = True
    while changed:
        changed = False
        for i, s in enumerate(steps):
            if s.get("setup") or sum(not x.get("setup") for x in steps) <= 1:
                continue
            candidate = steps[:i] + steps[i + 1:]
            if await fails(candidate):
                steps, changed = candidate, True
                break
    needs_concurrency = False
    groups = [s["group"] for s in steps if not s.get("setup")]
    if len(groups) != len(set(groups)):
        serial, g = [], 0
        for s in steps:
            serial.append({**s, "group": g})
            g += 1
        needs_concurrency = not await fails(serial)
    return {"experiment_id": experiment_id, "minimal_steps": steps, "needs_concurrency": needs_concurrency,
            "original_size": len([s for s in exp["steps"] if not s.get("setup")]),
            "minimal_size": len([s for s in steps if not s.get("setup")]), "trials": trials}
