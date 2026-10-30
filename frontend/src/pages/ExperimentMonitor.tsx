import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle, XCircle, ChevronRight, Database, Shield, AlertTriangle } from 'lucide-react'

const EXPERIMENT = {
  id: 'EXP-002',
  scenario: 'Concurrent Race Condition',
  type: 'concurrent',
  seed: 42,
  status: 'completed',
  outcome: 'invariant_violation',
  duration: '2.4s',
  started_at: '2026-10-31T00:10:00Z',
}

const TOOL_EVENTS = [
  { seq: 1, tool: 'check_inventory', status: 'success', duration: 12, request: { product_id: 'laptop' }, response: { available: 10, total: 10, reserved: 0 }, called_at: '00:10:00.012' },
  { seq: 2, tool: 'reserve_stock [Thread-A]', status: 'success', duration: 24, request: { product_id: 'laptop', quantity: 7 }, response: { success: true, reserved: 7 }, called_at: '00:10:00.036' },
  { seq: 3, tool: 'transfer_stock [Thread-B]', status: 'success', duration: 19, request: { product_id: 'laptop', quantity: 5 }, response: { success: true, transferred: 5 }, called_at: '00:10:00.038' },
  { seq: 4, tool: 'VERIFY INVARIANTS', status: 'fail', duration: 5, request: {}, response: { violation: 'reserved(7) + transferred(5) > total(10)' }, called_at: '00:10:00.055' },
]

const LEDGER = [
  { seq: 1, resource: 'inventory.available', operation: 'READ', before: 10, after: 10, source: 'audit_trigger' },
  { seq: 2, resource: 'inventory.reservations', operation: 'WRITE', before: 0, after: 7, source: 'audit_trigger' },
  { seq: 3, resource: 'inventory.available', operation: 'WRITE', before: 10, after: 3, source: 'audit_trigger' },
  { seq: 4, resource: 'inventory.warehouse', operation: 'WRITE', before: 10, after: 5, source: 'audit_trigger' },
]

const INVARIANTS = [
  { name: 'available_stock >= 0', passed: true, actual: '3', expr: 'available >= 0' },
  { name: 'reserved_stock <= total_stock', passed: false, actual: '7 > 5 (remaining)', expr: 'reserved <= total' },
  { name: 'transferred + reserved <= total', passed: false, actual: '12 > 10', expr: 'transferred + reserved <= total' },
]

