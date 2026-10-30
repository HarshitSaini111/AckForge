import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Server, CheckCircle, Loader, Plus, Trash2, Zap, Globe, Terminal } from 'lucide-react'

const DEMO_SERVERS = [
  { id: '1', name: 'Inventory MCP Server', transport: 'http', url: 'http://localhost:9000', status: 'connected', tools: 6 },
  { id: '2', name: 'DevOps Agent Server', transport: 'stdio', url: 'python -m devops_server', status: 'disconnected', tools: 0 },
]

const DISCOVERED_TOOLS = [
  { name: 'check_inventory', description: 'Check current stock levels for a product', reads: ['inventory.stock'], writes: [] },
  { name: 'reserve_stock', description: 'Reserve stock for an order', reads: ['inventory.available'], writes: ['inventory.reservations'] },
  { name: 'transfer_stock', description: 'Transfer stock between warehouses', reads: ['inventory.available'], writes: ['inventory.warehouse'] },
  { name: 'cancel_reservation', description: 'Cancel an existing reservation', reads: ['inventory.reservations'], writes: ['inventory.reservations'] },
  { name: 'fulfil_order', description: 'Fulfil an order using a reservation', reads: ['inventory.reservations'], writes: ['order.status'] },
  { name: 'get_order_status', description: 'Get status of an order', reads: ['order.status'], writes: [] },
]

type ConnectionStatus = 'idle' | 'connecting' | 'success' | 'error'

