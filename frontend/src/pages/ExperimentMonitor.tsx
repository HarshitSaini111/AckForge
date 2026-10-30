import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  CheckCircle2, XCircle, Database, ShieldCheck, 
  AlertTriangle, RotateCcw, ArrowRight, Play, Pause, 
  SkipForward, SkipBack, ExternalLink, Code
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useToast } from '../context/ToastContext'

const TOOL_EVENTS = [
  { seq: 1, tool: 'check_inventory', status: 'success', duration: 12, request: { product_id: 'laptop' }, response: { available: 10, total: 10, reserved: 0 }, time: '00:00:00.012' },
  { seq: 2, tool: 'reserve_stock [Thread-A]', status: 'success', duration: 24, request: { product_id: 'laptop', quantity: 7 }, response: { success: true, reserved: 7 }, time: '00:00:00.036' },
  { seq: 3, tool: 'transfer_stock [Thread-B]', status: 'success', duration: 19, request: { product_id: 'laptop', quantity: 5 }, response: { success: true, transferred: 5 }, time: '00:00:00.038' },
  { seq: 4, tool: 'POSTGRES INVARIANT ASSERTION', status: 'fail', duration: 5, request: {}, response: { violation: 'committed(12) > total_stock(10)', delta: '-2 units over-committed' }, time: '00:00:00.055' },
]

const EFFECT_LEDGER = [
  { seq: 1, resource: 'inventory.available', op: 'READ', before: 10, after: 10, source: 'pg_audit' },
  { seq: 2, resource: 'inventory.reservations', op: 'WRITE', before: 0, after: 7, source: 'pg_trigger' },
  { seq: 3, resource: 'inventory.available', op: 'WRITE', before: 10, after: 3, source: 'pg_trigger' },
  { seq: 4, resource: 'inventory.warehouse', op: 'WRITE', before: 10, after: 5, source: 'pg_trigger' },
  { seq: 5, resource: 'inventory.overcommit', op: 'VIOLATION', before: 0, after: 2, source: 'invariant_engine' },
]

const INVARIANTS = [
  { name: 'available_stock >= 0', passed: true, actual: '3 units remaining', expr: 'available >= 0' },
  { name: 'reserved_stock <= total_stock', passed: false, actual: '7 > 5 remaining units', expr: 'reserved <= total' },
  { name: 'transferred + reserved <= total', passed: false, actual: '12 > 10 initial stock', expr: 'transferred + reserved <= total' },
]

