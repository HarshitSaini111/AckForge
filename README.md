# AckForge ⚡

> Discover hidden interactions. Detect failures. Verify reliability.

**AckForge** is an advanced AI-powered testing and simulation platform designed to discover and evaluate unexpected interactions between tools exposed through **Model Context Protocol (MCP)**.

---

## 🚀 Features

- **7 Cybernetic Dark Screens**: High-velocity UI inspired by telemetry consoles (built with React, TypeScript, Tailwind, Framer Motion, React Flow, and Recharts).
- **Tool Interaction Discovery**: Analyzes read/write dependencies and builds interaction graphs using NetworkX.
- **Controlled Sandboxing**: Executes concurrent, sequential, reversed, and fault-injected schedules deterministically.
- **Authoritative Verification**: Database snapshots, checksummed effect ledger, and deterministic invariant checks.
- **Counterexample Minimization**: Reduces failing multi-step workflows down to minimal reproduction sequences.

---

## 🛠 Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS v3, Framer Motion, @xyflow/react, Recharts, Lucide React
- **Backend**: Python 3.12, FastAPI, SQLAlchemy 2.x (async), Alembic, Pydantic v2, NetworkX, Hypothesis
- **Database**: PostgreSQL 16 (Docker)
- **Protocol**: MCP (Model Context Protocol)

---

## ⚡ Quickstart

### 1. Start the stack
```bash
# Start Postgres & Backend & Frontend via Docker
docker compose up -d
```

### 2. Run Locally (Dev Mode)

**Backend:**
```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

Visit the dashboard at **`http://localhost:5173`**.
