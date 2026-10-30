from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Optional
import uuid
from datetime import datetime, timezone

router = APIRouter(prefix="/projects", tags=["Projects"])

class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None

class ProjectResponse(BaseModel):
    id: str
    name: str
    description: Optional[str]
    created_at: str

# In-memory store for fallback/dev
_PROJECTS = [
    {
        "id": "proj-default",
        "name": "Inventory Simulator Project",
        "description": "Stateful testing of inventory MCP tools",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
]

@router.post("", response_model=ProjectResponse)
async def create_project(req: ProjectCreate):
    proj = {
        "id": str(uuid.uuid4()),
        "name": req.name,
        "description": req.description,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    _PROJECTS.append(proj)
    return proj

@router.get("", response_model=List[ProjectResponse])
async def list_projects():
    return _PROJECTS

@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(project_id: str):
    for p in _PROJECTS:
        if p["id"] == project_id:
            return p
    return _PROJECTS[0]
