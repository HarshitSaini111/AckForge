import { useEffect } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Fingerprint, Minimize2, RotateCcw, X, XCircle } from 'lucide-react'
import { api, errorMessage } from '../../api/client'
import type { Experiment, LedgerRow } from '../../types'
import { Mono, OUTCOME, OutcomeChip, PATTERN_LABEL, Spinner } from './ui'

function Timeline({ exp }: { exp: Experiment }) {
  const ledger = exp.state?.ledger ?? []
  const t0 = Math.min(...exp.events.map(e => e.start_ms))
  const t1 = Math.max(...exp.events.map(e => e.end_ms), ...ledger.map(l => l.at_ms))
  const span = Math.max(t1 - t0, 1)
  const pct = (ms: number) => `${((ms - t0) / span) * 100}%`
  return (
    <div>
      <div className="gantt">
        {exp.events.map(ev => {
          const rows = ledger.filter(l => l.step === ev.step)
          return (
            <div key={ev.step} className="gantt-row">
              <div className="gantt-label" title={JSON.stringify(ev.args)}>
                {ev.setup ? 'setup · ' : ''}{ev.tool}
              </div>
              <div className="gantt-track">
                <motion.div
                  className={`gantt-bar${ev.setup ? ' setup' : ev.claimed_success ? '' : ' fail'}`}
                  style={{ left: pct(ev.start_ms) }}
                  initial={{ width: 0 }} animate={{ width: `calc(${pct(ev.end_ms)} - ${pct(ev.start_ms)})` }}
                  transition={{ duration: 0.6, delay: ev.step * 0.08, ease: [0.16, 1, 0.3, 1] }}
                  title={`${ev.tool}: ${(ev.end_ms - ev.start_ms).toFixed(1)} ms, ${ev.claimed_success ? 'claimed success' : 'reported failure'}`}
                />
                {rows.map(l => <span key={l.seq} className="gantt-tick" style={{ left: pct(l.at_ms) }} title={`${l.op} ${l.tbl} ${l.row_id}`} />)}
              </div>
            </div>
          )
        })}
        {ledger.some(l => l.step === undefined) && (
          <div className="gantt-row">
            <div className="gantt-label" style={{ color: 'var(--danger)' }}>interleaved commits</div>
            <div className="gantt-track">
              {ledger.filter(l => l.step === undefined).map(l =>
                <span key={l.seq} className="gantt-tick" style={{ left: pct(l.at_ms) }} title={`${l.op} ${l.tbl} ${l.row_id}`} />)}
            </div>
          </div>
        )}
      </div>
      <div className="gantt-axis" style={{ marginTop: 6 }}><span>0 ms</span><span>{span.toFixed(1)} ms</span></div>
      <p className="text-muted" style={{ fontSize: 12, marginTop: 8 }}>
        Bars are MCP calls as the client saw them. Red ticks are rows committed in the database, read from the trigger-written
        ledger. Overlapping bars ran concurrently.
      </p>
    </div>
  )
}

function Diff({ row }: { row: LedgerRow }) {
  const keys = Array.from(new Set([...Object.keys(row.before ?? {}), ...Object.keys(row.after ?? {})])).filter(k => k !== 'id')
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1">
      {keys.map(k => {
        const b = row.before?.[k], a = row.after?.[k]
        if (row.op === 'UPDATE' && b === a) return null
        return (
          <span key={k} className="mono" style={{ fontSize: 11, letterSpacing: 0 }}>
            {k}=
            {row.op !== 'INSERT' && <span className="diff-del">{String(b)}</span>}
            {row.op !== 'INSERT' && row.op !== 'DELETE' && '→'}
            {row.op !== 'DELETE' && <span className="diff-add">{String(a)}</span>}
          </span>
        )
      })}
    </span>
  )
}

