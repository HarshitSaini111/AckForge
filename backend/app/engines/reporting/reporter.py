"""
Reporting Engine: turns experiment evidence into findings, annotation checks, edge statuses
and recommendations. Everything here is derived from verified outcomes, never from an LLM.
"""
from typing import Any, Dict, List

SEVERITY = {"concurrent": "critical", "repeated": "high", "sequential": "high", "reverse": "high", "probe": "medium"}

ADVICE = {
    "concurrent": ("Make the read-check-write atomic",
                   "Do the check and the update in one transaction (BEGIN IMMEDIATE / SELECT … FOR UPDATE) or as one "
                   "conditional statement: UPDATE … SET available = available - ? WHERE available >= ?."),
    "repeated": ("Make retries safe",
                 "Check the entity's status inside the same transaction, or store an idempotency key per request. If the "
                 "tool cannot be idempotent, advertise idempotentHint=false so agents do not retry it blindly."),
    "sequential": ("Enforce preconditions inside the tool",
                   "Validate state transitions (e.g. only an active reservation can be cancelled or fulfilled) in the same "
                   "transaction that applies the change."),
    "probe": ("Fix the read-only claim", "A tool marked readOnlyHint=true must not commit writes; split the write into its own tool."),
}
ADVICE["reverse"] = ADVICE["sequential"]


def _state_key(exp: Dict[str, Any]) -> Any:
    s = exp.get("state")
    return None if s is None else [(p["id"], p["total"], p["available"], p["reserved"]) for p in s.get("products", [])]


def build_report(server: Dict[str, Any], experiments: List[Dict[str, Any]]) -> Dict[str, Any]:
    tools = {t["name"]: t for t in server["tools"]}
    counts: Dict[str, int] = {}
    for e in experiments:
        counts[e["outcome_class"]] = counts.get(e["outcome_class"], 0) + 1

    # findings: one per (pattern, tools) that failed
    findings: Dict[tuple, Dict[str, Any]] = {}
    for e in experiments:
        if e["outcome_class"] not in ("invariant_violation", "ambiguous"):
            continue
        key = (e["pattern"], tuple(e["tools"]))
        f = findings.setdefault(key, {
            "id": f"F{len(findings) + 1:02d}", "pattern": e["pattern"], "tools": e["tools"], "scenario": e["scenario_name"],
            "severity": SEVERITY.get(e["pattern"], "medium") if e["outcome_class"] == "invariant_violation" else "medium",
            "outcome_class": e["outcome_class"], "broken_invariants": [], "claim_findings": [], "experiment_ids": [],
            "recommendation": dict(zip(("title", "detail"), ADVICE.get(e["pattern"], ADVICE["sequential"]))),
        })
        f["experiment_ids"].append(e["id"])
        for r in e["verification"]["invariant_results"]:
            if not r["passed"] and r["invariant"] not in f["broken_invariants"]:
                f["broken_invariants"].append(r["invariant"])
        for c in e["verification"]["claim_findings"]:
            if c["detail"] not in f["claim_findings"]:
                f["claim_findings"].append(c["detail"])

    # order dependence: both orders safe but they leave different committed states
    by_pair: Dict[tuple, Dict[str, Dict[str, Any]]] = {}
    for e in experiments:
        if e["pattern"] in ("sequential", "reverse"):
            by_pair.setdefault(tuple(e["tools"]), {})[e["pattern"]] = e
    order_dependent = []
    for pair, d in by_pair.items():
        a, b = d.get("sequential"), d.get("reverse")
        if a and b and a["outcome_class"] == b["outcome_class"] == "verified_safe" and _state_key(a) != _state_key(b):
            order_dependent.append({"tools": list(pair), "experiment_ids": [a["id"], b["id"]],
                                    "detail": "Both orders keep every invariant but leave different final stock, so callers "
                                              "must not assume these tools commute."})

    # annotation claims, checked against probe / repeated experiments
    annotation_checks = []
    for name, t in tools.items():
        ann = t.get("annotations") or {}
        for hint, pattern in (("readOnlyHint", "probe"), ("idempotentHint", "repeated")):
            if not ann.get(hint) or (hint == "idempotentHint" and ann.get("readOnlyHint")):
                continue  # the spec only gives idempotentHint meaning for tools that write
            runs = [e for e in experiments if e["pattern"] == pattern and e["tools"] == [name]]
            if not runs:
                status = "untested"
            elif any(e["outcome_class"] in ("invariant_violation", "ambiguous") for e in runs):
                status = "refuted"
            elif all(e["outcome_class"] == "verified_safe" for e in runs):
                status = "verified"
            else:
                status = "unknown"
            annotation_checks.append({"tool": name, "hint": hint, "claimed": True, "status": status,
                                      "experiment_ids": [e["id"] for e in runs]})

    # edge status from experiments that involve exactly that pair
    edges = []
    for edge in server["graph"]["edges"]:
        pair = sorted([edge["tool_a"], edge["tool_b"]])
        runs = [e for e in experiments if sorted(e["tools"]) == pair]
        if any(e["outcome_class"] == "invariant_violation" for e in runs):
            status = "confirmed"
        elif runs and all(e["outcome_class"] == "verified_safe" for e in runs):
            status = "cleared"
        elif any(e["outcome_class"] in ("unknown", "ambiguous") for e in runs):
            status = "unknown"
        else:
            status = "candidate"
        edges.append({**edge, "status": status, "experiment_ids": [e["id"] for e in runs]})

    ordered = sorted(findings.values(), key=lambda f: (["critical", "high", "medium"].index(f["severity"]), f["id"]))
    return {
        "server_id": server["id"], "server_name": server["name"], "total_experiments": len(experiments),
        "outcomes": counts, "findings": ordered, "order_dependent": order_dependent,
        "annotation_checks": annotation_checks, "edges": edges,
    }
