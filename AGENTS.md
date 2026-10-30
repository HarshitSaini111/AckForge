# AGENTS.md — AckForge

**Project:** AckForge — Stateful MCP Workflow Reliability & Interaction Testing Platform
**Tagline:** Discover hidden interactions. Detect failures. Verify reliability.
**Category:** AI Engineering / Developer Tools / Agent Reliability
**Master context file:** v1.0 — derived from the owner's complete project blueprint. This is the single source of truth for every AI coding agent (Cursor, Claude Code, Copilot, Codex, or any other) and every human contributor.

> **MANDATORY:** Read this entire file before writing or modifying any code. If a task conflicts with anything here, stop and surface the conflict to the owner instead of improvising. Sections marked **[LOCKED]** may not be changed without explicit owner approval.

---

## 0. Rules of Engagement for AI Agents

1. **Read first.** Re-read this file at the start of every session before your first code change.
2. **Work phase-ordered.** Follow the roadmap (Section 14). Never build ahead of the current phase gate — especially no dashboard/UI work before the Proof of Concept (PoC-1) passes.
3. **Never fabricate results.** If an experiment cannot run, report it as blocked with the exact error. Never claim a test passed, a metric improved, or a feature works without executable evidence.
4. **LLM output is a hypothesis, never truth.** Every LLM-inferred contract, resource, or risk must be stored with `source="llm"`, a confidence score, and must remain untrusted until experimentally verified or developer-confirmed.
5. **Determinism is sacred.** All randomness in engine paths must be seed-controlled, and the seed must be persisted with the experiment. Any code path that depends on wall-clock time, network jitter, or unseeded randomness is a bug.
6. **UNKNOWN beats false-safe.** When evidence is insufficient, the system and you must report UNKNOWN — never silently declare an interaction safe. See Section 4.
7. **Respect scope.** The MVP table (Section 15) governs what gets built. Advanced capabilities (Section 13) land exactly in their assigned phases.
8. **Originality discipline.** Do not present ideas adopted from prior work as novel. See Section 17 for the overlap rules.
9. **Definition of done.** A task is done when: code + tests exist, `make test` passes, relevant docs/status updated, and you can cite the evidence (test names, experiment IDs).
10. **Ask before:** changing the locked stack (Section 5), adding infrastructure services (Redis/Celery), onboarding a new domain, breaking schema/API changes, or altering any principle in Section 4.

Tool-specific note: some agents read `CLAUDE.md`, `.cursorrules`, or `.github/copilot-instructions.md`. Keep `AGENTS.md` as the single source of truth; those files may only contain "See AGENTS.md" or a symlink/copy of it.

---

## 1. Project Identity

| Field | Value |
|---|---|
| Name | AckForge |
| Full name | Stateful MCP Workflow Reliability & Interaction Testing Platform |
| Tagline | Discover hidden interactions. Detect failures. Verify reliability. |
| Category | AI Engineering / Developer Tools / Agent Reliability |
| Type | Advanced AI-powered testing and simulation platform |
| Primary users | AI engineers, MCP developers, agent-framework developers, backend engineers, research teams |
| Initial domain | Inventory management (development simulator) |
| Second evaluation domain | DevOps deployment automation |
| Core workflow | Discover → Analyse → Generate → Execute → Verify → Report |

**Elevator pitch (use this wording in README and interviews):**

> AckForge is an AI-powered testing platform designed to discover and evaluate unexpected interactions between tools exposed through Model Context Protocol (MCP). Modern AI agents increasingly interact with multiple external tools to perform complex tasks. Although individual tools may work correctly, their combined execution can introduce race conditions, execution-order dependencies, duplicate side effects, partial failures and inconsistent system states. AckForge discovers available MCP tools, analyses their potential state dependencies, generates interaction-based test scenarios and executes them in controlled sandbox environments. It independently verifies the actual system state using database snapshots, effect logs and predefined business invariants, then produces interaction graphs, reproducible failure reports and evidence-based recommendations.

**Positioning statement:** AckForge is NOT another AI chatbot. It is an engineering platform that discovers hidden problems between the tools of AI agents, reproduces them, and explains them to developers with measurable evidence.

---

## 2. What AckForge Is — and What It Is Not

**AckForge IS:**

- A testing and simulation platform for MCP-based AI agents and their tools.
- A system that tests individual tool behaviour AND combined interactions, execution sequences, concurrent operations and failure conditions.
- A verification system that trusts actual committed system state over tool responses.

