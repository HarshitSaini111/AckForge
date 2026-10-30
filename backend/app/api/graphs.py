from fastapi import APIRouter
from app.engines.discovery.mcp_connector import REFERENCE_INVENTORY_TOOLS
from app.engines.analysis.contract_inference import CONTRACT_KNOWLEDGE_BASE
from app.engines.interaction.graph_builder import build_interaction_graph

router = APIRouter(prefix="/interaction-graph", tags=["Interaction Graph"])

@router.get("/{project_id}")
async def get_interaction_graph(project_id: str):
    tools_with_contracts = []
    for t in REFERENCE_INVENTORY_TOOLS:
        name = t["name"]
        contract = CONTRACT_KNOWLEDGE_BASE.get(name, {})
        tools_with_contracts.append({
            "name": name,
            "id": name,
            "description": t["description"],
            "contract": contract
        })

    graph = build_interaction_graph(tools_with_contracts)
    return graph
