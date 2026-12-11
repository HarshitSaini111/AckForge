import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  Background, Controls, Handle, MarkerType, Position, ReactFlow, type Edge, type Node, type NodeProps,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { ArrowRight, Eye, PenLine } from 'lucide-react'
import { api } from '../api/client'
import { useWorkspace } from '../context/WorkspaceContext'
import { NeedServer, PageHeader } from '../components/console/ui'
import type { GraphEdge } from '../types'

const RISK_COLOR = { red: '#FB7185', yellow: '#FBBF24', green: '#A78BFA' } as const
const STATUS_TEXT: Record<GraphEdge['status'], string> = {
  candidate: 'Candidate: not tested yet',
  confirmed: 'Confirmed by a failing experiment',
  cleared: 'Cleared: every experiment on this pair passed',
  unknown: 'Unknown: evidence was inconclusive',
}

type ToolNodeData = { label: string; readOnly: boolean; hot: boolean }

function ToolNode({ data }: NodeProps<Node<ToolNodeData>>) {
  return (
    <div style={{
      padding: '10px 16px', borderRadius: 100, background: '#151822', whiteSpace: 'nowrap',
      border: `1px solid ${data.hot ? 'rgba(251,113,133,0.7)' : 'rgba(255,255,255,0.16)'}`,
      boxShadow: data.hot ? '0 0 28px -4px rgba(251,113,133,.55)' : '0 8px 24px -12px rgba(0,0,0,.8)',
      display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-mono)', fontSize: 12, color: '#F3F4F8',
    }}>
      {data.readOnly ? <Eye size={12} color="#A78BFA" /> : <PenLine size={12} color="#FDBA8C" />}
      {data.label}
      <Handle type="source" position={Position.Right} style={{ opacity: 0 }} />
      <Handle type="target" position={Position.Left} style={{ opacity: 0 }} />
    </div>
  )
}
const nodeTypes = { tool: ToolNode }

