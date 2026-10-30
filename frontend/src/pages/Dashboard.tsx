import { motion } from 'framer-motion'
import { Server, FlaskConical, AlertTriangle, Clock, Eye, RotateCcw, Diff, TrendingUp, TrendingDown } from 'lucide-react'
import { Link } from 'react-router-dom'

const METRICS = [
  {
    label: 'Connected Servers',
    value: 3,
    subtitle: 'eu-west, us-east, ap-ne',
    trend: '+0 offline',
    trendUp: true,
    color: 'cyan' as const,
    icon: Server,
    glow: 'rgba(0,240,255,0.15)',
    textGlow: 'text-glow-cyan',
    textColor: 'text-cyan-primary',
    dotClass: 'dot-green',
  },
  {
    label: 'Experiments Run',
    value: 247,
    subtitle: '99.4% execution success rate',
    trend: '+34 this week',
    trendUp: true,
    color: 'violet' as const,
    icon: FlaskConical,
    glow: 'rgba(139,92,246,0.15)',
    textGlow: 'text-glow-violet',
    textColor: 'text-violet-primary',
    dotClass: 'dot-violet',
  },
  {
    label: 'Conflicts Detected',
    value: 18,
    subtitle: '3 auto-resolved today',
    trend: '↑ 2 new',
    trendUp: false,
    color: 'rose' as const,
    icon: AlertTriangle,
    glow: 'rgba(239,68,68,0.12)',
    textGlow: 'text-glow-rose',
    textColor: 'text-rose-400',
    dotClass: 'dot-red',
  },
  {
    label: 'Pending Review',
    value: 5,
    subtitle: 'Requires manual approval',
    trend: 'P1 queue',
    trendUp: null,
    color: 'amber' as const,
    icon: Clock,
    glow: 'rgba(245,158,11,0.12)',
    textGlow: 'text-glow-amber',
    textColor: 'text-amber-400',
    dotClass: 'dot-amber',
  },
]

const EXPERIMENTS = [
  { id: 'EXP-001', name: 'Reserve→Transfer Sequential', type: 'sequential', seed: 42, status: 'verified_safe', runtime: '1.2s', outcome: 'green' },
  { id: 'EXP-002', name: 'Concurrent Race Condition', type: 'concurrent', seed: 42, status: 'invariant_violation', runtime: '2.4s', outcome: 'red' },
  { id: 'EXP-003', name: 'Reverse Order Test', type: 'reverse', seed: 42, status: 'unknown', runtime: '0.9s', outcome: 'grey' },
  { id: 'EXP-004', name: 'Repeated Reserve Call', type: 'repeated', seed: 99, status: 'ambiguous_outcome', runtime: '1.8s', outcome: 'amber' },
]

const STATUS_STYLES: Record<string, { label: string; bg: string; border: string; text: string; dot: string }> = {
  verified_safe: { label: 'VERIFIED SAFE', bg: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.3)', text: '#10B981', dot: 'dot-green' },
  invariant_violation: { label: 'VIOLATION', bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.3)', text: '#EF4444', dot: 'dot-red' },
  unknown: { label: 'UNKNOWN', bg: 'rgba(100,116,139,0.1)', border: 'rgba(100,116,139,0.3)', text: '#64748B', dot: 'dot-gray' },
  ambiguous_outcome: { label: 'AMBIGUOUS', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.3)', text: '#F59E0B', dot: 'dot-amber' },
}

