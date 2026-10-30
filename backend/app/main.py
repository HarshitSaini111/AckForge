from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api import projects, mcp, contracts, scenarios, experiments, graphs, reports

app = FastAPI(
    title="AckForge API",
    description="Stateful MCP Workflow Reliability & Interaction Testing Platform API",
    version="1.0.0"
)

# Enable CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include all required API routers under /api
app.include_router(projects.router, prefix="/api")
app.include_router(mcp.router, prefix="/api")
app.include_router(contracts.router, prefix="/api")
app.include_router(scenarios.router, prefix="/api")
app.include_router(experiments.router, prefix="/api")
app.include_router(graphs.router, prefix="/api")
app.include_router(reports.router, prefix="/api")

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "ackforge-backend",
        "version": "1.0.0"
    }

@app.get("/")
async def root():
    return {
        "name": "AckForge API",
        "tagline": "Discover hidden interactions. Detect failures. Verify reliability.",
        "docs_url": "/docs"
    }
