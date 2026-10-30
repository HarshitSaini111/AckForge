import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  ReactFlow, Background, Controls, addEdge, 
  useNodesState, useEdgesState, type Connection, 
  BackgroundVariant, Handle, Position, MarkerType 
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  AlertTriangle, Shield, CheckCircle, Info, Database, 
  Play, RefreshCw, Layers, ArrowRight, Zap, Code
} from 'lucide-react'
import { useToast } from '../context/ToastContext'

// Color scheme strictly following Abhed's semantic obsidian palette
const RISK_COLORS = {
  green: { border: '#5cc98b', bg: 'rgba(92, 201, 139, 0.08)', label: 'Compatible', text: '#5cc98b' },
  yellow: { border: '#e5a84b', bg: 'rgba(229, 168, 75, 0.08)', label: 'Order-Dependent', text: '#e5a84b' },
  red: { border: '#ff6b6b', bg: 'rgba(255, 107, 107, 0.1)', label: 'Conflict (Hazard)', text: '#ff6b6b' },
  grey: { border: '#a1a1a1', bg: 'rgba(161, 161, 161, 0.08)', label: 'Unknown Evidence', text: '#a1a1a1' },
}

interface ToolDetails {
  id: string
  name: string
  type: 'READ' | 'WRITE'
  reads: string[]
  writes: string[]
  preconditions: string[]
  postconditions: string[]
  conflictWith?: string
  conflictReason?: string
  mitigation?: string
  counterexample?: string
}

const TOOL_DATA: Record<string, ToolDetails> = {
  '1': {
    id: '1', name: 'check_inventory', type: 'READ',
    reads: ['inventory.stock', 'inventory.available'], writes: [],
    preconditions: ['product_exists'],
    postconditions: ['returns_current_balances'],
  },
  '2': {
    id: '2', name: 'reserve_stock', type: 'WRITE',
    reads: ['inventory.available'], writes: ['inventory.reservations', 'inventory.available'],
    preconditions: ['product_exists', 'available_stock >= requested_quantity'],
    postconditions: ['reservation_created', 'available_stock_reduced'],
    conflictWith: 'transfer_stock',
    conflictReason: 'Both tools read available_stock without synchronization. Under concurrent execution, both commit against stale read, resulting in stock over-commitment (12 units allocated against 10 total).',
    counterexample: 'reserve_stock(7) ∥ transfer_stock(5)',
    mitigation: 'Add row-level lock (SELECT FOR UPDATE) on inventory row in PostgreSQL.'
  },
  '3': {
    id: '3', name: 'transfer_stock', type: 'WRITE',
    reads: ['inventory.available', 'inventory.warehouse_balance'], writes: ['inventory.available', 'inventory.total', 'inventory.warehouse_balance'],
    preconditions: ['product_exists', 'available_stock >= transfer_quantity'],
    postconditions: ['warehouse_transferred', 'total_stock_reduced'],
    conflictWith: 'reserve_stock',
    conflictReason: 'Direct write-write collision with reserve_stock on available_stock.',
    counterexample: 'transfer_stock(5) ∥ reserve_stock(7)',
    mitigation: 'Serialize operations or introduce distributed mutex locking.'
  },
  '4': {
    id: '4', name: 'cancel_reservation', type: 'WRITE',
    reads: ['inventory.reservations'], writes: ['inventory.reservations', 'inventory.available'],
    preconditions: ['reservation_exists', 'reservation_active'],
    postconditions: ['reservation_cancelled', 'stock_released'],
  },
  '5': {
    id: '5', name: 'fulfil_order', type: 'WRITE',
    reads: ['inventory.reservations', 'order.status'], writes: ['inventory.reservations', 'inventory.total', 'order.status'],
    preconditions: ['order_exists', 'reservation_active'],
    postconditions: ['order_fulfilled', 'reservation_consumed'],
    conflictWith: 'cancel_reservation',
    conflictReason: 'Order-dependency: If cancel_reservation executes before fulfil_order, fulfil_order fails with missing reservation.',
    counterexample: 'cancel_reservation() → fulfil_order()',
    mitigation: 'Validate order status and implement idempotency checks on order fulfilment.'
  },
  '6': {
    id: '6', name: 'get_order_status', type: 'READ',
    reads: ['order.status'], writes: [],
    preconditions: ['order_exists'],
    postconditions: ['returns_order_status'],
  },
}

