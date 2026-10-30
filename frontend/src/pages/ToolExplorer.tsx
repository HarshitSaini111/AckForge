import { useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle, AlertCircle, ChevronRight, Code, Shield, Eye } from 'lucide-react'

const TOOLS = [
  {
    id: '1', name: 'check_inventory', description: 'Check current stock levels for a product.',
    reads: ['inventory.stock', 'inventory.available'], writes: [],
    preconditions: ['product_exists'], postconditions: ['returns_current_stock'],
    input_schema: { type: 'object', properties: { product_id: { type: 'string' } }, required: ['product_id'] },
    source: 'llm' as const, confidence: 0.82,
  },
  {
    id: '2', name: 'reserve_stock', description: 'Reserve stock units for a pending order.',
    reads: ['inventory.available'], writes: ['inventory.reservations'],
    preconditions: ['product_exists', 'available_stock >= requested_quantity'], postconditions: ['reservation_created', 'available_stock_reduced'],
    input_schema: { type: 'object', properties: { product_id: { type: 'string' }, quantity: { type: 'integer', minimum: 1 }, reservation_id: { type: 'string' } }, required: ['product_id', 'quantity', 'reservation_id'] },
    source: 'llm' as const, confidence: 0.91,
  },
  {
    id: '3', name: 'transfer_stock', description: 'Transfer stock units to another warehouse.',
    reads: ['inventory.available', 'inventory.warehouse'], writes: ['inventory.stock', 'inventory.warehouse'],
    preconditions: ['product_exists', 'available_stock >= transfer_quantity'], postconditions: ['stock_transferred', 'available_reduced'],
    input_schema: { type: 'object', properties: { product_id: { type: 'string' }, quantity: { type: 'integer' }, destination_warehouse: { type: 'string' } }, required: ['product_id', 'quantity', 'destination_warehouse'] },
    source: 'developer' as const, confidence: 1.0,
  },
  {
    id: '4', name: 'cancel_reservation', description: 'Cancel and release an existing reservation.',
    reads: ['inventory.reservations'], writes: ['inventory.reservations'],
    preconditions: ['reservation_exists', 'reservation_is_active'], postconditions: ['reservation_cancelled', 'stock_released'],
    input_schema: { type: 'object', properties: { reservation_id: { type: 'string' } }, required: ['reservation_id'] },
    source: 'llm' as const, confidence: 0.78,
  },
  {
    id: '5', name: 'fulfil_order', description: 'Fulfil an order consuming its reservation.',
    reads: ['inventory.reservations', 'order.status'], writes: ['inventory.stock', 'order.status'],
    preconditions: ['order_exists', 'reservation_active'], postconditions: ['order_fulfilled', 'reservation_consumed'],
    input_schema: { type: 'object', properties: { order_id: { type: 'string' }, reservation_id: { type: 'string' } }, required: ['order_id', 'reservation_id'] },
    source: 'llm' as const, confidence: 0.74,
  },
  {
    id: '6', name: 'get_order_status', description: 'Retrieve current status of an order.',
    reads: ['order.status'], writes: [],
    preconditions: ['order_exists'], postconditions: ['returns_order_status'],
    input_schema: { type: 'object', properties: { order_id: { type: 'string' } }, required: ['order_id'] },
    source: 'llm' as const, confidence: 0.88,
  },
]

const SOURCE_STYLES = {
  llm: { label: 'LLM INFERRED', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.3)', text: '#F59E0B' },
  developer: { label: 'DEV REVIEWED', bg: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.3)', text: '#10B981' },
  instrumented: { label: 'INSTRUMENTED', bg: 'rgba(0,240,255,0.1)', border: 'rgba(0,240,255,0.3)', text: '#00F0FF' },
}

