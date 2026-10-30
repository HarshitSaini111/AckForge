import { useCallback, useState } from 'react'
import { ReactFlow, Background, Controls, MiniMap, addEdge, useNodesState, useEdgesState, type Connection, BackgroundVariant } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { motion } from 'framer-motion'
import { Info } from 'lucide-react'

const RISK_COLORS = {
  green: { border: '#10B981', bg: 'rgba(16,185,129,0.1)', label: 'Compatible', text: '#10B981' },
  yellow: { border: '#F59E0B', bg: 'rgba(245,158,11,0.1)', label: 'Order-Dep', text: '#F59E0B' },
  red: { border: '#EF4444', bg: 'rgba(239,68,68,0.1)', label: 'Conflict', text: '#EF4444' },
  grey: { border: '#64748B', bg: 'rgba(100,116,139,0.1)', label: 'Unknown', text: '#64748B' },
}

const INITIAL_NODES = [
  { id: '1', position: { x: 80, y: 200 }, data: { label: 'check_inventory', type: 'READ', risk: 'green' } },
  { id: '2', position: { x: 280, y: 80 }, data: { label: 'reserve_stock', type: 'WRITE', risk: 'red' } },
  { id: '3', position: { x: 480, y: 160 }, data: { label: 'transfer_stock', type: 'WRITE', risk: 'red' } },
  { id: '4', position: { x: 280, y: 320 }, data: { label: 'cancel_reservation', type: 'WRITE', risk: 'yellow' } },
  { id: '5', position: { x: 520, y: 320 }, data: { label: 'fulfil_order', type: 'WRITE', risk: 'yellow' } },
  { id: '6', position: { x: 80, y: 380 }, data: { label: 'get_order_status', type: 'READ', risk: 'green' } },
]

const INITIAL_EDGES = [
  { id: 'e1-2', source: '1', target: '2', label: 'read→write', style: { stroke: '#10B981', strokeWidth: 1.5 }, labelStyle: { fill: '#10B981', fontSize: 9 } },
  { id: 'e2-3', source: '2', target: '3', label: 'CONFLICT', style: { stroke: '#EF4444', strokeWidth: 2, strokeDasharray: '5 3' }, labelStyle: { fill: '#EF4444', fontSize: 9, fontWeight: 700 }, animated: true },
  { id: 'e2-4', source: '2', target: '4', label: 'write-write', style: { stroke: '#8B5CF6', strokeWidth: 1.5 }, labelStyle: { fill: '#8B5CF6', fontSize: 9 } },
  { id: 'e3-5', source: '3', target: '5', label: 'order-dep', style: { stroke: '#F59E0B', strokeWidth: 1.5 }, labelStyle: { fill: '#F59E0B', fontSize: 9 } },
  { id: 'e4-5', source: '4', target: '5', label: 'write-write', style: { stroke: '#8B5CF6', strokeWidth: 1.5 }, labelStyle: { fill: '#8B5CF6', fontSize: 9 } },
  { id: 'e1-6', source: '1', target: '6', label: 'read', style: { stroke: '#10B981', strokeWidth: 1 }, labelStyle: { fill: '#10B981', fontSize: 9 } },
]

function ToolNode({ data }: { data: { label: string; type: string; risk: keyof typeof RISK_COLORS } }) {
  const risk = RISK_COLORS[data.risk] ?? RISK_COLORS.grey
  return (
    <div style={{
      background: risk.bg,
      border: `1.5px solid ${risk.border}`,
      borderRadius: 10,
      padding: '8px 14px',
      minWidth: 130,
      boxShadow: `0 0 14px ${risk.border}40`,
    }}>
      <div style={{ fontFamily: 'JetBrains Mono', fontSize: 11, fontWeight: 600, color: risk.text, marginBottom: 3 }}>
        {data.label}
      </div>
      <div style={{
        fontFamily: 'JetBrains Mono', fontSize: 9, fontWeight: 600,
        padding: '1px 6px', borderRadius: 4, display: 'inline-block',
        background: data.type === 'READ' ? 'rgba(59,130,246,0.15)' : 'rgba(245,158,11,0.15)',
        color: data.type === 'READ' ? '#3B82F6' : '#F59E0B',
        border: `1px solid ${data.type === 'READ' ? 'rgba(59,130,246,0.3)' : 'rgba(245,158,11,0.3)'}`,
      }}>
        {data.type}
      </div>
    </div>
  )
}

const nodeTypes = { toolNode: ToolNode }

const styledNodes = INITIAL_NODES.map(n => ({ ...n, type: 'toolNode' }))

export default function InteractionGraphPage() {
  const [nodes, , onNodesChange] = useNodesState(styledNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(INITIAL_EDGES)
  const [_selected, setSelected] = useState<string | null>(null)

  const onConnect = useCallback((c: Connection) => setEdges(es => addEdge(c, es)), [setEdges])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl text-text-primary">Interaction Graph</h1>
          <p className="text-text-secondary text-sm mt-1">Visual tool relationship map with conflict detection.</p>
        </div>
      </div>

      {/* Legend */}
      <motion.div className="glass-card p-3 flex flex-wrap items-center gap-4"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <span className="font-mono text-[10px] text-text-muted uppercase tracking-widest">Legend:</span>
        {Object.entries(RISK_COLORS).map(([key, val]) => (
          <div key={key} className="flex items-center gap-1.5">
            <div className="w-5 h-0.5 rounded" style={{ background: val.border }} />
            <span className="font-mono text-[10px]" style={{ color: val.text }}>{val.label}</span>
          </div>
        ))}
        <div className="ml-auto flex items-center gap-1 text-text-muted">
          <Info size={11} />
          <span className="font-mono text-[10px]">Click nodes/edges for details</span>
        </div>
      </motion.div>

      {/* Graph */}
      <motion.div className="glass-card overflow-hidden" style={{ height: 560 }}
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          fitView
          style={{ background: '#0d0e12' }}
          onNodeClick={(_, node) => setSelected(node.id)}
        >
          <Background variant={BackgroundVariant.Dots} color="#3b494b" gap={20} size={1} />
          <Controls style={{ background: '#1f1f24', border: '1px solid #3b494b' }} />
          <MiniMap
            style={{ background: '#1f1f24', border: '1px solid #3b494b' }}
            nodeColor={n => {
              const risk = (n.data as { risk: keyof typeof RISK_COLORS }).risk
              return RISK_COLORS[risk]?.border ?? '#64748B'
            }}
          />
        </ReactFlow>
      </motion.div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Tools', value: 6, color: 'text-cyan-primary' },
          { label: 'Conflict Edges', value: 1, color: 'text-rose-signal' },
          { label: 'Order-Dep Edges', value: 2, color: 'text-amber-signal' },
          { label: 'Safe Edges', value: 3, color: 'text-emerald-signal' },
        ].map(s => (
          <div key={s.label} className="glass-card p-4 text-center">
            <div className={`font-display font-bold text-3xl ${s.color}`}>{s.value}</div>
            <div className="font-mono text-[10px] text-text-muted mt-1 uppercase tracking-widest">{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
