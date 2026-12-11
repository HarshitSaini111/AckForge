#!/usr/bin/env python3
"""
Inventory MCP server used as AckForge's sandbox target.

Run over stdio:  python server.py
Environment:
  ACKFORGE_STATE_DB     SQLite file holding the state (created with the fixture if missing)
  ACKFORGE_SEEDED_BUGS  "1" turns on the seeded bugs below (the canary server)

State lives in SQLite. Triggers copy every committed row change into `effect_ledger`,
so AckForge can read what really happened without trusting tool responses.

Seeded bugs (only with ACKFORGE_SEEDED_BUGS=1):
  BUG-001 reserve_stock / transfer_stock read stock, yield, then write a stale value (lost update)
  BUG-002 fulfil_order does not check the reservation status (double fulfilment on retry)
  BUG-003 cancel_reservation advertises idempotentHint but restores stock on every call
"""
import asyncio
import os
import sqlite3

from mcp.server.fastmcp import FastMCP
from mcp.types import ToolAnnotations

BUGGY = os.environ.get("ACKFORGE_SEEDED_BUGS") == "1"
DB_PATH = os.environ.get("ACKFORGE_STATE_DB", "inventory-state.db")
RACE_WINDOW_S = 0.02  # time between read and write in the buggy tools

SCHEMA = """
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY, total INTEGER NOT NULL, available INTEGER NOT NULL, reserved INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS reservations (
  id TEXT PRIMARY KEY, product_id TEXT NOT NULL, quantity INTEGER NOT NULL, status TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY, reservation_id TEXT NOT NULL, quantity INTEGER NOT NULL, status TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS effect_ledger (
  seq INTEGER PRIMARY KEY AUTOINCREMENT, tbl TEXT NOT NULL, op TEXT NOT NULL, row_id TEXT NOT NULL,
  before_json TEXT, after_json TEXT, at REAL NOT NULL);
"""

_ROW_JSON = {
    "products": "json_object('id',{r}.id,'total',{r}.total,'available',{r}.available,'reserved',{r}.reserved)",
    "reservations": "json_object('id',{r}.id,'product_id',{r}.product_id,'quantity',{r}.quantity,'status',{r}.status)",
    "orders": "json_object('id',{r}.id,'reservation_id',{r}.reservation_id,'quantity',{r}.quantity,'status',{r}.status)",
}
_NOW = "(julianday('now') - 2440587.5) * 86400.0"  # unix time with sub-second precision


def _triggers() -> str:
    out = []
    for tbl, js in _ROW_JSON.items():
        new, old = js.format(r="NEW"), js.format(r="OLD")
        out.append(f"""
CREATE TRIGGER IF NOT EXISTS {tbl}_ins AFTER INSERT ON {tbl} BEGIN
  INSERT INTO effect_ledger(tbl, op, row_id, before_json, after_json, at) VALUES ('{tbl}','INSERT',NEW.id,NULL,{new},{_NOW});
END;
CREATE TRIGGER IF NOT EXISTS {tbl}_upd AFTER UPDATE ON {tbl} BEGIN
  INSERT INTO effect_ledger(tbl, op, row_id, before_json, after_json, at) VALUES ('{tbl}','UPDATE',NEW.id,{old},{new},{_NOW});
END;
CREATE TRIGGER IF NOT EXISTS {tbl}_del AFTER DELETE ON {tbl} BEGIN
  INSERT INTO effect_ledger(tbl, op, row_id, before_json, after_json, at) VALUES ('{tbl}','DELETE',OLD.id,{old},NULL,{_NOW});
END;""")
    return "\n".join(out)


def _connect() -> sqlite3.Connection:
    fresh = not os.path.exists(DB_PATH)
    conn = sqlite3.connect(DB_PATH, isolation_level=None)  # autocommit; transactions are explicit
    conn.row_factory = sqlite3.Row
    conn.executescript(SCHEMA)
    if fresh:
        # fixture is inserted before the triggers exist, so the ledger starts empty
        conn.execute("INSERT INTO products VALUES ('laptop', 10, 10, 0)")
        conn.execute("INSERT INTO products VALUES ('monitor', 4, 4, 0)")
    conn.executescript(_triggers())
    return conn


db = _connect()
mcp = FastMCP("ackforge-inventory-buggy" if BUGGY else "ackforge-inventory")

READ = ToolAnnotations(readOnlyHint=True, destructiveHint=False, idempotentHint=True, openWorldHint=False)


def _product(product_id: str):
    return db.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone()


@mcp.tool(annotations=READ)
def check_inventory(product_id: str) -> dict:
    """Check current stock levels (total, available, reserved) for a product."""
    p = _product(product_id)
    if p is None:
        return {"success": False, "error": f"product {product_id} not found"}
    return {"success": True, **dict(p)}


