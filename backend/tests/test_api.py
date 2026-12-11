import asyncio


async def connect_and_run(client, preset):
    r = await client.post("/api/servers", json={"preset": preset})
    assert r.status_code == 200, r.text
    server = r.json()
    assert len(server["tools"]) == 6
    run = (await client.post(f"/api/servers/{server['id']}/runs", json={})).json()
    for _ in range(300):
        run = (await client.get(f"/api/runs/{run['id']}")).json()
        if run["status"] != "running":
            break
        await asyncio.sleep(0.1)
    assert run["status"] == "completed" and not run["errors"]
    report = (await client.get(f"/api/servers/{server['id']}/report")).json()
    return server, run, report


async def test_health_check(client):
    r = await client.get("/health")
    assert r.status_code == 200 and r.json()["status"] == "healthy"


async def test_buggy_server_findings(client):
    server, run, report = await connect_and_run(client, "inventory-buggy")
    assert run["total"] == len(server["scenarios"])
    outcomes = {e["scenario_name"]: e["outcome_class"] for e in run["experiments"]}
    assert outcomes["reserve_stock ∥ transfer_stock"] == "invariant_violation"  # BUG-001 lost update
    assert outcomes["fulfil_order → fulfil_order (retry)"] == "invariant_violation"  # BUG-002
    critical = [f for f in report["findings"] if f["severity"] == "critical"]
    assert critical and all(f["pattern"] == "concurrent" for f in critical)
    cancel = next(c for c in report["annotation_checks"] if c["tool"] == "cancel_reservation" and c["hint"] == "idempotentHint")
    assert cancel["status"] == "refuted"  # BUG-003: the hint lies

    failing = next(e for e in run["experiments"] if e["scenario_name"] == "reserve_stock ∥ transfer_stock")
    reduced = (await client.post(f"/api/experiments/{failing['id']}/reduce")).json()
    assert reduced["needs_concurrency"] is True
    replay = (await client.post(f"/api/experiments/{failing['id']}/replay")).json()
    assert replay["outcome_reproduced"] is True


async def test_reference_server_is_clean(client):
    _, run, report = await connect_and_run(client, "inventory-reference")
    assert {e["outcome_class"] for e in run["experiments"]} == {"verified_safe"}
    assert report["findings"] == []
    assert all(c["status"] == "verified" for c in report["annotation_checks"])


async def test_custom_stdio_blocked_by_default(client):
    r = await client.post("/api/servers", json={"transport": "stdio", "command_or_url": "python -c 'print(1)'"})
    assert r.status_code == 403


async def test_contract_review_rebuilds_graph(client):
    server = (await client.post("/api/servers", json={"preset": "inventory-reference"})).json()
    body = {"reads": [], "writes": [], "read_only": True, "idempotent": True}
    updated = (await client.put(f"/api/servers/{server['id']}/contracts/transfer_stock", json=body)).json()
    assert updated["contracts"]["transfer_stock"]["source"] == "developer"
    assert not any("transfer_stock" in (e["tool_a"], e["tool_b"]) and e["risk_level"] == "red"
                   for e in updated["graph"]["edges"])
