import { motion } from 'framer-motion'
import { AlertTriangle, CheckCircle, Copy, ExternalLink, Lock, RefreshCw, Shuffle } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'

const CHART_DATA = [
  { name: 'EXP-245', outcome: 'safe', value: 1 },
  { name: 'EXP-246', outcome: 'violation', value: 2 },
  { name: 'EXP-247', outcome: 'unknown', value: 3 },
  { name: 'EXP-248', outcome: 'violation', value: 2 },
  { name: 'EXP-249', outcome: 'safe', value: 1 },
  { name: 'EXP-250', outcome: 'ambiguous', value: 4 },
]

const OUTCOME_COLORS: Record<string, string> = {
  safe: '#10B981', violation: '#EF4444', unknown: '#64748B', ambiguous: '#F59E0B'
}

const CONFLICTS = [
  {
    id: 'CNF-001',
    severity: 'critical',
    tools: ['reserve_stock', 'transfer_stock'],
    type: 'write_write / concurrent',
    description: 'Both tools read available_stock without locking and commit writes simultaneously. Under concurrent execution with stock=10, reserve(7)+transfer(5) results in 12 committed against only 10 total.',
    evidence: 'EXP-002 · seed=42',
    reduced: 'reserve_stock(7) ∥ transfer_stock(5)',
  },
  {
    id: 'CNF-002',
    severity: 'medium',
    tools: ['fulfil_order', 'cancel_reservation'],
    type: 'order_dependency',
    description: 'fulfil_order requires an active reservation. If cancel_reservation runs first, fulfil_order fails with "reservation not found", leaving the order in a broken state.',
    evidence: 'EXP-003 · seed=42',
    reduced: 'cancel_reservation(r1) → fulfil_order(o1, r1)',
  },
]

const RECOMMENDATIONS = [
  { icon: Lock, title: 'Add Row-Level Locking', desc: 'Serialize concurrent reserve_stock and transfer_stock with SELECT FOR UPDATE on inventory rows.', effect: 'Eliminates CNF-001 race condition.', action: 'Retest →' },
  { icon: Shuffle, title: 'Add Idempotency Keys', desc: 'Ensure fulfil_order is idempotent — if called twice with same order_id, return the same result without double-decrement.', effect: 'Fixes ambiguous retry outcomes.', action: 'Retest →' },
  { icon: RefreshCw, title: 'Implement Saga Rollback', desc: 'On partial failure in multi-step workflows, add compensating transactions to restore consistent state.', effect: 'Prevents stranded reservations.', action: 'Retest →' },
]

const SEVERITY_STYLES: Record<string, { label: string; color: string; bg: string; border: string }> = {
  critical: { label: 'CRITICAL', color: '#EF4444', bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.3)' },
  medium: { label: 'MEDIUM', color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.3)' },
  low: { label: 'LOW', color: '#64748B', bg: 'rgba(100,116,139,0.1)', border: 'rgba(100,116,139,0.3)' },
}

