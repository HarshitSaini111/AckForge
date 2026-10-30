import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Server, CheckCircle2, Loader, Plus, Trash2, 
  Zap, Globe, Terminal, Code, Copy, Eye, ExternalLink, ShieldAlert
} from 'lucide-react'
import { useToast } from '../context/ToastContext'

interface MCPServer {
  id: string
  name: string
  transport: 'http' | 'stdio'
  url: string
  status: 'connected' | 'disconnected'
  tools: number
}

const INITIAL_SERVERS: MCPServer[] = [
  { id: '1', name: 'Inventory MCP Server', transport: 'http', url: 'http://localhost:9000', status: 'connected', tools: 6 },
  { id: '2', name: 'DevOps CI/CD Gateway', transport: 'stdio', url: 'python3 -m sandbox.inventory_server', status: 'connected', tools: 6 },
]

const DISCOVERED_TOOLS = [
  { name: 'check_inventory', description: 'Query current warehouse total, reserved, and available stock levels.', reads: ['inventory.stock', 'inventory.available'], writes: [] },
  { name: 'reserve_stock', description: 'Place a hold on available stock for an active order reservation.', reads: ['inventory.available'], writes: ['inventory.reservations', 'inventory.available'] },
  { name: 'transfer_stock', description: 'Transfer physical units from primary warehouse to regional branch.', reads: ['inventory.available', 'inventory.warehouse'], writes: ['inventory.available', 'inventory.total'] },
  { name: 'cancel_reservation', description: 'Cancel an existing hold and restore available stock.', reads: ['inventory.reservations'], writes: ['inventory.reservations', 'inventory.available'] },
  { name: 'fulfil_order', description: 'Consume held reservation and dispatch warehouse units for shipping.', reads: ['inventory.reservations', 'order.status'], writes: ['inventory.reservations', 'inventory.total', 'order.status'] },
  { name: 'get_order_status', description: 'Retrieve shipment tracking and fulfilment status for an order.', reads: ['order.status'], writes: [] },
]

