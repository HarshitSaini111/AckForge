from app.engines.analysis.contract_inference import heuristic_contracts
from app.engines.interaction.graph_builder import build_interaction_graph, graph_to_dict
from app.engines.scenarios.generator import generate_scenarios
from app.engines.verification.verifier import verify

TOOLS = {
    "check_inventory": {"name": "check_inventory", "description": "Check stock levels for a product.",
                        "input_schema": {"properties": {"product_id": {"type": "string"}}},
                        "annotations": {"readOnlyHint": True}},
    "reserve_stock": {"name": "reserve_stock", "description": "Reserve stock.",
                      "input_schema": {"properties": {"product_id": {"type": "string"}, "quantity": {"type": "integer"},
                                                      "reservation_id": {"type": "string"}}}},
    "cancel_reservation": {"name": "cancel_reservation", "description": "Cancel a reservation and release its stock.",
                           "input_schema": {"properties": {"reservation_id": {"type": "string"}}}},
}


def test_heuristic_contracts_and_graph():
    c = heuristic_contracts(list(TOOLS.values()))
    assert c["check_inventory"]["read_only"] and c["check_inventory"]["writes"] == []
    assert "stock" in c["reserve_stock"]["writes"] and "reservation" in c["cancel_reservation"]["writes"]
    g = graph_to_dict(build_interaction_graph(c))
    red = {frozenset((e["tool_a"], e["tool_b"])) for e in g["edges"] if e["risk_level"] == "red"}
    assert frozenset(("cancel_reservation", "reserve_stock")) in red


def test_scenarios_are_deterministic_and_get_setup_steps():
    c = heuristic_contracts(list(TOOLS.values()))
    edges = graph_to_dict(build_interaction_graph(c))["edges"]
    a = generate_scenarios(TOOLS, c, edges, {"product": ["laptop"]}, 10, seed=7)
    b = generate_scenarios(TOOLS, c, edges, {"product": ["laptop"]}, 10, seed=7)
    assert a == b
    seq = next(s for s in a if s["pattern"] == "sequential" and s["steps"][-1]["tool"] == "cancel_reservation")
    setup = [s for s in seq["steps"] if s["setup"]]
    assert setup and setup[0]["tool"] == "reserve_stock"  # cancel needs an existing reservation
    assert seq["steps"][-1]["args"]["reservation_id"] == setup[0]["args"]["reservation_id"]


INV = [{"name": "available >= 0", "check": lambda s: [p["id"] for p in s["products"] if p["available"] < 0]}]


def test_verifier_outcomes():
    safe = {"products": [{"id": "laptop", "available": 3}], "ledger": []}
    bad = {"products": [{"id": "laptop", "available": -2}], "ledger": []}
    assert verify(safe, [], INV, {})["outcome_class"] == "verified_safe"
    assert verify(bad, [], INV, {})["outcome_class"] == "invariant_violation"
    assert verify(None, [], INV, {})["outcome_class"] == "unknown"  # no state access: never "safe"


def test_claim_missing_effect_is_ambiguous():
    ev = {"step": 0, "tool": "reserve_stock", "setup": False, "start": 1.0, "end": 1.01, "claimed_success": True}
    state = {"products": [{"id": "laptop", "available": 3}], "ledger": []}
    out = verify(state, [ev], INV, {"reserve_stock": False})
    assert out["outcome_class"] == "ambiguous"
    assert out["claim_findings"][0]["kind"] == "claimed_effect_missing"
