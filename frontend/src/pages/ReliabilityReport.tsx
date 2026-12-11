import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { AlertTriangle, ArrowRight, CheckCircle2, Download, HelpCircle, Lightbulb, ShieldCheck, XCircle } from 'lucide-react'
import { api } from '../api/client'
import { useWorkspace } from '../context/WorkspaceContext'
import { Mono, NeedServer, OUTCOME, PageHeader, PATTERN_LABEL, Spinner, Stat } from '../components/console/ui'
import type { Outcome, Report } from '../types'

const SEV_CHIP = { critical: 'chip-danger', high: 'chip-warning', medium: 'chip-neutral' } as const
const CLAIM_ICON = {
  verified: <CheckCircle2 size={14} style={{ color: 'var(--success)' }} />,
  refuted: <XCircle size={14} style={{ color: 'var(--danger)' }} />,
  untested: <HelpCircle size={14} style={{ color: 'var(--muted)' }} />,
  unknown: <HelpCircle size={14} style={{ color: 'var(--muted)' }} />,
}

function download(report: Report) {
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `ackforge-report-${report.server_id}.json`
  a.click()
  URL.revokeObjectURL(a.href)
}

export default function ReliabilityReport() {
  const { server, serverId } = useWorkspace()
  const q = useQuery({ queryKey: ['report', serverId], queryFn: () => api.report(serverId!), enabled: !!server })
  const r = q.data

  return (
    <div>
      <NeedServer>
        {server && !r && <div className="flex items-center gap-2 text-muted"><Spinner /> Building report…</div>}
        {server && r && (
          <>
            <PageHeader
              kicker="Step 5 · Reliability report"
              title={r.findings.length ? <>{r.findings.length} interaction failures found</> : r.total_experiments ? 'No failures found' : 'No evidence yet'}
              sub={r.total_experiments
                ? <>Built from {r.total_experiments} experiments on {r.server_name}. Every finding links to the experiments that prove it.</>
                : <>Run the experiments first. AckForge only reports what it has evidence for.</>}
              actions={r.total_experiments ? (
                <button className="btn btn-outline" onClick={() => download(r)}><Download size={13} /> Export JSON</button>
              ) : <Link to="/experiments" className="btn btn-primary">Run experiments <ArrowRight size={13} /></Link>}
            />

            {r.total_experiments > 0 && (
              <>
                <div className="kpis" style={{ marginBottom: 28 }}>
                  {(Object.keys(OUTCOME) as Outcome[]).map(o => (
                    <Stat key={o} label={OUTCOME[o].label} value={r.outcomes[o] ?? 0} tone={r.outcomes[o] ? OUTCOME[o].color : undefined} />
                  ))}
                </div>

                <section style={{ marginBottom: 32 }}>
                  <div className="section-label" style={{ marginBottom: 12 }}>Findings</div>
                  {r.findings.length === 0 && (
                    <div className="panel flex items-center gap-3">
                      <ShieldCheck size={18} color="var(--success)" />
                      <span>Every invariant held in every experiment. This is evidence for these scenarios, not a proof of correctness.</span>
                    </div>
                  )}
                  <div className="flex flex-col gap-3">
                    {r.findings.map((f, i) => (
                      <motion.article key={f.id} className={`card severity-${f.severity}`}
                                      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                        <div className="flex flex-wrap items-center gap-2" style={{ marginBottom: 10 }}>
                          <span className={`chip ${SEV_CHIP[f.severity]}`}>{f.severity}</span>
                          <span className="chip chip-neutral">{PATTERN_LABEL[f.pattern]} {f.pattern}</span>
                          <Mono muted>{f.id}</Mono>
                        </div>
                        <div className="mono" style={{ fontSize: 14, letterSpacing: '0.02em', marginBottom: 10 }}>{f.scenario}</div>
                        <div className="grid gap-4 md:grid-cols-2">
                          <div>
                            <div className="kpi-label" style={{ marginBottom: 6 }}>Broken invariants</div>
                            <ul className="flex flex-col gap-1">
                              {f.broken_invariants.map(b => <li key={b} className="flex items-center gap-2">
                                <AlertTriangle size={12} style={{ color: 'var(--danger)' }} /><Mono>{b}</Mono></li>)}
                              {f.claim_findings.map(c => <li key={c} style={{ color: 'var(--warning)', fontSize: 12 }}>{c}</li>)}
                            </ul>
                          </div>
                          <div>
                            <div className="kpi-label flex items-center gap-1.5" style={{ marginBottom: 6 }}>
                              <Lightbulb size={12} /> {f.recommendation.title}
                            </div>
                            <p className="text-muted" style={{ fontSize: 13 }}>{f.recommendation.detail}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2" style={{ marginTop: 14 }}>
                          {f.experiment_ids.map(id => (
                            <Link key={id} to={`/experiments?focus=${id}`} className="btn btn-ghost btn-sm">{id} <ArrowRight size={11} /></Link>
                          ))}
                        </div>
                      </motion.article>
                    ))}
                  </div>
                </section>

                <div className="grid gap-4 lg:grid-cols-2">
                  <section className="panel">
                    <div className="section-label" style={{ marginBottom: 6 }}>Annotation claims</div>
                    <p className="text-muted" style={{ fontSize: 12, marginBottom: 12 }}>
                      MCP hints are untrusted. Retry experiments test <span className="mono">idempotentHint</span>; probes test
                      <span className="mono"> readOnlyHint</span>.
                    </p>
                    <table className="table">
                      <thead><tr><th>tool</th><th>hint</th><th>result</th></tr></thead>
                      <tbody>
                        {r.annotation_checks.map(c => (
                          <tr key={c.tool + c.hint}>
                            <td>{c.tool}</td><td>{c.hint}</td>
                            <td><span className="flex items-center gap-2" style={{ color: c.status === 'refuted' ? 'var(--danger)' : undefined }}>
                              {CLAIM_ICON[c.status]} {c.status}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </section>
                  <section className="panel">
                    <div className="section-label" style={{ marginBottom: 6 }}>Order dependence</div>
                    <p className="text-muted" style={{ fontSize: 12, marginBottom: 12 }}>
                      Pairs where both orders are valid but leave a different final state.
                    </p>
                    {r.order_dependent.length ? (
                      <ul className="flex flex-col gap-3">
                        {r.order_dependent.map(o => (
                          <li key={o.tools.join()}>
                            <Mono>{o.tools.join(' ⇄ ')}</Mono>
                            <p className="text-muted" style={{ fontSize: 12, marginTop: 2 }}>{o.detail}</p>
                          </li>
                        ))}
                      </ul>
                    ) : <p className="text-muted">None found.</p>}
                  </section>
                </div>
              </>
            )}
          </>
        )}
        {q.isFetching && r && <span className="sr-only">Refreshing</span>}
      </NeedServer>
    </div>
  )
}
