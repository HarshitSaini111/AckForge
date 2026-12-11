"""
Verification Engine: decides pass/fail from committed state only. No LLM involved.

Outcome classes:
  invariant_violation  a business invariant fails on the committed state
  ambiguous            what tools claimed disagrees with what was committed
  verified_safe        invariants hold and claims match commits
  unknown              AckForge cannot see the server's state (not sandboxed) or has no invariants
"""
from typing import Any, Dict, List, Optional


def attribute_ledger(events: List[Dict[str, Any]], ledger: List[Dict[str, Any]]) -> Dict[int, int]:
    """Counts committed rows per call. A row belongs to a call when exactly one call's time window holds it;
    rows written while calls overlap are left unattributed rather than guessed."""
    counts = {ev["step"]: 0 for ev in events}
    for row in ledger:
        owners = [ev for ev in events if ev["start"] <= row["at"] <= ev["end"]] or \
                 [ev for ev in events if ev["start"] - 0.002 <= row["at"] <= ev["end"] + 0.002]  # ms clock rounding
        if len(owners) == 1:
            counts[owners[0]["step"]] += 1
            row["step"] = owners[0]["step"]
    return counts


def check_claims(events: List[Dict[str, Any]], ledger: List[Dict[str, Any]], read_only: Dict[str, bool]) -> List[Dict[str, Any]]:
    findings = []
    counts = attribute_ledger(events, ledger)
    for ev in events:
        if ev["setup"]:
            continue
        overlapping = [o for o in events if o is not ev and o["start"] < ev["end"] and ev["start"] < o["end"]]
        n = counts[ev["step"]]
        if read_only.get(ev["tool"]) and n and not overlapping:
            findings.append({"kind": "read_only_claim_broken", "tool": ev["tool"], "step": ev["step"],
                             "detail": f"{ev['tool']} is declared read-only but {n} rows were written during the call"})
        if not ev["claimed_success"] and n and not overlapping:
            findings.append({"kind": "failed_call_left_effects", "tool": ev["tool"], "step": ev["step"],
                             "detail": f"{ev['tool']} reported failure but {n} rows were committed (partial effect)"})
        near = any(ev["start"] - 0.002 <= row["at"] <= ev["end"] + 0.002 for row in ledger)
        if ev["claimed_success"] and not read_only.get(ev["tool"]) and not near and not overlapping:
            findings.append({"kind": "claimed_effect_missing", "tool": ev["tool"], "step": ev["step"],
                             "detail": f"{ev['tool']} reported success but no committed change was found"})
    return findings


def verify(state: Optional[Dict[str, Any]], events: List[Dict[str, Any]], invariants: List[Dict[str, Any]],
           read_only: Dict[str, bool]) -> Dict[str, Any]:
    if state is None or not invariants:
        return {"outcome_class": "unknown", "invariant_results": [], "claim_findings": [],
                "reason": "AckForge has no access to this server's committed state, so it reports UNKNOWN instead of safe."}
    results = []
    for inv in invariants:
        offenders = inv["check"](state)
        results.append({"invariant": inv["name"], "passed": not offenders, "offenders": offenders})
    claims = check_claims(events, state["ledger"], read_only)
    if any(not r["passed"] for r in results):
        outcome = "invariant_violation"
    elif claims:
        outcome = "ambiguous"
    else:
        outcome = "verified_safe"
    return {"outcome_class": outcome, "invariant_results": results, "claim_findings": claims}
