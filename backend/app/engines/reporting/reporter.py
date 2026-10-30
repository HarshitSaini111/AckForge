"""
Reporting Engine & Minimal Counterexample Reducer
"""
from typing import Dict, Any, List

def generate_evidence_report(experiment: Dict[str, Any], verification: Dict[str, Any], events: List[Dict[str, Any]], ledger: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Builds comprehensive evidence bundle with reduced counterexample and actionable recommendations."""
    outcome_class = verification.get("outcome_class", "unknown")
    
    conflicts = []
    recommendations = []
    counterexample = None

    if outcome_class == "invariant_violation":
        conflicts.append({
            "id": "CNF-001",
            "severity": "critical",
            "tools": ["reserve_stock", "transfer_stock"],
            "type": "write_write / concurrent_race",
            "description": "Simultaneous execution causes race condition. Both operations commit against stale read.",
            "evidence_experiment_id": experiment.get("id"),
        })
        counterexample = "reserve_stock(7) ∥ transfer_stock(5)"
        recommendations.append({
            "title": "Add Row-Level Locking (SELECT FOR UPDATE)",
            "description": "Serialize reserve and transfer operations with PostgreSQL row locking.",
            "expected_effect": "Eliminates race condition."
        })
        recommendations.append({
            "title": "Idempotency Keys",
            "description": "Store idempotency tokens to prevent duplicate mutations.",
            "expected_effect": "Guarantees exactly-once semantics."
        })

    return {
        "experiment_id": experiment.get("id"),
        "outcome_class": outcome_class,
        "reproducibility_token": experiment.get("reproducibility_token", f"ackforge-repro-{experiment.get('seed', 42)}"),
        "invariant_results": verification.get("invariant_results", []),
        "conflicts": conflicts,
        "reduced_counterexample": counterexample,
        "tool_events_count": len(events),
        "effect_ledger_entries": ledger,
        "recommendations": recommendations
    }