export default function ReliabilityReport() {
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl text-text-primary">Reliability Report</h1>
          <p className="text-text-secondary text-sm mt-1">Evidence-based conflict analysis for Inventory MCP Server · 2026-10-31</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary py-1.5 px-3 text-xs"><Copy size={12} /> Export JSON</button>
          <button className="btn-secondary py-1.5 px-3 text-xs"><ExternalLink size={12} /> Share</button>
        </div>
      </div>

      {/* Summary row */}
      <motion.div className="grid grid-cols-2 md:grid-cols-4 gap-4"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        {[
          { label: 'Experiments Run', value: 247, color: 'text-cyan-primary' },
          { label: 'Conflicts Found', value: 2, color: 'text-rose-signal' },
          { label: 'False-Safe Rate', value: '0%', color: 'text-emerald-signal' },
          { label: 'Reproducibility', value: '100%', color: 'text-violet-primary' },
        ].map(s => (
          <div key={s.label} className="glass-card p-4 text-center">
            <div className={`font-display font-bold text-3xl ${s.color}`}>{s.value}</div>
            <div className="font-mono text-[10px] text-text-muted mt-1 uppercase tracking-widest">{s.label}</div>
          </div>
        ))}
      </motion.div>

      {/* Chart + conflicts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Outcome chart */}
        <motion.div className="lg:col-span-5 glass-card p-5"
          initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
          <h2 className="font-display font-semibold text-sm text-text-primary mb-4">Experiment Outcomes</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={CHART_DATA} barSize={28}>
              <XAxis dataKey="name" tick={{ fontFamily: 'JetBrains Mono', fontSize: 9, fill: '#849495' }} />
              <YAxis hide />
              <Tooltip
                contentStyle={{ background: '#1f1f24', border: '1px solid #3b494b', borderRadius: 8, fontFamily: 'JetBrains Mono', fontSize: 11 }}
                labelStyle={{ color: '#e3e2e8' }}
              />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {CHART_DATA.map((d, i) => (
                  <Cell key={i} fill={OUTCOME_COLORS[d.outcome] ?? '#64748B'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap gap-3 mt-3">
            {Object.entries(OUTCOME_COLORS).map(([k, v]) => (
              <div key={k} className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-sm" style={{ background: v }} />
                <span className="font-mono text-[10px] text-text-muted capitalize">{k}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Detected conflicts */}
        <motion.div className="lg:col-span-7 space-y-4"
          initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }}>
          {CONFLICTS.map((c, i) => {
            const sev = SEVERITY_STYLES[c.severity] ?? SEVERITY_STYLES.low
            return (
              <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.1 }}
                className="glass-card p-5 border" style={{ borderColor: sev.border }}>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle size={14} style={{ color: sev.color }} />
                    <span className="font-mono text-xs font-bold text-text-primary">{c.id}</span>
                    <span className="font-mono text-[9px] font-semibold px-1.5 py-0.5 rounded"
                      style={{ background: sev.bg, border: `1px solid ${sev.border}`, color: sev.color }}>
                      {sev.label}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-text-muted">{c.evidence}</span>
                </div>
                <div className="flex gap-1.5 flex-wrap mb-3">
                  {c.tools.map(t => (
                    <span key={t} className="font-mono text-xs px-2 py-0.5 rounded bg-surface-high border border-border-subtle text-text-secondary">{t}</span>
                  ))}
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-rose-signal/10 border border-rose-signal/20 text-rose-signal">{c.type}</span>
                </div>
                <p className="text-xs text-text-secondary mb-3 leading-relaxed">{c.description}</p>
                <div className="rounded-lg border border-border-subtle bg-surface-low px-3 py-2">
                  <span className="font-mono text-[10px] text-text-muted uppercase">Reduced counterexample: </span>
                  <span className="font-mono text-xs text-amber-signal">{c.reduced}</span>
                </div>
              </motion.div>
            )
          })}
        </motion.div>
      </div>

      {/* Reproduction Steps */}
      <motion.div className="glass-card p-5"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
        <h2 className="font-display font-semibold text-sm text-text-primary mb-3">Reproduction Steps</h2>
        <pre className="font-mono text-xs text-text-secondary rounded-lg border border-border-subtle bg-surface-low p-4 overflow-x-auto">
{`# Reproducibility Token: ackforge-exp-002-seed42-concurrent
python -m ackforge.poc \\
  --seed 42 \\
  --scenario C \\
  --initial-stock 10 \\
  --scenario-type concurrent

# Expected outcome: invariant_violation
# reserve_stock(7) || transfer_stock(5) → 12 > total 10`}
        </pre>
      </motion.div>

      {/* Recommendations */}
      <motion.div className="glass-card p-5"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}>
        <h2 className="font-display font-semibold text-sm text-text-primary mb-4">Recommendations</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {RECOMMENDATIONS.map((r, i) => {
            const Icon = r.icon
            return (
              <motion.div key={r.title} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 + i * 0.08 }}
                className="p-4 rounded-xl border border-border-subtle bg-surface-low hover:border-cyan-primary/30 transition-all group">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-7 h-7 rounded-lg bg-cyan-primary/10 border border-cyan-primary/20 flex items-center justify-center">
                    <Icon size={13} className="text-cyan-primary" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-text-primary">{r.title}</span>
                </div>
                <p className="text-xs text-text-muted leading-relaxed mb-3">{r.desc}</p>
                <p className="font-mono text-[10px] text-emerald-signal mb-3">{r.effect}</p>
                <button className="btn-secondary py-1 px-2.5 text-[10px] w-full justify-center">
                  <CheckCircle size={10} />
                  {r.action}
                </button>
              </motion.div>
            )
          })}
        </div>
      </motion.div>
    </div>
  )
}
