from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
from app.engines.execution.sandbox import execute_experiment_schedule
from app.engines.verification.verifier import verify_experiment

router = APIRouter(prefix="/experiments", tags=["Experiments"])

class RunExperimentRequest(BaseModel):
    scenario_id: str
    seed: int = 42

_EXPERIMENTS: Dict[str, Any] = {}
_TIMELINES: Dict[str, List[Any]] = {}

@router.post("/run")
async def run_experiment(req: RunExperimentRequest):
    exp_id = f"EXP-{uuid.uuid4().hex[:6].upper()}"
    started_at = datetime.now(timezone.utc).isoformat()
    
    # Execute in sandbox
    scenario_dummy = {
        "scenario_type": "concurrent" if "con" in req.scenario_id.lower() or req.seed % 2 == 0 else "sequential",
        "schedule": [
            {"tool": "reserve_stock", "args": {"quantity": 7}},
            {"tool": "transfer_stock", "args": {"quantity": 5}}
        ]
    }
    exec_res = await execute_experiment_schedule(scenario_dummy, seed=req.seed)
    
    # Verify invariants
    verif = verify_experiment(exec_res["final_snapshot"], exec_res["initial_snapshot"])
    completed_at = datetime.now(timezone.utc).isoformat()

    exp_obj = {
        "id": exp_id,
        "scenario_id": req.scenario_id,
        "project_id": "proj-default",
        "seed": req.seed,
        "status": "completed",
        "outcome_class": verif["outcome_class"],
        "reproducibility_token": f"ackforge-{exp_id}-seed{req.seed}",
        "started_at": started_at,
        "completed_at": completed_at,
        "created_at": started_at,
        "verification": verif,
        "final_snapshot": exec_res["final_snapshot"],
        "effect_ledger": exec_res["effect_ledger"]
    }
    
    _EXPERIMENTS[exp_id] = exp_obj
    _TIMELINES[exp_id] = exec_res["tool_events"]
    return exp_obj

@router.get("")
async def list_experiments():
    if not _EXPERIMENTS:
        return [
            {
                "id": "EXP-001",
                "scenario_id": "scen-seq",
                "seed": 42,
                "status": "completed",
                "outcome_class": "verified_safe",
                "runtime": "1.2s",
                "reproducibility_token": "ackforge-EXP-001-seed42"
            },
            {
                "id": "EXP-002",
                "scenario_id": "scen-con",
                "seed": 42,
                "status": "completed",
                "outcome_class": "invariant_violation",
                "runtime": "2.4s",
                "reproducibility_token": "ackforge-EXP-002-seed42"
            }
        ]
    return list(_EXPERIMENTS.values())

@router.get("/{experiment_id}")
async def get_experiment(experiment_id: str):
    if experiment_id in _EXPERIMENTS:
        return _EXPERIMENTS[experiment_id]
    return {
        "id": experiment_id,
        "status": "completed",
        "outcome_class": "invariant_violation",
        "seed": 42,
        "reproducibility_token": f"ackforge-{experiment_id}-token"
    }

@router.get("/{experiment_id}/timeline")
async def get_timeline(experiment_id: str):
    if experiment_id in _TIMELINES:
        return _TIMELINES[experiment_id]
    return [
        {"seq": 1, "tool_name": "check_inventory", "duration_ms": 12, "success": True},
        {"seq": 2, "tool_name": "reserve_stock", "duration_ms": 24, "success": True},
        {"seq": 3, "tool_name": "transfer_stock", "duration_ms": 19, "success": True}
    ]
