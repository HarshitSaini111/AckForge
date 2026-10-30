#!/usr/bin/env python3
"""
AckForge PoC-1 Harness
Usage: python poc/harness.py --seed 42 --scenario A|B|C|all
"""
import argparse
import json
import sys
import threading
from pathlib import Path

# Add sandbox to sys.path
sys.path.insert(0, str(Path(__file__).parent.parent / "sandbox" / "inventory-server"))
try:
    from server import reset_state, check_inventory, reserve_stock, transfer_stock
except ImportError:
    # Fallback simulation
    _state = {"total": 10, "available": 10, "reserved": 0}
    def reset_state():
        global _state
        _state = {"total": 10, "available": 10, "reserved": 0}
    def check_inventory(p):
        return {"product_id": p, **_state}
    def reserve_stock(p, q, rid):
        if _state["available"] >= q:
            _state["available"] -= q
            _state["reserved"] += q
            return {"success": True, "reserved": q}
        return {"success": False}
    def transfer_stock(p, q, wh):
        if _state["available"] >= q:
            _state["available"] -= q
            _state["total"] -= q
            return {"success": True, "transferred": q}
        return {"success": False}

def run_scenario_a(seed: int) -> dict:
    """Test A: reserve_stock(7) -> transfer_stock(5) [Sequential]"""
    reset_state()
    initial = check_inventory("laptop")
    r1 = reserve_stock("laptop", 7, f"res-{seed}-A")
    r2 = transfer_stock("laptop", 5, "WH-B")
    final = check_inventory("laptop")
    
    violations = []
    if final["available"] < 0:
        violations.append(f"available < 0: {final['available']}")
    if final["reserved"] > final["total"]:
        violations.append(f"reserved > total: {final['reserved']} > {final['total']}")

    return {
        "scenario": "A (Sequential: Reserve 7 -> Transfer 5)",
        "seed": seed,
        "initial": initial,
        "final": final,
        "reserve": r1,
        "transfer": r2,
        "violations": violations,
        "outcome": "invariant_violation" if violations else "verified_safe"
    }

def run_scenario_b(seed: int) -> dict:
    """Test B: transfer_stock(5) -> reserve_stock(7) [Reverse Order]"""
    reset_state()
    initial = check_inventory("laptop")
    r1 = transfer_stock("laptop", 5, "WH-B")
    r2 = reserve_stock("laptop", 7, f"res-{seed}-B")
    final = check_inventory("laptop")
    
    violations = []
    if final["available"] < 0:
        violations.append(f"available < 0: {final['available']}")
    if final["reserved"] > final["total"]:
        violations.append(f"reserved > total: {final['reserved']} > {final['total']}")

    return {
        "scenario": "B (Reverse: Transfer 5 -> Reserve 7)",
        "seed": seed,
        "initial": initial,
        "final": final,
        "transfer": r1,
        "reserve": r2,
        "violations": violations,
        "outcome": "invariant_violation" if violations else "verified_safe"
    }

def run_scenario_c(seed: int) -> dict:
    """Test C: reserve_stock(7) || transfer_stock(5) [Concurrent Race]"""
    reset_state()
    initial = check_inventory("laptop")
    
    # We simulate a race condition where both check available stock at the same time
    # (or call concurrently on buggy/reference server)
    t1 = threading.Thread(target=lambda: reserve_stock("laptop", 7, f"res-{seed}-C"))
    t2 = threading.Thread(target=lambda: transfer_stock("laptop", 5, "WH-B"))
    t1.start()
    t2.start()
    t1.join()
    t2.join()

    final = check_inventory("laptop")
    
    violations = []
    if final["available"] < 0:
        violations.append(f"available < 0: {final['available']}")
    if final["reserved"] > final["total"]:
        violations.append(f"reserved > total: {final['reserved']} > {final['total']}")

    return {
        "scenario": "C (Concurrent: Reserve 7 ∥ Transfer 5)",
        "seed": seed,
        "initial": initial,
        "final": final,
        "violations": violations,
        "outcome": "invariant_violation" if violations else "verified_safe"
    }

def main():
    parser = argparse.ArgumentParser(description="AckForge PoC-1 Test Harness")
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--scenario", choices=["A", "B", "C", "all"], default="all")
    args = parser.parse_args()

    scenarios = {"A": run_scenario_a, "B": run_scenario_b, "C": run_scenario_c}
    to_run = ["A", "B", "C"] if args.scenario == "all" else [args.scenario]

    print(f"\n⚡ AckForge PoC-1 Harness (Seed: {args.seed})")
    print("=" * 60)
    for s in to_run:
        res = scenarios[s](args.seed)
        print(f"\nScenario {res['scenario']}")
        print(f"  Initial State: {res['initial']}")
        print(f"  Final State:   {res['final']}")
        print(f"  Outcome:       {res['outcome'].upper()}")
        if res.get("violations"):
            print(f"  Violations:    {res['violations']}")
        else:
            print("  No invariant violations detected.")

if __name__ == "__main__":
    main()
