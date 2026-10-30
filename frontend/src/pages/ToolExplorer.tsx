import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  CheckCircle2, AlertCircle, ChevronRight, Code, 
  ShieldCheck, Eye, Copy, ExternalLink, Zap 
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useToast } from '../context/ToastContext'

interface ToolContract {
  id: string
  name: string
  description: string
  reads: string[]
  writes: string[]
  preconditions: string[]
  postconditions: string[]
  input_schema: Record<string, any>
  source: 'llm' | 'developer' | 'instrumented'
  confidence: number
}

const INITIAL_TOOLS: ToolContract[] = [
  {
    id: '1', name: 'check_inventory', description: 'Query current stock levels and warehouse allocations for a specific SKU.',
    reads: ['inventory.stock', 'inventory.available'], writes: [],
    preconditions: ['product_exists'], postconditions: ['returns_current_stock'],
    input_schema: { type: 'object', properties: { product_id: { type: 'string' } }, required: ['product_id'] },
    source: 'developer', confidence: 1.0,
  },
  {
    id: '2', name: 'reserve_stock', description: 'Temporarily reserve physical stock units for an active order pipeline.',
    reads: ['inventory.available'], writes: ['inventory.reservations', 'inventory.available'],
    preconditions: ['product_exists', 'available_stock >= requested_quantity'], postconditions: ['reservation_created', 'available_stock_reduced'],
    input_schema: { type: 'object', properties: { product_id: { type: 'string' }, quantity: { type: 'integer', minimum: 1 }, reservation_id: { type: 'string' } }, required: ['product_id', 'quantity', 'reservation_id'] },
    source: 'llm', confidence: 0.91,
  },
  {
    id: '3', name: 'transfer_stock', description: 'Transfer physical inventory between warehouse depots.',
    reads: ['inventory.available', 'inventory.warehouse'], writes: ['inventory.stock', 'inventory.warehouse'],
    preconditions: ['product_exists', 'available_stock >= transfer_quantity'], postconditions: ['stock_transferred', 'available_reduced'],
    input_schema: { type: 'object', properties: { product_id: { type: 'string' }, quantity: { type: 'integer' }, destination_warehouse: { type: 'string' } }, required: ['product_id', 'quantity', 'destination_warehouse'] },
    source: 'developer', confidence: 1.0,
  },
  {
    id: '4', name: 'cancel_reservation', description: 'Cancel an existing reservation hold and release held inventory.',
    reads: ['inventory.reservations'], writes: ['inventory.reservations', 'inventory.available'],
    preconditions: ['reservation_exists', 'reservation_is_active'], postconditions: ['reservation_cancelled', 'stock_released'],
    input_schema: { type: 'object', properties: { reservation_id: { type: 'string' } }, required: ['reservation_id'] },
    source: 'llm', confidence: 0.78,
  },
  {
    id: '5', name: 'fulfil_order', description: 'Fulfil order items using reserved stock and dispatch tracking.',
    reads: ['inventory.reservations', 'order.status'], writes: ['inventory.stock', 'order.status'],
    preconditions: ['order_exists', 'reservation_active'], postconditions: ['order_fulfilled', 'reservation_consumed'],
    input_schema: { type: 'object', properties: { order_id: { type: 'string' }, reservation_id: { type: 'string' } }, required: ['order_id', 'reservation_id'] },
    source: 'llm', confidence: 0.74,
  },
  {
    id: '6', name: 'get_order_status', description: 'Retrieve shipment fulfillment status and tracking numbers.',
    reads: ['order.status'], writes: [],
    preconditions: ['order_exists'], postconditions: ['returns_order_status'],
    input_schema: { type: 'object', properties: { order_id: { type: 'string' } }, required: ['order_id'] },
    source: 'developer', confidence: 1.0,
  },
]

