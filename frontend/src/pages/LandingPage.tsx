import { useState } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import {
  Zap, Shield, Database, GitMerge, ArrowRight, CheckCircle2,
  AlertTriangle, Server, Code2, Terminal, Layers, RefreshCw, 
  Flame, Check, Copy, ExternalLink, Cpu, GitBranch
} from 'lucide-react'
import RaceSimulatorWidget from '../components/landing/RaceSimulatorWidget'

const FAILURE_PATTERNS = [
  {
    pattern: 'A ∥ B (Concurrent)',
    name: 'Unsynchronized Race Condition',
    risk: 'Critical',
    riskColor: 'text-rose-signal',
    borderColor: 'border-rose-signal/30',
    bgColor: 'bg-rose-signal/10',
    example: 'reserve_stock(7) ∥ transfer_stock(5)',
    description: 'Two agent threads read stale stock simultaneously. Both commit, allocating 12 units against only 10 total stock.',
  },
  {
    pattern: 'A → B vs B → A',
    name: 'Execution-Order Divergence',
    risk: 'High',
    riskColor: 'text-amber-signal',
    borderColor: 'border-amber-signal/30',
    bgColor: 'bg-amber-signal/10',
    example: 'cancel_reservation() → fulfil_order()',
    description: 'Reversing execution order leads to invalid states or silent aborts when dependencies are implicit.',
  },
  {
    pattern: 'A → A (Repeated)',
    name: 'Duplicate Side Effects',
    risk: 'Medium',
    riskColor: 'text-cyan-primary',
    borderColor: 'border-cyan-primary/30',
    bgColor: 'bg-cyan-primary/10',
    example: 'fulfil_order(id, res) retry',
    description: 'When API response is lost, the agent blindly retries, triggering double-decrement without idempotency protection.',
  },
  {
    pattern: 'A → Fail → B',
    name: 'Partial Execution Inconsistency',
    risk: 'Critical',
    riskColor: 'text-rose-signal',
    borderColor: 'border-rose-signal/30',
    bgColor: 'bg-rose-signal/10',
    example: 'reserve() succeeds → payment fails',
    description: 'No saga or compensating transaction exists to release allocated stock, leaving inventory permanently locked.',
  },
  {
    pattern: 'A → B → C',
    name: 'Multi-Step Cumulative Drift',
    risk: 'Medium',
    riskColor: 'text-violet-primary',
    borderColor: 'border-violet-primary/30',
    bgColor: 'bg-violet-primary/10',
    example: 'build → staging → rollback',
    description: 'Subtle state mutations across multiple tools accumulate into an invariant violation unreachable via single calls.',
  },
  {
    pattern: 'Agent A + Agent B',
    name: 'Multi-Agent Resource Contention',
    risk: 'High',
    riskColor: 'text-amber-signal',
    borderColor: 'border-amber-signal/30',
    bgColor: 'bg-amber-signal/10',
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
    <div className="relative pt-6 pb-20 space-y-24">
      {/* ======================================================== */}
      {/* 1. HERO SECTION                                          */}
      {/* ======================================================== */}
      <section className="relative text-center max-w-5xl mx-auto px-4 pt-8 pb-12">
        {/* Release Pill Badge */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full glass-pill border border-cyan-primary/30 text-cyan-primary mb-6 shadow-[0_0_20px_rgba(0,240,255,0.2)]"
        >
          <span className="w-2 h-2 rounded-full dot-cyan animate-pulse-glow" />
          <span className="font-mono text-xs font-semibold tracking-wide">
            AckForge 1.0 • Stateful MCP Workflow Reliability Platform
          </span>
          <ArrowRight size={12} className="text-cyan-primary/80" />
        </motion.div>

        {/* Main Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="font-display font-bold text-4xl sm:text-6xl lg:text-7xl tracking-tight leading-[1.08] mb-6"
        >
          Discover Hidden Interactions.{' '}
          <br className="hidden sm:inline" />
          <span className="shimmer-text">Detect Failures.</span>{' '}
          Verify Reliability.
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-text-secondary text-base sm:text-lg lg:text-xl max-w-3xl mx-auto leading-relaxed mb-8"
        >
          Modern AI agents interact with multiple external tools exposed through Model Context Protocol (MCP).
          While individual tools pass tests in isolation, their combined execution introduces{' '}
          <strong className="text-text-primary">race conditions, execution-order dependencies, and duplicate side effects</strong>.
          AckForge discovers, reproduces, and independently verifies these failures before production.
        </motion.p>

        {/* CTA Button Cluster */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex flex-wrap items-center justify-center gap-4 mb-16"
        >
          <Link to="/dashboard">
            <button className="btn-primary text-base px-7 py-3.5">
              <Zap size={18} />
              Launch Developer Console
            </button>
          </Link>
          <a href="#simulator">
            <button className="btn-secondary text-base px-6 py-3.5">
              <Flame size={16} className="text-rose-signal" />
              Watch Collision Simulator
            </button>
          </a>
          <a href="#pipeline">
            <button className="btn-ghost text-sm text-text-secondary hover:text-white px-4 py-3">
              How It Works →
            </button>
          </a>
        </motion.div>

        {/* Hero Interactive Sandbox Simulator */}
        <motion.div
          id="simulator"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.4 }}
          className="relative max-w-4xl mx-auto text-left"
        >
          <RaceSimulatorWidget />
        </motion.div>
      </section>

      {/* ======================================================== */}
      {/* 2. THE CRITICAL BLINDSPOT (Unit Tests vs Combined)       */}
      {/* ======================================================== */}
      <section className="max-w-6xl mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="font-mono text-xs uppercase tracking-widest text-cyan-primary font-bold">The Testing Blindspot</span>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-text-primary mt-2">
            Why Individual Tool Testing Guarantees Nothing
          </h2>
          <p className="text-text-secondary text-sm sm:text-base mt-3">
            In standard CI/CD, every MCP tool passes unit tests. But when an AI agent combines them, disaster strikes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: reserve_stock in isolation */}
          <div className="glass-card p-6 border-emerald-signal/20 relative">
            <div className="flex items-center justify-between mb-4">
              <span className="font-mono text-xs font-bold text-emerald-signal">TEST 1 (ISOLATION)</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-signal/10 border border-emerald-signal/30 text-emerald-signal font-bold">
                PASSED ✓
              </span>
            </div>
            <h3 className="font-mono font-bold text-base text-text-primary mb-2">reserve_stock(7)</h3>
            <p className="text-xs text-text-muted mb-4">
              Initial stock: 10. Requested: 7. Operation decrements available to 3 and creates reservation.
            </p>
            <div className="p-3 rounded-lg bg-surface-low border border-white/5 font-mono text-xs text-emerald-signal">
              Final Available: 3 Units<br />
              Business Invariant: Valid
            </div>
          </div>

          {/* Card 2: transfer_stock in isolation */}
          <div className="glass-card p-6 border-emerald-signal/20 relative">
            <div className="flex items-center justify-between mb-4">
              <span className="font-mono text-xs font-bold text-emerald-signal">TEST 2 (ISOLATION)</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-signal/10 border border-emerald-signal/30 text-emerald-signal font-bold">
                PASSED ✓
              </span>
            </div>
            <h3 className="font-mono font-bold text-base text-text-primary mb-2">transfer_stock(5)</h3>
            <p className="text-xs text-text-muted mb-4">
              Initial stock: 10. Requested: 5. Operation decrements available to 5 and shifts warehouse balance.
            </p>
            <div className="p-3 rounded-lg bg-surface-low border border-white/5 font-mono text-xs text-emerald-signal">
              Final Available: 5 Units<br />
              Business Invariant: Valid
            </div>
          </div>

          {/* Card 3: Combined concurrent execution */}
          <div className="glass-card p-6 border-rose-signal/40 relative bg-rose-signal/[0.04] shadow-[0_0_30px_rgba(239,68,68,0.15)]">
            <div className="flex items-center justify-between mb-4">
              <span className="font-mono text-xs font-bold text-rose-signal">ACKFORGE COMBINED</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-rose-signal/10 border border-rose-signal/40 text-rose-signal font-bold">
                VIOLATION ✗
              </span>
            </div>
            <h3 className="font-mono font-bold text-base text-rose-signal mb-2">reserve(7) ∥ transfer(5)</h3>
            <p className="text-xs text-text-muted mb-4">
              Concurrent execution: both operations read stale available=10 and commit. Overcommits 12 units!
            </p>
            <div className="p-3 rounded-lg bg-black/60 border border-rose-signal/30 font-mono text-xs text-rose-signal font-bold">
              Final Available: -2 Units<br />
              Committed: 12 / 10 Total!
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 3. INTERACTION RISK TAXONOMY (The 7 Failure Modes)       */}
      {/* ======================================================== */}
      <section className="max-w-6xl mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="font-mono text-xs uppercase tracking-widest text-violet-primary font-bold">Failure Taxonomy</span>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-text-primary mt-2">
            The 7 Tool Interaction Risk Patterns
          </h2>
          <p className="text-text-secondary text-sm sm:text-base mt-3">
            AckForge automatically enumerates execution orders, concurrent pairs, and fault schedules to identify these patterns before agents touch real systems.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FAILURE_PATTERNS.map((item) => (
            <div
              key={item.name}
              className={`glass-card p-6 border transition-all duration-300 hover:scale-[1.02] ${item.borderColor}`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-xs font-bold text-cyan-primary px-2 py-0.5 rounded bg-white/5 border border-white/10">
                  {item.pattern}
                </span>
                <span className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded ${item.bgColor} ${item.riskColor}`}>
                  {item.risk} Risk
                </span>
              </div>
              <h3 className="font-display font-bold text-base text-text-primary mb-1">{item.name}</h3>
              <p className="font-mono text-xs text-amber-signal/90 mb-3">{item.example}</p>
              <p className="text-xs text-text-muted leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ======================================================== */}
      {/* 4. HOW IT WORKS (The 6 Autonomous Engine Pipeline)       */}
      {/* ======================================================== */}
      <section id="pipeline" className="max-w-6xl mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <span className="font-mono text-xs uppercase tracking-widest text-cyan-primary font-bold">Autonomous Architecture</span>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-text-primary mt-2">
            The 6-Step Interaction Testing Pipeline
          </h2>
          <p className="text-text-secondary text-sm sm:text-base mt-3">
            End-to-end controlled discovery, property testing, sandboxed execution, and authoritative state verification.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {PIPELINE_STEPS.map((s) => {
            const Icon = s.icon
            return (
              <div key={s.step} className="glass-card glass-card-hover p-6 relative overflow-hidden group">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-cyan-primary/10 border border-cyan-primary/30 flex items-center justify-center text-cyan-primary group-hover:scale-110 transition-transform">
                    <Icon size={20} />
                  </div>
                  <span className="font-mono text-2xl font-bold text-white/10 group-hover:text-cyan-primary/40 transition-colors">
                    {s.step}
                  </span>
                </div>
                <h3 className="font-display font-bold text-lg text-text-primary mb-2">{s.title}</h3>
                <p className="text-xs text-text-muted leading-relaxed">{s.desc}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* ======================================================== */}
      {/* 5. COMPARISON: AUTHORITATIVE VS HALLUCINATED EVAL        */}
      {/* ======================================================== */}
      <section className="max-w-5xl mx-auto px-4">
        <div className="glass-card p-8 md:p-10 border border-border-subtle relative overflow-hidden">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <span className="font-mono text-xs uppercase tracking-widest text-emerald-signal font-bold">Non-Negotiable Integrity</span>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-text-primary mt-2">
              Why We Never Trust LLM-as-a-Judge for Pass/Fail
            </h2>
            <p className="text-text-muted text-xs sm:text-sm mt-2">
              Principle 1 of AckForge: Pass/fail is decided strictly by deterministic assertions evaluated against actual committed state.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* The Old Way */}
            <div className="rounded-xl p-5 bg-rose-signal/[0.04] border border-rose-signal/20 space-y-3">
              <div className="flex items-center gap-2 text-rose-signal font-mono text-xs font-bold">
                <AlertTriangle size={15} />
                <span>TRADITIONAL LLM EVALUATIONS</span>
              </div>
              <ul className="space-y-2 text-xs text-text-muted font-mono">
                <li className="flex items-start gap-2">
                  <span className="text-rose-signal font-bold">✗</span>
                  <span>Evaluates conversational tool narration instead of database rows.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-signal font-bold">✗</span>
                  <span>Blind to silent database state corruption if tool returned HTTP 200.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-signal font-bold">✗</span>
                  <span><strong>High False-Safe Rate:</strong> Declares dangerous workflows safe.</span>
                </li>
              </ul>
            </div>

            {/* The AckForge Way */}
            <div className="rounded-xl p-5 bg-emerald-signal/[0.04] border border-emerald-signal/30 space-y-3">
              <div className="flex items-center gap-2 text-emerald-signal font-mono text-xs font-bold">
                <CheckCircle2 size={15} />
                <span>ACKFORGE AUTHORITATIVE VERIFICATION</span>
              </div>
              <ul className="space-y-2 text-xs text-text-muted font-mono">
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
      {/* 6. REFERENCE DOMAINS SHOWCASE (Inventory & DevOps)       */}
      {/* ======================================================== */}
      <section className="max-w-6xl mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <span className="font-mono text-xs uppercase tracking-widest text-cyan-primary font-bold">Multi-Domain Evaluation</span>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-text-primary mt-2">
            Pluggable Across Any Stateful System
          </h2>
          <p className="text-text-secondary text-sm mt-2">
            Explore how AckForge models state dependencies across different application types.
          </p>

          <div className="flex justify-center gap-3 mt-6">
            <button
              onClick={() => setSelectedDomain('inventory')}
              className={`px-4 py-2 rounded-lg font-mono text-xs font-semibold transition-all ${
                selectedDomain === 'inventory'
                  ? 'bg-cyan-primary/20 border border-cyan-primary text-cyan-primary shadow-[0_0_15px_rgba(0,240,255,0.25)]'
                  : 'bg-surface-mid border border-white/10 text-text-muted hover:text-white'
              }`}
            >
              Domain 1: Inventory Management
            </button>
            <button
              onClick={() => setSelectedDomain('devops')}
              className={`px-4 py-2 rounded-lg font-mono text-xs font-semibold transition-all ${
                selectedDomain === 'devops'
                  ? 'bg-cyan-primary/20 border border-cyan-primary text-cyan-primary shadow-[0_0_15px_rgba(0,240,255,0.25)]'
                  : 'bg-surface-mid border border-white/10 text-text-muted hover:text-white'
              }`}
            >
              Domain 2: DevOps CI/CD Automation
            </button>
          </div>
        </div>

        <div className="glass-card p-6 md:p-8">
          {selectedDomain === 'inventory' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/5">
                <div>
                  <h3 className="font-display font-bold text-lg text-text-primary">Inventory Simulator Tools (6 Tools)</h3>
                  <p className="text-xs text-text-muted">Probes numerical balances, reservations, and warehouse transfers</p>
                </div>
                <span className="font-mono text-xs px-2.5 py-1 rounded bg-cyan-primary/10 text-cyan-primary border border-cyan-primary/30">
                  3 Invariants Verified
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {['check_inventory', 'reserve_stock', 'transfer_stock', 'cancel_reservation', 'fulfil_order', 'get_order_status'].map((t) => (
                  <div key={t} className="p-3 rounded-lg bg-surface-low border border-white/5 font-mono text-xs text-text-secondary text-center">
                    {t}()
                  </div>
                ))}
              </div>
              <div className="p-4 rounded-lg bg-black/40 border border-white/10 font-mono text-xs text-text-secondary">
                <span className="text-cyan-primary font-bold">Business Invariants:</span> available_stock &gt;= 0 &nbsp;•&nbsp; reserved_stock &lt;= total_stock &nbsp;•&nbsp; transferred + reserved &lt;= initial_stock
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/5">
                <div>
                  <h3 className="font-display font-bold text-lg text-text-primary">DevOps Automation Tools (6 Tools)</h3>
                  <p className="text-xs text-text-muted">Probes release versions, commit hashes, test status, approvals, and rollback races</p>
                </div>
                <span className="font-mono text-xs px-2.5 py-1 rounded bg-violet-primary/10 text-violet-primary border border-violet-primary/30">
                  4 Invariants Verified
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {['create_build', 'run_tests', 'deploy_staging', 'promote_to_prod', 'rollback_release', 'get_deploy_status'].map((t) => (
                  <div key={t} className="p-3 rounded-lg bg-surface-low border border-white/5 font-mono text-xs text-text-secondary text-center">
                    {t}()
                  </div>
                ))}
              </div>
              <div className="p-4 rounded-lg bg-black/40 border border-white/10 font-mono text-xs text-text-secondary">
                <span className="text-violet-primary font-bold">DevOps Invariants:</span> production.has_passed_tests == true &nbsp;•&nbsp; approval_status == "approved" &nbsp;•&nbsp; active_deployments &lt;= 1
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ======================================================== */}
      {/* 7. QUICKSTART CLI TERMINAL                               */}
      {/* ======================================================== */}
      <section className="max-w-4xl mx-auto px-4">
        <div className="glass-card overflow-hidden border border-border-subtle">
          <div className="px-5 py-3 border-b border-white/5 bg-black/40 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-rose-signal/80" />
              <div className="w-3 h-3 rounded-full bg-amber-signal/80" />
              <div className="w-3 h-3 rounded-full bg-emerald-signal/80" />
              <span className="font-mono text-xs text-text-muted ml-2">Terminal Quickstart</span>
            </div>
            <button
              onClick={() => copyToClipboard('make setup && docker compose up -d')}
              className="btn-ghost py-1 px-2.5 text-xs text-cyan-primary"
            >
              {copiedCmd ? <><Check size={12} /> Copied!</> : <><Copy size={12} /> Copy All</>}
            </button>
          </div>

          <div className="p-5 font-mono text-xs text-text-secondary space-y-3 bg-black/70">
            <div className="text-text-muted"># 1. Setup containers, migrations, and demo dataset</div>
            <div className="flex items-center justify-between group">
              <span className="text-cyan-primary">make setup</span>
              <button onClick={() => copyToClipboard('make setup')} className="opacity-0 group-hover:opacity-100 transition-opacity">
                <Copy size={12} className="text-text-muted hover:text-white" />
              </button>
            </div>

            <div className="text-text-muted pt-2"># 2. Run the deterministic PoC-1 test harness</div>
            <div className="flex items-center justify-between group">
              <span className="text-cyan-primary">python3 poc/harness.py --scenario all</span>
              <button onClick={() => copyToClipboard('python3 poc/harness.py --scenario all')} className="opacity-0 group-hover:opacity-100 transition-opacity">
                <Copy size={12} className="text-text-muted hover:text-white" />
              </button>
            </div>

            <div className="text-text-muted pt-2"># 3. Start the UI console & API</div>
            <div className="flex items-center justify-between group">
              <span className="text-emerald-signal">docker compose up -d</span>
              <button onClick={() => copyToClipboard('docker compose up -d')} className="opacity-0 group-hover:opacity-100 transition-opacity">
                <Copy size={12} className="text-text-muted hover:text-white" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 8. FINAL CALL TO ACTION                                  */}
      {/* ======================================================== */}
      <section className="text-center max-w-4xl mx-auto px-4 py-8">
        <div className="p-8 sm:p-12 rounded-2xl border border-cyan-primary/30 bg-gradient-to-b from-cyan-primary/[0.06] to-transparent relative overflow-hidden">
          <div className="absolute inset-0 cyber-grid opacity-30 pointer-events-none" />
          <h2 className="font-display font-bold text-3xl sm:text-5xl text-text-primary mb-4 relative z-10">
            Ready to Verify Your MCP Agent Tools?
          </h2>
          <p className="text-text-secondary text-sm sm:text-base max-w-xl mx-auto mb-8 relative z-10">
            Connect your MCP server in under 30 seconds. Automatically generate conflict interaction graphs and minimal counterexamples.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 relative z-10">
            <Link to="/dashboard">
              <button className="btn-primary text-base px-8 py-3.5">
                <Zap size={18} />
                Open Developer Console
              </button>
            </Link>
            <Link to="/connect">
              <button className="btn-secondary text-base px-6 py-3.5">
                <Server size={16} />
                Connect MCP Server
              </button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="pt-12 border-t border-white/5 text-center text-xs font-mono text-text-muted space-y-2">
        <div>
          AckForge — Stateful MCP Workflow Reliability & Interaction Testing Platform
        </div>
        <div className="text-[11px] text-text-muted/70">
          Built strictly according to AGENTS.md v1.0 Blueprint • Seed-controlled Determinism • Authoritative State Verification
        </div>
      </footer>
    </div>
  )
}
