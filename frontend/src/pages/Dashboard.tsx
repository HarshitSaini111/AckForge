import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Server, FlaskConical, AlertTriangle, Clock, Eye, 
  RotateCcw, Diff, ArrowRight, ShieldCheck, Zap, 
  CheckCircle2, XCircle, Database, Layers, ExternalLink 
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useToast } from '../context/ToastContext'

interface ExperimentItem {
  id: string
  name: string
  type: string
  seed: number
  status: 'verified_safe' | 'invariant_violation' | 'unknown' | 'ambiguous_outcome'
  runtime: string
  outcome: 'green' | 'red' | 'grey' | 'amber'
  details: string
}

const INITIAL_EXPERIMENTS: ExperimentItem[] = [
  { id: 'EXP-001', name: 'Reserve→Transfer Sequential', type: 'sequential', seed: 42, status: 'verified_safe', runtime: '1.2s', outcome: 'green', details: 'All 3 business invariants verified against PostgreSQL snapshot.' },
  { id: 'EXP-002', name: 'Concurrent Race Condition', type: 'concurrent', seed: 42, status: 'invariant_violation', runtime: '2.4s', outcome: 'red', details: 'Violation: reserve(7) || transfer(5) committed 12 units against 10 total stock.' },
  { id: 'EXP-003', name: 'Reverse Order Divergence', type: 'reverse', seed: 42, status: 'unknown', runtime: '0.9s', outcome: 'grey', details: 'Evidence insufficient to verify final warehouse state; marked UNKNOWN.' },
  { id: 'EXP-004', name: 'Repeated Reserve Retry', type: 'repeated', seed: 99, status: 'ambiguous_outcome', runtime: '1.8s', outcome: 'amber', details: 'Missing idempotency key: duplicate reserve created without validation.' },
]

const STATUS_CHIPS: Record<string, { label: string; chipClass: string; dotColor: string }> = {
  verified_safe: { label: 'VERIFIED SAFE', chipClass: 'chip-allow', dotColor: '#5cc98b' },
  invariant_violation: { label: 'VIOLATION', chipClass: 'chip-block', dotColor: '#ff6b6b' },
  unknown: { label: 'UNKNOWN', chipClass: 'chip-grey', dotColor: '#a1a1a1' },
  ambiguous_outcome: { label: 'AMBIGUOUS', chipClass: 'chip-human', dotColor: '#e5a84b' },
}

