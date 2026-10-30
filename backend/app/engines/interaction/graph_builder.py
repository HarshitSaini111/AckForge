"""
Interaction Discovery Engine - Builds resource overlap graphs with NetworkX
"""
from typing import List, Dict, Any

try:
    import networkx as nx
except ImportError:
    nx = None

def build_interaction_graph(tools_with_contracts: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Builds interaction edges by finding:
    - write-write collisions (critical / red risk)
    - read-write dependencies (order-dependent / yellow risk)
    - read-read compatibility (safe / green risk)
    """
    G = nx.DiGraph() if nx else None
    edges = []

    for t in tools_with_contracts:
        if G:
            G.add_node(t["name"], id=t.get("id"), description=t.get("description"))

    n = len(tools_with_contracts)
    for i in range(n):
        for j in range(i + 1, n):
            t1 = tools_with_contracts[i]
            t2 = tools_with_contracts[j]
            
            c1 = t1.get("contract", {})
            c2 = t2.get("contract", {})

            w1 = set(c1.get("writes", []))
            w2 = set(c2.get("writes", []))
            r1 = set(c1.get("reads", []))
            r2 = set(c2.get("reads", []))

            # Write-Write Conflict
            ww_shared = w1.intersection(w2)
            if ww_shared:
                edges.append({
                    "tool_a": t1["name"],
                    "tool_b": t2["name"],
                    "relation": "write_write",
                    "risk_level": "red",
                    "status": "candidate",
                    "shared_resources": list(ww_shared)
                })
                continue

            # Read-Write Dependency
            rw_shared = (r1.intersection(w2)).union(r2.intersection(w1))
            if rw_shared:
                edges.append({
                    "tool_a": t1["name"],
                    "tool_b": t2["name"],
                    "relation": "read_write",
                    "risk_level": "yellow",
                    "status": "candidate",
                    "shared_resources": list(rw_shared)
                })
                continue

            # Read-Read Safe
            rr_shared = r1.intersection(r2)
            if rr_shared:
                edges.append({
                    "tool_a": t1["name"],
                    "tool_b": t2["name"],
                    "relation": "order_dependency",
                    "risk_level": "green",
                    "status": "candidate",
                    "shared_resources": list(rr_shared)
                })

    return {
        "nodes": [{"name": t["name"], "id": t.get("id")} for t in tools_with_contracts],
        "edges": edges
    }