**AckForge IS NOT:**

- A product that performs real business operations (it never fulfils real orders, deploys real software, or touches production data).
- A chatbot or generic agent framework.
- A replacement for existing evaluation frameworks (see Section 19 for the honest comparison).

**Why this matters (the core insight):** a tool working correctly in isolation does not mean it works correctly in combination. Example: `reserve_stock()` and `transfer_stock()` may each pass individual tests, yet when executed simultaneously on the same inventory they can produce inconsistent stock. Individual API testing cannot catch this; interaction-level testing against real state can.

---

## 3. Problem Statement

### 3.1 The situation

Companies give AI agents MCP tools that mutate external systems: databases, issue trackers, inventory, deployments, documents, support tickets. Today these tools are commonly tested through **individual calls** or **task-level evaluations**.

Worked example (inventory): initial warehouse state is 10 laptops, 0 reserved, 10 available. Two operations execute concurrently:

- Operation A: `reserve_stock(7)`
- Operation B: `transfer_stock(5)`

If the underlying operations do not synchronize properly, both transactions can read the stale stock value and commit — producing an invariant violation (e.g., 7 reserved + 5 transferred against only 10 units). This is an illustrative race-condition scenario, not an inevitable outcome in every implementation — which is precisely why it must be tested per system, not assumed.

### 3.2 Interaction risk taxonomy

| Interaction pattern | Potential problem |
|---|---|
| A → B | Execution-order dependency |
| B → A | Different final state |
| A + B (concurrent) | Race condition |
| A → A (repeated) | Duplicate side effects |
| A → failure → B | Partial execution / incomplete workflow |
| A → B → C | Multi-step inconsistency |
| Two agents simultaneously | Concurrent conflicts |

These situations produce incorrect data, duplicate records, invalid states and incomplete workflows in production systems. AckForge exists so developers discover these risks **before deployment**.

### 3.3 Final problem statement (canonical wording — quote this exactly in papers/docs)

> Existing MCP tools are commonly tested through individual calls or task-level evaluations. However, individually correct tools can produce unexpected outcomes when combined under different execution orders, concurrent requests, changing system states, or injected failures. AckForge aims to automatically discover, reproduce and analyze these tool-interaction risks through controlled experiments and independent state verification.

---

## 4. Non-Negotiable Engineering Principles **[LOCKED]**

These principles define the product's integrity. Any code, test, or report that violates them is wrong regardless of whether it passes tests.

1. **Independent state verification is authoritative.** Pass/fail is decided by deterministic assertions evaluated against actual committed state (snapshots, effect ledger, invariants). The LLM never decides whether a test passed.
2. **Reproducibility by construction.** Every experiment stores its seed, schedule, fault schedule, initial snapshot reference and environment version. Re-running with the same token must reproduce the same effect ledger.
3. **Report UNKNOWN over false-safe.** Unknown behaviour is explicitly marked UNKNOWN (grey in the graph). Declaring an unsafe interaction safe is the single worst failure mode of this platform.
4. **Sandbox only.** Initial version supports local Docker sandboxes or explicitly authorized staging environments only. Never execute against live production systems.
5. **The effect ledger is independent.** Committed side effects are captured via database-level audit mechanisms (triggers/transaction hooks), never from tool responses or LLM narration. Claimed effects are compared against committed effects; mismatches are flagged as ambiguous outcomes.
6. **Inference is labelled.** Everything not directly observed (LLM-inferred reads/writes, hypothesized resources) is stored with its source and confidence, and must be verified by developer review, instrumentation, or experiments before it can confirm a graph edge.
7. **Honesty about novelty.** The field already has strong prior work (Section 17). Original contribution claims are allowed only where backed by literature review and experimental comparison.
8. **Testing is not a safety guarantee.** Never describe AckForge as providing exhaustive or universal safety guarantees. It reduces risk and produces evidence; it cannot prove absence of bugs.

**Guiding principle (quote of record):** *Better to report an unknown risk than falsely certify an unsafe interaction as safe.*

---

## 5. Tech Stack **[LOCKED]**

No substitutions, no "better alternatives" — changes require owner approval.

