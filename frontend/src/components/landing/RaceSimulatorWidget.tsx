import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Play, RotateCcw, AlertTriangle, ShieldCheck, Database, GitMerge, CheckCircle, ArrowRight } from 'lucide-react'

export default function RaceSimulatorWidget() {
  const [step, setStep] = useState<number>(0)
  const [running, setRunning] = useState<boolean>(false)

  const runSimulation = () => {
    setRunning(true)
    setStep(1)
    setTimeout(() => setStep(2), 1200)
    setTimeout(() => setStep(3), 2600)
    setTimeout(() => {
      setStep(4)
      setRunning(false)
    }, 4000)
  }

  const resetSimulation = () => {
    setStep(0)
    setRunning(false)
  }

  return (
    <div className="glass-card p-6 md:p-8 relative overflow-hidden border border-border-subtle/80 shadow-[0_25px_60px_rgba(0,0,0,0.7)]">
      {/* Background glow accent */}
      <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-cyan-primary/10 blur-[90px] pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-violet-primary/10 blur-[90px] pointer-events-none" />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-primary/10 border border-cyan-primary/30 flex items-center justify-center shadow-[0_0_20px_rgba(0,240,255,0.25)]">
            <GitMerge className="text-cyan-primary" size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display font-bold text-lg text-text-primary">Interactive Race Condition Simulator</h3>
              <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-cyan-primary/10 border border-cyan-primary/30 text-cyan-primary">
                CANONICAL PoC-1
              </span>
            </div>
            <p className="text-text-muted text-xs">Watch why individually passing tools fail catastrophically under concurrency</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {step > 0 && (
            <button
              onClick={resetSimulation}
              disabled={running}
              className="btn-secondary py-2 px-3 text-xs"
            >
              <RotateCcw size={13} />
              Reset State
            </button>
          )}
          <button
            onClick={runSimulation}
            disabled={running}
            className="btn-primary py-2 px-4 text-xs font-bold"
          >
            {running ? (
              <>Simulating Collision...</>
            ) : (
              <>
                <Play size={13} />
                Simulate Concurrent Execution
              </>
            )}
          </button>
        </div>
      </div>

      {/* Visualization Canvas */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 mb-6">
        {/* Agent A: reserve_stock(7) */}
        <div className="md:col-span-4 rounded-xl bg-surface-low/80 border border-white/5 p-4 relative transition-all">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full dot-cyan animate-pulse-glow" />
              <span className="font-mono text-xs font-bold text-cyan-primary">Agent Alpha</span>
            </div>
            <span className="font-mono text-[10px] text-text-muted">Thread #1</span>
          </div>
          <div className="font-mono text-xs px-2.5 py-1.5 rounded-lg bg-surface-high/60 border border-border-subtle text-text-primary mb-3">
            reserve_stock(qty: 7)
          </div>

          <div className="space-y-1.5 text-[11px] font-mono">
            <div className={`flex items-center justify-between ${step >= 1 ? 'text-cyan-primary' : 'text-text-muted'}`}>
              <span>1. Read stock</span>
              <span>{step >= 1 ? '10 available' : 'idle'}</span>
            </div>
            <div className={`flex items-center justify-between ${step >= 2 ? 'text-emerald-signal' : 'text-text-muted'}`}>
              <span>2. Check: 10 &gt;= 7</span>
              <span>{step >= 2 ? 'PASSED ✓' : 'waiting'}</span>
            </div>
            <div className={`flex items-center justify-between ${step >= 2 ? 'text-cyan-primary' : 'text-text-muted'}`}>
              <span>3. Commit reserve</span>
              <span>{step >= 2 ? '+7 reserved' : 'idle'}</span>
            </div>
          </div>
        </div>

        {/* Central Database Core */}
        <div className="md:col-span-4 rounded-xl bg-surface-high/40 border border-white/10 p-4 text-center relative flex flex-col justify-between overflow-hidden">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Database size={15} className="text-violet-primary" />
            <span className="font-mono text-xs font-bold text-text-primary uppercase tracking-wider">PostgreSQL Sandbox State</span>
          </div>

          <div className="my-2 p-3 rounded-lg bg-black/50 border border-white/10 space-y-1.5 font-mono text-xs">
            <div className="flex justify-between text-text-muted">
              <span>Total Units:</span>
              <span className="font-bold text-text-primary">{step >= 3 ? '5' : '10'}</span>
            </div>
            <div className="flex justify-between text-text-muted">
              <span>Available Units:</span>
              <motion.span
                key={step}
                animate={step === 4 ? { scale: [1, 1.25, 1], color: ['#EF4444', '#ffffff', '#EF4444'] } : {}}
                className={`font-bold ${step === 0 ? 'text-emerald-signal' : step === 1 ? 'text-cyan-primary' : step === 2 ? 'text-amber-signal' : 'text-rose-signal'}`}
              >
                {step === 0 ? '10' : step === 1 ? '10' : step === 2 ? '3' : '-2 (CORRUPTED)'}
              </motion.span>
            </div>
            <div className="flex justify-between text-text-muted">
              <span>Reserved Units:</span>
              <span className="font-bold text-cyan-primary">{step >= 2 ? '7' : '0'}</span>
            </div>
          </div>

          <div className="text-[10px] font-mono text-text-muted">
            {step === 0 && 'Ready • Awaiting Concurrent Workflows'}
            {step === 1 && '⚡ Concurrently Reading Stale Snapshot'}
            {step === 2 && 'Thread A Committed • Thread B Stale'}
            {step >= 3 && '💥 Both Committed Against Stale Value!'}
          </div>
        </div>

        {/* Agent B: transfer_stock(5) */}
        <div className="md:col-span-4 rounded-xl bg-surface-low/80 border border-white/5 p-4 relative transition-all">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full dot-violet animate-pulse-glow" />
              <span className="font-mono text-xs font-bold text-violet-primary">Agent Beta</span>
            </div>
            <span className="font-mono text-[10px] text-text-muted">Thread #2</span>
          </div>
          <div className="font-mono text-xs px-2.5 py-1.5 rounded-lg bg-surface-high/60 border border-border-subtle text-text-primary mb-3">
            transfer_stock(qty: 5)
          </div>

          <div className="space-y-1.5 text-[11px] font-mono">
            <div className={`flex items-center justify-between ${step >= 1 ? 'text-violet-primary' : 'text-text-muted'}`}>
              <span>1. Read stock</span>
              <span>{step >= 1 ? '10 available (STALE)' : 'idle'}</span>
            </div>
            <div className={`flex items-center justify-between ${step >= 3 ? 'text-rose-signal font-bold' : 'text-text-muted'}`}>
              <span>2. Check: 10 &gt;= 5</span>
              <span>{step >= 3 ? 'FALSE PASS ✗' : 'waiting'}</span>
            </div>
            <div className={`flex items-center justify-between ${step >= 3 ? 'text-rose-signal' : 'text-text-muted'}`}>
              <span>3. Commit transfer</span>
              <span>{step >= 3 ? '+5 transferred' : 'idle'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Outcome / Verification Banner */}
      <AnimatePresence mode="wait">
        {step === 4 ? (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="rounded-xl border border-rose-signal/40 bg-rose-signal/10 p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="text-rose-signal" size={20} />
                <h4 className="font-display font-bold text-sm text-rose-signal">
                  INVARIANT VIOLATION DETECTED BY ACKFORGE VERIFIER
                </h4>
              </div>
              <span className="font-mono text-xs px-2.5 py-1 rounded bg-black/60 border border-rose-signal/40 text-rose-signal font-bold">
                12 UNITS ALLOCATED / 10 TOTAL
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono pt-1">
              <div className="p-2.5 rounded bg-black/40 border border-white/5">
                <span className="text-text-muted block text-[10px] uppercase">Invariant Violated</span>
                <span className="text-rose-signal font-bold">reserved + transferred &lt;= total</span>
              </div>
              <div className="p-2.5 rounded bg-black/40 border border-white/5">
                <span className="text-text-muted block text-[10px] uppercase">Reduced Counterexample</span>
                <span className="text-cyan-primary font-bold">reserve_stock(7) ∥ transfer_stock(5)</span>
              </div>
              <div className="p-2.5 rounded bg-black/40 border border-white/5">
                <span className="text-text-muted block text-[10px] uppercase">Engine Recommendation</span>
                <span className="text-emerald-signal font-bold">Add Row-Level Lock (SELECT FOR UPDATE)</span>
              </div>
            </div>
          </motion.div>
        ) : step === 0 ? (
          <div className="p-4 rounded-xl border border-white/5 bg-white/[0.02] flex items-center justify-between text-xs text-text-muted font-mono">
            <div className="flex items-center gap-2">
              <ShieldCheck className="text-cyan-primary" size={16} />
              <span>Independent Verification Engine standby. Click <strong>"Simulate Concurrent Execution"</strong> to trigger real-time conflict discovery.</span>
            </div>
            <ArrowRight size={14} className="text-cyan-primary hidden sm:block" />
          </div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
