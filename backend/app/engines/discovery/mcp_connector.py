"""
MCP Connector: opens real MCP client sessions (stdio or streamable HTTP) and discovers tools.
"""
import os
import shlex
import sys
from contextlib import asynccontextmanager
from dataclasses import dataclass, field
from datetime import timedelta
from pathlib import Path
from typing import Any, AsyncIterator, Callable, Dict, List, Optional

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client
from mcp.client.streamable_http import streamablehttp_client

from app.core.config import settings

SANDBOX_DIR = Path(__file__).resolve().parents[4] / "sandbox"


def _inventory_invariants() -> List[Dict[str, Any]]:
    """Business rules for the inventory sandbox, checked against the committed SQLite state."""
    def per_product(check: Callable[[dict], bool]) -> Callable[[dict], List[str]]:
        return lambda snap: [p["id"] for p in snap["products"] if not check(p)]

    def reserved_matches_reservations(snap: dict) -> List[str]:
        bad = []
        for p in snap["products"]:
            active = sum(r["quantity"] for r in snap["reservations"] if r["product_id"] == p["id"] and r["status"] == "active")
            if active != p["reserved"]:
                bad.append(p["id"])
        return bad

    def at_most_once(status: str) -> Callable[[dict], List[str]]:
        """Reads the ledger: each committed write that sets a reservation to `status` counts once."""
        def check(snap: dict) -> List[str]:
            n: Dict[str, int] = {}
            for e in snap["ledger"]:
                if e["tbl"] == "reservations" and e["op"] == "UPDATE" and e["after"]["status"] == status:
                    n[e["row_id"]] = n.get(e["row_id"], 0) + 1
            return [rid for rid, c in n.items() if c > 1]
        return check

    return [
        {"name": "available >= 0", "check": per_product(lambda p: p["available"] >= 0)},
        {"name": "reserved >= 0", "check": per_product(lambda p: p["reserved"] >= 0)},
        {"name": "available + reserved == total", "check": per_product(lambda p: p["available"] + p["reserved"] == p["total"])},
        {"name": "reserved == sum(active reservations)", "check": reserved_matches_reservations},
        {"name": "a reservation is fulfilled at most once", "check": at_most_once("fulfilled")},
        {"name": "a reservation is cancelled at most once", "check": at_most_once("cancelled")},
    ]


@dataclass
class Target:
    """Where an MCP server lives and what AckForge knows about its sandbox."""
    transport: str  # "stdio" | "http"
    command: Optional[str] = None
    args: List[str] = field(default_factory=list)
    env: Dict[str, str] = field(default_factory=dict)
    url: Optional[str] = None
    sandboxed: bool = False  # True: AckForge owns the state DB and can verify committed state
    fixtures: Dict[str, List[str]] = field(default_factory=dict)  # existing ids per entity
    capacity: int = 10  # largest sensible quantity for integer arguments
    invariants: List[Dict[str, Any]] = field(default_factory=list)


def _inventory_target(buggy: bool) -> Target:
    folder = "reference-buggy-server" if buggy else "inventory-server"
    return Target(
        transport="stdio", command=sys.executable, args=[str(SANDBOX_DIR / folder / "server.py")],
        sandboxed=True, fixtures={"product": ["laptop", "monitor"]}, capacity=10,
        invariants=_inventory_invariants(),
    )


PRESETS: Dict[str, Dict[str, Any]] = {
    "inventory-buggy": {
        "name": "Inventory (seeded bugs)",
        "description": "Canary server with 3 seeded interaction bugs: lost update, double fulfil, non-idempotent cancel.",
        "build": lambda: _inventory_target(buggy=True),
    },
    "inventory-reference": {
        "name": "Inventory (reference)",
        "description": "Same tools with transactions and status checks. Use it to confirm the fixes.",
        "build": lambda: _inventory_target(buggy=False),
    },
}


def build_target(preset: Optional[str], transport: str, command_or_url: Optional[str]) -> Target:
    if preset:
        if preset not in PRESETS:
            raise ValueError(f"unknown preset {preset!r}")
        return PRESETS[preset]["build"]()
    if not command_or_url:
        raise ValueError("command_or_url is required for a custom server")
    if transport == "http":
        if not command_or_url.startswith(("http://", "https://")):
            raise ValueError("an http server needs an http(s) URL")
        return Target(transport="http", url=command_or_url)
    if transport == "stdio":
        if not settings.ALLOW_CUSTOM_COMMANDS:
            # spawning arbitrary commands from an HTTP request is remote code execution if the API is exposed
            raise PermissionError("custom stdio commands are off; set ACKFORGE_ALLOW_CUSTOM_COMMANDS=1 to allow them")
        parts = shlex.split(command_or_url)
        return Target(transport="stdio", command=parts[0], args=parts[1:])
    raise ValueError(f"unknown transport {transport!r}")


@asynccontextmanager
async def open_session(target: Target, extra_env: Optional[Dict[str, str]] = None) -> AsyncIterator[ClientSession]:
    timeout = timedelta(seconds=settings.MCP_CALL_TIMEOUT_S)
    if target.transport == "http":
        async with streamablehttp_client(target.url) as (read, write, _):
            async with ClientSession(read, write, read_timeout_seconds=timeout) as session:
                await session.initialize()
                yield session
        return
    env = {**os.environ, **target.env, **(extra_env or {})}
    params = StdioServerParameters(command=target.command, args=target.args, env=env)
    with open(os.devnull, "w") as errlog:
        async with stdio_client(params, errlog=errlog) as (read, write):
            async with ClientSession(read, write, read_timeout_seconds=timeout) as session:
                await session.initialize()
                yield session


async def discover_tools(target: Target, extra_env: Optional[Dict[str, str]] = None) -> Dict[str, Any]:
    """Connects over MCP and returns the server info and its tools as plain dicts."""
    async with open_session(target, extra_env) as session:
        listed = await session.list_tools()
        tools = []
        for t in listed.tools:
            ann = t.annotations.model_dump(exclude_none=True) if t.annotations else {}
            tools.append({
                "name": t.name,
                "description": t.description or "",
                "input_schema": t.inputSchema or {},
                "annotations": ann,
            })
        return {"tools": tools}