@mcp.tool(annotations=ToolAnnotations(readOnlyHint=False, destructiveHint=False, idempotentHint=False, openWorldHint=False))
async def reserve_stock(product_id: str, quantity: int, reservation_id: str) -> dict:
    """Reserve stock for an order before payment confirmation. Creates a reservation."""
    if quantity < 1:
        return {"success": False, "error": "quantity must be >= 1"}
    if BUGGY:  # BUG-001: check-then-act with a stale read
        p = _product(product_id)
        if p is None or p["available"] < quantity:
            return {"success": False, "error": "insufficient stock"}
        await asyncio.sleep(RACE_WINDOW_S)
        db.execute("UPDATE products SET available = ?, reserved = ? WHERE id = ?",
                   (p["available"] - quantity, p["reserved"] + quantity, product_id))
        db.execute("INSERT OR REPLACE INTO reservations VALUES (?, ?, ?, 'active')", (reservation_id, product_id, quantity))
        return {"success": True, "reservation_id": reservation_id, "reserved": quantity}
    db.execute("BEGIN IMMEDIATE")
    try:
        if db.execute("SELECT 1 FROM reservations WHERE id = ?", (reservation_id,)).fetchone():
            db.execute("ROLLBACK")
            return {"success": False, "error": f"reservation {reservation_id} already exists"}
        cur = db.execute("UPDATE products SET available = available - ?, reserved = reserved + ? "
                         "WHERE id = ? AND available >= ?", (quantity, quantity, product_id, quantity))
        if cur.rowcount == 0:
            db.execute("ROLLBACK")
            return {"success": False, "error": "insufficient stock"}
        db.execute("INSERT INTO reservations VALUES (?, ?, ?, 'active')", (reservation_id, product_id, quantity))
        db.execute("COMMIT")
    except Exception:
        db.execute("ROLLBACK")
        raise
    return {"success": True, "reservation_id": reservation_id, "reserved": quantity}


@mcp.tool(annotations=ToolAnnotations(readOnlyHint=False, destructiveHint=True, idempotentHint=False, openWorldHint=False))
async def transfer_stock(product_id: str, quantity: int, destination_warehouse: str) -> dict:
    """Transfer available stock of a product to another warehouse."""
    if quantity < 1:
        return {"success": False, "error": "quantity must be >= 1"}
    if BUGGY:  # BUG-001
        p = _product(product_id)
        if p is None or p["available"] < quantity:
            return {"success": False, "error": "insufficient stock"}
        await asyncio.sleep(RACE_WINDOW_S)
        db.execute("UPDATE products SET available = ?, total = ? WHERE id = ?",
                   (p["available"] - quantity, p["total"] - quantity, product_id))
        return {"success": True, "transferred": quantity, "destination": destination_warehouse}
    cur = db.execute("UPDATE products SET available = available - ?, total = total - ? WHERE id = ? AND available >= ?",
                     (quantity, quantity, product_id, quantity))
    if cur.rowcount == 0:
        return {"success": False, "error": "insufficient stock"}
    return {"success": True, "transferred": quantity, "destination": destination_warehouse}


@mcp.tool(annotations=ToolAnnotations(readOnlyHint=False, destructiveHint=True, idempotentHint=True, openWorldHint=False))
def cancel_reservation(reservation_id: str) -> dict:
    """Cancel a reservation and release its stock back to the available pool."""
    db.execute("BEGIN IMMEDIATE")
    r = db.execute("SELECT * FROM reservations WHERE id = ?", (reservation_id,)).fetchone()
    if r is None or (r["status"] != "active" and not BUGGY):  # BUG-003: buggy skips the status check
        db.execute("ROLLBACK")
        return {"success": False, "error": "reservation not active"}
    db.execute("UPDATE products SET available = available + ?, reserved = reserved - ? WHERE id = ?",
               (r["quantity"], r["quantity"], r["product_id"]))
    db.execute("UPDATE reservations SET status = 'cancelled' WHERE id = ?", (reservation_id,))
    db.execute("COMMIT")
    return {"success": True, "reservation_id": reservation_id}


@mcp.tool(annotations=ToolAnnotations(readOnlyHint=False, destructiveHint=True, idempotentHint=False, openWorldHint=False))
def fulfil_order(order_id: str, reservation_id: str) -> dict:
    """Fulfil an order from a previously reserved stock allocation (consumes the reservation)."""
    db.execute("BEGIN IMMEDIATE")
    r = db.execute("SELECT * FROM reservations WHERE id = ?", (reservation_id,)).fetchone()
    if r is None or (r["status"] != "active" and not BUGGY):  # BUG-002
        db.execute("ROLLBACK")
        return {"success": False, "error": "reservation not active"}
    db.execute("UPDATE products SET reserved = reserved - ?, total = total - ? WHERE id = ?",
               (r["quantity"], r["quantity"], r["product_id"]))
    db.execute("UPDATE reservations SET status = 'fulfilled' WHERE id = ?", (reservation_id,))
    db.execute("INSERT OR REPLACE INTO orders VALUES (?, ?, ?, 'fulfilled')", (order_id, reservation_id, r["quantity"]))
    db.execute("COMMIT")
    return {"success": True, "order_id": order_id, "fulfilled": r["quantity"]}


@mcp.tool(annotations=READ)
def get_order_status(order_id: str) -> dict:
    """Retrieve the current lifecycle status of an order."""
    o = db.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
    if o is None:
        return {"success": False, "error": f"order {order_id} not found"}
    return {"success": True, "order_id": order_id, "status": o["status"]}


if __name__ == "__main__":
    mcp.run()
