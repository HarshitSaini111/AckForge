from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import experiments, servers
from app.core.config import settings

app = FastAPI(
    title="AckForge API",
    description="Stateful MCP Workflow Reliability & Interaction Testing Platform API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()],
    allow_methods=["GET", "POST", "PUT"],
    allow_headers=["Content-Type"],
)

app.include_router(servers.router, prefix="/api")
app.include_router(experiments.router, prefix="/api")


@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "ackforge-backend", "version": "1.0.0"}


@app.get("/")
async def root():
    return {"name": "AckForge API", "tagline": "Discover hidden interactions. Detect failures. Verify reliability.",
            "docs_url": "/docs"}
