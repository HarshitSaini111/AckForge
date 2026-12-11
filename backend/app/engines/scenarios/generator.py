"""
Scenario Generator: turns risky graph edges into deterministic, seed-controlled test schedules.

Patterns per red edge (two tools writing a shared resource) (A, B):
  sequential  A -> B          reverse     B -> A          concurrent  A || B
Per write tool on a red edge:
  repeated    A -> A (same arguments: a retry after a lost response; checks idempotency claims)
Per read-only tool (by claim or inference):
  probe       A alone (checks that it really commits nothing: verifies readOnlyHint)
A schedule is a list of steps; steps with the same `group` run concurrently.
Steps that need an existing entity (e.g. a reservation) get a setup step that creates it.
"""
import random
from typing import Any, Dict, List, Optional

from app.engines.analysis.contract_inference import _is_creator

PATTERNS = ["sequential", "reverse", "concurrent", "repeated", "probe"]


class _Binder:
    """Hands out argument values; same seed -> same values."""

    def __init__(self, tools: Dict[str, Dict[str, Any]], fixtures: Dict[str, List[str]], capacity: int, rng: random.Random):
        self.tools, self.fixtures, self.capacity, self.rng = tools, fixtures, capacity, rng
        self.counter = 0
        self.existing: Dict[str, str] = {}  # entity -> id created by a setup step

    def fresh(self, entity: str) -> str:
        self.counter += 1
        return f"{entity[:3]}-{self.counter}"

    def creator_for(self, entity: str) -> Optional[str]:
        return next((n for n, t in self.tools.items() if _is_creator(t, entity)), None)

    def args(self, tool_name: str, setup: List[Dict[str, Any]]) -> Dict[str, Any]:
        tool = self.tools[tool_name]
        schema = tool.get("input_schema") or {}
        out: Dict[str, Any] = {}
        for pname, p in (schema.get("properties") or {}).items():
            if pname.endswith("_id"):
                entity = pname[:-3]
                if entity in self.fixtures:
                    out[pname] = self.fixtures[entity][0]
                elif _is_creator(tool, entity):
                    out[pname] = self.fresh(entity)
                else:
                    out[pname] = self._existing(entity, setup)
            elif p.get("type") == "integer":
                lo = max(int(p.get("minimum", 1)), 1)
                half = self.capacity // 2
                # boundary-biased: values around half capacity make two writes overlap the stock
                out[pname] = self.rng.choice([v for v in (half, half + 1, half + 2, self.capacity - 1) if v >= lo] or [lo])
            elif p.get("type") == "boolean":
                out[pname] = self.rng.choice([True, False])
            else:
                out[pname] = f"{pname[:4]}-{self.rng.randint(1, 9)}"
        return out

    def _existing(self, entity: str, setup: List[Dict[str, Any]]) -> str:
        if entity in self.existing:
            return self.existing[entity]
        creator = self.creator_for(entity)
        if creator is None:
            return self.fresh(entity)  # nothing can create it: the call is expected to fail cleanly
        args = self.args(creator, setup)
        id_param = f"{entity}_id"
        self.existing[entity] = args[id_param]
        # keep setup quantities small so the steps under test still have stock to work with
        args = {k: (1 if isinstance(v, int) and not isinstance(v, bool) else v) for k, v in args.items()}
        setup.append({"tool": creator, "args": args, "group": len(setup), "setup": True})
        return self.existing[entity]


def generate_scenarios(tools: Dict[str, Dict[str, Any]], contracts: Dict[str, Dict[str, Any]], edges: List[Dict[str, Any]],
                       fixtures: Dict[str, List[str]], capacity: int, seed: int = 42,
                       patterns: Optional[List[str]] = None) -> List[Dict[str, Any]]:
    patterns = patterns or PATTERNS
    rng = random.Random(seed)
    scenarios: List[Dict[str, Any]] = []

    def make(name: str, pattern: str, plan: List[tuple], pair: List[str]) -> None:
        binder = _Binder(tools, fixtures, capacity, rng)
        setup: List[Dict[str, Any]] = []
        steps, cached = [], {}
        for tool, group, reuse_args in plan:
            args = cached[tool] if reuse_args and tool in cached else binder.args(tool, setup)
            cached[tool] = args
            steps.append({"tool": tool, "args": args, "group": group, "setup": False})
        offset = len(setup)
        for s in steps:
            s["group"] += offset
        scenarios.append({
            "id": f"S{len(scenarios) + 1:02d}", "name": name, "pattern": pattern, "tools": pair,
            "seed": seed, "steps": setup + steps,
        })

    risky = [e for e in edges if e["risk_level"] == "red"]
    for e in risky:
        a, b = e["tool_a"], e["tool_b"]
        if "sequential" in patterns:
            make(f"{a} → {b}", "sequential", [(a, 0, False), (b, 1, False)], [a, b])
        if "reverse" in patterns:
            make(f"{b} → {a}", "reverse", [(b, 0, False), (a, 1, False)], [a, b])
        if "concurrent" in patterns:
            make(f"{a} ∥ {b}", "concurrent", [(a, 0, False), (b, 0, False)], [a, b])
    if "repeated" in patterns:
        writers = sorted({t for e in risky for t in (e["tool_a"], e["tool_b"]) if not contracts[t]["read_only"]})
        for t in writers:
            make(f"{t} → {t} (retry)", "repeated", [(t, 0, False), (t, 1, True)], [t])
    if "probe" in patterns:
        for t in sorted(n for n, c in contracts.items() if c["read_only"]):
            make(f"{t} (read-only probe)", "probe", [(t, 0, False)], [t])
    return scenarios