// 3D Rotating Cube
function CyberOrb() {
  return (
    <div className="absolute top-6 right-6 w-32 h-32 pointer-events-none" style={{ perspective: '400px' }}>
      <motion.div
        animate={{ rotateX: 360, rotateY: 360 }}
        transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
        style={{ transformStyle: 'preserve-3d', width: '100%', height: '100%', position: 'relative' }}
      >
        {/* Cube faces */}
        {[
          { transform: 'rotateY(0deg) translateZ(40px)', color: 'rgba(0,240,255,0.08)' },
          { transform: 'rotateY(180deg) translateZ(40px)', color: 'rgba(0,240,255,0.08)' },
          { transform: 'rotateY(90deg) translateZ(40px)', color: 'rgba(139,92,246,0.08)' },
          { transform: 'rotateY(-90deg) translateZ(40px)', color: 'rgba(139,92,246,0.08)' },
          { transform: 'rotateX(90deg) translateZ(40px)', color: 'rgba(59,130,246,0.08)' },
          { transform: 'rotateX(-90deg) translateZ(40px)', color: 'rgba(59,130,246,0.08)' },
        ].map((face, i) => (
          <div
            key={i}
            style={{
              position: 'absolute', inset: 0,
              transform: face.transform,
              background: face.color,
              border: '1px solid rgba(0,240,255,0.2)',
              borderRadius: '4px',
            }}
          />
        ))}
      </motion.div>
      {/* Glow */}
      <div className="absolute inset-0 rounded-full" style={{
        background: 'radial-gradient(circle, rgba(0,240,255,0.1) 0%, transparent 70%)',
        filter: 'blur(8px)',
      }} />
    </div>
  )
}

// Mini SVG interaction graph
function MiniGraph() {
  const nodes = [
    { x: 60, y: 50, label: 'check_inv', color: '#10B981' },
    { x: 180, y: 30, label: 'reserve', color: '#00F0FF' },
    { x: 280, y: 80, label: 'transfer', color: '#00F0FF' },
    { x: 180, y: 130, label: 'cancel_res', color: '#8B5CF6' },
    { x: 310, y: 160, label: 'fulfil', color: '#8B5CF6' },
    { x: 60, y: 150, label: 'get_status', color: '#10B981' },
  ]
  const edges = [
    { from: 0, to: 1, color: '#10B981', label: 'READ' },
    { from: 1, to: 2, color: '#EF4444', label: 'CONFLICT', dashed: true },
    { from: 1, to: 3, color: '#8B5CF6', label: 'WRITE' },
    { from: 2, to: 4, color: '#F59E0B', label: 'ORDER' },
    { from: 3, to: 4, color: '#8B5CF6', label: 'WRITE' },
    { from: 0, to: 5, color: '#10B981', label: 'READ' },
  ]

  return (
    <svg viewBox="0 0 380 200" className="w-full h-full">
      <defs>
        <filter id="glow">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      {edges.map((e, i) => (
        <line
          key={i}
          x1={nodes[e.from].x} y1={nodes[e.from].y}
          x2={nodes[e.to].x} y2={nodes[e.to].y}
          stroke={e.color} strokeWidth={e.dashed ? 1.5 : 1}
          strokeDasharray={e.dashed ? '4 3' : undefined}
          opacity={0.7}
        />
      ))}
      {nodes.map((n, i) => (
        <g key={i}>
          <circle cx={n.x} cy={n.y} r={16} fill="rgba(31,31,36,0.9)"
            stroke={n.color} strokeWidth={1.5} filter="url(#glow)" />
          <text x={n.x} y={n.y + 28} textAnchor="middle"
            fill={n.color} fontSize={7} fontFamily="JetBrains Mono">
            {n.label}
          </text>
        </g>
      ))}
    </svg>
  )
}

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
}
const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
}