export default function ExperimentMonitor() {
  const { toast } = useToast()
  const navigate = useNavigate()
  const [activeStep, setActiveStep] = useState<number>(4)
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [reRunning, setReRunning] = useState<boolean>(false)

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>
    if (isPlaying) {
      interval = setInterval(() => {
        setActiveStep(s => {
          if (s >= TOOL_EVENTS.length) {
            setIsPlaying(false)
            return TOOL_EVENTS.length
          }
          return s + 1
        })
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [isPlaying])

  const handleReRun = async () => {
    setReRunning(true)
    setIsPlaying(false)
    setActiveStep(1)
    toast('Restarting EXP-002...', 'info', 'Resetting sandbox database snapshot')

    await new Promise(r => setTimeout(r, 600))
    setActiveStep(2)
    await new Promise(r => setTimeout(r, 600))
    setActiveStep(3)
    await new Promise(r => setTimeout(r, 600))
    setActiveStep(4)
    setReRunning(false)
    toast('Execution Replayed', 'error', 'Invariant Violation Reproduced deterministically with seed=42')
  }

  const visibleEvents = TOOL_EVENTS.slice(0, activeStep)

  return (
    <div className="space-y-8">
      {/* Page Header (Kavach OS style) */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-line">
        <div>
          <div className="kicker">
            <span>Execution Timeline</span>
          </div>
          <h1 className="page-title">
            Experiment <em>Timeline Monitor</em>
          </h1>
          <p className="page-sub text-xs sm:text-sm">
            Step-by-step trace inspection, PostgreSQL mutation ledger, and deterministic invariant verification for EXP-002.
          </p>
        </div>

        {/* Header Action Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleReRun}
            disabled={reRunning}
            className="btn btn-solid text-xs h-8"
          >
            <RotateCcw size={13} className={reRunning ? 'animate-spin text-[#00f0ff]' : ''} />
            <span>Re-run Sandbox Trace</span>
          </button>
          <button
            onClick={() => navigate('/graph')}
            className="btn btn-ghost text-xs h-8"
          >
            <ExternalLink size={13} />
            <span>Open in Topology Graph</span>
          </button>
        </div>
      </div>

      {/* Meta Bar */}
      <div className="panel p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-6 text-xs mono">
          <div>
            <span className="text-muted block text-[10px]">EXPERIMENT ID</span>
            <span className="font-bold text-ink">EXP-002</span>
          </div>
          <div className="w-px h-6 bg-line hidden sm:block" />
          <div>
            <span className="text-muted block text-[10px]">SCENARIO</span>
            <span className="text-ink">Concurrent Race Condition</span>
          </div>
          <div className="w-px h-6 bg-line hidden sm:block" />
          <div>
            <span className="text-muted block text-[10px]">DETERMINISTIC SEED</span>
            <span className="text-ink">seed=42</span>
          </div>
          <div className="w-px h-6 bg-line hidden sm:block" />
          <div>
            <span className="text-muted block text-[10px]">ENVIRONMENT</span>
            <span className="text-[#00f0ff]">Docker Sandbox (PostgreSQL 16)</span>
          </div>
        </div>

        <span className="chip chip-block flex items-center gap-1.5">
          <AlertTriangle size={13} />
          <span>INVARIANT VIOLATION</span>
        </span>
      </div>

      {/* Timeline Scrubber Controls */}
      <div className="panel p-3.5 flex flex-wrap items-center justify-between gap-3 bg-surface-2/40">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveStep(s => Math.max(1, s - 1))}
            disabled={activeStep <= 1 || isPlaying}
            className="btn btn-ghost h-8 w-8 p-0"
            title="Step Backward"
          >
            <SkipBack size={13} />
          </button>
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="btn btn-solid h-8 px-3 text-xs"
          >
            {isPlaying ? <><Pause size={13} /> Pause</> : <><Play size={13} /> Play Step-by-Step</>}
          </button>
          <button
            onClick={() => setActiveStep(s => Math.min(TOOL_EVENTS.length, s + 1))}
            disabled={activeStep >= TOOL_EVENTS.length || isPlaying}
            className="btn btn-ghost h-8 w-8 p-0"
            title="Step Forward"
          >
            <SkipForward size={13} />
          </button>
        </div>

        <div className="mono text-xs text-muted">
          Showing Step <span className="text-ink font-bold">{activeStep}</span> of {TOOL_EVENTS.length}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Tool Events Timeline (7 cols) */}
        <div className="lg:col-span-7 panel space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-line">
            <span className="mono text-xs font-bold text-ink uppercase tracking-wide">
              Tool Invocation Trace ({visibleEvents.length}/{TOOL_EVENTS.length})
            </span>
            <span className="mono text-xs text-muted">Clock Offset (ms)</span>
          </div>

          <div className="space-y-4">
            {visibleEvents.map((ev, i) => {
              const isFail = ev.status === 'fail'
              return (
                <div key={ev.seq} className="relative pl-6 pb-2">
                  {/* Vertical hairline connector */}
                  {i < visibleEvents.length - 1 && (
                    <div className="absolute left-2.5 top-5 bottom-0 w-px bg-line" />
                  )}

                  <div className={`absolute left-0 top-1 w-5 h-5 rounded-full border flex items-center justify-center ${
                    isFail 
                      ? 'bg-[#ff6b6b]/10 border-[#ff6b6b] text-[#ff6b6b]' 
                      : 'bg-[#5cc98b]/10 border-[#5cc98b] text-[#5cc98b]'
                  }`}>
                    {isFail ? <XCircle size={12} /> : <CheckCircle2 size={12} />}
                  </div>

                  <div className="p-3.5 rounded-xl bg-surface-2 border border-line space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="mono text-xs font-bold text-ink">{ev.tool}</span>
                      <div className="flex items-center gap-2 mono text-[10px] text-muted">
                        <span>{ev.time}</span>
                        <span className="px-1.5 py-0.5 rounded bg-surface border border-line text-ink">{ev.duration}ms</span>
                      </div>
                    </div>

                    <pre className="p-2 rounded bg-surface mono text-[11px] text-muted overflow-x-auto border border-line">
                      {JSON.stringify(ev.response, null, 1)}
                    </pre>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Right Lateral Panels: Effect Ledger & Invariants (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Effect Ledger */}
          <div className="panel space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <div className="flex items-center gap-2">
                <Database size={14} className="text-[#00f0ff]" />
                <span className="mono text-xs font-bold text-ink uppercase tracking-wide">
                  Committed Effect Ledger
                </span>
              </div>
              <span className="chip chip-cyan text-[10px]">Authoritative</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-line text-[10px] mono text-muted uppercase">
                    <th className="py-2 px-2">#</th>
                    <th className="py-2 px-2">Resource</th>
                    <th className="py-2 px-2">Op</th>
                    <th className="py-2 px-2">Delta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-xs mono">
                  {EFFECT_LEDGER.map(entry => (
                    <tr key={entry.seq} className="hover:bg-surface-2 transition-colors">
                      <td className="py-2 px-2 text-muted">{entry.seq}</td>
                      <td className="py-2 px-2 text-ink">{entry.resource}</td>
                      <td className="py-2 px-2">
                        <span className={`chip ${
                          entry.op === 'VIOLATION' ? 'chip-block' : entry.op === 'WRITE' ? 'chip-human' : 'chip-allow'
                        } text-[9px] py-0 px-1`}>
                          {entry.op}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-muted">
                        {entry.before} → <span className={entry.after !== entry.before ? 'text-ink font-bold' : ''}>{entry.after}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Invariant Assertions */}
          <div className="panel space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <div className="flex items-center gap-2">
                <ShieldCheck size={14} className="text-[#5cc98b]" />
                <span className="mono text-xs font-bold text-ink uppercase tracking-wide">
                  Invariant Verification
                </span>
              </div>
            </div>

            <div className="space-y-2">
              {INVARIANTS.map(inv => (
                <div
                  key={inv.name}
                  onClick={() => toast(`Rule: ${inv.expr}`, inv.passed ? 'success' : 'error', inv.actual)}
                  className="p-3 rounded-xl bg-surface-2 border border-line flex items-center justify-between cursor-pointer hover:border-line-strong transition-all"
                >
                  <div className="min-w-0 pr-2">
                    <div className="mono text-xs font-bold text-ink">{inv.name}</div>
                    <div className="mono text-[10px] text-muted truncate mt-0.5">Observed: {inv.actual}</div>
                  </div>
                  <span className={`chip ${inv.passed ? 'chip-allow' : 'chip-block'} text-[10px]`}>
                    {inv.passed ? 'PASS' : 'FAIL'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
