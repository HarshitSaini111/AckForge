import os
import shutil
import tempfile
import uuid
from urllib.parse import urlparse
from datetime import datetime, timezone
from typing import Any, Dict, List, Literal, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app import store
from app.engines.analysis.contract_inference import infer_contracts
from app.engines.discovery.mcp_connector import PRESETS, build_target, discover_tools
from app.engines.interaction.graph_builder import build_interaction_graph, graph_to_dict
from app.engines.reporting.reporter import build_report
from app.engines.scenarios.generator import PATTERNS, generate_scenarios
from app.llm.gateway import llm_enabled

router = APIRouter(tags=["Servers"])


class ConnectRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=80)
    preset: Optional[str] = None
    transport: Literal["stdio", "http"] = "stdio"
    command_or_url: Optional[str] = Field(None, max_length=500)


class ContractUpdate(BaseModel):
    reads: List[str]
    writes: List[str]
    read_only: bool
    idempotent: bool


class GenerateRequest(BaseModel):
    seed: int = Field(42, ge=0, le=2**31)
    patterns: List[Literal["sequential", "reverse", "concurrent", "repeated", "probe"]] = Field(default_factory=lambda: list(PATTERNS))


def _default_name(target) -> str:
    if target.url:
        u = urlparse(target.url)
        return (u.hostname or target.url) + (u.path.rstrip("/") if u.path not in ("", "/", "/mcp") else "")
    return os.path.basename(target.args[-1] if target.args else target.command or "server")


def get_server(server_id: str) -> Dict[str, Any]:
    if server_id not in store.SERVERS:
        raise HTTPException(404, f"server {server_id} not found")
    return store.SERVERS[server_id]


def _rebuild(server: Dict[str, Any], seed: int, patterns: List[str]) -> None:
    target = store.TARGETS[server["id"]]
    server["graph"] = graph_to_dict(build_interaction_graph(server["contracts"]))
    tools = {t["name"]: t for t in server["tools"]}
    server["scenarios"] = generate_scenarios(tools, server["contracts"], server["graph"]["edges"],
                                             target.fixtures, target.capacity, seed=seed, patterns=patterns)
    server["scenario_seed"] = seed


@router.get("/presets")
async def list_presets():
    return [{"id": k, "name": v["name"], "description": v["description"]} for k, v in PRESETS.items()]


@router.get("/status")
async def status():
    return {"llm_enabled": llm_enabled(), "servers": len(store.SERVERS), "experiments": len(store.EXPERIMENTS)}


@router.post("/servers")
async def connect_server(req: ConnectRequest):
    try:
        target = build_target(req.preset, req.transport, req.command_or_url)
    except PermissionError as exc:
        raise HTTPException(403, str(exc))
    except ValueError as exc:
        raise HTTPException(422, str(exc))
    workdir = tempfile.mkdtemp(prefix="ackforge-discover-")
    try:
        info = await discover_tools(target, {"ACKFORGE_STATE_DB": os.path.join(workdir, "state.db")} if target.sandboxed else None)
    except Exception as exc:
        raise HTTPException(502, f"could not connect to the MCP server: {exc!r}")
    finally:
        shutil.rmtree(workdir, ignore_errors=True)
    sid = f"srv-{uuid.uuid4().hex[:6]}"
    server = {
        "id": sid,
        "name": req.name or (PRESETS[req.preset]["name"] if req.preset else _default_name(target)),
        "preset": req.preset, "transport": target.transport,
        "endpoint": target.url or " ".join([os.path.basename(target.command or "")] + [os.path.relpath(a) if os.path.isabs(a) else a for a in target.args]),
        "sandboxed": target.sandboxed, "invariants": [i["name"] for i in target.invariants],
        "connected_at": datetime.now(timezone.utc).isoformat(),
        "tools": info["tools"], "contracts": await infer_contracts(info["tools"]),
    }
    store.SERVERS[sid] = server
    store.TARGETS[sid] = target
    _rebuild(server, 42, list(PATTERNS))
    return server


@router.get("/servers")
async def list_servers():
    return [{k: s[k] for k in ("id", "name", "preset", "transport", "sandboxed", "connected_at")}
            | {"tools": len(s["tools"]), "scenarios": len(s["scenarios"])} for s in store.SERVERS.values()]


@router.get("/servers/{server_id}")
async def server_detail(server_id: str):
    return get_server(server_id)


@router.put("/servers/{server_id}/contracts/{tool_name}")
async def review_contract(server_id: str, tool_name: str, req: ContractUpdate):
    server = get_server(server_id)
    if tool_name not in server["contracts"]:
        raise HTTPException(404, f"tool {tool_name} not found")
    clean = lambda xs: sorted({x.strip().lower() for x in xs if x.strip()})[:20]
    server["contracts"][tool_name].update(reads=clean(req.reads), writes=clean(req.writes), read_only=req.read_only,
                                          idempotent=req.idempotent, source="developer", confidence=1.0,
                                          review_status="approved")
    _rebuild(server, server["scenario_seed"], list(PATTERNS))
    return server


@router.post("/servers/{server_id}/scenarios")
async def regenerate_scenarios(server_id: str, req: GenerateRequest):
    server = get_server(server_id)
    _rebuild(server, req.seed, list(req.patterns))
    return server["scenarios"]


@router.get("/servers/{server_id}/report")
async def report(server_id: str):
    server = get_server(server_id)
    exps = [e for e in store.EXPERIMENTS.values() if e["server_id"] == server_id]
    return build_report(server, exps)