function Body({ exp }: { exp: Experiment }) {
  const replay = useMutation({ mutationFn: () => api.replay(exp.id) })
  const reduce = useMutation({ mutationFn: () => api.reduce(exp.id) })
  const v = exp.verification
  return (
    <div className="flex flex-col gap-6">
      <header>
        <div className="flex flex-wrap items-center gap-2" style={{ marginBottom: 10 }}>
          <OutcomeChip outcome={exp.outcome_class} />
          <span className="chip chip-neutral">{PATTERN_LABEL[exp.pattern]} · {exp.pattern}</span>
          <span className="chip chip-neutral">seed {exp.seed}</span>
        </div>
        <h2 className="display-md">{exp.scenario_name}</h2>
        <div className="flex items-center gap-2 text-muted" style={{ marginTop: 8, fontSize: 12 }}>
          <Fingerprint size={13} /> <Mono muted>{exp.id} · {exp.reproducibility_token}</Mono>
        </div>
      </header>

      <section className="panel">
        <div className="kpi-label" style={{ marginBottom: 14 }}>Timeline · {exp.duration_ms} ms incl. server start</div>
        <Timeline exp={exp} />
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="panel">
          <div className="kpi-label" style={{ marginBottom: 12 }}>Invariants (committed state)</div>
          {v.invariant_results.length ? (
            <ul className="flex flex-col gap-2">
              {v.invariant_results.map(r => (
                <li key={r.invariant} className="flex items-start gap-2">
                  {r.passed ? <CheckCircle2 size={14} style={{ color: 'var(--success)', marginTop: 2 }} />
                            : <XCircle size={14} style={{ color: 'var(--danger)', marginTop: 2 }} />}
                  <span>
                    <span className="mono" style={{ letterSpacing: 0 }}>{r.invariant}</span>
                    {!r.passed && <span className="block text-muted" style={{ fontSize: 12 }}>broken for {r.offenders.join(', ')}</span>}
                  </span>
                </li>
              ))}
            </ul>
          ) : <p className="text-muted">{v.reason}</p>}
          {v.claim_findings.map(c => (
            <p key={c.detail} style={{ color: 'var(--warning)', fontSize: 12, marginTop: 10 }}>{c.detail}</p>
          ))}
        </div>
        <div className="panel">
          <div className="kpi-label" style={{ marginBottom: 12 }}>Final committed stock</div>
          {exp.state ? (
            <table className="table">
              <thead><tr><th>product</th><th>total</th><th>available</th><th>reserved</th></tr></thead>
              <tbody>
                {exp.state.products.map(p => {
                  const bad = p.available + p.reserved !== p.total || p.available < 0 || p.reserved < 0
                  return (
                    <tr key={p.id}>
                      {[p.id, p.total, p.available, p.reserved].map((v, i) =>
                        <td key={i} style={bad ? { color: 'var(--danger)' } : undefined}>{v}</td>)}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          ) : <p className="text-muted">No state access for this server.</p>}
        </div>
      </section>

      <section className="panel">
        <div className="kpi-label" style={{ marginBottom: 12 }}>Tool calls (what the server claimed)</div>
        <div className="scroll-x">
          <table className="table">
            <thead><tr><th>#</th><th>tool</th><th>args</th><th>response</th></tr></thead>
            <tbody>
              {exp.events.map(e => (
                <tr key={e.step}>
                  <td>{e.step}{e.setup ? ' · setup' : ''}</td>
                  <td>{e.tool}</td>
                  <td style={{ fontSize: 11 }}>{JSON.stringify(e.args)}</td>
                  <td style={{ fontSize: 11, color: e.claimed_success ? undefined : 'var(--warning)' }}>{JSON.stringify(e.response)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {exp.state && (
        <section className="panel">
          <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: 12 }}>
            <div className="kpi-label">Effect ledger (what was committed) · {exp.state.ledger.length} rows</div>
            <Mono muted>chain {exp.state.ledger_digest}</Mono>
          </div>
          <div className="scroll-x">
            <table className="table">
              <thead><tr><th>seq</th><th>step</th><th>op</th><th>row</th><th>change</th><th>checksum</th></tr></thead>
              <tbody>
                {exp.state.ledger.map(l => (
                  <tr key={l.seq}>
                    <td>{l.seq}</td>
                    <td style={{ color: l.step === undefined ? 'var(--danger)' : undefined }}>{l.step ?? 'overlap'}</td>
                    <td>{l.op}</td>
                    <td>{l.tbl}/{l.row_id}</td>
                    <td><Diff row={l} /></td>
                    <td style={{ fontSize: 11, color: 'var(--muted)' }}>{l.checksum}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="grid gap-4 md:grid-cols-2">
        <div className="panel">
          <div className="kpi-label" style={{ marginBottom: 8 }}>Replay</div>
          <p className="text-muted" style={{ marginBottom: 12 }}>Run the same schedule on a fresh sandbox and compare outcome and ledger hash.</p>
          <button className="btn btn-outline btn-sm" onClick={() => replay.mutate()} disabled={replay.isPending}>
            {replay.isPending ? <Spinner size={12} /> : <RotateCcw size={12} />} Replay
          </button>
          {replay.data && (
            <div style={{ marginTop: 12 }} className="flex flex-col gap-1">
              <span style={{ color: replay.data.outcome_reproduced ? 'var(--success)' : 'var(--danger)' }}>
                Outcome {replay.data.outcome_reproduced ? 'reproduced' : 'differs'}: {OUTCOME[replay.data.replay.outcome_class].label}
              </span>
              <span className="text-muted" style={{ fontSize: 12 }}>
                Ledger {replay.data.ledger_identical ? 'identical' : 'differs'} ({replay.data.replay.ledger_digest ?? 'n/a'})
              </span>
            </div>
          )}
          {replay.isError && <p style={{ color: 'var(--danger)', marginTop: 8 }}>{errorMessage(replay.error)}</p>}
        </div>
        <div className="panel">
          <div className="kpi-label" style={{ marginBottom: 8 }}>Minimal counterexample</div>
          <p className="text-muted" style={{ marginBottom: 12 }}>Drop steps while the failure persists, then test whether it needs concurrency.</p>
          <button className="btn btn-outline btn-sm" onClick={() => reduce.mutate()}
                  disabled={reduce.isPending || exp.outcome_class !== 'invariant_violation'}>
            {reduce.isPending ? <Spinner size={12} /> : <Minimize2 size={12} />} Reduce
          </button>
          {reduce.data && (
            <div style={{ marginTop: 12 }}>
              <div className="mono" style={{ letterSpacing: 0 }}>
                {reduce.data.minimal_steps.filter(s => !s.setup).map(s => s.tool).join(reduce.data.needs_concurrency ? ' ∥ ' : ' → ')}
              </div>
              <p className="text-muted" style={{ fontSize: 12, marginTop: 6 }}>
                {reduce.data.original_size} → {reduce.data.minimal_size} steps after {reduce.data.trials.length} trial runs.
                {reduce.data.needs_concurrency ? ' Passes when serialized: this is a race.' : ' Fails without concurrency too.'}
              </p>
            </div>
          )}
          {reduce.isError && <p style={{ color: 'var(--danger)', marginTop: 8 }}>{errorMessage(reduce.error)}</p>}
        </div>
      </section>
    </div>
  )
}

export default function ExperimentDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const q = useQuery({ queryKey: ['experiment', id], queryFn: () => api.experiment(id!), enabled: !!id })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <AnimatePresence>
      {id && (
        <>
          <motion.div className="drawer-backdrop" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.aside className="drawer" role="dialog" aria-modal="true" aria-label="Experiment evidence" data-lenis-prevent
                        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}>
            <button className="btn btn-ghost btn-sm" onClick={onClose} style={{ position: 'absolute', top: 18, right: 18 }} aria-label="Close">
              <X size={14} />
            </button>
            {q.data ? <Body exp={q.data} /> : q.isError ? <p style={{ color: 'var(--danger)' }}>{errorMessage(q.error)}</p>
              : <div className="flex items-center gap-2 text-muted"><Spinner /> Loading evidence…</div>}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
