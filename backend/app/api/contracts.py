from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Optional
import uuid
from app.engines.analysis.contract_inference import CONTRACT_KNOWLEDGE_BASE

router = APIRouter(prefix="/contracts", tags=["Contracts"])

class AnalyzeRequest(BaseModel):
    server_id: str

class ContractReview(BaseModel):
    reads: Optional[List[str]] = None
    writes: Optional[List[str]] = None
    review_status: str = "approved"

@router.post("/analyze")
async def analyze_contracts(req: AnalyzeRequest):
    results = []
    for tool_name, data in CONTRACT_KNOWLEDGE_BASE.items():
        results.append({
            "id": str(uuid.uuid4()),
            "tool_name": tool_name,
            "reads": data["reads"],
            "writes": data["writes"],
            "preconditions": data["preconditions"],
            "postconditions": data["postconditions"],
            "source": "llm",
            "confidence": data["confidence"],
            "review_status": "pending"
        })
    return results

@router.put("/{contract_id}/review")
async def review_contract(contract_id: str, req: ContractReview):
    return {
        "id": contract_id,
        "source": "developer",
        "review_status": req.review_status,
        "reads": req.reads or [],
        "writes": req.writes or []
    }
