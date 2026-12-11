<div align="center">

<img src="docs/assets/banner.svg" alt="AckForge: find the bugs your MCP tools only make together" width="100%" />

<br/>

![Python](https://img.shields.io/badge/Python-3.10%2B-07080B?style=for-the-badge&logo=python&logoColor=A78BFA)
![FastAPI](https://img.shields.io/badge/FastAPI-backend-07080B?style=for-the-badge&logo=fastapi&logoColor=A78BFA)
![MCP](https://img.shields.io/badge/MCP-Python_SDK-07080B?style=for-the-badge&logoColor=A78BFA)
![React](https://img.shields.io/badge/React_18-TypeScript-07080B?style=for-the-badge&logo=react&logoColor=A78BFA)
![Tests](https://img.shields.io/badge/tests-9_passing-07080B?style=for-the-badge&logo=pytest&logoColor=34D399)

**AckForge connects to an MCP server, works out which tools share state, runs them in every order and at the same
instant on a fresh sandbox, and checks what was _really committed_ to the database, not what the tools claimed.**

[The problem](#the-problem) · [Results](#what-it-found) · [How it works](#how-it-works) · [Screenshots](#screenshots) · [Quickstart](#quickstart) · [API](#api)

<img src="docs/screenshots/landing.png" alt="AckForge landing page" width="100%" />

</div>

---

## The problem

AI agents call tools through the [Model Context Protocol](https://modelcontextprotocol.io). Each tool is usually tested
alone, and each one can pass every test it has. The failures show up when an agent (or two agents) calls them
**together**: a race between `reserve_stock` and `transfer_stock`, a retry that fulfils the same order twice, a
`cancel_reservation` that says it is idempotent but releases stock on every call.

Here is a bug AckForge found in its own canary server, and the same scenario against the fixed server:

<p align="center"><img src="docs/assets/race.svg" alt="Lost update: both tools read available=10 before either writes, so the final state breaks available + reserved == total. The reference server uses one conditional UPDATE and refuses the second call." width="100%" /></p>

## What it found

`make canary` runs the whole pipeline against two sandbox servers that expose the same six tools. One has three
seeded bugs; the other uses transactions and status checks. Seed 42, generated automatically, nothing hand-written:

| | Buggy server | Reference server |
|---|---|---|
| Scenarios generated | 24 | 24 |
| Invariant violations | **10** | 0 |
| Verified safe | 14 | **24** |
| `idempotentHint` on `cancel_reservation` | **refuted** by the retry experiment | verified |
| Run time | ~6 s | ~5 s |

The 10 failures: 5 lost updates under concurrency (`reserve ∥ transfer`, `transfer ∥ cancel`, …), double
fulfilment and double cancellation on retry, and `cancel → fulfil` consuming the same reservation twice.
For each one the report gives the broken invariant, the experiments that prove it and a concrete fix.

## How it works

<p align="center"><img src="docs/assets/architecture.svg" alt="AckForge pipeline: discover, contracts, graph and scenarios feed an executor; each scenario runs on a fresh MCP server and database; the verifier reads committed state and the trigger-written ledger and compares them with the tools' claims." width="100%" /></p>

1. **Discover.** A real MCP client session (`stdio` or Streamable HTTP) lists the tools, their JSON schemas and
   their [annotations](https://modelcontextprotocol.io/specification/2025-06-18/server/tools) (`readOnlyHint`,
   `idempotentHint`, …).
2. **Contracts.** For every tool, which shared resources it reads and writes. An LLM infers them when
   `ACKFORGE_LLM_API_KEY` is set; otherwise a heuristic uses verbs, `*_id` parameters, names and descriptions.
   Contracts are labelled with their source and confidence, and you can correct and approve them in the UI.
3. **Interaction graph.** NetworkX links tools that touch the same resource: both write it (red, race candidate),
   one reads what the other writes (yellow).
4. **Scenarios.** Each red edge becomes `A → B`, `B → A` and `A ∥ B`; each writing tool gets a retry (`A → A` with the
   same arguments, a lost response); each read-only tool gets a probe. Arguments come from a seeded RNG, and steps
   that need an existing entity (fulfilling needs a reservation) get a setup step. Same seed, same schedules.
5. **Execute.** Every scenario starts a **new server process with a new SQLite file**. Steps in the same group run
   concurrently with `asyncio.gather` over one MCP session, so the server really interleaves them.
6. **Verify.** SQLite triggers copy every committed row change into `effect_ledger`. AckForge reads the file
   directly, checks business invariants on the final state, and compares what each call claimed with what was
   committed in its time window. No LLM is involved in pass/fail.
7. **Report.** Findings by severity with fixes, MCP annotation claims marked verified or refuted, order-dependent
   pairs, and graph edges marked confirmed or cleared.

Two more tools sit on every failing experiment:

- **Replay** runs the same schedule on a fresh sandbox and compares the outcome and the ledger's hash chain.
- **Reduce** drops steps while the failure persists, then re-runs it serialized. If the serialized version passes,
  the failure needs concurrency: it is a race, not a logic bug.

### Principles the code keeps

- **Committed state decides, not responses.** A tool that answers `success: true` but commits nothing is reported as `ambiguous`.
- **UNKNOWN over false-safe.** For a server whose state AckForge cannot read, outcomes are `unknown`, never `verified_safe`.
- **Annotations are claims.** The MCP spec says hints from servers are untrusted; AckForge tests them.
- **Evidence, not proof.** Passing scenarios is evidence for those scenarios, not a guarantee of correctness.

## Screenshots

| Overview | Experiments, live |
|---|---|
| <img src="docs/screenshots/dashboard.png" alt="Overview with verdict ring and top findings" /> | <img src="docs/screenshots/experiments.png" alt="Experiment list with outcomes" /> |
| **Evidence for one race** | **Interaction graph after a run** |
| <img src="docs/screenshots/evidence.png" alt="Experiment drawer with timeline, invariants and committed state" /> | <img src="docs/screenshots/graph.png" alt="Interaction graph with confirmed edges" /> |
| **Reliability report** | |
| <img src="docs/screenshots/report.png" alt="Report with findings and recommendations" /> | |

## Quickstart

Needs Python 3.10+ and Node 18+.

```bash
git clone https://github.com/HarshitSaini111/AckForge.git && cd AckForge
make setup      # backend/.venv + frontend packages
make canary     # full pipeline on both sandbox servers, in the terminal
make test       # 9 backend tests, including the end-to-end API flow
```

Then in two terminals:

```bash
make backend    # API on http://localhost:8000  (docs at /docs)
make frontend   # console on http://localhost:5173
```

Open the console, pick **Inventory (seeded bugs)**, press **Run all**, and open any red row.
To try an external server, paste `https://mcp.deepwiki.com/mcp` on the Connect page (its outcomes are `unknown`: AckForge cannot see its state).
With Docker instead: `docker compose up --build`.

### Your own MCP server

On the Connect page, give a Streamable HTTP URL (`http://localhost:3001/mcp`) or a stdio command. stdio commands run
on the backend machine, so they are refused unless the backend starts with `ACKFORGE_ALLOW_CUSTOM_COMMANDS=1`.
Discovery, contracts, graph and experiments work for any server; pass/fail needs state access, so results are
`unknown` until the server is wired into a sandbox (see `Target` in
[`mcp_connector.py`](backend/app/engines/discovery/mcp_connector.py)).

### Configuration

Copy `backend/.env.example` to `backend/.env`.

| Variable | Default | Purpose |
|---|---|---|
| `ACKFORGE_LLM_API_KEY` | empty | Enables LLM contract inference (OpenAI-compatible API) |
| `ACKFORGE_LLM_BASE_URL` | Groq | Any OpenAI-compatible endpoint |
| `ACKFORGE_LLM_MODEL` | `llama-3.3-70b-versatile` | Model for contract inference |
| `ACKFORGE_ALLOW_CUSTOM_COMMANDS` | `0` | Allow spawning custom stdio servers |
| `ACKFORGE_CORS_ORIGINS` | `http://localhost:5173,…` | Allowed console origins |

## API

| Method | Path | What it does |
|---|---|---|
| `GET` | `/api/presets` | Sandbox servers you can connect |
| `POST` | `/api/servers` | Connect (preset, HTTP URL or stdio command), discover tools, infer contracts |
| `GET` | `/api/servers/{id}` | Tools, contracts, graph, scenarios |
| `PUT` | `/api/servers/{id}/contracts/{tool}` | Correct and approve a contract; rebuilds graph and scenarios |
| `POST` | `/api/servers/{id}/scenarios` | Regenerate with a seed and chosen patterns |
| `POST` | `/api/servers/{id}/runs` | Start a run in the background |
| `GET` | `/api/runs/{id}` | Run progress |
| `GET` | `/api/experiments/{id}` | Full evidence: calls, ledger, state, invariants |
| `POST` | `/api/experiments/{id}/replay` | Re-run and compare outcome and ledger hash |
| `POST` | `/api/experiments/{id}/reduce` | Minimal counterexample, race or not |
| `GET` | `/api/servers/{id}/report` | Findings, annotation checks, edge statuses |

## Project layout

```
backend/app/
  engines/discovery/     MCP client sessions, sandbox presets and their invariants
  engines/analysis/      contract inference (LLM or heuristic)
  engines/interaction/   interaction graph (NetworkX)
  engines/scenarios/     seeded scenario generator
  engines/execution/     runs a schedule on a fresh server + database, reads the ledger
  engines/verification/  invariants and claims-vs-commits
  engines/reporting/     findings, annotation checks, recommendations
  api/                   FastAPI routes
sandbox/inventory-server/        reference MCP server (FastMCP + SQLite + audit triggers)
sandbox/reference-buggy-server/  same server with 3 seeded bugs
poc/harness.py                   command-line pipeline (make canary)
frontend/src/                    React console
```

## Limitations and roadmap

- Results live in memory; restarting the backend clears them. The PostgreSQL models in `backend/app/db` are the planned store.
- Verified pass/fail needs a sandboxed server with known invariants. Only the inventory domain ships today; a DevOps deployment domain is planned.
- Concurrency is two-way interleaving inside one server process. Multi-agent schedules and fault injection (killing the server mid-call) are next.
- Contract heuristics are name- and schema-based; approve contracts in the UI when they miss a shared resource.

## Tech stack

Python · FastAPI · MCP Python SDK · NetworkX · SQLite triggers · pytest — React 18 · TypeScript · Vite ·
TanStack Query · React Flow · Framer Motion · Tailwind · Geist

---

Built by [Harshit Saini](https://github.com/HarshitSaini111) · B.Tech CSE (AI & ML), KIET Group of Institutions