| Component | Technology | Purpose |
|---|---|---|
| Frontend | React + TypeScript | Dashboard (7 screens, Section 20) |
| Backend | Python + FastAPI | API and orchestration |
| Protocol | MCP Python SDK | MCP server connection and tool discovery |
| AI | Groq / OpenAI-compatible LLM | Tool understanding, contract inference, scenario generation |
| Database | PostgreSQL | Test metadata and simulation state |
| Testing | Pytest | Automated test execution |
| Property testing | Hypothesis | Input and sequence generation |
| Graph algorithms | NetworkX | Tool interaction analysis |
| Sandbox | Docker | Isolated execution environments |
| Background jobs | Redis + Celery | Long-running experiments — **explicitly deferred** until the basic testing engine works end-to-end |
| Visualization | React Flow + Recharts | Interaction graphs and report charts |

Defaults for unspecified choices (still subject to Rule 10 if contested): `uvicorn` as ASGI server, SQLAlchemy 2.x + Alembic for migrations and DB access, Pydantic v2 for all API contracts, Vite for the frontend build. Keep the stack boring and simple; complexity is added only when a phase gate demands it.

---

## 6. System Architecture

Layered data flow (top to bottom):

```
React + TypeScript Dashboard
  (Connect · Configure · Run · Visualize)
        │
FastAPI Backend
  (Authentication · Project management · Orchestration)
        │
┌───────┼────────────────────────────┐
MCP        LLM          Scenario
Connector  Analyzer     Generator
(tool      (contract    (test
discovery) inference)   generation)
        │
Execution Engine (controlled testing)
        │
Docker Sandbox + PostgreSQL
  (Isolated environments · Snapshots · Effect ledger · Fault injection)
        │
Verification Engine          Graph Engine
  (Invariants · State diff)   (Tool relationships)
        │
Evidence-Based Reliability Report
  (Conflicts · Reproduction steps · Recommendations · Retest results)
```

Product workflow (7 steps — engine requirements in Section 12):

1. **Connect MCP Server** — developer connects their MCP server; AckForge discovers tools and schemas over MCP.
2. **Tool Analysis** — collect names, schemas, descriptions; infer likely read/write effects into machine-readable contracts.
3. **Interaction Discovery** — identify tools sharing resources, order dependencies, unsafe-under-concurrency pairs, and safe-to-reorder pairs. Output = candidate risks, not confirmed bugs.
4. **Scenario Generation** — sequential, reversed, concurrent, repeated, partial-failure, multi-step and fault-injected schedules; hypothesis-based generation with fixed seeds and boundary values.
5. **Sandbox & Experiment Engine** — snapshot → reset → execute schedule → record fault schedule → log actual state changes → final verification.
6. **Verification Engine** — deterministic assertions and state verification against actual committed state; LLM never adjudicates.
7. **Interaction Graph & Report** — conflict evidence, severity, recommendations, with colour-coded edges and complete experiment evidence.

---

## 7. Repository Layout (target shape)

```
ackforge/
├── AGENTS.md                  # this file
├── README.md
├── docker-compose.yml         # postgres + backend + frontend
├── Makefile                   # required interface (Section 22)
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI app factory
│   │   ├── api/               # routers per resource (projects, mcp, scenarios, experiments, reports)
│   │   ├── core/              # config, auth, logging
│   │   ├── db/                # SQLAlchemy models, Alembic migrations
│   │   ├── engines/
│   │   │   ├── discovery/     # MCP connector
│   │   │   ├── analysis/      # contract inference (LLM behind interface)
│   │   │   ├── interaction/   # interaction graph builder (NetworkX)
│   │   │   ├── scenarios/     # scenario generator (Hypothesis-based)
│   │   │   ├── execution/     # sandbox orchestrator, scheduler, fault injector
│   │   │   ├── verification/  # invariant evaluator, state-diff, ledger reconciliation
│   │   │   └── reporting/     # evidence reports, counterexample reducer
│   │   └── llm/               # single LLM gateway; logs every prompt+response
│   └── tests/
├── sandbox/
│   ├── inventory-server/      # reference MCP server (correct implementation)
│   └── reference-buggy-server/# canary MCP server with seeded bugs (Section 13.3)
├── frontend/
│   └── src/                   # React + TS, screens per Section 20
├── poc/                       # PoC-1 harness (Section 16)
└── docs/
    ├── STATUS.md              # current phase, gate status, open blockers (updated every session)
    └── research/              # literature notes per paper
```

`docs/STATUS.md` must be updated by the agent at the end of every working session: current phase, what passed, what is blocked.
