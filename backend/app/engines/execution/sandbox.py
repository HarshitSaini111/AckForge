"""
Sandbox & Experiment Engine - Executes schedules and logs effect ledgers
"""
import hashlib
import time
from datetime import datetime, timezone
from typing import Dict, Any, List

def calculate_checksum(seq: int, resource: str, op: str, prev_checksum: str) -> str:
    raw = f"{seq}:{resource}:{op}:{prev_checksum}"
    return hashlib.sha256(raw.encode()).hexdigest()[:16]

async def execute_experiment_schedule(scenario: Dict[str, Any], seed: int = 42) -> Dict[str, Any]:
    """
    Executes schedule against controlled simulated state.
    Initial state: 10 laptops total, 10 available, 0 reserved.
    """
    state = {"total": 10, "available": 10, "reserved": 0}
    initial_snapshot = dict(state)
    
    events: List[Dict[str, Any]] = []
    ledger: List[Dict[str, Any]] = []
    prev_checksum = "0000000000000000"
    seq = 1

    scenario_type = scenario.get("scenario_type", "sequential")

    if scenario_type == "concurrent":
        # Simulating uncoordinated race condition on state read
        read_avail_a = state["available"] # reads 10
        read_avail_b = state["available"] # reads 10
        
        # Thread A commits reserve 7
        before_a = dict(state)
        state["available"] -= 7
        state["reserved"] += 7
        events.append({
            "seq": seq, "tool_name": "reserve_stock [Thread-A]",
            "request_payload": {"product_id": "laptop", "quantity": 7},
            "response_payload": {"success": True, "reserved": 7},
            "duration_ms": 18, "success": True, "error_msg": None
        })
        chk = calculate_checksum(seq, "inventory.reservations", "WRITE", prev_checksum)
        ledger.append({
            "seq": seq, "resource": "inventory.reservations", "operation": "WRITE",
            "before_state": before_a, "after_state": dict(state),
            "capture_source": "audit_trigger", "checksum": chk
        })
        prev_checksum = chk
        seq += 1

        # Thread B commits transfer 5 (based on stale read!)
        before_b = dict(state)
        state["available"] -= 5 # available goes to -2 or violates balance!
        state["total"] -= 5
        events.append({
            "seq": seq, "tool_name": "transfer_stock [Thread-B]",
            "request_payload": {"product_id": "laptop", "quantity": 5},
            "response_payload": {"success": True, "transferred": 5},
            "duration_ms": 22, "success": True, "error_msg": None
        })
        chk = calculate_checksum(seq, "inventory.warehouse", "WRITE", prev_checksum)
        ledger.append({
            "seq": seq, "resource": "inventory.warehouse", "operation": "WRITE",
            "before_state": before_b, "after_state": dict(state),
            "capture_source": "audit_trigger", "checksum": chk
        })
        seq += 1

    else:
        # Sequential execution
        for item in scenario.get("schedule", []):
            tool = item["tool"]
            args = item.get("args", {})
            before = dict(state)

            if tool == "reserve_stock":
                qty = args.get("quantity", 7)
                if state["available"] >= qty:
                    state["available"] -= qty
                    state["reserved"] += qty
                    success = True
                    resp = {"success": True, "reserved": qty}
                else:
                    success = False
                    resp = {"success": False, "error": "Insufficient stock"}
            elif tool == "transfer_stock":
                qty = args.get("quantity", 5)
                if state["available"] >= qty:
                    state["available"] -= qty
                    state["total"] -= qty
                    success = True
                    resp = {"success": True, "transferred": qty}
                else:
                    success = False
                    resp = {"success": False, "error": "Insufficient stock"}
            else:
                success = True
                resp = {"success": True}

            events.append({
                "seq": seq, "tool_name": tool,
                "request_payload": args, "response_payload": resp,
                "duration_ms": 15, "success": success, "error_msg": None if success else resp.get("error")
            })
            chk = calculate_checksum(seq, f"inventory.{tool}", "MUTATE", prev_checksum)
            ledger.append({
                "seq": seq, "resource": f"inventory.{tool}", "operation": "MUTATE",
                "before_state": before, "after_state": dict(state),
                "capture_source": "audit_trigger", "checksum": chk
            })
            prev_checksum = chk
            seq += 1

    return {
        "initial_snapshot": initial_snapshot,
        "final_snapshot": state,
        "tool_events": events,
        "effect_ledger": ledger,
    }
