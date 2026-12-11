import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Bug, Loader2, Plug } from 'lucide-react'
import type { ReactNode } from 'react'
import { useWorkspace } from '../../context/WorkspaceContext'
import type { Outcome, Pattern } from '../../types'

export const OUTCOME: Record<Outcome, { label: string; chip: string; color: string }> = {
  invariant_violation: { label: 'Violation', chip: 'chip-danger', color: 'var(--danger)' },
  ambiguous: { label: 'Ambiguous', chip: 'chip-warning', color: 'var(--warning)' },
  verified_safe: { label: 'Verified safe', chip: 'chip-success', color: 'var(--success)' },
  unknown: { label: 'Unknown', chip: 'chip-neutral', color: 'var(--unknown)' },
}

export const PATTERN_LABEL: Record<Pattern, string> = {
  sequential: 'A → B', reverse: 'B → A', concurrent: 'A ∥ B', repeated: 'Retry', probe: 'Probe',
}

export function OutcomeChip({ outcome }: { outcome: Outcome }) {
  const o = OUTCOME[outcome]
  return <span className={`chip chip-dot ${o.chip}`}>{o.label}</span>
}

export function PageHeader({ kicker, title, sub, actions }: { kicker: string; title: ReactNode; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between" style={{ marginBottom: 32 }}>
      <div style={{ minWidth: 0 }}>
        <div className="kicker">{kicker}</div>
        <h1 className="display-lg">{title}</h1>
        {sub && <p className="page-sub">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}

export function Spinner({ size = 14 }: { size?: number }) {
  return <Loader2 size={size} className="animate-spin" aria-hidden="true" />
}

/** Rendered by pages that need a connected server. */
export function NeedServer({ children }: { children: ReactNode }) {
  const { server, serverId, serverLoading } = useWorkspace()
  if (serverId && serverLoading) {
    return <div className="flex items-center gap-2 text-muted" style={{ padding: 40 }}><Spinner /> Loading server…</div>
  }
  if (!server) {
    return (
      <div className="card glow-card flex flex-col items-start gap-4" style={{ padding: 40, maxWidth: 620, overflow: 'hidden' }}>
        <div className="hero-glow" style={{ opacity: 0.6 }} />
        <span style={{ width: 44, height: 44, borderRadius: 12, display: 'grid', placeItems: 'center', background: 'var(--accent-soft)', border: '1px solid var(--accent-border)' }}>
          <Plug size={19} color="var(--accent)" />
        </span>
        <div className="display-md" style={{ position: 'relative' }}>Connect an MCP server first</div>
        <p className="text-muted" style={{ position: 'relative' }}>
          AckForge needs a server to discover tools from. The seeded-bugs sandbox takes one click and shows real races in about six seconds.
        </p>
        <div className="flex flex-wrap gap-2" style={{ position: 'relative' }}>
          <Link to="/connect" className="btn btn-primary"><Bug size={14} /> Use the seeded-bugs server</Link>
          <Link to="/connect" className="btn btn-outline">Connect your own <ArrowRight size={13} /></Link>
        </div>
      </div>
    )
  }
  return <>{children}</>
}

export function Stat({ label, value, note, tone }: { label: string; value: ReactNode; note?: ReactNode; tone?: string }) {
  return (
    <div className="kpi">
      <div className="kpi-label">{label}</div>
      <div className="kpi-value" style={tone ? { color: tone } : undefined}>{value}</div>
      {note && <div className="kpi-note">{note}</div>}
      {tone && <div className="kpi-bar" style={{ background: `linear-gradient(90deg, ${tone}, transparent)` }} />}
    </div>
  )
}

/** A thin animated bar for run progress. */
export function Progress({ value, total, tone = 'var(--grad)' }: { value: number; total: number; tone?: string }) {
  const pct = total ? (value / total) * 100 : 0
  return (
    <div style={{ height: 6, background: 'rgba(255,255,255,.05)', borderRadius: 100, overflow: 'hidden' }}
         role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={total}>
      <motion.div style={{ height: '100%', background: tone, borderRadius: 100 }}
                  initial={false} animate={{ width: `${pct}%` }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }} />
    </div>
  )
}

export function Mono({ children, muted }: { children: ReactNode; muted?: boolean }) {
  return <span className="mono" style={{ color: muted ? 'var(--muted)' : undefined, letterSpacing: '0.02em' }}>{children}</span>
}

/** Ring chart of experiment outcomes. */
export function OutcomeRing({ outcomes, size = 168 }: { outcomes: Partial<Record<Outcome, number>>; size?: number }) {
  const order: Outcome[] = ['invariant_violation', 'ambiguous', 'unknown', 'verified_safe']
  const total = order.reduce((n, o) => n + (outcomes[o] ?? 0), 0)
  const r = 64, c = 2 * Math.PI * r
  let offset = 0
  return (
    <svg width={size} height={size} viewBox="0 0 160 160" role="img"
         aria-label={order.map(o => `${OUTCOME[o].label} ${outcomes[o] ?? 0}`).join(', ')}>
      <circle cx="80" cy="80" r={r} fill="none" stroke="rgba(255,255,255,.06)" strokeWidth="14" />
      {total > 0 && order.map(o => {
        const len = ((outcomes[o] ?? 0) / total) * c
        const el = len > 0 && (
          <circle key={o} cx="80" cy="80" r={r} fill="none" style={{ stroke: OUTCOME[o].color, transition: 'stroke-dasharray .6s var(--ease)' }} strokeWidth="14"
                  strokeDasharray={`${Math.max(len - 3, 0.1)} ${c}`} strokeDashoffset={-offset} transform="rotate(-90 80 80)" strokeLinecap="round" />
        )
        offset += len
        return el
      })}
      <text x="80" y="76" textAnchor="middle" style={{ fill: 'var(--ink)', font: '600 30px var(--font-ui)', letterSpacing: '-0.03em' }}>{total}</text>
      <text x="80" y="98" textAnchor="middle" style={{ fill: 'var(--muted)', font: '500 10px var(--font-mono)', letterSpacing: '0.08em' }}>EXPERIMENTS</text>
    </svg>
  )
}
