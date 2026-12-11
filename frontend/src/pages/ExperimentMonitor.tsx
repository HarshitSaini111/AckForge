import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Play, RefreshCw, Shuffle } from 'lucide-react'
import { api, errorMessage } from '../api/client'
import { useWorkspace } from '../context/WorkspaceContext'
import { useToast } from '../context/ToastContext'
import ExperimentDrawer from '../components/console/ExperimentDrawer'
import { Mono, NeedServer, OUTCOME, OutcomeChip, PageHeader, PATTERN_LABEL, Progress, Spinner } from '../components/console/ui'
import type { ExperimentSummary, Outcome, Pattern } from '../types'

const ALL_PATTERNS: Pattern[] = ['sequential', 'reverse', 'concurrent', 'repeated', 'probe']

export default function ExperimentMonitor() {
  const { server, serverId, run, startRun } = useWorkspace()
  const qc = useQueryClient()
  const { toast } = useToast()
  const [params, setParams] = useSearchParams()
  const focus = params.get('focus')
  const [seed, setSeed] = useState<number>(server?.scenario_seed ?? 42)
  const [patterns, setPatterns] = useState<Pattern[]>(ALL_PATTERNS)
  const running = run?.status === 'running' && run.server_id === serverId

  const experiments = useQuery({
    queryKey: ['experiments', serverId], queryFn: () => api.experiments(serverId!), enabled: !!server,
  })
  // latest experiment per scenario, from finished experiments plus the live run
  const latest = useMemo(() => {
    const m = new Map<string, ExperimentSummary>()
    for (const e of [...(experiments.data ?? []), ...(run?.server_id === serverId ? run.experiments : [])]) m.set(e.scenario_id, e)
    return m
  }, [experiments.data, run, serverId])

  const regenerate = useMutation({
    mutationFn: () => api.generate(serverId!, seed, patterns),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['server', serverId] }); toast('Scenarios regenerated', 'success', `seed ${seed}`) },
    onError: err => toast('Could not generate scenarios', 'error', errorMessage(err)),
  })
  const launch = async (ids?: string[]) => {
    try { await startRun(ids) } catch (err) { toast('Run failed to start', 'error', errorMessage(err)) }
  }

  const liveCounts = useMemo(() => {
    const c: Partial<Record<Outcome, number>> = {}
    latest.forEach(e => { c[e.outcome_class] = (c[e.outcome_class] ?? 0) + 1 })
    return c
  }, [latest])
  const scenarios = server?.scenarios ?? []
  const done = run?.experiments.length ?? 0

  return (
    <div>
      <NeedServer>
        {server && (
          <>
            <PageHeader
              kicker="Step 4 · Experiments"
              title={<>{scenarios.length} generated scenarios</>}
              sub="Every scenario runs on a fresh server process with a fresh database. Pass/fail comes from the committed state, not from what the tools answered."
              actions={
                <button className="btn btn-primary" disabled={running || !scenarios.length} onClick={() => launch()}>
                  {running ? <><Spinner size={13} /> Running…</> : <><Play size={13} /> Run all {scenarios.length}</>}
                </button>
              }
            />

            <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]" style={{ marginBottom: 24 }}>
              <form className="panel flex flex-col gap-3" onSubmit={e => { e.preventDefault(); regenerate.mutate() }}>
                <div className="kpi-label">Generator</div>
                <div className="flex items-end gap-3">
                  <div style={{ width: 120 }}>
                    <label className="form-label" htmlFor="seed">Seed</label>
                    <input id="seed" className="form-input mono" type="number" min={0} value={seed}
                           onChange={e => setSeed(Math.max(0, Number(e.target.value) || 0))} />
                  </div>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSeed(Math.floor(Math.random() * 10000))}
                          aria-label="Random seed"><Shuffle size={12} /></button>
                </div>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Patterns">
                  {ALL_PATTERNS.map(p => {
                    const on = patterns.includes(p)
                    return (
                      <button key={p} type="button" aria-pressed={on}
                              className={`btn btn-sm ${on ? 'btn-outline' : 'btn-ghost'}`}
                              style={on ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : { opacity: 0.6 }}
                              onClick={() => setPatterns(on ? patterns.filter(x => x !== p) : [...patterns, p])}>
                        {p}
                      </button>
                    )
                  })}
                </div>
                <button className="btn btn-outline btn-sm" type="submit" disabled={regenerate.isPending || running || !patterns.length}
                        style={{ width: 'fit-content' }}>
                  {regenerate.isPending ? <Spinner size={12} /> : <RefreshCw size={12} />} Regenerate
                </button>
              </form>

              <div className="panel">
                <div className="flex items-center justify-between" style={{ marginBottom: 12 }}>
                  <div className="kpi-label">{run && run.server_id === serverId ? `Run ${run.id}` : latest.size ? 'Latest result per scenario' : 'No run yet'}</div>
                  {running && <span className="flex items-center gap-2 mono text-muted" style={{ fontSize: 11 }}>
                    <span className="live-dot" /> {run?.current}
                  </span>}
                </div>
                <Progress value={run && run.server_id === serverId ? done : latest.size} total={run && run.server_id === serverId ? run.total : scenarios.length || 1}
                          tone={liveCounts.invariant_violation ? 'linear-gradient(90deg, var(--peach), var(--danger))' : 'var(--grad)'} />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3" style={{ marginTop: 16 }}>
                  {(Object.keys(OUTCOME) as Outcome[]).map(o => (
                    <div key={o}>
                      <div className="kpi-label">{OUTCOME[o].label}</div>
                      <motion.div key={liveCounts[o] ?? 0} initial={{ scale: 1.25, opacity: 0.5 }} animate={{ scale: 1, opacity: 1 }}
                                  className="kpi-value" style={{ color: liveCounts[o] ? OUTCOME[o].color : 'var(--muted)' }}>
                        {liveCounts[o] ?? 0}
                      </motion.div>
                    </div>
                  ))}
                </div>
                {!running && latest.size > 0 && (
                  <Link to="/report" className="btn btn-primary btn-sm" style={{ marginTop: 16 }}>
                    Open reliability report <ArrowRight size={12} />
                  </Link>
                )}
              </div>
            </div>

            <div className="panel scroll-x" style={{ padding: 0 }}>
              <table className="table">
                <thead>
                  <tr><th>id</th><th>scenario</th><th>pattern</th><th>steps</th><th>latest outcome</th><th>time</th><th /></tr>
                </thead>
                <tbody>
                  <AnimatePresence initial={false}>
                    {scenarios.map(s => {
                      const e = latest.get(s.id)
                      const isCurrent = running && run?.current === s.id
                      return (
                        <motion.tr key={s.id} layout className={e ? 'row-button' : undefined} tabIndex={e ? 0 : -1}
                                   onClick={() => e && setParams({ focus: e.id })}
                                   onKeyDown={ev => { if (e && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); setParams({ focus: e.id }) } }}
                                   style={isCurrent ? { background: 'rgba(167,139,250,0.06)' } : undefined}>
                          <td><Mono muted>{s.id}</Mono></td>
                          <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{s.name}</td>
                          <td><span className="chip chip-neutral">{PATTERN_LABEL[s.pattern]}</span></td>
                          <td>{s.steps.filter(x => !x.setup).length}{s.steps.some(x => x.setup) ? ' +setup' : ''}</td>
                          <td>{isCurrent ? <span className="flex items-center gap-2 text-muted"><Spinner size={12} /> running</span>
                              : e ? <OutcomeChip outcome={e.outcome_class} /> : <Mono muted>—</Mono>}</td>
                          <td><Mono muted>{e ? `${Math.round(e.duration_ms)} ms` : ''}</Mono></td>
                          <td>
                            <button className="btn btn-ghost btn-sm" disabled={running} aria-label={`Run ${s.id}`}
                                    onClick={ev => { ev.stopPropagation(); launch([s.id]) }}>
                              <Play size={11} />
                            </button>
                          </td>
                        </motion.tr>
                      )
                    })}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
            <ExperimentDrawer id={focus} onClose={() => setParams({})} />
          </>
        )}
      </NeedServer>
    </div>
  )
}