// Custom Node with Handles on all sides so edges can reliably connect!
function ToolNode({ data }: { data: { label: string; type: string; risk: keyof typeof RISK_COLORS; id: string } }) {
  const risk = RISK_COLORS[data.risk] ?? RISK_COLORS.grey
  return (
    <div className="relative group cursor-pointer" style={{
      background: risk.bg,
      border: `1.5px solid ${risk.border}`,
      borderRadius: '10px',
      padding: '10px 16px',
      minWidth: '150px',
      boxShadow: `0 0 20px ${risk.border}25, 0 8px 24px rgba(0,0,0,0.6)`,
      transition: 'all 0.2s',
    }}>
      {/* Target & Source Handles on all 4 sides */}
      <Handle type="target" position={Position.Top} className="!w-2.5 !h-2.5 !bg-[#5cc98b] !border-2 !border-[#0a0a0a]" />
      <Handle type="source" position={Position.Bottom} className="!w-2.5 !h-2.5 !bg-[#00f0ff] !border-2 !border-[#0a0a0a]" />
      <Handle type="target" position={Position.Left} className="!w-2.5 !h-2.5 !bg-[#5cc98b] !border-2 !border-[#0a0a0a]" />
      <Handle type="source" position={Position.Right} className="!w-2.5 !h-2.5 !bg-[#ff6b6b] !border-2 !border-[#0a0a0a]" />

      <div style={{ fontFamily: 'JetBrains Mono', fontSize: '12px', fontWeight: 700, color: '#ededed', marginBottom: '4px' }}>
        {data.label}()
      </div>

      <div className="flex items-center justify-between gap-2 mt-1">
        <span style={{
          fontFamily: 'JetBrains Mono', fontSize: '10px', fontWeight: 700,
          padding: '2px 7px', borderRadius: '4px',
          background: data.type === 'READ' ? 'rgba(0,240,255,0.12)' : 'rgba(229,168,75,0.12)',
          color: data.type === 'READ' ? '#00f0ff' : '#e5a84b',
          border: `1px solid ${data.type === 'READ' ? 'rgba(0,240,255,0.3)' : 'rgba(229,168,75,0.3)'}`,
        }}>
          {data.type}
        </span>

        <span style={{
          fontFamily: 'JetBrains Mono', fontSize: '10px', fontWeight: 600,
          color: risk.text,
        }}>
          {risk.label}
        </span>
      </div>
    </div>
  )
}

const nodeTypes = { toolNode: ToolNode }

const INITIAL_NODES = [
  { id: '1', position: { x: 50, y: 140 }, data: { id: '1', label: 'check_inventory', type: 'READ', risk: 'green' } },
  { id: '2', position: { x: 300, y: 60 }, data: { id: '2', label: 'reserve_stock', type: 'WRITE', risk: 'red' } },
  { id: '3', position: { x: 560, y: 120 }, data: { id: '3', label: 'transfer_stock', type: 'WRITE', risk: 'red' } },
  { id: '4', position: { x: 300, y: 280 }, data: { id: '4', label: 'cancel_reservation', type: 'WRITE', risk: 'yellow' } },
  { id: '5', position: { x: 560, y: 300 }, data: { id: '5', label: 'fulfil_order', type: 'WRITE', risk: 'yellow' } },
  { id: '6', position: { x: 50, y: 320 }, data: { id: '6', label: 'get_order_status', type: 'READ', risk: 'green' } },
].map(n => ({ ...n, type: 'toolNode' }))

const INITIAL_EDGES = [
  { 
    id: 'e1-2', source: '1', target: '2', 
    label: 'read→write (stock)', 
    style: { stroke: '#5cc98b', strokeWidth: 2 }, 
    labelStyle: { fill: '#5cc98b', fontSize: 10, fontFamily: 'JetBrains Mono', fontWeight: 600 },
    markerEnd: { type: MarkerType.ArrowClosed, color: '#5cc98b' }
  },
  { 
    id: 'e2-3', source: '2', target: '3', 
    label: '⚡ RACE CONFLICT (Write-Write)', 
    style: { stroke: '#ff6b6b', strokeWidth: 3, strokeDasharray: '6 4' }, 
    labelStyle: { fill: '#ff6b6b', fontSize: 11, fontFamily: 'JetBrains Mono', fontWeight: 800 },
    animated: true,
    markerEnd: { type: MarkerType.ArrowClosed, color: '#ff6b6b' }
  },
  { 
    id: 'e2-4', source: '2', target: '4', 
    label: 'write-write (reservations)', 
    style: { stroke: '#e5a84b', strokeWidth: 1.8 }, 
    labelStyle: { fill: '#e5a84b', fontSize: 10, fontFamily: 'JetBrains Mono' },
    markerEnd: { type: MarkerType.ArrowClosed, color: '#e5a84b' }
  },
  { 
    id: 'e3-5', source: '3', target: '5', 
    label: 'order-dep (warehouse balance)', 
    style: { stroke: '#e5a84b', strokeWidth: 1.8 }, 
    labelStyle: { fill: '#e5a84b', fontSize: 10, fontFamily: 'JetBrains Mono' },
    markerEnd: { type: MarkerType.ArrowClosed, color: '#e5a84b' }
  },
  { 
    id: 'e4-5', source: '4', target: '5', 
    label: 'precondition (active reservation)', 
    style: { stroke: '#e5a84b', strokeWidth: 1.8 }, 
    labelStyle: { fill: '#e5a84b', fontSize: 10, fontFamily: 'JetBrains Mono' },
    markerEnd: { type: MarkerType.ArrowClosed, color: '#e5a84b' }
  },
  { 
    id: 'e1-6', source: '1', target: '6', 
    label: 'read-read (safe)', 
    style: { stroke: '#5cc98b', strokeWidth: 1.5 }, 
    labelStyle: { fill: '#5cc98b', fontSize: 10, fontFamily: 'JetBrains Mono' },
    markerEnd: { type: MarkerType.ArrowClosed, color: '#5cc98b' }
  },
]

