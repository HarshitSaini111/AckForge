import { useState } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import {
  Zap, Shield, Database, GitMerge, ArrowRight, CheckCircle2,
  AlertTriangle, Server, Code2, Terminal, Layers, RefreshCw, 
  Flame, Check, Copy, ExternalLink, Cpu, GitBranch, Lock, ShieldCheck
} from 'lucide-react'

import RaceSimulatorWidget from '../components/landing/RaceSimulatorWidget'
import InteractiveLedgerSection from '../components/landing/InteractiveLedgerSection'
import DemoDock from '../components/common/DemoDock'

const FAILURE_PATTERNS = [
  {
    pattern: 'A ∥ B',
    name: 'Unsynchronized Race Condition',
    risk: 'Critical',
    chipClass: 'chip-block',
    example: 'reserve_stock(7) ∥ transfer_stock(5)',
    description: 'Two agent threads read stale stock simultaneously. Both commit, allocating 12 units against only 10 total stock in warehouse.',
  },
  {
    pattern: 'A → B vs B → A',
    name: 'Execution-Order Divergence',
    risk: 'High',
    chipClass: 'chip-human',
    example: 'cancel_reservation() → fulfil_order()',
    description: 'Reversing execution order leads to invalid states or silent aborts when dependencies are implicit.',
  },
  {
    pattern: 'A → A',
    name: 'Duplicate Side Effects',
    risk: 'Medium',
    chipClass: 'chip-cyan',
    example: 'fulfil_order(id, res) retry',
    description: 'When API response is lost, the agent retries, triggering double-decrement without idempotency protection.',
  },
  {
    pattern: 'A → Fail → B',
    name: 'Partial Execution Inconsistency',
    risk: 'Critical',
    chipClass: 'chip-block',
    example: 'reserve() succeeds → fulfil() fails',
    description: 'No saga or compensating transaction exists to release allocated stock, leaving inventory permanently locked.',
  },
  {
    pattern: 'A → B → C',
    name: 'Multi-Step Cumulative Drift',
    risk: 'Medium',
    chipClass: 'chip-human',
    example: 'build → staging → rollback',
    description: 'Subtle state mutations across multiple tools accumulate into an invariant violation unreachable via single calls.',
  },
  {
    pattern: 'Agent A + Agent B',
    name: 'Multi-Agent Resource Contention',
    risk: 'High',
    chipClass: 'chip-human',
    example: 'Two agents modifying same repo/DB',
    description: 'Uncoordinated autonomous agents overriding each other’s mutations without optimistic concurrency control.',
  },
]

const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'MCP Server Discovery',
    desc: 'Connects to any stdio or HTTP MCP server. Automatically discovers tool definitions, JSON schemas, and parameter constraints.',
    icon: Server,
  },
  {
    step: '02',
    title: 'Contract Inference',
    desc: 'Infers read/write side-effects and pre/postconditions. Every inference is strictly tagged source="llm" with confidence scores.',
    icon: Code2,
  },
  {
    step: '03',
    title: 'NetworkX Interaction Graph',
    desc: 'Analyzes resource overlap across all tool pairs to uncover write-write conflicts, read-write hazards, and order dependencies.',
    icon: GitBranch,
  },
  {
    step: '04',
    title: 'Scenario Generation',
    desc: 'Generates sequential, reverse, concurrent, and fault-injected schedules backed by deterministic seed control and Hypothesis.',
    icon: Layers,
  },
  {
    step: '05',
    title: 'Isolated Sandbox Execution',
    desc: 'Runs schedules inside isolated Docker sandboxes. Captures committed database changes in a cryptographic Effect Ledger.',
    icon: Database,
  },
  {
    step: '06',
    title: 'Authoritative Verification',
    desc: 'Independent business invariants verify actual committed database state. Reduces failing sequences to minimal counterexamples.',
    icon: Shield,
  },
]

