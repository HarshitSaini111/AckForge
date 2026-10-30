"""
Scenario Generator - Deterministic test schedule generator (Sequential, Concurrent, etc.)
"""
from typing import List, Dict, Any

def generate_scenarios(scenario_types: List[str], seed: int = 42) -> List[Dict[str, Any]]:
    """Generates scenario catalogues with fixed seeds for deterministic testing."""
    catalog = []
    
    if "sequential" in scenario_types or not scenario_types:
        catalog.append({
            "name": "Reserve Stock then Transfer Stock (Normal)",
            "scenario_type": "sequential",
            "seed": seed,
            "schedule": [
                {"tool": "reserve_stock", "args": {"product_id": "laptop", "quantity": 7, "reservation_id": f"res-{seed}-seq"}},
                {"tool": "transfer_stock", "args": {"product_id": "laptop", "quantity": 5, "destination_warehouse": "WH-B"}}
            ],
            "fault_schedule": []
        })

    if "reverse" in scenario_types or not scenario_types:
        catalog.append({
            "name": "Transfer Stock then Reserve Stock (Reversed)",
            "scenario_type": "reverse",
            "seed": seed,
            "schedule": [
                {"tool": "transfer_stock", "args": {"product_id": "laptop", "quantity": 5, "destination_warehouse": "WH-B"}},
                {"tool": "reserve_stock", "args": {"product_id": "laptop", "quantity": 7, "reservation_id": f"res-{seed}-rev"}}
            ],
            "fault_schedule": []
        })

    if "concurrent" in scenario_types or not scenario_types:
        catalog.append({
            "name": "Concurrent Reserve & Transfer (Race Condition)",
            "scenario_type": "concurrent",
            "seed": seed,
            "schedule": [
                {"tool": "reserve_stock", "args": {"product_id": "laptop", "quantity": 7, "reservation_id": f"res-{seed}-con"}, "thread": "A"},
                {"tool": "transfer_stock", "args": {"product_id": "laptop", "quantity": 5, "destination_warehouse": "WH-B"}, "thread": "B"}
            ],
            "fault_schedule": []
        })

    if "repeated" in scenario_types:
        catalog.append({
            "name": "Repeated Reserve Stock (Duplicate Side Effects)",
            "scenario_type": "repeated",
            "seed": seed,
            "schedule": [
                {"tool": "reserve_stock", "args": {"product_id": "laptop", "quantity": 7, "reservation_id": f"res-{seed}-rep"}},
                {"tool": "reserve_stock", "args": {"product_id": "laptop", "quantity": 7, "reservation_id": f"res-{seed}-rep"}}
            ],
            "fault_schedule": []
        })

    return catalog