export default function Dashboard() {
  return (
    <div className="space-y-6">
      {/* Hero header */}
      <div className="relative overflow-hidden rounded-2xl p-6 border border-border-subtle"
        style={{ background: 'rgba(15,16,21,0.9)' }}>
        <CyberOrb />
        <div className="relative z-10 max-w-xl">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5 }}>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-full dot-green animate-pulse-glow" />
              <span className="font-mono text-xs text-text-muted uppercase tracking-widest">System Active</span>
            </div>
            <h1 className="font-display font-bold text-3xl text-text-primary mb-2">
              MCP Reliability <span className="text-cyan-primary text-glow-cyan">Dashboard</span>
            </h1>
            <p className="text-text-secondary text-sm leading-relaxed">
              Discover hidden interactions. Detect failures. Verify reliability across your MCP tool workflows.
            </p>
            <div className="flex items-center gap-3 mt-4">
              <Link to="/connect">
                <button className="btn-primary">
                  <Server size={14} />
                  Connect Server
                </button>
              </Link>
              <Link to="/scenarios">
                <button className="btn-secondary">
                  <FlaskConical size={14} />
                  Run Experiment
                </button>
              </Link>
            </div>
          </motion.div>
        </div>
        {/* Decorative scan line */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl">
          <div className="absolute left-0 right-0 h-px opacity-20 animate-scan"
            style={{ background: 'linear-gradient(90deg, transparent, #00F0FF, transparent)' }} />
        </div>
      </div>

      {/* Metric Cards */}
      <motion.div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {METRICS.map((m) => {
          const Icon = m.icon
          return (
            <motion.div
              key={m.label}
              variants={cardVariants}
              className="glass-card glass-card-hover p-5 relative overflow-hidden cursor-pointer"
            >
              <div className="absolute -right-4 -bottom-4 w-20 h-20 rounded-full pointer-events-none"
                style={{ background: `radial-gradient(circle, ${m.glow} 0%, transparent 70%)` }} />
              <div className="flex items-start justify-between mb-3">
                <p className="font-mono text-[10px] font-semibold text-text-muted uppercase tracking-widest">{m.label}</p>
                <div className="p-1.5 rounded-lg bg-surface-high border border-border-subtle">
                  <Icon size={14} className={m.textColor} />
                </div>
              </div>
              <div className="flex items-baseline gap-2 mb-1">
                <motion.span
                  className={`font-display font-bold text-4xl ${m.textColor} ${m.textGlow}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3, duration: 0.5 }}
                >
                  {m.value}
                </motion.span>
                {m.trend && (
                  <span className="font-mono text-xs px-1.5 py-0.5 rounded border"
                    style={{
                      background: `${m.glow}`,
                      borderColor: m.textColor.replace('text-', '').includes('rose') ? 'rgba(239,68,68,0.3)' : `${m.glow}`,
                      color: m.textColor.includes('cyan') ? '#00F0FF' : m.textColor.includes('violet') ? '#8B5CF6' : m.textColor.includes('rose') ? '#EF4444' : '#F59E0B',
                    }}>
                    {m.trendUp ? <TrendingUp size={10} className="inline mr-0.5" /> : m.trendUp === false ? <TrendingDown size={10} className="inline mr-0.5" /> : null}
                    {m.trend}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-border-subtle/60">
                <p className="text-xs text-text-muted">{m.subtitle}</p>
                <span className={`w-2 h-2 rounded-full ${m.dotClass} animate-pulse-glow`} />
              </div>
            </motion.div>
          )
        })}
      </motion.div>

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Experiments Table */}
        <motion.section
          className="lg:col-span-8 glass-card overflow-hidden"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.4 }}
        >
          <div className="px-5 py-4 border-b border-border-subtle flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h2 className="font-display font-semibold text-base text-text-primary">Recent Experiments</h2>
              <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded border border-cyan-primary/30 text-cyan-primary bg-cyan-primary/10">
                {EXPERIMENTS.length} RECENT
              </span>
            </div>
            <Link to="/experiments">
              <button className="btn-primary text-xs py-1.5 px-3">
                <FlaskConical size={12} />
                View All
              </button>
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border-subtle/50 bg-surface-low/40">
                  {['Experiment', 'Type', 'Seed', 'Status', 'Runtime', 'Actions'].map(h => (
                    <th key={h} className="py-2.5 px-4 font-mono text-[10px] font-semibold text-text-muted uppercase tracking-widest">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {EXPERIMENTS.map((exp, i) => {
                  const s = STATUS_STYLES[exp.status]
                  return (
                    <motion.tr
                      key={exp.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.4 + i * 0.07 }}
                      className="border-b border-border-subtle/30 hover:bg-surface-high/30 transition-colors group"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-mono text-sm font-semibold text-text-primary">{exp.id}</div>
                        <div className="text-xs text-text-muted mt-0.5">{exp.name}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-xs px-2 py-0.5 rounded bg-surface-high border border-border-subtle text-text-secondary capitalize">
                          {exp.type}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-text-muted">{exp.seed}</td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-mono text-[10px] font-semibold"
                          style={{ background: s.bg, border: `1px solid ${s.border}`, color: s.text }}>
                          <span className={`w-1.5 h-1.5 rounded-full ${s.dot} animate-pulse-glow`} />
                          {s.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-text-secondary">{exp.runtime}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Link to="/experiments">
                            <button className="btn-ghost p-1.5" title="View"><Eye size={14} /></button>
                          </Link>
                          <button className="btn-ghost p-1.5" title="Re-run"><RotateCcw size={14} /></button>
                          <Link to="/reports">
                            <button className="btn-ghost p-1.5" title="Diff"><Diff size={14} /></button>
                          </Link>
                        </div>
                      </td>
                    </motion.tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-3 border-t border-border-subtle/50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full dot-cyan animate-pulse-glow" />
              <span className="font-mono text-xs text-text-muted">Live sync active</span>
            </div>
            <span className="font-mono text-xs text-text-muted">Showing 4 of 247 runs</span>
          </div>
        </motion.section>

        {/* Right: Mini graph + legend */}
        <motion.section
          className="lg:col-span-4 space-y-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.4 }}
        >
          {/* Graph preview */}
          <div className="glass-card p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-display font-semibold text-sm text-text-primary">Interaction Graph</h3>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full dot-cyan animate-pulse-glow" />
                  <span className="font-mono text-[10px] text-cyan-primary">6 Tools Active</span>
                </div>
              </div>
              <Link to="/graph">
                <button className="btn-secondary py-1 px-2.5 text-xs">Expand</button>
              </Link>
            </div>
            <div className="h-44 rounded-lg bg-surface-low border border-border-subtle p-2">
              <MiniGraph />
            </div>
            {/* Legend */}
            <div className="mt-3 grid grid-cols-2 gap-1.5">
              {[
                { color: '#10B981', label: 'Compatible' },
                { color: '#F59E0B', label: 'Order-Dep' },
                { color: '#EF4444', label: 'Conflict' },
                { color: '#64748B', label: 'Unknown' },
              ].map(l => (
                <div key={l.label} className="flex items-center gap-1.5">
                  <div className="w-3 h-0.5 rounded" style={{ background: l.color }} />
                  <span className="font-mono text-[10px] text-text-muted">{l.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Invariants */}
          <div className="glass-card p-4">
            <h3 className="font-display font-semibold text-sm text-text-primary mb-3">Inventory Invariants</h3>
            <div className="space-y-2">
              {[
                { name: 'available_stock ≥ 0', pass: true },
                { name: 'reserved ≤ total', pass: false },
                { name: 'transferred + reserved ≤ total', pass: false },
              ].map(inv => (
                <div key={inv.name} className="flex items-center justify-between py-1.5 border-b border-border-subtle/40 last:border-0">
                  <span className="font-mono text-xs text-text-secondary">{inv.name}</span>
                  <span className={`font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                    inv.pass
                      ? 'bg-emerald-signal/10 text-emerald-signal border border-emerald-signal/30'
                      : 'bg-rose-signal/10 text-rose-signal border border-rose-signal/30'
                  }`}>
                    {inv.pass ? 'PASS' : 'FAIL'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </motion.section>
      </div>
    </div>
  )
}
