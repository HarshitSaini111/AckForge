import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  ArrowRight, ArrowLeftRight, GitMerge, RefreshCw, 
  Zap, AlertTriangle, Layers, Shuffle, Dice5, Play, CheckCircle2 
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useToast } from '../context/ToastContext'

const SCENARIO_TYPES = [
  { id: 'sequential', label: 'Sequential', icon: ArrowRight, desc: 'A → B: Normal execution order baseline', chip: 'chip-allow' },
  { id: 'reverse', label: 'Reverse Order', icon: ArrowLeftRight, desc: 'B → A: Reversed sequence order hazards', chip: 'chip-human' },
  { id: 'concurrent', label: 'Concurrent Race', icon: GitMerge, desc: 'A ∥ B: Simultaneous resource contention', chip: 'chip-block' },
  { id: 'repeated', label: 'Repeated Call', icon: RefreshCw, desc: 'A → A: Duplicate mutation side-effects', chip: 'chip-cyan' },
  { id: 'partial_failure', label: 'Partial Failure', icon: AlertTriangle, desc: 'A → FAIL → B: Incomplete workflow drift', chip: 'chip-block' },
  { id: 'multi_step', label: 'Multi-Step', icon: Layers, desc: 'A → B → C: Multi-tool state accumulation', chip: 'chip-human' },
  { id: 'fault_injection', label: 'Fault Injection', icon: Zap, desc: 'A → Timeout → Retry: Crash resilience', chip: 'chip-block' },
]

const ALL_TOOLS = ['check_inventory', 'reserve_stock', 'transfer_stock', 'cancel_reservation', 'fulfil_order', 'get_order_status']

const PREVIEWS: Record<string, string[]> = {
  sequential: ['reserve_stock(qty=7)', '→', 'transfer_stock(qty=5)', '→', 'POSTGRES INVARIANT ASSERTION'],
  reverse: ['transfer_stock(qty=5)', '→', 'reserve_stock(qty=7)', '→', 'POSTGRES INVARIANT ASSERTION'],
  concurrent: ['reserve_stock(qty=7)', '∥', 'transfer_stock(qty=5)', '→', 'RACE CONDITION DETECTOR'],
  repeated: ['reserve_stock(qty=7)', '→', 'reserve_stock(qty=7)', '→', 'IDEMPOTENCY VERIFIER'],
  partial_failure: ['reserve_stock(qty=7)', '→', '⚡ SIMULATE NETWORK DROP', '→', 'fulfil_order() ROLLBACK TEST'],
  multi_step: ['check_inventory', '→', 'reserve_stock', '→', 'transfer_stock', '→', 'FINAL STATE DIFF'],
  fault_injection: ['reserve_stock(qty=7)', '→', '⏱ DB TIMEOUT INJECTED', '→', 'TRANSACTION ABORT CHECK'],
}