export default function LandingPage() {
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null)
  const [selectedDomain, setSelectedDomain] = useState<'inventory' | 'devops'>('inventory')

  const copyToClipboard = (cmd: string) => {
    navigator.clipboard.writeText(cmd)
    setCopiedCmd(cmd)
    setTimeout(() => setCopiedCmd(null), 2000)
  }

  return (
    <div className="relative pt-6 pb-28 space-y-24">
      {/* Floating Demo Dock (Reference: Abhed) */}
      <DemoDock />

      {/* ======================================================== */}
      {/* 1. HERO SECTION                                          */}
      {/* ======================================================== */}
      <section className="relative text-center max-w-5xl mx-auto px-4 pt-10 pb-8">
        <div className="kicker">
          <span>Stateful MCP Interaction Testing</span>
        </div>

        {/* Main Headline */}
        <h1 className="page-title text-4xl sm:text-6xl lg:text-7xl mb-6">
          The Reliability Layer for <em>AI Agent Tools</em>
        </h1>

        {/* Subtitle */}
        <p className="page-sub mx-auto text-base sm:text-lg mb-8">
          Modern AI agents interact with external tools that mutate databases, inventory, and deployments.
          Although individual tools pass tests in isolation, their combined execution introduces{' '}
          <span className="text-text-primary font-semibold">race conditions, execution-order divergence, and duplicate side effects</span>.
          AckForge discovers, reproduces, and independently verifies these failures before production.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-16">
          <Link to="/dashboard">
            <button className="btn btn-solid text-sm px-6 h-11 font-bold">
              <Zap size={16} className="text-cyan-primary" />
              Launch Developer Console
            </button>
          </Link>
          <a href="#simulator">
            <button className="btn btn-ghost text-sm px-5 h-11">
              <Flame size={15} className="text-rose-signal" />
              Interactive Race Simulator
            </button>
          </a>
          <a href="#ledger-section">
            <button className="btn btn-ghost text-sm px-5 h-11">
              <Database size={15} className="text-violet-primary" />
              Inspect Effect Ledger
            </button>
          </a>
        </div>

        {/* Hero KPIs (High-Density Telemetry) */}
        <div className="kpis max-w-4xl mx-auto text-left mb-16">
          <div className="kpi">
            <div className="kpi-label">Tested Tools</div>
            <div className="kpi-value num">6 Tools</div>
            <div className="kpi-note">100% schema covered</div>
          </div>
          <div className="kpi">
            <div className="kpi-label">False-Safe Rate</div>
            <div className="kpi-value num text-emerald-signal">0.0%</div>
            <div className="kpi-note">UNKNOWN beats false-safe</div>
          </div>
          <div className="kpi">
            <div className="kpi-label">Reproducibility</div>
            <div className="kpi-value num text-cyan-primary">100%</div>
            <div className="kpi-note">Persisted seed token</div>
          </div>
          <div className="kpi">
            <div className="kpi-label">Verification</div>
            <div className="kpi-value num text-violet-primary">Postgres</div>
            <div className="kpi-note">Authoritative DB snapshots</div>
          </div>
        </div>

        {/* Hero Interactive Sandbox Simulator */}
        <div id="simulator" className="relative max-w-4xl mx-auto text-left">
          <RaceSimulatorWidget />
        </div>
      </section>

      {/* ======================================================== */}
      {/* 2. THE CRITICAL BLINDSPOT (Isolation vs Combined)        */}
      {/* ======================================================== */}
      <section className="max-w-6xl mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="kicker">
            <span>The Testing Blindspot</span>
          </div>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-text-primary mt-1">
            Why Individual Tool Testing Guarantees Nothing
          </h2>
          <p className="page-sub mx-auto text-sm sm:text-base">
            In standard CI/CD, every MCP tool passes unit tests. But when combined under concurrency or alternate orderings, silent state corruption occurs.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Card 1: reserve_stock in isolation */}
          <div className="panel relative">
            <div className="flex items-center justify-between mb-4">
              <span className="mono font-bold text-xs text-text-muted">ISOLATION TEST 1</span>
              <span className="chip chip-allow">PASS</span>
            </div>
            <h3 className="mono font-bold text-base text-text-primary mb-1">reserve_stock(7)</h3>
            <p className="text-xs text-text-muted mb-4">
              Initial stock: 10. Requested: 7. Operation decrements available to 3 and creates reservation.
            </p>
            <div className="p-3 rounded-lg bg-surface-2 border border-line mono text-xs text-emerald-signal">
              Final Available: 3 Units<br />
              Business Invariant: Valid
            </div>
          </div>

          {/* Card 2: transfer_stock in isolation */}
          <div className="panel relative">
            <div className="flex items-center justify-between mb-4">
              <span className="mono font-bold text-xs text-text-muted">ISOLATION TEST 2</span>
              <span className="chip chip-allow">PASS</span>
            </div>
            <h3 className="mono font-bold text-base text-text-primary mb-1">transfer_stock(5)</h3>
            <p className="text-xs text-text-muted mb-4">
              Initial stock: 10. Requested: 5. Operation decrements available to 5 and shifts warehouse balance.
            </p>
            <div className="p-3 rounded-lg bg-surface-2 border border-line mono text-xs text-emerald-signal">
              Final Available: 5 Units<br />
              Business Invariant: Valid
            </div>
          </div>

          {/* Card 3: Combined concurrent execution */}
          <div className="panel relative border-rose-signal/40 bg-rose-signal/[0.03]">
            <div className="flex items-center justify-between mb-4">
              <span className="mono font-bold text-xs text-rose-signal">ACKFORGE COMBINED</span>
              <span className="chip chip-block">VIOLATION</span>
            </div>
            <h3 className="mono font-bold text-base text-rose-signal mb-1">reserve(7) ∥ transfer(5)</h3>
            <p className="text-xs text-text-muted mb-4">
              Concurrent execution: both operations read stale available=10 and commit. Overcommits 12 units!
            </p>
            <div className="p-3 rounded-lg bg-black/60 border border-rose-signal/30 mono text-xs text-rose-signal font-bold">
              Final Available: -2 Units<br />
              Committed: 12 / 10 Total!
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 3. INTERACTIVE EFFECT LEDGER (Reference: Abhed)          */}
      {/* ======================================================== */}
      <section className="max-w-6xl mx-auto px-4">
        <InteractiveLedgerSection />
      </section>

      {/* ======================================================== */}
      {/* 4. INTERACTION RISK TAXONOMY (The 7 Failure Modes)       */}
      {/* ======================================================== */}
      <section className="max-w-6xl mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="kicker">
            <span>Failure Taxonomy</span>
          </div>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-text-primary mt-1">
            The 7 Tool Interaction Risk Patterns
          </h2>
          <p className="page-sub mx-auto text-sm sm:text-base">
            AckForge automatically explores execution schedules, concurrency races, and fault injections to detect these before deployment.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {FAILURE_PATTERNS.map((item) => (
            <div key={item.name} className="panel hover:border-line-strong transition-all">
              <div className="flex items-center justify-between mb-3">
                <span className="mono text-xs font-bold text-cyan-primary px-2 py-0.5 rounded bg-surface-2 border border-line">
                  {item.pattern}
                </span>
                <span className={`chip ${item.chipClass}`}>
                  {item.risk}
                </span>
              </div>
              <h3 className="font-display font-bold text-base text-text-primary mb-1">{item.name}</h3>
              <p className="mono text-xs text-amber-signal/90 mb-3">{item.example}</p>
              <p className="text-xs text-text-muted leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ======================================================== */}
      {/* 5. HOW IT WORKS (The 6 Autonomous Engine Pipeline)       */}
      {/* ======================================================== */}
      <section id="pipeline" className="max-w-6xl mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="kicker">
            <span>Autonomous Testing Engine</span>
          </div>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-text-primary mt-1">
            The 6-Step Interaction Testing Pipeline
          </h2>
          <p className="page-sub mx-auto text-sm sm:text-base">
            Controlled discovery, property testing, sandboxed execution, and authoritative state verification.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {PIPELINE_STEPS.map((s) => {
            const Icon = s.icon
            return (
              <div key={s.step} className="panel hover:border-line-strong transition-all">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-lg bg-surface-2 border border-line flex items-center justify-center text-cyan-primary">
                    <Icon size={18} />
                  </div>
                  <span className="mono text-xl font-bold text-muted-2">
                    {s.step}
                  </span>
                </div>
                <h3 className="font-display font-bold text-base text-text-primary mb-2">{s.title}</h3>
                <p className="text-xs text-text-muted leading-relaxed">{s.desc}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* ======================================================== */}
      {/* 6. COMPARISON: AUTHORITATIVE VS HALLUCINATED EVAL        */}
      {/* ======================================================== */}
      <section id="invariants-section" className="max-w-5xl mx-auto px-4">
        <div className="panel border border-line-strong">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <div className="kicker">
              <span>Non-Negotiable Integrity</span>
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-text-primary mt-1">
              Why We Never Trust LLM-as-a-Judge for Pass/Fail
            </h2>
            <p className="page-sub mx-auto text-xs sm:text-sm">
              Principle 1 of AckForge: Pass/fail is decided strictly by deterministic assertions evaluated against actual committed state.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Old Way */}
            <div className="rounded-xl p-5 bg-surface-2 border border-rose-signal/20 space-y-3">
              <div className="flex items-center gap-2 text-rose-signal mono text-xs font-bold">
                <AlertTriangle size={15} />
                <span>TRADITIONAL LLM EVALUATION</span>
              </div>
              <ul className="space-y-2 text-xs text-text-muted mono">
                <li className="flex items-start gap-2">
                  <span className="text-rose-signal font-bold">✗</span>
                  <span>Evaluates tool response text narration instead of committed database rows.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-signal font-bold">✗</span>
                  <span>Blind to silent database state corruption if tool returned HTTP 200.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-signal font-bold">✗</span>
                  <span><strong>High False-Safe Rate:</strong> Silently certifies unsafe workflows as safe.</span>
                </li>
              </ul>
            </div>

            {/* AckForge Way */}
            <div className="rounded-xl p-5 bg-surface-2 border border-emerald-signal/30 space-y-3">
              <div className="flex items-center gap-2 text-emerald-signal mono text-xs font-bold">
                <CheckCircle2 size={15} />
                <span>ACKFORGE AUTHORITATIVE VERIFICATION</span>
              </div>
              <ul className="space-y-2 text-xs text-text-muted mono">
                <li className="flex items-start gap-2">
                  <span className="text-emerald-signal font-bold">✓</span>
                  <span>Evaluates deterministic mathematical invariants against committed state.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-signal font-bold">✓</span>
                  <span>Independent PostgreSQL audit triggers capture actual mutation ledger.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-signal font-bold">✓</span>
                  <span><strong>Target 0% False-Safe:</strong> Reports UNKNOWN rather than certifying unsafe interactions.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 7. REFERENCE DOMAINS SHOWCASE (Inventory & DevOps)       */}
      {/* ======================================================== */}
      <section className="max-w-6xl mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-8">
          <div className="kicker">
            <span>Multi-Domain Evaluation</span>
          </div>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-text-primary mt-1">
            Pluggable Across Any Stateful System
          </h2>

          <div className="flex justify-center gap-2 mt-6">
            <button
              onClick={() => setSelectedDomain('inventory')}
              className={`pill ${selectedDomain === 'inventory' ? 'active' : ''}`}
            >
              Domain 1: Inventory Management
            </button>
            <button
              onClick={() => setSelectedDomain('devops')}
              className={`pill ${selectedDomain === 'devops' ? 'active' : ''}`}
            >
              Domain 2: DevOps Automation
            </button>
          </div>
        </div>

        <div className="panel">
          {selectedDomain === 'inventory' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-line">
                <div>
                  <h3 className="font-display font-bold text-base text-text-primary">Inventory Simulator (6 Tools)</h3>
                  <p className="text-xs text-text-muted">Probes stock balances, reservations, and warehouse transfers</p>
                </div>
                <span className="chip chip-cyan">3 Invariants Verified</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                {['check_inventory', 'reserve_stock', 'transfer_stock', 'cancel_reservation', 'fulfil_order', 'get_order_status'].map((t) => (
                  <div key={t} className="p-2.5 rounded-lg bg-surface-2 border border-line mono text-xs text-text-secondary text-center">
                    {t}()
                  </div>
                ))}
              </div>
              <div className="p-3 rounded-lg bg-surface-2 border border-line mono text-xs text-text-secondary">
                <span className="text-cyan-primary font-bold">Invariants:</span> available &gt;= 0 &nbsp;•&nbsp; reserved &lt;= total &nbsp;•&nbsp; transferred + reserved &lt;= total_initial
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-line">
                <div>
                  <h3 className="font-display font-bold text-base text-text-primary">DevOps CI/CD Automation (6 Tools)</h3>
                  <p className="text-xs text-text-muted">Probes release versions, commit hashes, test status, approvals, and rollback races</p>
                </div>
                <span className="chip chip-human">4 Invariants Verified</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                {['create_build', 'run_tests', 'deploy_staging', 'promote_to_prod', 'rollback_release', 'get_deploy_status'].map((t) => (
                  <div key={t} className="p-2.5 rounded-lg bg-surface-2 border border-line mono text-xs text-text-secondary text-center">
                    {t}()
                  </div>
                ))}
              </div>
              <div className="p-3 rounded-lg bg-surface-2 border border-line mono text-xs text-text-secondary">
                <span className="text-violet-primary font-bold">Invariants:</span> production.has_passed_tests == true &nbsp;•&nbsp; approval_status == "approved" &nbsp;•&nbsp; active_deployments &lt;= 1
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ======================================================== */}
      {/* 8. QUICKSTART TERMINAL                                   */}
      {/* ======================================================== */}
      <section className="max-w-4xl mx-auto px-4">
        <div className="panel p-0 overflow-hidden border border-line">
          <div className="px-5 py-3 border-b border-line bg-surface-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-line-strong" />
              <div className="w-2.5 h-2.5 rounded-full bg-line-strong" />
              <div className="w-2.5 h-2.5 rounded-full bg-line-strong" />
              <span className="mono text-xs text-text-muted ml-2">Quickstart Terminal</span>
            </div>
            <button
              onClick={() => copyToClipboard('make setup && docker compose up -d')}
              className="btn btn-ghost btn-sm text-xs"
            >
              {copiedCmd ? <><Check size={12} /> Copied!</> : <><Copy size={12} /> Copy All</>}
            </button>
          </div>

          <div className="p-5 mono text-xs text-text-secondary space-y-3 bg-surface">
            <div className="text-muted-2"># 1. Setup containers, migrations, and demo dataset</div>
            <div className="flex items-center justify-between group">
              <span className="text-ink">make setup</span>
              <button onClick={() => copyToClipboard('make setup')} className="opacity-0 group-hover:opacity-100 transition-opacity">
                <Copy size={12} className="text-muted hover:text-ink" />
              </button>
            </div>

            <div className="text-muted-2 pt-1"># 2. Run the deterministic PoC-1 test harness</div>
            <div className="flex items-center justify-between group">
              <span className="text-ink">python3 poc/harness.py --scenario all</span>
              <button onClick={() => copyToClipboard('python3 poc/harness.py --scenario all')} className="opacity-0 group-hover:opacity-100 transition-opacity">
                <Copy size={12} className="text-muted hover:text-ink" />
              </button>
            </div>

            <div className="text-muted-2 pt-1"># 3. Start the UI console & API</div>
            <div className="flex items-center justify-between group">
              <span className="text-cyan-primary">docker compose up -d</span>
              <button onClick={() => copyToClipboard('docker compose up -d')} className="opacity-0 group-hover:opacity-100 transition-opacity">
                <Copy size={12} className="text-muted hover:text-ink" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 9. FINAL CALL TO ACTION                                  */}
      {/* ======================================================== */}
      <section className="text-center max-w-4xl mx-auto px-4 py-6">
        <div className="panel p-8 sm:p-12 border border-line-strong text-center space-y-4">
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-text-primary">
            Ready to Verify Your MCP Agent Tools?
          </h2>
          <p className="page-sub mx-auto text-sm">
            Connect any MCP server in seconds. Automatically detect race conditions, execution-order hazards, and generate minimal reproducible counterexamples.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
            <Link to="/dashboard">
              <button className="btn btn-solid h-11 px-6 font-bold">
                <Zap size={16} className="text-cyan-primary" />
                Open Developer Console
              </button>
            </Link>
            <Link to="/connect">
              <button className="btn btn-ghost h-11 px-5">
                <Server size={15} />
                Connect MCP Server
              </button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="pt-8 border-t border-line text-center text-xs mono text-muted-2 space-y-2">
        <div>
          AckForge — Stateful MCP Workflow Reliability & Interaction Testing Platform
        </div>
        <div>
          Obsidian High-Precision UI • Deterministic Seed Control • Authoritative State Verification
        </div>
      </footer>
    </div>
  )
}
