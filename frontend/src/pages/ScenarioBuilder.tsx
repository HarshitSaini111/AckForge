import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowRight, ArrowLeftRight, GitMerge, RefreshCw, Zap, AlertTriangle, Layers, Shuffle, Dice5, Play } from 'lucide-react'

const SCENARIO_TYPES = [
  { id: 'sequential', label: 'Sequential', icon: ArrowRight, desc: 'A → B: Test normal execution order', color: 'text-emerald-signal', border: 'border-emerald-signal/30', bg: 'rgba(16,185,129,0.08)' },
  { id: 'reverse', label: 'Reverse', icon: ArrowLeftRight, desc: 'B → A: Test reversed execution order', color: 'text-cobalt', border: 'border-cobalt/30', bg: 'rgba(59,130,246,0.08)' },
  { id: 'concurrent', label: 'Concurrent', icon: GitMerge, desc: 'A ∥ B: Test race conditions', color: 'text-rose-signal', border: 'border-rose-signal/30', bg: 'rgba(239,68,68,0.08)' },
  { id: 'repeated', label: 'Repeated', icon: RefreshCw, desc: 'A → A: Test duplicate side effects', color: 'text-amber-signal', border: 'border-amber-signal/30', bg: 'rgba(245,158,11,0.08)' },
  { id: 'partial_failure', label: 'Partial Failure', icon: AlertTriangle, desc: 'A → FAIL → B: Incomplete workflows', color: 'text-violet-primary', border: 'border-violet-primary/30', bg: 'rgba(139,92,246,0.08)' },
  { id: 'multi_step', label: 'Multi-Step', icon: Layers, desc: 'A → B → C: Complex workflows', color: 'text-cyan-primary', border: 'border-cyan-primary/30', bg: 'rgba(0,240,255,0.08)' },
  { id: 'fault_injection', label: 'Fault Injection', icon: Zap, desc: 'A → timeout → verify: Injected failures', color: 'text-rose-signal', border: 'border-rose-signal/30', bg: 'rgba(239,68,68,0.08)' },
]

const TOOLS = ['check_inventory', 'reserve_stock', 'transfer_stock', 'cancel_reservation', 'fulfil_order', 'get_order_status']

const PREVIEW_STEPS: Record<string, { steps: string[]; color: string }> = {
  sequential: { steps: ['reserve_stock(qty=7)', '→', 'transfer_stock(qty=5)', '→', 'VERIFY INVARIANTS'], color: '#10B981' },
  reverse: { steps: ['transfer_stock(qty=5)', '→', 'reserve_stock(qty=7)', '→', 'VERIFY INVARIANTS'], color: '#3B82F6' },
  concurrent: { steps: ['reserve_stock(qty=7)', '∥', 'transfer_stock(qty=5)', '→', 'VERIFY INVARIANTS'], color: '#EF4444' },
  repeated: { steps: ['reserve_stock(qty=7)', '→', 'reserve_stock(qty=7)', '→', 'VERIFY INVARIANTS'], color: '#F59E0B' },
  partial_failure: { steps: ['reserve_stock(qty=7)', '→', '❌ INJECT FAIL', '→', 'fulfil_order(...)'], color: '#8B5CF6' },
  multi_step: { steps: ['check_inventory', '→', 'reserve_stock', '→', 'transfer_stock', '→', 'VERIFY'], color: '#00F0FF' },
  fault_injection: { steps: ['reserve_stock(qty=7)', '→', '⏱ TIMEOUT', '→', 'retry?', '→', 'VERIFY'], color: '#EF4444' },
}

