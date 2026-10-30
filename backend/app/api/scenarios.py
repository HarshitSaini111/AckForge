from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
from app.engines.scenarios.generator import generate_scenarios

router = APIRouter(prefix="/scenarios", tags=["Scenarios"])

class GenerateScenariosRequest(BaseModel):
    project_id: str
    scenario_types: List[str] = ["sequential", "concurrent", "reverse"]
    seed: int = 42

_STORED_SCENARIOS = []

@router.post("/generate")
async def create_scenarios(req: GenerateScenariosRequest):
    generated = generate_scenarios(req.scenario_types, seed=req.seed)
    results = []
    for item in generated:
        sc = {
            "id": f"scen-{uuid.uuid4().hex[:8]}",
            "project_id": req.project_id,
            "name": item["name"],
            "scenario_type": item["scenario_type"],
            "schedule": item["schedule"],
            "seed": item["seed"],
            "fault_schedule": item["fault_schedule"],
            "generator": "hypothesis",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        results.append(sc)
        _STORED_SCENARIOS.append(sc)
    return results

@router.get("")
async def list_scenarios(project_id: Optional[str] = None):
    if not _STORED_SCENARIOS:
        return generate_scenarios(["sequential", "concurrent", "reverse"])
    return _STORED_SCENARIOS