export default function InteractionGraphPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [nodes, , onNodesChange] = useNodesState(INITIAL_NODES)
  const [edges, setEdges, onEdgesChange] = useEdgesState(INITIAL_EDGES)
  const [selectedToolId, setSelectedToolId] = useState<string>('2') // Default to reserve_stock (the conflict node)
  const [filter, setFilter] = useState<'all' | 'conflicts' | 'safe'>('all')

  const onConnect = useCallback((c: Connection) => setEdges(es => addEdge(c, es)), [setEdges])

  const selectedTool = TOOL_DATA[selectedToolId] || TOOL_DATA['2']

  const filteredEdges = edges.filter(e => {
    if (filter === 'conflicts') return e.id === 'e2-3'
    if (filter === 'safe') return e.id === 'e1-2' || e.id === 'e1-6'
    return true
  })

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-line">
        <div>
          <div className="kicker">
            <span>Interaction Discovery Engine</span>
          </div>
          <h1 className="page-title text-3xl sm:text-4xl">
            Tool Interaction <em>Topology Graph</em>
          </h1>
          <p className="page-sub text-xs sm:text-sm">
            NetworkX resource-overlap graph showing verified read/write conflicts, order dependencies, and concurrency hazards.
          </p>
        </div>

        {/* Action Pills */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`pill ${filter === 'all' ? 'active' : ''}`}
          >
            All Connections ({edges.length})
          </button>
          <button
            onClick={() => setFilter('conflicts')}
            className={`pill ${filter === 'conflicts' ? 'active' : ''}`}
          >
            Conflicts Only (1)
          </button>
          <button
            onClick={() => setFilter('safe')}
            className={`pill ${filter === 'safe' ? 'active' : ''}`}
          >
            Safe Edges (2)
          </button>
        </div>
      </div>

      {/* High-Density KPI Strip */}
      <div className="kpis">
        <div className="kpi">
          <div className="kpi-label">Discovered Tools</div>
          <div className="kpi-value num">6 Tools</div>
          <div className="kpi-note">100% schemas parsed</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Write-Write Conflicts</div>
          <div className="kpi-value num text-rose-signal">1 Critical</div>
          <div className="kpi-note">reserve ∥ transfer</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Order Dependencies</div>
          <div className="kpi-value num text-amber-signal">3 Edges</div>
          <div className="kpi-note">Precondition chained</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">False-Safe Rate</div>
          <div className="kpi-value num text-emerald-signal">0.0%</div>
          <div className="kpi-note">Zero false certs</div>
        </div>
      </div>

      {/* Main Split Layout: 70% Graph Canvas + 30% Inspector Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Graph Canvas */}
        <div className="lg:col-span-8 panel p-0 overflow-hidden relative" style={{ height: '580px' }}>
          {/* Top Canvas Toolbar */}
          <div className="absolute top-3 left-3 z-10 flex items-center gap-2 bg-[#0a0a0a]/80 backdrop-blur-md border border-line px-3 py-1.5 rounded-lg text-xs mono">
            <span className="live-dot" />
            <span className="text-muted">Active Mesh: Click any node to inspect side-effects</span>
          </div>

          <ReactFlow
            nodes={nodes}
            edges={filteredEdges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            fitView
            style={{ background: '#0a0a0a' }}
            onNodeClick={(_, node) => setSelectedToolId(node.id)}
          >
            <Background variant={BackgroundVariant.Dots} color="#262626" gap={24} size={1} />
            <Controls className="!bg-[#111] !border-line !text-muted" />
          </ReactFlow>

          {/* Canvas Bottom Legend */}
          <div className="absolute bottom-3 left-3 z-10 flex flex-wrap items-center gap-4 bg-[#0a0a0a]/90 backdrop-blur-md border border-line px-3.5 py-2 rounded-lg text-xs mono">
            <span className="text-muted uppercase text-[10px]">Legend:</span>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#ff6b6b]" />
              <span className="text-rose-signal">Write-Write Conflict</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#e5a84b]" />
              <span className="text-amber-signal">Order Dependency</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#5cc98b]" />
              <span className="text-emerald-signal">Compatible</span>
            </div>
          </div>
        </div>

        {/* Right Inspector Drawer (Abhed Style) */}
        <div className="lg:col-span-4 panel p-5 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-line mb-3">
              <div className="flex items-center gap-2">
                <Code size={16} className="text-cyan-primary" />
                <h3 className="mono font-bold text-sm text-text-primary">Tool Contract Inspector</h3>
              </div>
              <span className={`chip ${selectedTool.type === 'WRITE' ? 'chip-human' : 'chip-cyan'}`}>
                {selectedTool.type} TOOL
              </span>
            </div>

            <div className="space-y-4">
              <div>
                <span className="text-xs text-muted block mono uppercase text-[10px]">Selected Node</span>
                <span className="mono text-lg font-bold text-text-primary">{selectedTool.name}()</span>
              </div>

              {/* Conflict Callout if Present */}
              {selectedTool.conflictWith && (
                <div className="p-3.5 rounded-xl border border-rose-signal/30 bg-rose-signal/10 space-y-2">
                  <div className="flex items-center gap-2 text-rose-signal mono text-xs font-bold">
                    <AlertTriangle size={15} />
                    <span>HAZARD WITH {selectedTool.conflictWith.toUpperCase()}</span>
                  </div>
                  <p className="text-xs text-text-muted leading-relaxed">
                    {selectedTool.conflictReason}
                  </p>
                  {selectedTool.counterexample && (
                    <div className="p-2 rounded bg-black/60 border border-white/5 mono text-[11px]">
                      <span className="text-muted block text-[9px] uppercase">Reduced Counterexample:</span>
                      <span className="text-cyan-primary font-bold">{selectedTool.counterexample}</span>
                    </div>
                  )}
                  {selectedTool.mitigation && (
                    <div className="text-[11px] mono text-emerald-signal pt-1">
                      <strong>Remedy:</strong> {selectedTool.mitigation}
                    </div>
                  )}
                </div>
              )}

              {/* Resource Access */}
              <div className="space-y-2 text-xs mono">
                <div>
                  <span className="text-muted block text-[10px] uppercase">Reads:</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {selectedTool.reads.map(r => (
                      <span key={r} className="px-2 py-0.5 rounded bg-surface-2 border border-line text-cyan-primary">
                        {r}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-muted block text-[10px] uppercase">Writes:</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {selectedTool.writes.length > 0 ? (
                      selectedTool.writes.map(w => (
                        <span key={w} className="px-2 py-0.5 rounded bg-surface-2 border border-line text-amber-signal">
                          {w}
                        </span>
                      ))
                    ) : (
                      <span className="text-muted italic">Read-only (No side-effects)</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Preconditions */}
              <div className="text-xs mono space-y-1">
                <span className="text-muted block text-[10px] uppercase">Inferred Preconditions:</span>
                {selectedTool.preconditions.map(p => (
                  <div key={p} className="flex items-center gap-1.5 text-muted">
                    <CheckCircle size={12} className="text-[#5cc98b] flex-shrink-0" />
                    <span>{p}</span>
                  </div>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="pt-2 space-y-2">
                <button
                  onClick={() => {
                    toast(`Selected ${selectedTool.name}() for Scenario`, 'info', 'Loading scenario builder with this tool')
                    navigate('/scenarios')
                  }}
                  className="btn btn-solid w-full text-xs font-bold h-9"
                >
                  <Play size={13} />
                  <span>Test {selectedTool.name}() in Sandbox</span>
                </button>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-line flex items-center justify-between text-xs mono text-muted">
            <span>Inference Source: LLM + Audit Trigger</span>
            <span className="text-[#00f0ff] font-bold">Confidence: 94%</span>
          </div>
        </div>
      </div>
    </div>
  )
}