export default function Dashboard() {
  const { toast } = useToast()
  const navigate = useNavigate()
  const [experiments, setExperiments] = useState<ExperimentItem[]>(INITIAL_EXPERIMENTS)
  const [runningId, setRunningId] = useState<string | null>(null)
  const [activeModalExp, setActiveModalExp] = useState<ExperimentItem | null>(null)

  const handleReRun = (exp: ExperimentItem) => {
    setRunningId(exp.id)
    toast(`Restarting ${exp.id}...`, 'info', `Executing schedule with seed=${exp.seed} in Docker sandbox`)

    setTimeout(() => {
      setRunningId(null)
      if (exp.status === 'invariant_violation') {
        toast(`Completed ${exp.id}: Invariant Violation Detected`, 'error', 'Committed stock 12 units > 10 initial stock')
      } else {
        toast(`Completed ${exp.id}: Status Verified`, 'success', 'All invariants checked against PostgreSQL audit ledger')
      }
    }, 1400)
  }

  return (
    <div className="space-y-8">
      {/* Page Header (Kavach OS style) */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-line">
        <div>
          <div className="kicker">
            <span>Stateful MCP Reliability</span>
          </div>
          <h1 className="page-title">
            Workflow <em>Control Center</em>
          </h1>
          <p className="page-sub text-xs sm:text-sm">
            Continuous discovery, interaction graph analysis, and authoritative state verification for Model Context Protocol agents.
          </p>
        </div>

        {/* Quick Actions Header */}
        <div className="flex items-center gap-2.5">
          <Link to="/connect">
            <button className="btn btn-ghost text-xs">
              <Server size={14} />
              <span>Connect MCP Server</span>
            </button>
          </Link>
          <Link to="/scenarios">
            <button className="btn btn-solid text-xs">
              <FlaskConical size={14} className="text-[#00f0ff]" />
              <span>Run Scenario</span>
            </button>
          </Link>
        </div>
      </div>

      {/* KPI Row (Interactive: Click to jump to relevant view) */}
      <div className="kpis">
        <div 
          onClick={() => navigate('/connect')}
          className="kpi cursor-pointer group hover:border-line-strong transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="kpi-label">Connected MCP Servers</span>
            <Server size={15} className="text-muted group-hover:text-ink transition-colors" />
          </div>
          <div className="kpi-value">3 Servers</div>
          <div className="kpi-note flex items-center gap-1.5 text-[#5cc98b]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#5cc98b] inline-block" />
            <span>Inventory, DevOps, Support</span>
          </div>
        </div>

        <div 
          onClick={() => navigate('/experiments')}
          className="kpi cursor-pointer group hover:border-line-strong transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="kpi-label">Experiments Executed</span>
            <FlaskConical size={15} className="text-muted group-hover:text-ink transition-colors" />
          </div>
          <div className="kpi-value">247 Runs</div>
          <div className="kpi-note text-muted">
            100% deterministic seed control
          </div>
        </div>

        <div 
          onClick={() => navigate('/graph')}
          className="kpi cursor-pointer group hover:border-line-strong transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="kpi-label">Hazards &amp; Conflicts</span>
            <AlertTriangle size={15} className="text-[#ff6b6b]" />
          </div>
          <div className="kpi-value text-[#ff6b6b]">2 Critical</div>
          <div className="kpi-note text-muted">
            Write-Write race on available_stock
          </div>
        </div>

        <div 
          onClick={() => navigate('/reports')}
          className="kpi cursor-pointer group hover:border-line-strong transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="kpi-label">False-Safe Rate</span>
            <ShieldCheck size={15} className="text-[#5cc98b]" />
          </div>
          <div className="kpi-value text-[#5cc98b]">0.0%</div>
          <div className="kpi-note text-muted">
            Authoritative Postgres verification
          </div>
        </div>
      </div>

      {/* Main Grid: Experiments Table + Lateral Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Experiments (8 cols) */}
        <div className="lg:col-span-8 panel p-0 overflow-hidden">
          <div className="px-5 py-4 border-b border-line flex items-center justify-between bg-surface-2/60">
            <div className="flex items-center gap-3">
              <span className="mono text-xs font-bold text-ink uppercase tracking-wider">
                Recent Verification Runs
              </span>
              <span className="mono text-[10px] px-2 py-0.5 rounded bg-surface border border-line text-muted">
                {experiments.length} SCHEDULES
              </span>
            </div>
            <Link to="/experiments" className="text-xs text-muted hover:text-ink mono flex items-center gap-1 transition-colors">
              <span>View All</span>
              <ArrowRight size={12} />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-line bg-surface/40">
                  {['Experiment ID', 'Type', 'Seed', 'Verification State', 'Duration', 'Actions'].map(h => (
                    <th key={h} className="py-3 px-4 mono text-[10px] font-semibold text-muted uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {experiments.map((exp) => {
                  const s = STATUS_CHIPS[exp.status]
                  const isRunning = runningId === exp.id
                  return (
                    <tr 
                      key={exp.id}
                      className="hover:bg-surface-2/40 transition-colors group cursor-pointer"
                      onClick={() => setActiveModalExp(exp)}
                    >
                      <td className="py-3.5 px-4">
                        <div className="mono text-xs font-bold text-ink group-hover:text-[#00f0ff] transition-colors">
                          {exp.id}
                        </div>
                        <div className="text-[11px] text-muted truncate max-w-[200px]">
                          {exp.name}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="mono text-[11px] px-2 py-0.5 rounded bg-surface-2 border border-line text-muted uppercase">
                          {exp.type}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 mono text-xs text-muted">
                        {exp.seed}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`chip ${s.chipClass} flex items-center gap-1.5 w-fit`}>
                          <span className="w-1.5 h-1.5 rounded-full" style={{ background: s.dotColor }} />
                          <span>{s.label}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 mono text-xs text-muted">
                        {exp.runtime}
                      </td>
                      <td className="py-3.5 px-4" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleReRun(exp)}
                            disabled={isRunning}
                            className="btn btn-ghost p-1.5 h-7 w-7 text-muted hover:text-ink"
                            title="Re-run Experiment"
                          >
                            <RotateCcw size={13} className={isRunning ? 'animate-spin text-[#00f0ff]' : ''} />
                          </button>
                          <Link to="/experiments">
                            <button className="btn btn-ghost p-1.5 h-7 w-7 text-muted hover:text-ink" title="Timeline Monitor">
                              <Eye size={13} />
                            </button>
                          </Link>
                          <Link to="/reports">
                            <button className="btn btn-ghost p-1.5 h-7 w-7 text-muted hover:text-ink" title="State Diff Report">
                              <Diff size={13} />
                            </button>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-3 border-t border-line bg-surface-2/40 flex items-center justify-between text-xs mono text-muted">
            <div className="flex items-center gap-2">
              <span className="live-dot" />
              <span>Independent Effect Ledger Synchronized</span>
            </div>
            <span>Showing 4 authoritative traces</span>
          </div>
        </div>

        {/* Lateral Panels (4 cols) */}
        <div className="lg:col-span-4 space-y-5">
          {/* Topology Preview Card */}
          <div className="panel space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="mono text-xs font-bold text-ink uppercase tracking-wide">
                  Topology Graph Preview
                </h3>
                <p className="text-[11px] text-muted">NetworkX Conflict Analysis</p>
              </div>
              <Link to="/graph">
                <button className="btn btn-ghost text-xs px-2.5 h-7">
                  <span>Open Full Graph</span>
                  <ExternalLink size={11} />
                </button>
              </Link>
            </div>

            {/* Visual preview box */}
            <div 
              onClick={() => navigate('/graph')}
              className="p-3 rounded-lg bg-surface-2 border border-line cursor-pointer hover:border-line-strong transition-all space-y-2.5"
            >
              <div className="flex items-center justify-between text-[11px] mono">
                <span className="text-[#ff6b6b] font-bold">1 Hazard Edge:</span>
                <span className="text-muted">reserve ∥ transfer</span>
              </div>
              <div className="flex items-center justify-between text-[11px] mono">
                <span className="text-[#e5a84b]">2 Order-Deps:</span>
                <span className="text-muted">cancel → fulfil</span>
              </div>
              <div className="flex items-center justify-between text-[11px] mono">
                <span className="text-[#5cc98b]">2 Safe Pairs:</span>
                <span className="text-muted">check ∥ get_status</span>
              </div>
              <div className="pt-2 border-t border-line text-[10px] mono text-muted text-center">
                Click to explore 6 tools &amp; visual handles →
              </div>
            </div>
          </div>

          {/* Authoritative Invariants Card */}
          <div className="panel space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="mono text-xs font-bold text-ink uppercase tracking-wide">
                Business Invariants
              </h3>
              <span className="chip chip-cyan text-[10px]">Postgres Triggers</span>
            </div>

            <div className="space-y-2">
              {[
                { name: 'available_stock >= 0', pass: true, rule: 'Available stock cannot be negative' },
                { name: 'reserved_stock <= total', pass: false, rule: 'Reserved cannot exceed total warehouse units' },
                { name: 'transferred + reserved <= total', pass: false, rule: 'Total allocations must not exceed initial stock 10' },
              ].map((inv) => (
                <div
                  key={inv.name}
                  onClick={() => toast(`Invariant: ${inv.name}`, inv.pass ? 'success' : 'error', inv.rule)}
                  className="p-2.5 rounded-lg bg-surface-2 border border-line flex items-center justify-between cursor-pointer hover:border-line-strong transition-all"
                >
                  <div className="min-w-0 pr-2">
                    <div className="mono text-xs text-ink truncate">{inv.name}</div>
                    <div className="text-[10px] text-muted truncate">{inv.rule}</div>
                  </div>
                  <span className={`chip ${inv.pass ? 'chip-allow' : 'chip-block'} flex-shrink-0 text-[10px]`}>
                    {inv.pass ? 'PASS' : 'FAIL'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Experiment Detail Modal */}
      <AnimatePresence>
        {activeModalExp && (
          <div 
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setActiveModalExp(null)}
          >
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={e => e.stopPropagation()}
              className="panel max-w-lg w-full space-y-4 border-line-strong shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-line">
                <div className="flex items-center gap-2">
                  <span className="mono text-sm font-bold text-ink">{activeModalExp.id}</span>
                  <span className={`chip ${STATUS_CHIPS[activeModalExp.status].chipClass}`}>
                    {STATUS_CHIPS[activeModalExp.status].label}
                  </span>
                </div>
                <button onClick={() => setActiveModalExp(null)} className="btn btn-ghost h-7 px-2 text-xs">
                  Close
                </button>
              </div>

              <div className="space-y-2 text-xs mono">
                <div><span className="text-muted">Scenario:</span> <span className="text-ink">{activeModalExp.name}</span></div>
                <div><span className="text-muted">Type:</span> <span className="text-ink">{activeModalExp.type}</span></div>
                <div><span className="text-muted">Seed:</span> <span className="text-ink">{activeModalExp.seed}</span></div>
                <div><span className="text-muted">Execution Duration:</span> <span className="text-ink">{activeModalExp.runtime}</span></div>
              </div>

              <div className="p-3 rounded-lg bg-surface-2 border border-line text-xs leading-relaxed text-muted">
                {activeModalExp.details}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button 
                  onClick={() => {
                    handleReRun(activeModalExp)
                    setActiveModalExp(null)
                  }}
                  className="btn btn-solid text-xs"
                >
                  <RotateCcw size={12} />
                  <span>Re-run in Sandbox</span>
                </button>
                <Link to="/experiments">
                  <button className="btn btn-ghost text-xs">
                    <span>Inspect Effect Ledger →</span>
                  </button>
                </Link>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