export default function ExperimentMonitor() {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const t = setInterval(() => setProgress(p => Math.min(p + 2, 100)), 30)
    return () => clearInterval(t)
  }, [])

  const outcomeStyle = {
    invariant_violation: { text: 'INVARIANT VIOLATION', color: '#EF4444', bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.3)' },
    verified_safe: { text: 'VERIFIED SAFE', color: '#10B981', bg: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.3)' },
    unknown: { text: 'UNKNOWN', color: '#64748B', bg: 'rgba(100,116,139,0.1)', border: 'rgba(100,116,139,0.3)' },
  }
  const outcome = outcomeStyle[EXPERIMENT.outcome as keyof typeof outcomeStyle] ?? outcomeStyle.unknown

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-bold text-2xl text-text-primary">Experiment Monitor</h1>
        <p className="text-text-secondary text-sm mt-1">Live execution timeline and effect ledger for {EXPERIMENT.id}.</p>
      </div>

      {/* Experiment info bar */}
      <motion.div className="glass-card p-4 flex flex-wrap items-center gap-4"
        initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <div>
          <div className="font-mono text-xs text-text-muted">Experiment</div>
          <div className="font-mono text-sm font-bold text-cyan-primary">{EXPERIMENT.id}</div>
        </div>
        <div className="w-px h-8 bg-border-subtle" />
        <div>
          <div className="font-mono text-xs text-text-muted">Scenario</div>
          <div className="font-mono text-xs text-text-primary">{EXPERIMENT.scenario}</div>
        </div>
        <div className="w-px h-8 bg-border-subtle" />
        <div>
          <div className="font-mono text-xs text-text-muted">Seed</div>
          <div className="font-mono text-xs text-text-primary">{EXPERIMENT.seed}</div>
        </div>
        <div className="w-px h-8 bg-border-subtle" />
        <div>
          <div className="font-mono text-xs text-text-muted">Duration</div>
          <div className="font-mono text-xs text-text-primary">{EXPERIMENT.duration}</div>
        </div>
        <div className="ml-auto">
          <span className="font-mono text-xs font-semibold px-3 py-1.5 rounded-lg"
            style={{ background: outcome.bg, border: `1px solid ${outcome.border}`, color: outcome.color }}>
            {outcome.text}
          </span>
        </div>
      </motion.div>

      {/* Progress */}
      <div className="w-full h-1 rounded-full bg-surface-high overflow-hidden">
        <motion.div className="h-full rounded-full"
          style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #00F0FF, #8B5CF6)' }}
          transition={{ duration: 0.1 }} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Timeline */}
        <motion.div className="lg:col-span-7 glass-card overflow-hidden"
          initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
          <div className="px-5 py-3 border-b border-border-subtle">
            <h2 className="font-display font-semibold text-sm text-text-primary">Tool Events Timeline</h2>
          </div>
          <div className="p-5 space-y-0">
            {TOOL_EVENTS.map((ev, i) => (
              <motion.div key={ev.seq}
                initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.1 }}
                className="relative">
                {/* Connector line */}
                {i < TOOL_EVENTS.length - 1 && (
                  <div className="absolute left-[15px] top-8 bottom-0 w-px bg-border-subtle" />
                )}
                <div className="flex items-start gap-3 pb-4">
                  <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center border ${
                    ev.status === 'success'
                      ? 'bg-emerald-signal/10 border-emerald-signal/40'
                      : 'bg-rose-signal/10 border-rose-signal/40'
                  }`}>
                    {ev.status === 'success'
                      ? <CheckCircle size={13} className="text-emerald-signal" />
                      : <XCircle size={13} className="text-rose-signal" />
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-xs font-semibold text-text-primary">{ev.tool}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-text-muted">{ev.called_at}</span>
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-surface-high text-text-muted">{ev.duration}ms</span>
                      </div>
                    </div>
                    {/* Duration bar */}
                    <div className="w-full h-1 rounded-full bg-surface-high mb-2 overflow-hidden">
                      <div className="h-full rounded-full"
                        style={{
                          width: `${Math.min((ev.duration / 50) * 100, 100)}%`,
                          background: ev.status === 'success' ? 'linear-gradient(90deg, #00F0FF, #10B981)' : 'linear-gradient(90deg, #EF4444, #F59E0B)',
                        }} />
                    </div>
                    {/* Response */}
                    <pre className="font-mono text-[10px] text-text-muted rounded bg-surface-low border border-border-subtle/50 p-2 overflow-x-auto">
                      {JSON.stringify(ev.response, null, 1)}
                    </pre>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Right panel */}
        <motion.div className="lg:col-span-5 space-y-4"
          initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }}>
          {/* Effect Ledger */}
          <div className="glass-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border-subtle flex items-center gap-2">
              <Database size={13} className="text-cyan-primary" />
              <h3 className="font-display font-semibold text-sm text-text-primary">Effect Ledger</h3>
              <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-cyan-primary/10 border border-cyan-primary/30 text-cyan-primary ml-auto">AUTHORITATIVE</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-border-subtle/50 bg-surface-low/40">
                    {['#', 'Resource', 'Op', 'Before→After'].map(h => (
                      <th key={h} className="py-2 px-3 font-mono text-[9px] text-text-muted uppercase">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {LEDGER.map(e => (
                    <tr key={e.seq} className="border-b border-border-subtle/20 hover:bg-surface-high/20 transition-colors">
                      <td className="py-2 px-3 font-mono text-[10px] text-text-muted">{e.seq}</td>
                      <td className="py-2 px-3 font-mono text-[10px] text-cobalt">{e.resource}</td>
                      <td className="py-2 px-3">
                        <span className={`font-mono text-[9px] font-semibold px-1 py-0.5 rounded ${
                          e.operation === 'READ' ? 'text-cobalt bg-cobalt/10' : 'text-amber-signal bg-amber-signal/10'
                        }`}>{e.operation}</span>
                      </td>
                      <td className="py-2 px-3 font-mono text-[10px] text-text-secondary">
                        <span className="text-text-muted">{e.before}</span>
                        <ChevronRight size={9} className="inline mx-0.5" />
                        <span className={e.after !== e.before ? 'text-amber-signal' : ''}>{e.after}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Invariant Results */}
          <div className="glass-card p-4">
            <div className="flex items-center gap-2 mb-3">
              <Shield size={13} className="text-violet-primary" />
              <h3 className="font-display font-semibold text-sm text-text-primary">Invariant Results</h3>
            </div>
            <div className="space-y-2">
              {INVARIANTS.map(inv => (
                <div key={inv.name} className={`flex items-center gap-3 p-2.5 rounded-lg border ${
                  inv.passed ? 'border-emerald-signal/20 bg-emerald-signal/5' : 'border-rose-signal/20 bg-rose-signal/5'
                }`}>
                  {inv.passed
                    ? <CheckCircle size={13} className="text-emerald-signal flex-shrink-0" />
                    : <XCircle size={13} className="text-rose-signal flex-shrink-0" />
                  }
                  <div className="flex-1 min-w-0">
                    <div className="font-mono text-[10px] font-semibold text-text-primary">{inv.name}</div>
                    <div className="font-mono text-[9px] text-text-muted mt-0.5">actual: {inv.actual}</div>
                  </div>
                  <span className={`font-mono text-[9px] font-semibold flex-shrink-0 ${inv.passed ? 'text-emerald-signal' : 'text-rose-signal'}`}>
                    {inv.passed ? 'PASS' : 'FAIL'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Final outcome */}
          <div className="p-4 rounded-xl border border-rose-signal/30 bg-rose-signal/5">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle size={14} className="text-rose-signal" />
              <span className="font-mono text-xs font-semibold text-rose-signal">Invariant Violation Detected</span>
            </div>
            <p className="text-xs text-text-muted">
              Concurrent reserve_stock(7) and transfer_stock(5) both read stale stock=10 and committed,
              causing 7+5=12 &gt; total=10. Recommendation: Serialize operations with row-level locking.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
