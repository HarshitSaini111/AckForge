from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import uuid
from app.engines.discovery.mcp_connector import discover_tools, REFERENCE_INVENTORY_TOOLS

router = APIRouter(prefix="/mcp", tags=["MCP"])

class ConnectRequest(BaseModel):
    project_id: str
    name: str
    transport: str = "http"
    command_or_url: str

class ConnectResponse(BaseModel):
    id: str
    project_id: str
    name: str
    transport: str
    command_or_url: str
    status: str
    tools_count: int

_SERVERS = []

@router.post("/connect", response_model=ConnectResponse)
async def connect_mcp(req: ConnectRequest):
    tools = await discover_tools(req.transport, req.command_or_url)
    server = {
        "id": str(uuid.uuid4()),
        "project_id": req.project_id,
        "name": req.name,
        "transport": req.transport,
        "command_or_url": req.command_or_url,
        "status": "connected",
        "tools_count": len(tools)
    }
    _SERVERS.append(server)
    return server

@router.get("/tools")
async def list_tools(server_id: Optional[str] = None):
    return REFERENCE_INVENTORY_TOOLS