export default function ScenarioBuilder() {
  const [selectedType, setSelectedType] = useState('sequential')
  const [selectedTools, setSelectedTools] = useState(['reserve_stock', 'transfer_stock'])
  const [seed, setSeed] = useState('42')
  const [initialStock, setInitialStock] = useState('10')
  const [generating, setGenerating] = useState(false)
  const [generated, setGenerated] = useState(false)

  const toggleTool = (t: string) => setSelectedTools(prev =>
    prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t]
  )

  const handleGenerate = async () => {
    setGenerating(true)
    await new Promise(r => setTimeout(r, 1600))
    setGenerating(false)
    setGenerated(true)
  }

  const preview = PREVIEW_STEPS[selectedType] ?? PREVIEW_STEPS.sequential

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-bold text-2xl text-text-primary">Scenario Builder</h1>
        <p className="text-text-secondary text-sm mt-1">Configure and generate test scenarios for your MCP tools.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Scenario type selector */}
        <motion.div className="lg:col-span-8 glass-card p-5"
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h2 className="font-mono text-[10px] font-semibold text-text-muted uppercase tracking-widest mb-4">Scenario Type</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {SCENARIO_TYPES.map(s => {
              const Icon = s.icon
              const active = selectedType === s.id
              return (
                <motion.button key={s.id} onClick={() => setSelectedType(s.id)}
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                  className={`p-3 rounded-xl text-left border transition-all ${
                    active ? `${s.border} shadow-[0_0_16px_rgba(0,240,255,0.15)]` : 'border-border-subtle hover:border-border-subtle/80'
                  }`}
                  style={{ background: active ? s.bg : 'rgba(31,31,36,0.6)' }}>
                  <Icon size={16} className={active ? s.color : 'text-text-muted'} />
                  <div className={`font-mono text-xs font-semibold mt-2 mb-0.5 ${active ? s.color : 'text-text-secondary'}`}>{s.label}</div>
                  <div className="text-[10px] text-text-muted leading-tight">{s.desc}</div>
                </motion.button>
              )
            })}
          </div>
        </motion.div>

        {/* Config */}
        <motion.div className="lg:col-span-4 space-y-4"
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <div className="glass-card p-5 space-y-4">
            <h2 className="font-mono text-[10px] font-semibold text-text-muted uppercase tracking-widest">Configuration</h2>
            <div>
              <label className="font-mono text-[10px] text-text-muted uppercase block mb-1.5">Seed</label>
              <div className="flex gap-2">
                <input className="cyber-input flex-1" value={seed} onChange={e => setSeed(e.target.value)} />
                <button onClick={() => setSeed(String(Math.floor(Math.random() * 9999)))}
                  className="btn-ghost px-2.5 border border-border-subtle rounded-lg">
                  <Shuffle size={13} />
                </button>
              </div>
            </div>
            <div>
              <label className="font-mono text-[10px] text-text-muted uppercase block mb-1.5">Initial Stock</label>
              <input className="cyber-input" value={initialStock} onChange={e => setInitialStock(e.target.value)} />
            </div>
          </div>

          <div className="glass-card p-5">
            <h2 className="font-mono text-[10px] font-semibold text-text-muted uppercase tracking-widest mb-3">Select Tools</h2>
            <div className="flex flex-wrap gap-2">
              {TOOLS.map(t => (
                <button key={t} onClick={() => toggleTool(t)}
                  className={`font-mono text-xs px-2 py-1 rounded-lg border transition-all ${
                    selectedTools.includes(t)
                      ? 'bg-cyan-primary/10 border-cyan-primary/40 text-cyan-primary'
                      : 'border-border-subtle text-text-muted hover:border-border-subtle/80'
                  }`}>
                  {t}
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Execution preview */}
      <motion.div className="glass-card p-5"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
        <h2 className="font-mono text-[10px] font-semibold text-text-muted uppercase tracking-widest mb-4">Execution Preview</h2>
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {preview.steps.map((step, i) => (
            <div key={i} className="flex items-center gap-2 flex-shrink-0">
              {step === '→' || step === '∥' ? (
                <span className="font-mono text-sm font-bold" style={{ color: preview.color }}>{step}</span>
              ) : (
                <div className="font-mono text-xs px-3 py-2 rounded-lg border"
                  style={{
                    background: `${preview.color}15`,
                    borderColor: `${preview.color}40`,
                    color: preview.color,
                  }}>
                  {step}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3 mt-5">
          <button onClick={handleGenerate} disabled={generating}
            className="btn-primary">
            {generating ? <><Dice5 size={14} className="animate-spin" /> Generating...</> : <><Play size={14} /> Generate &amp; Run</>}
          </button>
          <span className="font-mono text-xs text-text-muted">seed: {seed} · stock: {initialStock} · type: {selectedType}</span>
        </div>
      </motion.div>

      {/* Generated confirmation */}
      <AnimatePresence>
        {generated && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="glass-card p-4 border-emerald-signal/30 flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-emerald-signal/15 border border-emerald-signal/30 flex items-center justify-center">
              <Play size={14} className="text-emerald-signal" />
            </div>
            <div>
              <p className="font-mono text-xs font-semibold text-emerald-signal">Scenario Generated & Queued</p>
              <p className="text-xs text-text-muted mt-0.5">EXP-248 · {selectedType} · seed={seed} · stock={initialStock}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
