# AckForge — Project Status

**Last updated:** 2026-12-12
**Current phase:** Phase 5 — Graph & Reporting (MVP) working end to end

## What works, with evidence

| Area | Status | Evidence |
|---|---|---|
| MCP discovery | Real MCP client (stdio, Streamable HTTP) | `test_buggy_server_findings` connects and lists 6 tools |
| Contract inference | Heuristic always; LLM when `ACKFORGE_LLM_API_KEY` is set | `test_heuristic_contracts_and_graph` |
| Interaction graph | NetworkX, red / yellow / green edges | same test |
| Scenario generation | Seeded, with setup steps; sequential, reverse, concurrent, retry, probe | `test_scenarios_are_deterministic_and_get_setup_steps` |
| Execution | Fresh server process + fresh SQLite per scenario, concurrent groups | `make canary` |
| Verification | Invariants on committed state, claims vs commits, UNKNOWN without state | `test_verifier_outcomes`, `test_claim_missing_effect_is_ambiguous` |
| Replay / reduce | Ledger hash chain comparison; greedy reduction + serialization check | `test_buggy_server_findings` |
| Canary gate | Buggy server: 10/24 violations. Reference server: 24/24 verified safe (seed 42) | `make canary` exits 0 |
| Console | 6 screens wired to the API (no mock data) | manual check in the browser |

`make test`: 9 passed.

## Deviations from AGENTS.md (owner to confirm)

- **State store for sandboxes is SQLite with audit triggers**, not PostgreSQL: each experiment gets its own file, so reset is creating a new file and there is no database service to run.
- **AckForge's own results are in memory** (`app/store.py`). The PostgreSQL models in `app/db/models.py` are kept for when results must persist.
- **No Docker sandbox per experiment yet**: isolation is a separate server process and database file per scenario.
- **Hypothesis is not used** for argument generation; a seeded `random.Random` with boundary-biased values is.

## Next

1. Persist servers, runs and experiments (PostgreSQL models already sketched).
2. Fault injection: kill the server mid-call to test partial failure.
3. Second domain (DevOps deployments) to show the engine is not inventory-specific.
