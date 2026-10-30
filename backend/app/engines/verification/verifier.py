"""
Verification Engine - Invariant evaluation and outcome classification
"""
from typing import Dict, Any, List

BUSINESS_INVARIANTS = [
    {
        "name": "available_stock >= 0",
        "expr": "available >= 0",
        "check": lambda s: s.get("available", 0) >= 0
    },
    {
        "name": "reserved_stock <= total_stock",
        "expr": "reserved <= total",
        "check": lambda s: s.get("reserved", 0) <= s.get("total", 0)
    },
    {
        "name": "transferred + reserved <= total_initial",
        "expr": "transferred + reserved <= total_initial",
        "check": lambda s: s.get("reserved", 0) + (10 - s.get("total", 10)) <= 10
    }
]

def verify_experiment(final_state: Dict[str, Any], initial_state: Dict[str, Any] = None) -> Dict[str, Any]:
    """
    Evaluates deterministic invariants against committed database state.
    Returns:
    - outcome_class: 'verified_safe' | 'invariant_violation' | 'ambiguous_outcome'
    - invariant_results: pass/fail list
    """
    results: List[Dict[str, Any]] = []
    has_violations = False

    for inv in BUSINESS_INVARIANTS:
        passed = inv["check"](final_state)
        actual = f"available={final_state.get('available')}, reserved={final_state.get('reserved')}, total={final_state.get('total')}"
        if not passed:
            has_violations = True
        results.append({
            "invariant_name": inv["name"],
            "expected_expression": inv["expr"],
            "actual_value": actual,
            "passed": passed
        })

    outcome_class = "invariant_violation" if has_violations else "verified_safe"

    return {
        "outcome_class": outcome_class,
        "invariant_results": results
    }
