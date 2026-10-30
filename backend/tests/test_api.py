import pytest

@pytest.mark.asyncio
async def test_health_check(client):
    response = await client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"

@pytest.mark.asyncio
async def test_mcp_tools(client):
    response = await client.get("/api/mcp/tools")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 6
    names = [t["name"] for t in data]
    assert "reserve_stock" in names
    assert "transfer_stock" in names

@pytest.mark.asyncio
async def test_generate_scenarios(client):
    payload = {
        "project_id": "test-project",
        "scenario_types": ["sequential", "concurrent"]
    }
    response = await client.post("/api/scenarios/generate", json=payload)
    assert response.status_code == 200
    scenarios = response.json()
    assert len(scenarios) >= 2

@pytest.mark.asyncio
async def test_run_experiment(client):
    payload = {
        "scenario_id": "scen-concurrent-test",
        "seed": 42
    }
    response = await client.post("/api/experiments/run", json=payload)
    assert response.status_code == 200
    exp = response.json()
    assert "id" in exp
    assert exp["status"] == "completed"
    assert "outcome_class" in exp
