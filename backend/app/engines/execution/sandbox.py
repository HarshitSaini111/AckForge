"""
Sandbox & Experiment Engine: runs one schedule against a fresh server instance.

For a sandboxed target every run gets its own SQLite state file (reset = new file from the fixture),
its own server process, and afterwards AckForge reads the committed state and the trigger-written
effect ledger straight from that file, independent of what the tools answered.
"""
import asyncio
import hashlib
import json
import shutil
import sqlite3
import tempfile
import time
from itertools import groupby
from pathlib import Path
from typing import Any, Dict, List

from app.engines.discovery.mcp_connector import Target, open_session


def _read_state(db_path: Path) -> Dict[str, Any]:
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    try:
        snap = {t: [dict(r) for r in conn.execute(f"SELECT * FROM {t} ORDER BY id")]
                for t in ("products", "reservations", "orders")}
        snap["ledger"] = [
            {"seq": r["seq"], "tbl": r["tbl"], "op": r["op"], "row_id": r["row_id"], "at": r["at"],
             "before": json.loads(r["before_json"]) if r["before_json"] else None,
             "after": json.loads(r["after_json"]) if r["after_json"] else None}
            for r in conn.execute("SELECT * FROM effect_ledger ORDER BY seq")
        ]
    finally:
        conn.close()
    return snap


def chain_ledger(ledger: List[Dict[str, Any]]) -> str:
    """Hash chain over the ledger content (timestamps excluded) so replays can be compared."""
    prev = "0" * 16
    for e in ledger:
        body = json.dumps([e["tbl"], e["op"], e["row_id"], e["before"], e["after"]], sort_keys=True)
        prev = hashlib.sha256(f"{prev}|{body}".encode()).hexdigest()[:16]
        e["checksum"] = prev
    return prev


def _parse_result(result) -> Dict[str, Any]:
    text = "".join(getattr(c, "text", "") for c in result.content)
    payload: Any = result.structuredContent
    if isinstance(payload, dict) and set(payload) == {"result"}:
        payload = payload["result"]
    if payload is None:
        try:
            payload = json.loads(text)
        except ValueError:
            payload = {"text": text}
    claimed_ok = not result.isError and not (isinstance(payload, dict) and payload.get("success") is False)
    return {"response": payload, "is_error": bool(result.isError), "claimed_success": claimed_ok}


async def run_schedule(target: Target, steps: List[Dict[str, Any]]) -> Dict[str, Any]:
    workdir = Path(tempfile.mkdtemp(prefix="ackforge-"))
    db_path = workdir / "state.db"
    env = {"ACKFORGE_STATE_DB": str(db_path)} if target.sandboxed else {}
    events: List[Dict[str, Any]] = []
    t0 = time.time()
    try:
        async with open_session(target, env) as session:
            async def call(i: int, step: Dict[str, Any]) -> None:
                start = time.time()
                try:
                    res = _parse_result(await session.call_tool(step["tool"], step["args"]))
                except Exception as exc:  # transport error or timeout: the outcome is unknown, not a failure
                    res = {"response": {"error": repr(exc)}, "is_error": True, "claimed_success": False}
                end = time.time()
                events.append({"step": i, "tool": step["tool"], "args": step["args"], "group": step["group"],
                               "setup": step.get("setup", False), "start": start, "end": end,
                               "start_ms": round((start - t0) * 1000, 1), "end_ms": round((end - t0) * 1000, 1), **res})

            indexed = list(enumerate(steps))
            for _, grp in groupby(indexed, key=lambda x: x[1]["group"]):
                await asyncio.gather(*(call(i, s) for i, s in grp))
        events.sort(key=lambda e: e["step"])
        state = _read_state(db_path) if target.sandboxed and db_path.exists() else None
        if state:
            for e in state["ledger"]:
                e["at_ms"] = round((e["at"] - t0) * 1000, 1)
            state["ledger_digest"] = chain_ledger(state["ledger"])
        return {"events": events, "state": state, "duration_ms": round((time.time() - t0) * 1000, 1)}
    finally:
        shutil.rmtree(workdir, ignore_errors=True)