export default function ToolExplorer() {
  const [selected, setSelected] = useState(TOOLS[0])
  const [reviewing, setReviewing] = useState(false)

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display font-bold text-2xl text-text-primary">Tool Explorer</h1>
        <p className="text-text-secondary text-sm mt-1">Review discovered tools and their inferred contracts.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-[calc(100vh-200px)] min-h-[600px]">
        {/* Tool List */}
        <div className="lg:col-span-3 glass-card overflow-y-auto">
          <div className="p-3 border-b border-border-subtle">
            <span className="font-mono text-[10px] font-semibold text-text-muted uppercase tracking-widest">Discovered Tools</span>
          </div>
          <div className="p-2 space-y-1">
            {TOOLS.map(tool => {
              const src = SOURCE_STYLES[tool.source]
              return (
                <button key={tool.id} onClick={() => setSelected(tool)}
                  className={`w-full text-left p-3 rounded-lg transition-all flex items-center justify-between group ${
                    selected.id === tool.id
                      ? 'bg-cyan-primary/10 border border-cyan-primary/30'
                      : 'hover:bg-surface-high border border-transparent'
                  }`}>
                  <div>
                    <div className="font-mono text-xs font-semibold text-text-primary">{tool.name}</div>
                    <div className="font-mono text-[9px] mt-0.5 px-1.5 py-0.5 rounded inline-block"
                      style={{ background: src.bg, border: `1px solid ${src.border}`, color: src.text }}>
                      {src.label}
                    </div>
                  </div>
                  <ChevronRight size={13} className={`text-text-muted ${selected.id === tool.id ? 'text-cyan-primary' : ''}`} />
                </button>
              )
            })}
          </div>
        </div>

        {/* Tool Detail */}
        <motion.div key={selected.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="lg:col-span-9 glass-card p-6 overflow-y-auto space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div>
              <h2 className="font-mono font-bold text-xl text-cyan-primary">{selected.name}</h2>
              <p className="text-text-secondary text-sm mt-1">{selected.description}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] font-semibold px-2 py-1 rounded"
                style={{
                  background: SOURCE_STYLES[selected.source].bg,
                  border: `1px solid ${SOURCE_STYLES[selected.source].border}`,
                  color: SOURCE_STYLES[selected.source].text,
                }}>
                {SOURCE_STYLES[selected.source].label}
              </span>
              <button onClick={() => setReviewing(!reviewing)} className="btn-secondary py-1.5 px-3 text-xs">
                <Eye size={12} />
                {reviewing ? 'Close Review' : 'Review'}
              </button>
            </div>
          </div>

          {/* Confidence */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-mono text-[10px] text-text-muted uppercase tracking-widest">Contract Confidence</span>
              <span className="font-mono text-xs font-semibold" style={{ color: selected.confidence > 0.85 ? '#10B981' : selected.confidence > 0.7 ? '#F59E0B' : '#EF4444' }}>
                {(selected.confidence * 100).toFixed(0)}%
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-surface-high overflow-hidden">
              <motion.div className="h-full rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${selected.confidence * 100}%` }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                style={{ background: selected.confidence > 0.85 ? 'linear-gradient(90deg, #10B981, #00F0FF)' : 'linear-gradient(90deg, #F59E0B, #EF4444)' }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Reads / Writes */}
            <div className="space-y-4">
              <div>
                <span className="font-mono text-[10px] font-semibold text-text-muted uppercase tracking-widest block mb-2">📖 Reads</span>
                <div className="flex flex-wrap gap-1.5">
                  {selected.reads.length > 0
                    ? selected.reads.map(r => (
                        <span key={r} className="font-mono text-xs px-2 py-0.5 rounded bg-cobalt/10 border border-cobalt/30 text-cobalt">{r}</span>
                      ))
                    : <span className="text-xs text-text-muted italic">No reads</span>
                  }
                </div>
              </div>
              <div>
                <span className="font-mono text-[10px] font-semibold text-text-muted uppercase tracking-widest block mb-2">✏️ Writes</span>
                <div className="flex flex-wrap gap-1.5">
                  {selected.writes.length > 0
                    ? selected.writes.map(w => (
                        <span key={w} className="font-mono text-xs px-2 py-0.5 rounded bg-amber-signal/10 border border-amber-signal/30 text-amber-signal">{w}</span>
                      ))
                    : <span className="text-xs text-text-muted italic">No writes (read-only)</span>
                  }
                </div>
              </div>
            </div>

            {/* Pre/Post conditions */}
            <div className="space-y-4">
              <div>
                <span className="font-mono text-[10px] font-semibold text-text-muted uppercase tracking-widest block mb-2">✅ Preconditions</span>
                <div className="space-y-1">
                  {selected.preconditions.map(p => (
                    <div key={p} className="flex items-center gap-2">
                      <CheckCircle size={11} className="text-emerald-signal flex-shrink-0" />
                      <span className="font-mono text-xs text-text-secondary">{p}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <span className="font-mono text-[10px] font-semibold text-text-muted uppercase tracking-widest block mb-2">🎯 Postconditions</span>
                <div className="space-y-1">
                  {selected.postconditions.map(p => (
                    <div key={p} className="flex items-center gap-2">
                      <Shield size={11} className="text-violet-primary flex-shrink-0" />
                      <span className="font-mono text-xs text-text-secondary">{p}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Input Schema */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Code size={13} className="text-text-muted" />
              <span className="font-mono text-[10px] font-semibold text-text-muted uppercase tracking-widest">Input Schema</span>
            </div>
            <pre className="rounded-lg border border-border-subtle bg-surface-low p-4 font-mono text-xs text-text-secondary overflow-x-auto">
              {JSON.stringify(selected.input_schema, null, 2)}
            </pre>
          </div>

          {/* Review warning */}
          {selected.source === 'llm' && (
            <div className="flex items-start gap-3 p-3 rounded-lg border border-amber-signal/30 bg-amber-signal/5">
              <AlertCircle size={14} className="text-amber-signal flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-mono text-xs font-semibold text-amber-signal">LLM-Inferred Contract</p>
                <p className="text-xs text-text-muted mt-0.5">This contract was inferred by AI and is a hypothesis. Review and approve before trusting for verification.</p>
              </div>
            </div>
          )}

          {/* Review form */}
          {reviewing && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
              className="p-4 rounded-lg border border-cyan-primary/20 bg-cyan-primary/5 space-y-3">
              <h3 className="font-mono text-xs font-semibold text-cyan-primary">Developer Review</h3>
              <div>
                <label className="font-mono text-[10px] text-text-muted uppercase block mb-1">Add/Edit Reads (comma-separated)</label>
                <input className="cyber-input" defaultValue={selected.reads.join(', ')} />
              </div>
              <div>
                <label className="font-mono text-[10px] text-text-muted uppercase block mb-1">Add/Edit Writes (comma-separated)</label>
                <input className="cyber-input" defaultValue={selected.writes.join(', ')} />
              </div>
              <button className="btn-primary text-xs py-1.5">
                <CheckCircle size={12} />
                Mark as Developer Reviewed
              </button>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
