import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { ArrowRight, Bug, CheckCircle2, Globe, Plug, ShieldCheck, Terminal } from 'lucide-react'
import { api, errorMessage } from '../api/client'
import { useWorkspace } from '../context/WorkspaceContext'
import { useToast } from '../context/ToastContext'
import { PageHeader, Spinner } from '../components/console/ui'

const PRESET_META: Record<string, { icon: typeof Bug; tone: string; badge: string; facts: string[] }> = {
  'inventory-buggy': {
    icon: Bug, tone: 'var(--danger)', badge: 'Start here',
    facts: ['6 tools · 3 seeded bugs', 'Lost update, double fulfil, lying idempotentHint', 'Expect ~10 violations in ~6 s'],
  },
  'inventory-reference': {
    icon: ShieldCheck, tone: 'var(--success)', badge: 'The fix',
    facts: ['Same 6 tools', 'Transactions and status checks', 'Expect 24/24 verified safe'],
  },
}

const SAMPLES = [
  { label: 'DeepWiki', url: 'https://mcp.deepwiki.com/mcp' },
  { label: 'GitMCP · python-sdk', url: 'https://gitmcp.io/modelcontextprotocol/python-sdk' },
]

export default function MCPConnect() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { toast } = useToast()
  const { serverId, selectServer } = useWorkspace()
  const presets = useQuery({ queryKey: ['presets'], queryFn: api.presets })
  const servers = useQuery({ queryKey: ['servers'], queryFn: api.servers })
  const [transport, setTransport] = useState<'http' | 'stdio'>('http')
  const [endpoint, setEndpoint] = useState('')
  const [name, setName] = useState('')

  const connect = useMutation({
    mutationFn: api.connect,
    onSuccess: server => {
      qc.setQueryData(['server', server.id], server)
      qc.invalidateQueries({ queryKey: ['servers'] })
      qc.invalidateQueries({ queryKey: ['status'] })
      selectServer(server.id)
      toast(`Connected to ${server.name}`, 'success', `${server.tools.length} tools discovered over MCP`)
      navigate('/tools')
    },
    onError: err => toast('Connection failed', 'error', errorMessage(err)),
  })
  const customBusy = connect.isPending && !connect.variables?.preset

  return (
    <div>
      <PageHeader kicker="Step 1 · Connect" title="Connect an MCP server"
        sub="AckForge opens a real MCP client session, lists the server's tools and reads their schemas and annotations." />

      {presets.isError && (
        <div className="panel" style={{ borderColor: 'var(--danger-border)', marginBottom: 24, color: 'var(--danger)' }}>
          {errorMessage(presets.error)}
        </div>
      )}

      <div className="section-label" style={{ marginBottom: 14 }}>Sandbox servers · state is verified</div>
      <div className="grid gap-4 md:grid-cols-2" style={{ marginBottom: 40 }}>
        {(presets.data ?? []).map((p, i) => {
          const meta = PRESET_META[p.id] ?? { icon: Plug, tone: 'var(--accent)', badge: 'Sandbox', facts: [] }
          const busy = connect.isPending && connect.variables?.preset === p.id
          return (
            <motion.button key={p.id} type="button" className={`card preset-card hover-lift${i === 0 ? ' glow-card' : ''}`}
                           style={{ padding: 24 }} disabled={connect.isPending} onClick={() => connect.mutate({ preset: p.id })}
                           aria-label={`Connect ${p.name}`}
                           initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}>
              <span className="flex items-center justify-between w-full">
                <span style={{ width: 42, height: 42, borderRadius: 12, display: 'grid', placeItems: 'center',
                               background: `color-mix(in srgb, ${meta.tone} 12%, transparent)`, border: `1px solid color-mix(in srgb, ${meta.tone} 35%, transparent)` }}>
                  <meta.icon size={19} color={meta.tone} />
                </span>
                <span className={`chip ${i === 0 ? 'chip-accent' : 'chip-neutral'}`}>{meta.badge}</span>
              </span>
              <span className="block">
                <span className="block display-md">{p.name}</span>
                <span className="block" style={{ color: 'var(--muted)', marginTop: 4, fontSize: 13.5 }}>{p.description}</span>
              </span>
              <span className="flex flex-col gap-1.5" style={{ fontSize: 13, color: 'var(--ink-2)' }}>
                {meta.facts.map(f => <span key={f} className="flex items-center gap-2"><CheckCircle2 size={13} color={meta.tone} /> {f}</span>)}
              </span>
              <span className="btn btn-sm btn-outline" style={{ alignSelf: 'flex-start', marginTop: 4 }}>
                {busy ? <><Spinner size={12} /> Discovering tools…</> : <>Connect <ArrowRight size={12} /></>}
              </span>
            </motion.button>
          )
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
        <form className="panel" style={{ padding: 24 }} onSubmit={e => {
          e.preventDefault()
          connect.mutate({ transport, command_or_url: endpoint.trim(), name: name.trim() || undefined })
        }}>
          <div className="flex items-center gap-2" style={{ marginBottom: 6 }}>
            <Terminal size={15} color="var(--accent)" /><div className="page-title">Your own MCP server</div>
          </div>
          <p style={{ color: 'var(--muted)', marginBottom: 18, fontSize: 13.5 }}>
            Discovery, contracts, the graph and experiments work on any server. Pass/fail needs committed state, so external
            servers report <span className="mono">UNKNOWN</span>, never safe.
          </p>
          <div className="flex gap-1 inset" role="radiogroup" aria-label="Transport" style={{ padding: 3, borderRadius: 99, width: 'fit-content', marginBottom: 16 }}>
            {(['http', 'stdio'] as const).map(t => (
              <button key={t} type="button" role="radio" aria-checked={transport === t} style={{ height: 30 }}
                      className={`btn btn-sm ${transport === t ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTransport(t)}>
                {t === 'http' ? 'Streamable HTTP' : 'stdio command'}
              </button>
            ))}
          </div>
          <label className="form-label" htmlFor="endpoint">{transport === 'http' ? 'Server URL' : 'Command'}</label>
          <input id="endpoint" className="form-input mono" required value={endpoint} onChange={e => setEndpoint(e.target.value)}
                 placeholder={transport === 'http' ? 'https://your-server.example/mcp' : 'python my_server.py'} />
          {transport === 'http' && (
            <div className="flex flex-wrap items-center gap-2" style={{ margin: '10px 0 14px' }}>
              <span style={{ fontSize: 12, color: 'var(--muted)' }}>Try a public one:</span>
              {SAMPLES.map(s => (
                <button key={s.url} type="button" className="tag" style={{ cursor: 'pointer' }} onClick={() => setEndpoint(s.url)}>
                  <Globe size={11} style={{ marginRight: 5 }} /> {s.label}
                </button>
              ))}
            </div>
          )}
          {transport === 'stdio' && (
            <p style={{ fontSize: 12, color: 'var(--muted)', margin: '10px 0 14px' }}>
              stdio commands run on the backend machine, so they are refused unless it starts with
              <span className="mono"> ACKFORGE_ALLOW_CUSTOM_COMMANDS=1</span>.
            </p>
          )}
          <label className="form-label" htmlFor="name">Display name (optional)</label>
          <input id="name" className="form-input" value={name} onChange={e => setName(e.target.value)} placeholder="Billing tools" />
          <button type="submit" className="btn btn-primary" style={{ marginTop: 20 }} disabled={connect.isPending || !endpoint.trim()}>
            {customBusy ? <><Spinner size={13} /> Connecting…</> : <>Connect <Plug size={14} /></>}
          </button>
        </form>

        <div className="panel" style={{ padding: 24 }}>
          <div className="flex items-center justify-between" style={{ marginBottom: 14 }}>
            <div className="page-title">Connected this session</div>
            <span className="mono" style={{ color: 'var(--muted)', fontSize: 12 }}>{servers.data?.length ?? 0}</span>
          </div>
          {servers.data?.length ? (
            <ul className="flex flex-col gap-2">
              {servers.data.slice().reverse().map(s => (
                <li key={s.id}>
                  <button type="button" onClick={() => { selectServer(s.id); navigate('/dashboard') }}
                          className="card card-sm hover-lift w-full flex items-center gap-3 text-left"
                          style={s.id === serverId ? { borderColor: 'var(--accent-border)', background: 'var(--accent-soft)' } : undefined}>
                    <span style={{ width: 8, height: 8, borderRadius: 9, flexShrink: 0, background: s.sandboxed ? 'var(--success)' : 'var(--unknown)' }} />
                    <span style={{ minWidth: 0, flex: 1 }}>
                      <span className="block" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: 500 }}>{s.name}</span>
                      <span className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>{s.tools} tools · {s.scenarios} scenarios · {s.sandboxed ? 'sandboxed' : 'external'}</span>
                    </span>
                    {s.id === serverId ? <CheckCircle2 size={16} color="var(--accent)" /> : <ArrowRight size={14} color="var(--muted)" />}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p style={{ color: 'var(--muted)' }}>Nothing yet. Start with the seeded-bugs server to watch AckForge catch real races.</p>
          )}
        </div>
      </div>
    </div>
  )
}