export default function ToolExplorer() {
  const { toast } = useToast()
  const navigate = useNavigate()
  const [tools, setTools] = useState<ToolContract[]>(INITIAL_TOOLS)
  const [selectedId, setSelectedId] = useState<string>('2') // Default to reserve_stock
  const [isEditing, setIsEditing] = useState<boolean>(false)

  const selected = tools.find(t => t.id === selectedId) || tools[0]

  const handleApproveContract = () => {
    setTools(prev => prev.map(t => {
      if (t.id === selected.id) {
        return { ...t, source: 'developer', confidence: 1.0 }
      }
      return t
    }))
    setIsEditing(false)
    toast(
      `Contract Confirmed: ${selected.name}`,
      'success',
      'Tagged source="developer" with 1.0 confidence score'
    )
  }

  const handleCopySchema = () => {
    navigator.clipboard.writeText(JSON.stringify(selected.input_schema, null, 2))
    toast('Input Schema Copied', 'info', 'JSON schema ready to paste')
  }

  return (
    <div className="space-y-8">
      {/* Page Header (Kavach OS style) */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-line">
        <div>
          <div className="kicker">
            <span>Contract Inference</span>
          </div>
          <h1 className="page-title">
            Tool <em>Contract Explorer</em>
          </h1>
          <p className="page-sub text-xs sm:text-sm">
            Inspect discovered tool schemas, AI-inferred read/write footprints, and developer review status.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/graph')}
            className="btn btn-ghost text-xs"
          >
            <ExternalLink size={13} />
            <span>View in Topology Graph</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[580px]">
        {/* Tool Sidebar (4 cols) */}
        <div className="lg:col-span-4 panel p-3 space-y-2">
          <div className="px-3 py-2 border-b border-line flex items-center justify-between">
            <span className="mono text-[10px] font-bold text-muted uppercase tracking-wider">
              Discovered Tools ({tools.length})
            </span>
          </div>

          <div className="space-y-1">
            {tools.map(tool => {
              const active = selected.id === tool.id
              const isDev = tool.source === 'developer'
              return (
                <div
                  key={tool.id}
                  onClick={() => setSelectedId(tool.id)}
                  className={`p-3 rounded-lg cursor-pointer transition-all flex items-center justify-between border ${
                    active 
                      ? 'bg-surface-2 border-line-strong text-ink' 
                      : 'hover:bg-surface-2/50 border-transparent text-muted'
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <div className="mono text-xs font-bold text-ink">
                      {tool.name}()
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`chip ${isDev ? 'chip-allow' : 'chip-human'} text-[9px] py-0 px-1.5`}>
                        {isDev ? 'DEV VERIFIED' : 'LLM INFERRED'}
                      </span>
                      <span className="mono text-[10px] text-muted">
                        {(tool.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                  <ChevronRight size={13} className={active ? 'text-ink' : 'text-muted-2'} />
                </div>
              )
            })}
          </div>
        </div>

        {/* Contract Details (8 cols) */}
        <div className="lg:col-span-8 panel space-y-5">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
            <div>
              <div className="flex items-center gap-2">
                <span className="mono text-base font-bold text-ink">{selected.name}()</span>
                <span className={`chip ${selected.source === 'developer' ? 'chip-allow' : 'chip-human'}`}>
                  {selected.source === 'developer' ? 'Developer Confirmed' : 'LLM Hypothesis'}
                </span>
              </div>
              <p className="text-xs text-muted mt-1 leading-relaxed">{selected.description}</p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleCopySchema}
                className="btn btn-ghost h-8 px-2.5 text-xs"
                title="Copy Input Schema"
              >
                <Copy size={13} />
                <span>Copy Schema</span>
              </button>
              {selected.source !== 'developer' && (
                <button
                  onClick={handleApproveContract}
                  className="btn btn-solid h-8 px-3 text-xs"
                >
                  <ShieldCheck size={14} className="text-[#5cc98b]" />
                  <span>Approve Contract</span>
                </button>
              )}
            </div>
          </div>

          {/* Confidence Metric */}
          <div className="p-3.5 rounded-xl bg-surface-2 border border-line space-y-2">
            <div className="flex items-center justify-between text-xs mono">
              <span className="text-muted uppercase">Confidence Assessment</span>
              <span className={`font-bold ${selected.confidence >= 0.9 ? 'text-[#5cc98b]' : 'text-[#e5a84b]'}`}>
                {(selected.confidence * 100).toFixed(0)}% Authoritative Trust
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-surface overflow-hidden">
              <div 
                className="h-full rounded-full transition-all duration-500"
                style={{ 
                  width: `${selected.confidence * 100}%`,
                  background: selected.confidence >= 0.9 ? '#5cc98b' : '#e5a84b'
                }}
              />
            </div>
          </div>

          {/* Reads & Writes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-surface-2 border border-line space-y-2">
              <span className="mono text-xs font-bold text-[#00f0ff] uppercase block">
                Resource Reads ({selected.reads.length})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {selected.reads.length > 0 ? (
                  selected.reads.map(r => (
                    <span key={r} className="mono text-xs px-2 py-0.5 rounded bg-surface border border-line text-ink">
                      {r}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-muted italic">No state reads</span>
                )}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-surface-2 border border-line space-y-2">
              <span className="mono text-xs font-bold text-[#e5a84b] uppercase block">
                Resource Mutations ({selected.writes.length})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {selected.writes.length > 0 ? (
                  selected.writes.map(w => (
                    <span key={w} className="mono text-xs px-2 py-0.5 rounded bg-surface border border-line text-ink">
                      {w}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-muted italic">Read-only (no state side effects)</span>
                )}
              </div>
            </div>
          </div>

          {/* Preconditions & Postconditions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-surface-2 border border-line space-y-2">
              <span className="mono text-xs font-bold text-muted uppercase block">
                Preconditions
              </span>
              <ul className="space-y-1.5">
                {selected.preconditions.map(p => (
                  <li key={p} className="flex items-center gap-2 text-xs mono text-ink">
                    <CheckCircle2 size={13} className="text-[#5cc98b] flex-shrink-0" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-surface-2 border border-line space-y-2">
              <span className="mono text-xs font-bold text-muted uppercase block">
                Postconditions
              </span>
              <ul className="space-y-1.5">
                {selected.postconditions.map(p => (
                  <li key={p} className="flex items-center gap-2 text-xs mono text-ink">
                    <CheckCircle2 size={13} className="text-[#00f0ff] flex-shrink-0" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Input Schema Display */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="mono text-xs font-bold text-muted uppercase">JSON Schema</span>
              <button 
                onClick={handleCopySchema} 
                className="text-xs mono text-muted hover:text-ink transition-colors"
              >
                Copy
              </button>
            </div>
            <pre className="p-3.5 rounded-xl bg-surface-2 border border-line mono text-xs text-muted overflow-x-auto">
              {JSON.stringify(selected.input_schema, null, 2)}
            </pre>
          </div>
        </div>
      </div>
    </div>
  )
}
