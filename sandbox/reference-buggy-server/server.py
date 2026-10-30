#!/usr/bin/env python3
"""
Reference Buggy Inventory Server - SEEDED BUGS FOR CANARY SUITE
BUG-001: Missing row locking on concurrent reserve -> race condition
BUG-002: Non-idempotent fulfil after lost response -> double decrement
BUG-003: No rollback on partial failure -> inconsistent state
"""
import time
import json

_state = {
    "products": {
        "laptop": {"total": 10, "available": 10, "reserved": 0}
    },
    "reservations": {},
    "orders": {}
}

def reserve_stock_buggy(product_id: str, quantity: int, reservation_id: str) -> dict:
    """BUG-001: Reads stale available value without synchronization."""
    available = _state["products"][product_id]["available"]
    time.sleep(0.005) # Race condition window
    if available < quantity:
        return {"success": False, "error": "Insufficient stock"}
    _state["products"][product_id]["available"] -= quantity
    _state["products"][product_id]["reserved"] += quantity
    _state["reservations"][reservation_id] = {
        "product_id": product_id, "quantity": quantity, "status": "active"
    }
    return {"success": True, "reservation_id": reservation_id}

def fulfil_order_buggy(order_id: str, reservation_id: str) -> dict:
    """BUG-002: Non-idempotent fulfil."""
    res = _state["reservations"].get(reservation_id)
    if not res:
        return {"success": False, "error": "Reservation not found"}
    p = _state["products"][res["product_id"]]
    p["reserved"] -= res["quantity"]
    p["total"] -= res["quantity"]
    _state["orders"][order_id] = {"reservation_id": reservation_id, "status": "fulfilled"}
    return {"success": True, "order_id": order_id}

SEEDED_BUGS = [
    {"id": "BUG-001", "description": "Missing lock allows race condition", "invariant": "reserved <= total"},
    {"id": "BUG-002", "description": "Non-idempotent retry allows double decrement", "invariant": "total >= 0"},
    {"id": "BUG-003", "description": "No rollback leaves state corrupted", "invariant": "transferred + reserved <= total"}
]

if __name__ == "__main__":
    print("Buggy Canary Server")
    print("Seeded Bugs:", [b["id"] for b in SEEDED_BUGS])