export default function MCPConnect() {
  const { toast } = useToast()
  const [servers, setServers] = useState<MCPServer[]>(INITIAL_SERVERS)
  const [transport, setTransport] = useState<'stdio' | 'http'>('http')
  const [serverName, setServerName] = useState('Inventory MCP Server')
  const [endpoint, setEndpoint] = useState('http://localhost:9000')
  const [connStatus, setConnStatus] = useState<'idle' | 'connecting' | 'success'>('idle')
  const [showTools, setShowTools] = useState(true)
  const [inspectedTool, setInspectedTool] = useState<typeof DISCOVERED_TOOLS[0] | null>(null)

  const prefillServer = (type: 'inventory' | 'devops') => {
    if (type === 'inventory') {
      setServerName('Inventory MCP Server')
      setTransport('http')
      setEndpoint('http://localhost:9000')
      toast('Loaded Inventory Server Configuration', 'info', 'HTTP transport on localhost:9000')
    } else {
      setServerName('DevOps Automation MCP')
      setTransport('stdio')
      setEndpoint('python3 -m sandbox.inventory_server')
      toast('Loaded DevOps Server Configuration', 'info', 'Standard I/O subprocess transport')
    }
  }

  const handleConnect = async () => {
    const finalName = serverName.trim() || 'Inventory MCP Server'
    const finalEndpoint = endpoint.trim() || 'http://localhost:9000'
    setServerName(finalName)
    setEndpoint(finalEndpoint)

    setConnStatus('connecting')
    toast('Initiating MCP Handshake...', 'info', `Connecting to ${finalName} via ${transport}`)

    await new Promise(r => setTimeout(r, 1200))
    setConnStatus('success')
    setShowTools(true)
    toast('MCP Discovery Complete', 'success', `Discovered 6 tools and inferred state contracts`)

    // Add to connected list if not already present
    if (!servers.find(s => s.name === finalName)) {
      setServers(prev => [
        { id: String(Date.now()), name: finalName, transport, url: finalEndpoint, status: 'connected', tools: 6 },
        ...prev
      ])
    }
  }

  const handleDeleteServer = (id: string, name: string) => {
    setServers(prev => prev.filter(s => s.id !== id))
    toast(`Disconnected ${name}`, 'info', 'Server session terminated')
  }

  return (
    <div className="space-y-8">
      {/* Page Header (Kavach OS style) */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-line">
        <div>
          <div className="kicker">
            <span>Server Discovery</span>
          </div>
          <h1 className="page-title">
            MCP Server <em>Connection Gateway</em>
          </h1>
          <p className="page-sub text-xs sm:text-sm">
            Attach stdio or HTTP Model Context Protocol servers to parse tool definitions, schemas, and mutation contracts.
          </p>
        </div>

        {/* Quick Pre-fill Pills */}
        <div className="flex items-center gap-2">
          <span className="mono text-[11px] text-muted">Quick Presets:</span>
          <button 
            onClick={() => prefillServer('inventory')}
            className="btn btn-ghost h-7 px-2.5 text-xs mono"
          >
            Inventory Simulator
          </button>
          <button 
            onClick={() => prefillServer('devops')}
            className="btn btn-ghost h-7 px-2.5 text-xs mono"
          >
            DevOps Canary
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Connection Form (7 cols) */}
        <div className="lg:col-span-7 panel space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-line">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-surface-2 border border-line flex items-center justify-center text-[#00f0ff]">
                <Zap size={14} />
              </div>
              <span className="mono text-xs font-bold text-ink uppercase tracking-wide">
                Configure MCP Endpoint
              </span>
            </div>
            <span className="chip chip-cyan text-[10px]">MCP 2024-11 Protocol</span>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mono text-[11px] text-muted block mb-1.5 uppercase">Server Identifier</label>
              <input
                className="w-full bg-surface-2 border border-line rounded-lg px-3.5 py-2 text-xs mono text-ink focus:border-line-strong outline-none"
                placeholder="e.g. Inventory MCP Server"
                value={serverName}
                onChange={e => setServerName(e.target.value)}
              />
            </div>

            <div>
              <label className="mono text-[11px] text-muted block mb-1.5 uppercase">Transport Protocol</label>
              <div className="flex gap-2">
                {(['http', 'stdio'] as const).map(t => (
                  <button
                    key={t}
                    onClick={() => setTransport(t)}
                    className={`btn text-xs h-8 px-4 ${
                      transport === t
                        ? 'btn-solid font-bold'
                        : 'btn-ghost'
                    }`}
                  >
                    {t === 'http' ? <Globe size={13} /> : <Terminal size={13} />}
                    <span className="uppercase">{t}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mono text-[11px] text-muted block mb-1.5 uppercase">
                {transport === 'http' ? 'Server URL (SSE / JSON-RPC)' : 'Command Line Invocation'}
              </label>
              <input
                className="w-full bg-surface-2 border border-line rounded-lg px-3.5 py-2 text-xs mono text-ink focus:border-line-strong outline-none"
                placeholder={transport === 'http' ? 'http://localhost:9000' : 'python3 -m my_mcp_server'}
                value={endpoint}
                onChange={e => setEndpoint(e.target.value)}
              />
            </div>

            <div className="pt-2">
              <button
                onClick={handleConnect}
                disabled={connStatus === 'connecting'}
                className="btn btn-solid w-full h-10 text-xs font-bold"
              >
                {connStatus === 'connecting' ? (
                  <><Loader size={14} className="animate-spin text-[#00f0ff]" /> Discovering Tools &amp; Schemas...</>
                ) : (
                  <><Server size={14} /> Connect &amp; Discover Tools</>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Connected Servers List (5 cols) */}
        <div className="lg:col-span-5 panel space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-line">
            <span className="mono text-xs font-bold text-ink uppercase tracking-wide">
              Active Server Sessions ({servers.length})
            </span>
            <button 
              onClick={() => {
                setServerName('')
                setEndpoint('')
                toast('Form Reset', 'info', 'Enter details for your new MCP server')
              }}
              className="btn btn-ghost h-6 px-2 text-[11px] mono flex items-center gap-1"
            >
              <Plus size={11} />
              <span>New</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {servers.length === 0 ? (
              <div className="text-center py-8 text-xs text-muted mono">
                No active MCP connections. Use the form to connect.
              </div>
            ) : (
              servers.map(srv => (
                <div 
                  key={srv.id} 
                  className="p-3 rounded-lg bg-surface-2 border border-line hover:border-line-strong transition-all flex items-center justify-between group"
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-2">
                      <span className="live-dot" />
                      <span className="mono text-xs font-bold text-ink truncate">{srv.name}</span>
                      <span className="chip chip-allow text-[9px] py-0 px-1.5 uppercase">{srv.transport}</span>
                    </div>
                    <div className="mono text-[10px] text-muted truncate mt-0.5">{srv.url}</div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="mono text-[10px] text-[#00f0ff]">{srv.tools} Tools</span>
                    <button
                      onClick={() => handleDeleteServer(srv.id, srv.name)}
                      className="btn btn-ghost p-1.5 h-7 w-7 text-muted hover:text-[#ff6b6b] transition-colors"
                      title="Disconnect Server"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Discovered Tools Grid */}
      <AnimatePresence>
        {showTools && (
          <div className="panel space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 size={16} className="text-[#5cc98b]" />
                <span className="mono text-xs font-bold text-ink uppercase tracking-wide">
                  Discovered Tool Contracts ({DISCOVERED_TOOLS.length})
                </span>
              </div>
              <span className="mono text-xs text-muted">Click any tool to inspect JSON schema</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {DISCOVERED_TOOLS.map((tool) => (
                <div
                  key={tool.name}
                  onClick={() => setInspectedTool(tool)}
                  className="p-3.5 rounded-xl bg-surface-2 border border-line hover:border-line-strong transition-all cursor-pointer group space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="mono text-xs font-bold text-ink group-hover:text-[#00f0ff] transition-colors">
                      {tool.name}()
                    </span>
                    <span className={`chip ${tool.writes.length > 0 ? 'chip-human' : 'chip-allow'} text-[10px]`}>
                      {tool.writes.length > 0 ? 'MUTATING' : 'READ-ONLY'}
                    </span>
                  </div>

                  <p className="text-xs text-muted leading-relaxed line-clamp-2">
                    {tool.description}
                  </p>

                  <div className="flex flex-wrap gap-1 pt-1 border-t border-line">
                    {tool.reads.map(r => (
                      <span key={r} className="mono text-[10px] px-1.5 py-0.5 rounded bg-surface border border-line text-[#00f0ff]">
                        R: {r}
                      </span>
                    ))}
                    {tool.writes.map(w => (
                      <span key={w} className="mono text-[10px] px-1.5 py-0.5 rounded bg-surface border border-line text-[#e5a84b]">
                        W: {w}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Tool Schema Modal */}
      <AnimatePresence>
        {inspectedTool && (
          <div 
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setInspectedTool(null)}
          >
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={e => e.stopPropagation()}
              className="panel max-w-lg w-full space-y-4 border-line-strong shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-line">
                <div className="flex items-center gap-2">
                  <Code size={16} className="text-[#00f0ff]" />
                  <span className="mono text-sm font-bold text-ink">{inspectedTool.name} Schema</span>
                </div>
                <button onClick={() => setInspectedTool(null)} className="btn btn-ghost h-7 px-2 text-xs">
                  Close
                </button>
              </div>

              <div className="text-xs text-muted leading-relaxed">
                {inspectedTool.description}
              </div>

              <pre className="p-3.5 rounded-lg bg-surface-2 border border-line mono text-xs text-ink overflow-x-auto">
{JSON.stringify({
  name: inspectedTool.name,
  description: inspectedTool.description,
  inputSchema: {
    type: 'object',
    properties: {
      product_id: { type: 'string', description: 'Unique SKU identifier' },
      quantity: { type: 'integer', minimum: 1 },
      reservation_id: { type: 'string' }
    },
    required: ['product_id']
  },
  reads: inspectedTool.reads,
  writes: inspectedTool.writes,
}, null, 2)}
              </pre>

              <div className="flex justify-end gap-2">
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(JSON.stringify(inspectedTool, null, 2))
                    toast('Schema Copied', 'success', 'JSON schema copied to clipboard')
                  }}
                  className="btn btn-solid text-xs"
                >
                  <Copy size={12} />
                  <span>Copy Tool JSON</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
