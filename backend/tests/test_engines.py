import pytest
from app.engines.interaction.graph_builder import build_interaction_graph
from app.engines.verification.verifier import verify_experiment

def test_interaction_graph_builder():
    tools = [
        {
            "name": "reserve_stock",
            "contract": {"reads": ["inventory.available"], "writes": ["inventory.reservations", "inventory.available"]}
        },
        {
            "name": "transfer_stock",
            "contract": {"reads": ["inventory.available"], "writes": ["inventory.available"]}
        }
    ]
    graph = build_interaction_graph(tools)
    assert len(graph["nodes"]) == 2
    assert len(graph["edges"]) == 1
    edge = graph["edges"][0]
    assert edge["relation"] == "write_write"
    assert edge["risk_level"] == "red"

def test_verifier_safe_state():
    final_state = {"total": 10, "available": 3, "reserved": 7}
    res = verify_experiment(final_state)
    assert res["outcome_class"] == "verified_safe"

def test_verifier_invariant_violation():
    # Race condition resulted in negative stock or over-commitment
    final_state = {"total": 10, "available": -2, "reserved": 7}
    res = verify_experiment(final_state)
    assert res["outcome_class"] == "invariant_violation"