export default function MCPConnect() {
  const [transport, setTransport] = useState<'stdio' | 'http'>('http')
  const [serverName, setServerName] = useState('')
  const [endpoint, setEndpoint] = useState('')
  const [connStatus, setConnStatus] = useState<ConnectionStatus>('idle')
  const [showTools, setShowTools] = useState(false)

  const handleConnect = async () => {
    if (!serverName || !endpoint) return
    setConnStatus('connecting')
    setShowTools(false)
    await new Promise(r => setTimeout(r, 2200))
    setConnStatus('success')
    setShowTools(true)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-text-primary">MCP Server Connect</h1>
        <p className="text-text-secondary text-sm mt-1">Connect your MCP server to discover tools and begin interaction testing.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Connection Form */}
        <motion.div
          className="lg:col-span-7 glass-card p-6"
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        >
          <h2 className="font-display font-semibold text-base text-text-primary mb-5 flex items-center gap-2">
            <Zap size={16} className="text-cyan-primary" />
            New Connection
          </h2>

          <div className="space-y-4">
            <div>
              <label className="font-mono text-[10px] font-semibold text-text-muted uppercase tracking-widest block mb-1.5">Server Name</label>
              <input className="cyber-input" placeholder="e.g. Inventory MCP Server"
                value={serverName} onChange={e => setServerName(e.target.value)} />
            </div>

            <div>
              <label className="font-mono text-[10px] font-semibold text-text-muted uppercase tracking-widest block mb-1.5">Transport</label>
              <div className="flex rounded-lg border border-border-subtle overflow-hidden w-fit">
                {(['http', 'stdio'] as const).map(t => (
                  <button key={t} onClick={() => setTransport(t)}
                    className={`px-5 py-2 font-mono text-xs font-semibold transition-all ${
                      transport === t
                        ? 'bg-cyan-primary/15 text-cyan-primary border-r border-border-subtle'
                        : 'bg-surface-mid text-text-muted hover:text-text-primary border-r border-border-subtle last:border-0'
                    }`}>
                    {t === 'http' ? <Globe size={12} className="inline mr-1.5" /> : <Terminal size={12} className="inline mr-1.5" />}
                    {t.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="font-mono text-[10px] font-semibold text-text-muted uppercase tracking-widest block mb-1.5">
                {transport === 'http' ? 'Server URL' : 'Command'}
              </label>
              <input className="cyber-input" 
                placeholder={transport === 'http' ? 'http://localhost:9000' : 'python -m my_mcp_server'}
                value={endpoint} onChange={e => setEndpoint(e.target.value)} />
            </div>

            <div>
              <label className="font-mono text-[10px] font-semibold text-text-muted uppercase tracking-widest block mb-1.5">Environment</label>
              <select className="cyber-input">
                <option>Local Sandbox (Docker)</option>
                <option>Staging (Authorized)</option>
              </select>
            </div>

            <button onClick={handleConnect} disabled={connStatus === 'connecting'}
              className="btn-primary w-full justify-center py-2.5 text-sm">
              {connStatus === 'connecting' ? (
                <><Loader size={14} className="animate-spin" /> Connecting...</>
              ) : connStatus === 'success' ? (
                <><CheckCircle size={14} /> Connected</>
              ) : (
                <><Server size={14} /> Connect & Discover Tools</>
              )}
            </button>

            {/* Connection progress */}
            <AnimatePresence>
              {connStatus === 'connecting' && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                  className="rounded-lg border border-border-subtle bg-surface-low p-3 space-y-2">
                  {['Establishing connection...', 'Listing MCP tools...', 'Reading schemas...'].map((step, i) => (
                    <motion.div key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.6 }}
                      className="flex items-center gap-2 font-mono text-xs text-text-secondary">
                      <Loader size={10} className="text-cyan-primary animate-spin" />
                      {step}
                    </motion.div>
                  ))}
                </motion.div>
              )}
              {connStatus === 'success' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="flex items-center gap-2 font-mono text-xs text-emerald-signal">
                  <CheckCircle size={13} />
                  Successfully connected! 6 tools discovered.
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Connected Servers */}
        <motion.div className="lg:col-span-5 space-y-4"
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <div className="glass-card p-5">
            <h2 className="font-display font-semibold text-sm text-text-primary mb-4 flex items-center justify-between">
              <span>Connected Servers</span>
              <button className="btn-ghost py-1 px-2 text-xs"><Plus size={12} /> Add</button>
            </h2>
            <div className="space-y-3">
              {DEMO_SERVERS.map(srv => (
                <div key={srv.id} className="p-3 rounded-lg border border-border-subtle bg-surface-low hover:border-cyan-primary/30 transition-colors">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${srv.status === 'connected' ? 'dot-green animate-pulse-glow' : 'dot-gray'}`} />
                      <span className="font-mono text-xs font-semibold text-text-primary">{srv.name}</span>
                    </div>
                    <button className="btn-ghost p-1"><Trash2 size={11} /></button>
                  </div>
                  <div className="flex items-center gap-3 mt-1.5">
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-surface-high border border-border-subtle text-text-muted uppercase">{srv.transport}</span>
                    <span className="font-mono text-[10px] text-text-muted truncate max-w-[140px]">{srv.url}</span>
                    {srv.tools > 0 && (
                      <span className="font-mono text-[10px] text-cyan-primary ml-auto">{srv.tools} tools</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Discovered Tools */}
      <AnimatePresence>
        {showTools && (
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="glass-card overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-border-subtle flex items-center justify-between">
              <h2 className="font-display font-semibold text-sm text-text-primary flex items-center gap-2">
                <CheckCircle size={15} className="text-emerald-signal" />
                Discovered Tools
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-emerald-signal/10 border border-emerald-signal/30 text-emerald-signal">{DISCOVERED_TOOLS.length} TOOLS</span>
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-border-subtle/30">
              {DISCOVERED_TOOLS.map((tool, i) => (
                <motion.div key={tool.name} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }}
                  className="p-4 bg-surface-mid hover:bg-surface-high transition-colors">
                  <div className="flex items-start justify-between mb-2">
                    <span className="font-mono text-xs font-semibold text-cyan-primary">{tool.name}</span>
                    {tool.writes.length > 0
                      ? <span className="font-mono text-[9px] px-1 py-0.5 rounded bg-amber-signal/10 border border-amber-signal/30 text-amber-signal">WRITE</span>
                      : <span className="font-mono text-[9px] px-1 py-0.5 rounded bg-emerald-signal/10 border border-emerald-signal/30 text-emerald-signal">READ</span>
                    }
                  </div>
                  <p className="text-xs text-text-muted mb-2">{tool.description}</p>
                  <div className="flex flex-wrap gap-1">
                    {tool.reads.map(r => (
                      <span key={r} className="font-mono text-[9px] px-1 py-0.5 rounded bg-cobalt/10 border border-cobalt/20 text-cobalt">📖 {r}</span>
                    ))}
                    {tool.writes.map(w => (
                      <span key={w} className="font-mono text-[9px] px-1 py-0.5 rounded bg-amber-signal/10 border border-amber-signal/20 text-amber-signal">✏️ {w}</span>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
