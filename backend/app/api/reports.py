from fastapi import APIRouter
from app.engines.reporting.reporter import generate_evidence_report

router = APIRouter(prefix="/reports", tags=["Reports"])

@router.get("/{experiment_id}")
async def get_report(experiment_id: str):
    dummy_exp = {"id": experiment_id, "seed": 42}
    dummy_verif = {
        "outcome_class": "invariant_violation",
        "invariant_results": [
            {"invariant_name": "available_stock >= 0", "passed": True, "actual_value": "available=3"},
            {"invariant_name": "reserved_stock <= total_stock", "passed": False, "actual_value": "reserved=7, total=5"}
        ]
    }
    dummy_events = [{"seq": 1}, {"seq": 2}, {"seq": 3}]
    dummy_ledger = [
        {"seq": 1, "resource": "inventory.available", "operation": "READ", "checksum": "a1b2"},
        {"seq": 2, "resource": "inventory.reservations", "operation": "WRITE", "checksum": "c3d4"}
    ]
    return generate_evidence_report(dummy_exp, dummy_verif, dummy_events, dummy_ledger)