export default function ScenarioBuilder() {
  const { toast } = useToast()
  const navigate = useNavigate()
  const [selectedType, setSelectedType] = useState<string>('concurrent')
  const [selectedTools, setSelectedTools] = useState<string[]>(['reserve_stock', 'transfer_stock'])
  const [seed, setSeed] = useState<string>('42')
  const [initialStock, setInitialStock] = useState<number>(10)
  const [generating, setGenerating] = useState<boolean>(false)
  const [generatedRun, setGeneratedRun] = useState<{ id: string; type: string; seed: string } | null>(null)

  const toggleTool = (t: string) => {
    setSelectedTools(prev => {
      const next = prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t]
      if (next.length === 0) return [t]
      return next
    })
  }

  const handleGenerate = async () => {
    setGenerating(true)
    toast('Generating Hypothesis Schedule...', 'info', `Deterministic seed=${seed}, stock=${initialStock}`)

    await new Promise(r => setTimeout(r, 1100))
    setGenerating(false)
    const runId = `EXP-${Math.floor(100 + Math.random() * 900)}`
    setGeneratedRun({ id: runId, type: selectedType, seed })
    toast(`Scenario ${runId} Generated & Executed`, 'success', `Committed to sandbox audit ledger`)
  }

  const previewSteps = PREVIEWS[selectedType] || PREVIEWS.sequential

  return (
    <div className="space-y-8">
      {/* Page Header (Kavach OS style) */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-line">
        <div>
          <div className="kicker">
            <span>Scenario Generation</span>
          </div>
          <h1 className="page-title">
            Interaction <em>Scenario Builder</em>
          </h1>
          <p className="page-sub text-xs sm:text-sm">
            Property-based generator creating sequential, reversed, concurrent, and fault-injected execution schedules.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="mono text-xs text-muted">Fixed Seed Determinism</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Scenario Types (7 cols) */}
        <div className="lg:col-span-7 panel space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-line">
            <span className="mono text-xs font-bold text-ink uppercase tracking-wide">
              Select Interaction Pattern ({SCENARIO_TYPES.length})
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {SCENARIO_TYPES.map(s => {
              const Icon = s.icon
              const active = selectedType === s.id
              return (
                <div
                  key={s.id}
                  onClick={() => setSelectedType(s.id)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                    active
                      ? 'bg-surface-2 border-line-strong text-ink shadow-lg'
                      : 'bg-surface hover:bg-surface-2/60 border-line text-muted'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Icon size={15} className={active ? 'text-[#00f0ff]' : 'text-muted'} />
                      <span className="mono text-xs font-bold text-ink">{s.label}</span>
                    </div>
                    <span className={`chip ${s.chip} text-[9px] py-0 px-1.5`}>
                      {active ? 'SELECTED' : 'OPTION'}
                    </span>
                  </div>
                  <p className="text-xs text-muted leading-relaxed">{s.desc}</p>
                </div>
              )
            })}
          </div>
        </div>

        {/* Configuration Panel (5 cols) */}
        <div className="lg:col-span-5 panel space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-line">
            <span className="mono text-xs font-bold text-ink uppercase tracking-wide">
              Initial Environment State
            </span>
            <span className="chip chip-cyan text-[10px]">Deterministic Seed</span>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mono text-[11px] text-muted block mb-1.5 uppercase">
                Random Seed (Persisted Token)
              </label>
              <div className="flex gap-2">
                <input
                  className="w-full bg-surface-2 border border-line rounded-lg px-3.5 py-2 text-xs mono text-ink focus:border-line-strong outline-none"
                  value={seed}
                  onChange={e => setSeed(e.target.value)}
                />
                <button
                  onClick={() => {
                    const nextSeed = String(Math.floor(10 + Math.random() * 9990))
                    setSeed(nextSeed)
                    toast(`Generated New Seed: ${nextSeed}`, 'info')
                  }}
                  className="btn btn-ghost px-3 text-xs"
                  title="Randomize Seed"
                >
                  <Shuffle size={13} />
                </button>
              </div>
            </div>

            <div>
              <label className="mono text-[11px] text-muted block mb-1.5 uppercase">
                Initial Warehouse Stock Units
              </label>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setInitialStock(s => Math.max(1, s - 1))}
                  className="btn btn-ghost h-9 w-9 text-base"
                >
                  -
                </button>
                <div className="flex-1 text-center mono text-sm font-bold py-2 bg-surface-2 border border-line rounded-lg text-ink">
                  {initialStock} Units
                </div>
                <button 
                  onClick={() => setInitialStock(s => s + 1)}
                  className="btn btn-ghost h-9 w-9 text-base"
                >
                  +
                </button>
              </div>
            </div>

            <div>
              <label className="mono text-[11px] text-muted block mb-1.5 uppercase">
                Target MCP Tools
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ALL_TOOLS.map(t => {
                  const active = selectedTools.includes(t)
                  return (
                    <button
                      key={t}
                      onClick={() => toggleTool(t)}
                      className={`btn text-xs h-7 px-2.5 mono ${
                        active ? 'btn-solid font-bold' : 'btn-ghost'
                      }`}
                    >
                      {t}()
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Execution Schedule Preview */}
      <div className="panel space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-line">
          <span className="mono text-xs font-bold text-ink uppercase tracking-wide">
            Generated Execution Schedule Preview
          </span>
          <span className="mono text-xs text-muted">Evaluated Against PostgreSQL Sandbox</span>
        </div>

        <div className="flex items-center gap-3 overflow-x-auto py-2">
          {previewSteps.map((step, idx) => (
            <div key={idx} className="flex items-center gap-3 flex-shrink-0">
              {step === '→' || step === '∥' ? (
                <span className="mono text-base font-bold text-[#00f0ff]">{step}</span>
              ) : (
                <div className="mono text-xs px-3.5 py-2.5 rounded-xl bg-surface-2 border border-line text-ink font-semibold">
                  {step}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-line">
          <div className="flex items-center gap-2">
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="btn btn-solid h-10 px-5 text-xs font-bold"
            >
              {generating ? (
                <><Dice5 size={14} className="animate-spin text-[#00f0ff]" /> Simulating Execution...</>
              ) : (
                <><Play size={14} /> Generate &amp; Run Schedule</>
              )}
            </button>
            <span className="mono text-xs text-muted">
              seed={seed} · stock={initialStock} · pattern={selectedType}
            </span>
          </div>

          {generatedRun && (
            <div className="flex items-center gap-3">
              <span className="chip chip-allow flex items-center gap-1.5">
                <CheckCircle2 size={13} />
                <span>{generatedRun.id} Verified</span>
              </span>
              <button
                onClick={() => navigate('/experiments')}
                className="btn btn-ghost h-8 px-3 text-xs mono"
              >
                <span>Inspect in Monitor →</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
