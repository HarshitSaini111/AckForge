import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Activity, AlertTriangle, ArrowRight, FileBarChart, GitBranch, Play, ShieldCheck, Wrench } from 'lucide-react'
import { api } from '../api/client'
import { useWorkspace } from '../context/WorkspaceContext'
import { Mono, NeedServer, OUTCOME, OutcomeRing, PATTERN_LABEL, Progress, Spinner, Stat } from '../components/console/ui'
import type { Outcome } from '../types'

const CARDS = [
  { to: '/tools', icon: Wrench, title: 'Contracts', text: 'What each tool reads and writes, and the hints it claims.' },
  { to: '/graph', icon: GitBranch, title: 'Interaction graph', text: 'Tool pairs that share state, coloured by risk.' },
  { to: '/experiments', icon: Activity, title: 'Experiments', text: 'Sequential, reversed, concurrent and retry runs.' },
  { to: '/report', icon: FileBarChart, title: 'Report', text: 'Findings with evidence, fixes and claim checks.' },
]
const SEV = { critical: 'chip-danger', high: 'chip-warning', medium: 'chip-neutral' } as const

export default function Dashboard() {
  const { server, serverId, run, startRun } = useWorkspace()
  const report = useQuery({ queryKey: ['report', serverId], queryFn: () => api.report(serverId!), enabled: !!server })
  const running = run?.status === 'running' && run.server_id === serverId
  const r = report.data
  const red = server?.graph.edges.filter(e => e.risk_level === 'red').length ?? 0
  const violations = r?.outcomes.invariant_violation ?? 0

  return (
    <NeedServer>
      {server && (
        <div className="flex flex-col gap-5">
          <motion.section className="card glow-card" style={{ padding: 28, overflow: 'hidden' }}
                          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <div className="hero-glow" style={{ opacity: 0.5 }} />
            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div style={{ minWidth: 0 }}>
                <div className="kicker">Overview</div>
                <h1 className="display-lg">{server.name}</h1>
                <div className="flex flex-wrap items-center gap-2" style={{ marginTop: 12 }}>
                  <span className="chip">{server.transport}</span>
                  <span className={`chip chip-dot ${server.sandboxed ? 'chip-success' : 'chip-neutral'}`}>
                    {server.sandboxed ? 'sandboxed · state verified' : 'external · outcomes unknown'}
                  </span>
                  <Mono muted>{server.endpoint}</Mono>
                </div>
              </div>
              <div className="flex flex-col gap-3" style={{ minWidth: 260 }}>
                <button className="btn btn-primary btn-lg" disabled={running} onClick={() => startRun()}>
                  {running ? <><Spinner size={15} /> Running {run?.experiments.length}/{run?.total}</> : <><Play size={15} /> Run all {server.scenarios.length} experiments</>}
                </button>
                {running && run && <Progress value={run.experiments.length} total={run.total} />}
              </div>
            </div>
          </motion.section>

          <div className="kpis">
            <Stat label="Tools discovered" value={server.tools.length} note={`${server.tools.filter(t => t.annotations.readOnlyHint).length} claim read-only`} />
            <Stat label="Race candidates" value={red} note="write / write edges" tone={red ? 'var(--warning)' : undefined} />
            <Stat label="Scenarios" value={server.scenarios.length} note={`seed ${server.scenario_seed}`} />
            <Stat label="Violations" value={violations} note={r?.total_experiments ? `of ${r.total_experiments} experiments` : 'not run yet'}
                  tone={violations ? 'var(--danger)' : r?.total_experiments ? 'var(--success)' : undefined} />
          </div>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
            <section className="panel flex flex-col sm:flex-row items-center gap-6" style={{ padding: 24 }}>
              <OutcomeRing outcomes={r?.outcomes ?? {}} />
              <div className="flex flex-col gap-3 w-full">
                <div className="page-title">Verdicts</div>
                {(Object.keys(OUTCOME) as Outcome[]).map(o => (
                  <div key={o} className="flex items-center justify-between" style={{ fontSize: 13 }}>
                    <span className="flex items-center gap-2" style={{ color: 'var(--ink-2)' }}>
                      <span style={{ width: 8, height: 8, borderRadius: 3, background: OUTCOME[o].color }} /> {OUTCOME[o].label}
                    </span>
                    <Mono>{r?.outcomes[o] ?? 0}</Mono>
                  </div>
                ))}
              </div>
            </section>

            <section className="panel" style={{ padding: 24 }}>
              <div className="flex items-center justify-between" style={{ marginBottom: 14 }}>
                <div className="page-title">Top findings</div>
                <Link to="/report" className="btn btn-ghost btn-sm">Full report <ArrowRight size={12} /></Link>
              </div>
              {r?.findings.length ? (
                <ul className="flex flex-col gap-2">
                  {r.findings.slice(0, 4).map(f => (
                    <li key={f.id}>
                      <Link to={`/experiments?focus=${f.experiment_ids[0]}`} className={`card card-sm hover-lift flex items-center gap-3 severity-${f.severity}`}>
                        <AlertTriangle size={15} color={f.severity === 'critical' ? 'var(--danger)' : 'var(--warning)'} />
                        <span style={{ flex: 1, minWidth: 0 }}>
                          <span className="block mono" style={{ fontSize: 12.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.scenario}</span>
                          <span style={{ fontSize: 12, color: 'var(--muted)' }}>{f.broken_invariants[0] ?? f.claim_findings[0]}</span>
                        </span>
                        <span className="chip chip-neutral">{PATTERN_LABEL[f.pattern]}</span>
                        <span className={`chip ${SEV[f.severity]}`}>{f.severity}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="inset flex flex-col items-center justify-center text-center gap-2" style={{ padding: 30, minHeight: 150 }}>
                  <ShieldCheck size={20} color={r?.total_experiments ? 'var(--success)' : 'var(--muted)'} />
                  <span style={{ color: 'var(--muted)', fontSize: 13 }}>
                    {r?.total_experiments ? 'No failures in any experiment.' : 'Run the experiments to collect evidence.'}
                  </span>
                </div>
              )}
            </section>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {CARDS.map((c, i) => (
              <motion.div key={c.to} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }}>
                <Link to={c.to} className="card hover-lift flex flex-col gap-3 h-full">
                  <span style={{ width: 36, height: 36, borderRadius: 10, display: 'grid', placeItems: 'center', background: 'var(--accent-soft)', border: '1px solid var(--accent-border)' }}>
                    <c.icon size={16} color="var(--accent)" />
                  </span>
                  <div className="page-title">{c.title}</div>
                  <p style={{ fontSize: 13, flex: 1, color: 'var(--muted)' }}>{c.text}</p>
                  <span className="mono flex items-center gap-1" style={{ fontSize: 11.5, color: 'var(--accent)' }}>Open <ArrowRight size={11} /></span>
                </Link>
              </motion.div>
            ))}
          </div>

          <section className="panel" style={{ padding: 24 }}>
            <div className="kpi-label" style={{ marginBottom: 12 }}>Invariants checked on committed state</div>
            <div className="flex flex-wrap gap-2">
              {server.invariants.length ? server.invariants.map(i => <span key={i} className="tag">{i}</span>)
                : <span style={{ color: 'var(--muted)' }}>None: this server is not sandboxed, so outcomes are UNKNOWN.</span>}
            </div>
          </section>
        </div>
      )}
    </NeedServer>
  )
}
