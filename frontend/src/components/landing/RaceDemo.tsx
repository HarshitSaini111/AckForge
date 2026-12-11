import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react'

/** Replays the real lost update AckForge found (seed 42), next to the fixed server. */
const RUNS = {
  buggy: {
    lanes: [
      { tool: 'reserve_stock(9)', read: 'read available = 10', write: 'write available=1, reserved=9', ok: true },
      { tool: 'transfer_stock(6)', read: 'read available = 10', write: 'write available=4, total=4', ok: true },
    ],
    state: { total: 4, available: 4, reserved: 9 },
    verdict: 'available + reserved ≠ total',
    note: 'Both calls read before either wrote. transfer_stock overwrote the reservation with its stale value.',
  },
  reference: {
    lanes: [
      { tool: 'reserve_stock(9)', read: 'UPDATE … WHERE available ≥ 9', write: 'committed', ok: true },
      { tool: 'transfer_stock(6)', read: 'UPDATE … WHERE available ≥ 6', write: 'refused: 1 < 6', ok: false },
    ],
    state: { total: 10, available: 1, reserved: 9 },
    verdict: 'every invariant holds',
    note: 'Check and write are one statement, so there is no window to interleave in. The second call is refused.',
  },
} as const

export default function RaceDemo() {
  const [mode, setMode] = useState<keyof typeof RUNS>('buggy')
  const [tick, setTick] = useState(0)
  const [phase, setPhase] = useState(0) // 0 start, 1 reads, 2 writes, 3 verdict
  const run = RUNS[mode]

  useEffect(() => {
    setPhase(0)
    const ts = [setTimeout(() => setPhase(1), 350), setTimeout(() => setPhase(2), 1500), setTimeout(() => setPhase(3), 2400)]
    return () => ts.forEach(clearTimeout)
  }, [mode, tick])

  const bad = mode === 'buggy'
  return (
    <div className="card glow-card" style={{ padding: 0, overflow: 'hidden' }}>
      <div className="flex flex-wrap items-center justify-between gap-3" style={{ padding: '16px 20px', borderBottom: '1px solid var(--line)' }}>
        <div className="flex gap-1 inset" style={{ padding: 3, borderRadius: 99 }} role="tablist" aria-label="Server">
          {(['buggy', 'reference'] as const).map(m => (
            <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
                    className={`btn btn-sm ${mode === m ? 'btn-primary' : 'btn-ghost'}`} style={{ height: 30 }}>
              {m === 'buggy' ? 'Seeded-bugs server' : 'Reference server'}
            </button>
          ))}
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => setTick(t => t + 1)}><RotateCcw size={13} /> Replay</button>
      </div>

      <div style={{ padding: '26px 20px' }} className="flex flex-col gap-5">
        <div className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>A ∥ B · two MCP calls in the same instant · seed 42</div>
        {run.lanes.map((l, i) => (
          <div key={l.tool + mode} className="grid items-center gap-3" style={{ gridTemplateColumns: 'minmax(120px, 160px) 1fr' }}>
            <span className="mono" style={{ fontSize: 12.5 }}>{l.tool}</span>
            <div className="relative" style={{ height: 34 }}>
              <div style={{ position: 'absolute', inset: '15px 0 auto', height: 2, background: 'var(--line)', borderRadius: 2 }} />
              <motion.div
                style={{ position: 'absolute', top: 9, left: 0, height: 14, borderRadius: 99, background: 'linear-gradient(90deg, rgba(167,139,250,.6), rgba(240,166,202,.6))', boxShadow: '0 0 18px rgba(167,139,250,.4)' }}
                initial={{ width: 0 }} animate={{ width: phase >= 2 ? (bad ? '92%' : i === 0 ? '38%' : '46%') : phase >= 1 ? '40%' : 0 }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              />
              <AnimatePresence>
                {phase >= 1 && (
                  <motion.span key="r" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                               className="mono" style={{ position: 'absolute', left: 4, top: -12, fontSize: 11, color: 'var(--ink-2)' }}>{l.read}</motion.span>
                )}
                {phase >= 2 && (
                  <motion.span key="w" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                               className="mono" style={{ position: 'absolute', right: 0, top: 22, fontSize: 11,
                                 color: bad ? 'var(--danger)' : l.ok ? 'var(--success)' : 'var(--warning)' }}>{l.write}</motion.span>
                )}
              </AnimatePresence>
            </div>
          </div>
        ))}

        <AnimatePresence mode="wait">
          {phase >= 3 && (
            <motion.div key={mode + tick} initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                        className="inset flex flex-wrap items-center justify-between gap-4"
                        style={{ padding: 18, marginTop: 8, borderColor: bad ? 'var(--danger-border)' : 'var(--success-border)',
                                 boxShadow: bad ? '0 0 50px -20px var(--danger)' : '0 0 50px -20px var(--success)' }}>
              <div>
                <div className="kpi-label" style={{ marginBottom: 6 }}>Committed state, read from the database</div>
                <div className="mono" style={{ fontSize: 15 }}>
                  total={run.state.total} · available={run.state.available} · reserved={run.state.reserved}
                </div>
                <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 6, maxWidth: 520 }}>{run.note}</p>
              </div>
              <span className={`chip ${bad ? 'chip-danger' : 'chip-success'}`} style={{ height: 30, fontSize: 12 }}>
                {bad ? <XCircle size={13} /> : <CheckCircle2 size={13} />} {run.verdict}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
