import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { ArrowRight, Check, Pencil, Sparkles, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api, errorMessage } from '../api/client'
import { useWorkspace } from '../context/WorkspaceContext'
import { useToast } from '../context/ToastContext'
import { Mono, NeedServer, PageHeader, Spinner } from '../components/console/ui'
import type { Contract, Server, Tool } from '../types'

const SOURCE_LABEL: Record<Contract['source'], string> = { llm: 'LLM inferred', heuristic: 'Heuristic', developer: 'Developer reviewed' }
const HINTS: [keyof Tool['annotations'], string][] = [
  ['readOnlyHint', 'read-only'], ['idempotentHint', 'idempotent'], ['destructiveHint', 'destructive'],
]

function ToolCard({ server, tool, index }: { server: Server; tool: Tool; index: number }) {
  const c = server.contracts[tool.name]
  const qc = useQueryClient()
  const { toast } = useToast()
  const [editing, setEditing] = useState(false)
  const [reads, setReads] = useState(c.reads.join(', '))
  const [writes, setWrites] = useState(c.writes.join(', '))
  const [readOnly, setReadOnly] = useState(c.read_only)
  const split = (s: string) => s.split(',').map(x => x.trim()).filter(Boolean)

  const save = useMutation({
    mutationFn: (body: Pick<Contract, 'reads' | 'writes' | 'read_only' | 'idempotent'>) => api.reviewContract(server.id, tool.name, body),
    onSuccess: s => {
      qc.setQueryData(['server', s.id], s)
      setEditing(false)
      toast(`Contract for ${tool.name} approved`, 'success', 'Graph and scenarios were rebuilt')
    },
    onError: err => toast('Could not save contract', 'error', errorMessage(err)),
  })
  const params = Object.entries(tool.input_schema.properties ?? {})

  return (
    <motion.article className="card" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.04, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div style={{ minWidth: 0 }}>
          <div className="mono" style={{ fontSize: 14, letterSpacing: '0.02em' }}>{tool.name}</div>
          <p className="text-muted" style={{ marginTop: 4 }}>{tool.description || 'No description.'}</p>
        </div>
        <span className={`chip ${c.source === 'developer' ? 'chip-success' : 'chip-neutral'}`}>
          {SOURCE_LABEL[c.source]} · {Math.round(c.confidence * 100)}%
        </span>
      </div>

      <div className="flex flex-wrap gap-2" style={{ marginTop: 14 }}>
        {params.map(([p, s]) => <span key={p} className="tag">{p}: {s.type ?? 'any'}</span>)}
      </div>

      <div className="grid gap-4 sm:grid-cols-2" style={{ marginTop: 18 }}>
        <div>
          <div className="kpi-label" style={{ marginBottom: 8 }}>Server claims (annotations)</div>
          <div className="flex flex-wrap gap-2">
            {HINTS.map(([k, label]) => {
              const v = tool.annotations[k]
              return <span key={k} className={`chip ${v === undefined ? 'chip-neutral' : v ? 'chip-accent' : 'chip-neutral'}`}
                           title="Annotations are untrusted hints. AckForge checks them with experiments.">
                {label}: {v === undefined ? 'unset' : String(v)}
              </span>
            })}
          </div>
        </div>
        <div>
          <div className="kpi-label" style={{ marginBottom: 8 }}>Inferred effects (hypothesis)</div>
          {editing ? (
            <form className="flex flex-col gap-2" onSubmit={e => {
              e.preventDefault()
              save.mutate({ reads: split(reads), writes: readOnly ? [] : split(writes), read_only: readOnly, idempotent: c.idempotent })
            }}>
              <label className="form-label" htmlFor={`r-${tool.name}`}>Reads</label>
              <input id={`r-${tool.name}`} className="form-input mono" value={reads} onChange={e => setReads(e.target.value)} />
              <label className="form-label" htmlFor={`w-${tool.name}`}>Writes</label>
              <input id={`w-${tool.name}`} className="form-input mono" value={writes} disabled={readOnly} onChange={e => setWrites(e.target.value)} />
              <label className="flex items-center gap-2 text-muted" style={{ fontSize: 12 }}>
                <input type="checkbox" checked={readOnly} onChange={e => setReadOnly(e.target.checked)} /> Read-only tool
              </label>
              <div className="flex gap-2" style={{ marginTop: 4 }}>
                <button className="btn btn-primary btn-sm" type="submit" disabled={save.isPending}>
                  {save.isPending ? <Spinner size={12} /> : <Check size={12} />} Approve
                </button>
                <button className="btn btn-ghost btn-sm" type="button" onClick={() => setEditing(false)}><X size={12} /> Cancel</button>
              </div>
            </form>
          ) : (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap gap-1.5">
                <span className="mono text-muted" style={{ fontSize: 11, width: 46 }}>READS</span>
                {c.reads.length ? c.reads.map(r => <span key={r} className="tag tag-read">{r}</span>) : <Mono muted>—</Mono>}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <span className="mono text-muted" style={{ fontSize: 11, width: 46 }}>WRITES</span>
                {c.writes.length ? c.writes.map(w => <span key={w} className="tag tag-write">{w}</span>) : <Mono muted>none</Mono>}
              </div>
              <div className="flex gap-2" style={{ marginTop: 6 }}>
                {c.review_status !== 'approved' && (
                  <button className="btn btn-outline btn-sm" disabled={save.isPending}
                          onClick={() => save.mutate({ reads: c.reads, writes: c.writes, read_only: c.read_only, idempotent: c.idempotent })}>
                    <Check size={12} /> Approve
                  </button>
                )}
                <button className="btn btn-ghost btn-sm" onClick={() => {
                  setReads(c.reads.join(', ')); setWrites(c.writes.join(', ')); setReadOnly(c.read_only); setEditing(true)
                }}><Pencil size={12} /> Edit</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.article>
  )
}

export default function ToolExplorer() {
  const { server } = useWorkspace()
  return (
    <div>
      <NeedServer>
        {server && (
          <>
            <PageHeader
              kicker="Step 2 · Contracts"
              title={<>{server.tools.length} tools on <em className="text-muted" style={{ fontStyle: 'normal' }}>{server.name}</em></>}
              sub={<>Each tool gets a contract: which shared resources it reads and writes. Inferred contracts are hypotheses;
                approve or correct them and the interaction graph is rebuilt.</>}
              actions={<Link to="/graph" className="btn btn-primary">See interaction graph <ArrowRight size={13} /></Link>}
            />
            {Object.values(server.contracts).every(c => c.source === 'heuristic') && (
              <div className="panel flex items-start gap-3" style={{ marginBottom: 20 }}>
                <Sparkles size={16} className="text-accent" style={{ flexShrink: 0, marginTop: 2 }} />
                <p className="text-muted">
                  Contracts came from the heuristic (verbs, <span className="mono">*_id</span> parameters, names, descriptions).
                  Set <span className="mono">ACKFORGE_LLM_API_KEY</span> on the backend to have an LLM infer them instead.
                </p>
              </div>
            )}
            <div className="grid gap-4 xl:grid-cols-2">
              {server.tools.map((t, i) => <ToolCard key={t.name} server={server} tool={t} index={i} />)}
            </div>
          </>
        )}
      </NeedServer>
    </div>
  )
}