export default function InteractionGraphPage() {
  const { server, serverId } = useWorkspace()
  const report = useQuery({ queryKey: ['report', serverId], queryFn: () => api.report(serverId!), enabled: !!server })
  const [selected, setSelected] = useState<string | null>(null)

  // experiment-aware edges come from the report; before any run they are the plain candidates
  const edges: GraphEdge[] = report.data?.edges ?? server?.graph.edges ?? []

  const { nodes, flowEdges } = useMemo(() => {
    const names = server?.graph.nodes ?? []
    const r = Math.max(190, names.length * 42)
    const hot = new Set(edges.filter(e => e.status === 'confirmed').flatMap(e => [e.tool_a, e.tool_b]))
    const nodes: Node<ToolNodeData>[] = names.map((n, i) => {
      const a = (i / names.length) * Math.PI * 2 - Math.PI / 2
      return { id: n.id, type: 'tool', position: { x: Math.cos(a) * r * 1.35, y: Math.sin(a) * r }, data: { label: n.id, readOnly: n.read_only, hot: hot.has(n.id) } }
    })
    const flowEdges: Edge[] = edges.map(e => {
      const id = `${e.tool_a}|${e.tool_b}`
      const color = e.status === 'cleared' ? '#34D399' : e.status === 'unknown' ? '#94A3B8' : RISK_COLOR[e.risk_level]
      const isSel = selected === id
      return {
        id, source: e.tool_a, target: e.tool_b, type: 'straight',
        animated: e.status === 'candidate' && e.risk_level === 'red',
        label: e.status === 'confirmed' ? 'confirmed' : e.status === 'cleared' ? 'cleared' : undefined,
        labelStyle: { fill: color, fontFamily: 'Geist Mono', fontSize: 10 },
        labelBgStyle: { fill: '#07080B' },
        style: { stroke: color, strokeWidth: isSel ? 3 : e.status === 'confirmed' ? 2.4 : 1.4,
                 strokeDasharray: e.status === 'candidate' && e.risk_level !== 'red' ? '4 4' : undefined,
                 opacity: selected && !isSel ? 0.25 : 1 },
        markerEnd: e.status === 'confirmed' ? { type: MarkerType.ArrowClosed, color } : undefined,
      }
    })
    return { nodes, flowEdges }
  }, [server, edges, selected])

  const sel = edges.find(e => `${e.tool_a}|${e.tool_b}` === selected)
  const counts = { red: 0, yellow: 0, green: 0 } as Record<GraphEdge['risk_level'], number>
  edges.forEach(e => { counts[e.risk_level] += 1 })
  const confirmed = edges.filter(e => e.status === 'confirmed').length

  return (
    <div>
      <NeedServer>
        {server && (
          <>
            <PageHeader
              kicker="Step 3 · Interaction graph"
              title="Which tools can step on each other"
              sub="An edge means two tools touch the same resource. Red: both write it (race candidate). Yellow: one reads what the other writes. Experiments then confirm or clear each edge."
              actions={<Link to="/experiments" className="btn btn-primary">Run experiments <ArrowRight size={13} /></Link>}
            />
            <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
              <div className="panel" style={{ height: 560, padding: 0, overflow: 'hidden' }}>
                <ReactFlow
                  nodes={nodes} edges={flowEdges} nodeTypes={nodeTypes} fitView fitViewOptions={{ padding: 0.25 }}
                  onEdgeClick={(_, e) => setSelected(e.id)} onPaneClick={() => setSelected(null)}
                  nodesConnectable={false} proOptions={{ hideAttribution: true }} minZoom={0.4}
                >
                  <Background color="rgba(255,255,255,0.06)" gap={24} />
                  <Controls showInteractive={false} />
                </ReactFlow>
              </div>
              <aside className="flex flex-col gap-4">
                <div className="panel">
                  <div className="kpi-label" style={{ marginBottom: 12 }}>Edges</div>
                  {(['red', 'yellow', 'green'] as const).map(k => (
                    <div key={k} className="flex items-center justify-between" style={{ padding: '6px 0' }}>
                      <span className="flex items-center gap-2">
                        <span style={{ width: 18, height: 2, background: RISK_COLOR[k], display: 'inline-block' }} />
                        {k === 'red' ? 'Write / write' : k === 'yellow' ? 'Read / write' : 'Read / read'}
                      </span>
                      <span className="mono">{counts[k]}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between" style={{ padding: '6px 0', borderTop: '1px solid var(--line)', marginTop: 6 }}>
                    <span>Confirmed by experiments</span><span className="mono" style={{ color: 'var(--danger)' }}>{confirmed}</span>
                  </div>
                </div>
                <div className="panel" style={{ minHeight: 180 }}>
                  {sel ? (
                    <>
                      <div className="kpi-label" style={{ marginBottom: 8 }}>Selected edge</div>
                      <div className="mono" style={{ marginBottom: 10 }}>{sel.tool_a} ↔ {sel.tool_b}</div>
                      <p className="text-muted" style={{ marginBottom: 10 }}>{STATUS_TEXT[sel.status]}</p>
                      <div className="flex flex-wrap gap-1.5" style={{ marginBottom: 10 }}>
                        {sel.shared_resources.map(r => <span key={r} className="tag">{r}</span>)}
                      </div>
                      {!!sel.experiment_ids?.length && (
                        <Link to={`/experiments?focus=${sel.experiment_ids[0]}`} className="btn btn-outline btn-sm">
                          Open evidence ({sel.experiment_ids.length}) <ArrowRight size={12} />
                        </Link>
                      )}
                    </>
                  ) : (
                    <p className="text-muted">Click an edge to see the shared resources and the experiments behind its status.</p>
                  )}
                </div>
              </aside>
            </div>
          </>
        )}
      </NeedServer>
    </div>
  )
}
