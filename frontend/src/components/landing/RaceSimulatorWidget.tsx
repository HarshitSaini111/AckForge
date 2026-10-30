import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Play, RotateCcw, AlertTriangle, ShieldCheck, Database, GitMerge, CheckCircle, ArrowRight } from 'lucide-react'

export default function RaceSimulatorWidget() {
  const [step, setStep] = useState<number>(0)
  const [running, setRunning] = useState<boolean>(false)

  const runSimulation = () => {
    setRunning(true)
    setStep(1)
    setTimeout(() => setStep(2), 1000)
    setTimeout(() => setStep(3), 2200)
    setTimeout(() => {
      setStep(4)
      setRunning(false)
    }, 3400)
  }

  const resetSimulation = () => {
    setStep(0)
    setRunning(false)
  }

  return (
    <div className="panel p-6 md:p-8 relative overflow-hidden border-line-strong shadow-2xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-line">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-surface-2 border border-line flex items-center justify-center text-[#00f0ff]">
            <GitMerge size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="mono font-bold text-base text-ink">Interactive Race Collision Visualizer</h3>
              <span className="chip chip-cyan text-[10px]">
                PoC-1 SCENARIO C
              </span>
            </div>
            <p className="text-muted text-xs">Observe why tools passing isolation tests corrupt database state when executed concurrently</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {step > 0 && (
            <button
              onClick={resetSimulation}
              disabled={running}
              className="btn btn-ghost py-2 px-3 text-xs"
            >
              <RotateCcw size={13} />
              <span>Reset State</span>
            </button>
          )}
          <button
            onClick={runSimulation}
            disabled={running}
            className="btn btn-solid py-2 px-4 text-xs font-bold"
          >
            {running ? (
              <>Simulating Collision...</>
            ) : (
              <>
                <Play size={13} />
                <span>Simulate Concurrent Execution</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Visualization Canvas */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 mb-6">
        {/* Agent A: reserve_stock(7) */}
        <div className="md:col-span-4 rounded-xl bg-surface-2 border border-line p-4 relative transition-all">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="live-dot" />
              <span className="mono text-xs font-bold text-[#00f0ff]">Agent Alpha</span>
            </div>
            <span className="mono text-[10px] text-muted">Thread #1</span>
          </div>
          <div className="mono text-xs px-2.5 py-1.5 rounded-lg bg-surface border border-line text-ink mb-3 font-semibold">
            reserve_stock(quantity: 7)
          </div>

          <div className="space-y-1.5 text-[11px] mono">
            <div className={`flex items-center justify-between ${step >= 1 ? 'text-[#00f0ff]' : 'text-muted'}`}>
              <span>1. Read available_stock</span>
              <span>{step >= 1 ? '10 available' : 'idle'}</span>
            </div>
            <div className={`flex items-center justify-between ${step >= 2 ? 'text-[#5cc98b]' : 'text-muted'}`}>
              <span>2. Check: 10 &gt;= 7</span>
              <span>{step >= 2 ? 'PASSED ✓' : 'waiting'}</span>
            </div>
            <div className={`flex items-center justify-between ${step >= 2 ? 'text-[#00f0ff]' : 'text-muted'}`}>
              <span>3. Write: reserve=7, avail=3</span>
              <span>{step >= 2 ? 'COMMITTED' : 'waiting'}</span>
            </div>
          </div>
        </div>

        {/* Central Database Snapshot */}
        <div className="md:col-span-4 rounded-xl bg-surface-2 border border-line p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <Database size={14} className="text-[#5cc98b]" />
                <span className="mono text-xs font-bold text-ink">PostgreSQL State</span>
              </div>
              <span className="mono text-[10px] text-muted">table: inventory</span>
            </div>

            <div className="space-y-2 mt-3 mono text-xs">
              <div className="flex justify-between p-2 rounded bg-surface border border-line">
                <span className="text-muted">Total Stock:</span>
                <span className="text-ink font-bold">10 Units</span>
              </div>
              <div className="flex justify-between p-2 rounded bg-surface border border-line">
                <span className="text-muted">Reserved:</span>
                <span className={`font-bold ${step >= 2 ? 'text-[#e5a84b]' : 'text-muted'}`}>
                  {step >= 2 ? '7 Units' : '0 Units'}
                </span>
              </div>
              <div className="flex justify-between p-2 rounded bg-surface border border-line">
                <span className="text-muted">Transferred:</span>
                <span className={`font-bold ${step >= 3 ? 'text-[#e5a84b]' : 'text-muted'}`}>
                  {step >= 3 ? '5 Units' : '0 Units'}
                </span>
              </div>
              <div className="flex justify-between p-2 rounded bg-surface border border-line">
                <span className="text-muted">Available:</span>
                <span className={`font-bold ${
                  step === 0 ? 'text-ink' :
                  step < 4 ? 'text-[#e5a84b]' : 'text-[#ff6b6b]'
                }`}>
                  {step === 0 ? '10 Units' :
                   step === 1 ? '10 Units (Stale)' :
                   step === 2 ? '3 Units' :
                   step === 3 ? '-2 Units (CORRUPTED)' : '-2 Units'}
                </span>
              </div>
            </div>
          </div>

          {/* Committed Total Indicator */}
          <div className="mt-3 pt-3 border-t border-line text-center">
            <span className="mono text-[11px] text-muted block mb-1">Total Allocated / Warehouse Total</span>
            <span className={`mono text-sm font-bold ${step >= 3 ? 'text-[#ff6b6b]' : 'text-ink'}`}>
              {step < 2 ? '0 / 10 Units' : step === 2 ? '7 / 10 Units' : '12 / 10 Units (OVER-COMMITTED)'}
            </span>
          </div>
        </div>

        {/* Agent B: transfer_stock(5) */}
        <div className="md:col-span-4 rounded-xl bg-surface-2 border border-line p-4 relative transition-all">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#e5a84b] inline-block" />
              <span className="mono text-xs font-bold text-[#e5a84b]">Agent Beta</span>
            </div>
            <span className="mono text-[10px] text-muted">Thread #2</span>
          </div>
          <div className="mono text-xs px-2.5 py-1.5 rounded-lg bg-surface border border-line text-ink mb-3 font-semibold">
            transfer_stock(quantity: 5)
          </div>

          <div className="space-y-1.5 text-[11px] mono">
            <div className={`flex items-center justify-between ${step >= 1 ? 'text-[#ff6b6b]' : 'text-muted'}`}>
              <span>1. Read available_stock</span>
              <span>{step >= 1 ? '10 (STALE READ!)' : 'idle'}</span>
            </div>
            <div className={`flex items-center justify-between ${step >= 3 ? 'text-[#5cc98b]' : 'text-muted'}`}>
              <span>2. Check: 10 &gt;= 5</span>
              <span>{step >= 3 ? 'PASSED (FALSE!)' : 'waiting'}</span>
            </div>
            <div className={`flex items-center justify-between ${step >= 3 ? 'text-[#ff6b6b]' : 'text-muted'}`}>
              <span>3. Write: total=5, avail=-2</span>
              <span>{step >= 3 ? 'OVERCOMMIT WRITE!' : 'waiting'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Authoritative Assertion Result Bar */}
      <AnimatePresence>
        {step >= 4 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="p-4 rounded-xl bg-[#ff6b6b]/10 border border-[#ff6b6b]/30 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-[#ff6b6b]/20 border border-[#ff6b6b]/40 flex items-center justify-center text-[#ff6b6b]">
                <AlertTriangle size={18} />
              </div>
              <div>
                <div className="mono font-bold text-xs text-[#ff6b6b]">
                  INVARIANT ASSERTION FAILED: transferred(5) + reserved(7) = 12 &gt; initial(10)
                </div>
                <div className="text-muted text-xs mt-0.5">
                  Both tools passed API unit tests individually. Combined concurrently, both read stale available=10 without row-level locking.
                </div>
              </div>
            </div>

            <div className="mono text-xs px-3 py-1.5 rounded-lg bg-black/60 border border-line text-[#00f0ff]">
              Reduced Counterexample: reserve(7) ∥ transfer(5)
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
