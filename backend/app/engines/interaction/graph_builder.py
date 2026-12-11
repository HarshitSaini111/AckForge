"""
Interaction Discovery Engine: builds candidate risk edges from tool contracts with NetworkX.

  write/write on a shared resource  -> red     (race / lost update candidate)
  read/write on a shared resource   -> yellow  (order dependency candidate)
  read/read only                    -> green   (compatible)
Edges are candidates until experiments confirm or clear them.
"""
from itertools import combinations
from typing import Any, Dict

import networkx as nx


def build_interaction_graph(contracts: Dict[str, Dict[str, Any]]) -> nx.Graph:
    g = nx.Graph()
    for name, c in contracts.items():
        g.add_node(name, read_only=c.get("read_only", False))
    for a, b in combinations(sorted(contracts), 2):
        ca, cb = contracts[a], contracts[b]
        wa, wb, ra, rb = set(ca["writes"]), set(cb["writes"]), set(ca["reads"]), set(cb["reads"])
        if wa & wb:
            relation, risk, shared = "write_write", "red", wa & wb
        elif (ra & wb) | (rb & wa):
            relation, risk, shared = "read_write", "yellow", (ra & wb) | (rb & wa)
        elif ra & rb:
            relation, risk, shared = "read_read", "green", ra & rb
        else:
            continue
        g.add_edge(a, b, relation=relation, risk_level=risk, shared_resources=sorted(shared), status="candidate")
    return g


def graph_to_dict(g: nx.Graph) -> Dict[str, Any]:
    return {
        "nodes": [{"id": n, "read_only": d["read_only"], "degree": g.degree(n)} for n, d in g.nodes(data=True)],
        "edges": [{"tool_a": a, "tool_b": b, **d} for a, b, d in g.edges(data=True)],
    }
