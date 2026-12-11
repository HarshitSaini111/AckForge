#!/usr/bin/env python3
"""
AckForge canary harness: runs the full pipeline (discover -> contracts -> graph -> scenarios ->
execute -> verify) from the command line, without the API or the dashboard.

  python poc/harness.py --preset inventory-buggy --seed 42
  python poc/harness.py --preset all

Exit code 1 if the reference server shows a failure or the buggy server shows none.
"""
import argparse
import asyncio
import os
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

from app.engines.analysis.contract_inference import infer_contracts  # noqa: E402
from app.engines.discovery.mcp_connector import PRESETS, build_target, discover_tools  # noqa: E402
from app.engines.execution.sandbox import run_schedule  # noqa: E402
from app.engines.interaction.graph_builder import build_interaction_graph, graph_to_dict  # noqa: E402
from app.engines.scenarios.generator import generate_scenarios  # noqa: E402
from app.engines.verification.verifier import verify  # noqa: E402


async def run_preset(preset: str, seed: int) -> int:
    target = build_target(preset, "stdio", None)
    info = await discover_tools(target, {"ACKFORGE_STATE_DB": os.path.join(tempfile.mkdtemp(), "state.db")})
    tools = {t["name"]: t for t in info["tools"]}
    contracts = await infer_contracts(info["tools"], seed=seed)
    edges = graph_to_dict(build_interaction_graph(contracts))["edges"]
    scenarios = generate_scenarios(tools, contracts, edges, target.fixtures, target.capacity, seed=seed)
    read_only = {k: v["read_only"] for k, v in contracts.items()}
    print(f"\n⚡ {PRESETS[preset]['name']}: {len(tools)} tools, {len(edges)} edges, {len(scenarios)} scenarios (seed {seed})")
    failures = 0
    for s in scenarios:
        res = await run_schedule(target, s["steps"])
        v = verify(res["state"], res["events"], target.invariants, read_only)
        broken = [r["invariant"] for r in v["invariant_results"] if not r["passed"]]
        failures += v["outcome_class"] != "verified_safe"
        mark = "✓" if v["outcome_class"] == "verified_safe" else "✗"
        print(f"  {mark} {s['id']} {s['pattern']:<10} {s['name']:<48} {v['outcome_class']:<20} {', '.join(broken)}")
    return failures


async def main() -> int:
    parser = argparse.ArgumentParser(description="AckForge canary harness")
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--preset", choices=[*PRESETS, "all"], default="all")
    args = parser.parse_args()
    presets = list(PRESETS) if args.preset == "all" else [args.preset]
    ok = True
    for p in presets:
        failures = await run_preset(p, args.seed)
        expected = p.endswith("buggy")
        ok &= (failures > 0) == expected
        print(f"  → {failures} failing scenarios ({'expected' if (failures > 0) == expected else 'UNEXPECTED'})")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
