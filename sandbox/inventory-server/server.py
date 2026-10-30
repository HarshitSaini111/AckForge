#!/usr/bin/env python3
"""
Reference Inventory MCP Server - Correct Implementation (With Thread Locking)
"""
import threading
import json

_lock = threading.Lock()
_state = {
    "products": {
        "laptop": {"total": 10, "available": 10, "reserved": 0}
    },
    "reservations": {},
    "orders": {}
}

def check_inventory(product_id: str) -> dict:
    with _lock:
        if product_id not in _state["products"]:
            return {"error": f"Product {product_id} not found"}
        p = _state["products"][product_id]
        return {
            "product_id": product_id,
            "total": p["total"],
            "available": p["available"],
            "reserved": p["reserved"]
        }

def reserve_stock(product_id: str, quantity: int, reservation_id: str) -> dict:
    with _lock:
        if product_id not in _state["products"]:
            return {"success": False, "error": "Product not found"}
        p = _state["products"][product_id]
        if p["available"] < quantity:
            return {"success": False, "error": f"Insufficient stock: {p['available']} available, {quantity} requested"}
        p["available"] -= quantity
        p["reserved"] += quantity
        _state["reservations"][reservation_id] = {
            "product_id": product_id,
            "quantity": quantity,
            "status": "active"
        }
        return {"success": True, "reservation_id": reservation_id, "reserved": quantity}

def transfer_stock(product_id: str, quantity: int, destination_warehouse: str) -> dict:
    with _lock:
        if product_id not in _state["products"]:
            return {"success": False, "error": "Product not found"}
        p = _state["products"][product_id]
        if p["available"] < quantity:
            return {"success": False, "error": f"Insufficient available stock: {p['available']}"}
        p["available"] -= quantity
        p["total"] -= quantity
        return {"success": True, "transferred": quantity, "destination": destination_warehouse}

def cancel_reservation(reservation_id: str) -> dict:
    with _lock:
        if reservation_id not in _state["reservations"]:
            return {"success": False, "error": "Reservation not found"}
        res = _state["reservations"][reservation_id]
        if res["status"] != "active":
            return {"success": False, "error": "Reservation is not active"}
        p = _state["products"][res["product_id"]]
        p["available"] += res["quantity"]
        p["reserved"] -= res["quantity"]
        res["status"] = "cancelled"
        return {"success": True, "reservation_id": reservation_id}

def fulfil_order(order_id: str, reservation_id: str) -> dict:
    with _lock:
        if reservation_id not in _state["reservations"]:
            return {"success": False, "error": "Reservation not found"}
        res = _state["reservations"][reservation_id]
        if res["status"] != "active":
            return {"success": False, "error": "Reservation not active"}
        p = _state["products"][res["product_id"]]
        p["reserved"] -= res["quantity"]
        p["total"] -= res["quantity"]
        res["status"] = "fulfilled"
        _state["orders"][order_id] = {
            "reservation_id": reservation_id,
            "status": "fulfilled",
            "quantity": res["quantity"]
        }
        return {"success": True, "order_id": order_id, "fulfilled": res["quantity"]}

def reset_state():
    global _state
    with _lock:
        _state = {
            "products": {
                "laptop": {"total": 10, "available": 10, "reserved": 0}
            },
            "reservations": {},
            "orders": {}
        }
    return {"reset": True}

if __name__ == "__main__":
    print("Reference Inventory Server Online")
    print(json.dumps(check_inventory("laptop"), indent=2))
