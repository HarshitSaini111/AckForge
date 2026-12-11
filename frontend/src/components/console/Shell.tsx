import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity, BookOpen, Check, ChevronsUpDown, FileBarChart, GitBranch, LayoutDashboard, Menu, Plug, Sparkles, Wrench, X,
} from 'lucide-react'
import { api } from '../../api/client'
import { useWorkspace } from '../../context/WorkspaceContext'
import { Logo } from '../common/Logo'

const STEPS = [
  { to: '/connect', label: 'Connect', icon: Plug },
  { to: '/tools', label: 'Contracts', icon: Wrench },
  { to: '/graph', label: 'Interaction graph', icon: GitBranch },
  { to: '/experiments', label: 'Experiments', icon: Activity },
  { to: '/report', label: 'Report', icon: FileBarChart },
]
const TITLES: Record<string, string> = {
  '/dashboard': 'Overview', '/connect': 'Connect', '/tools': 'Contracts', '/graph': 'Interaction graph',
  '/experiments': 'Experiments', '/report': 'Report',
}

function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { server, serverId, run } = useWorkspace()
  const status = useQuery({ queryKey: ['status'], queryFn: api.status, refetchInterval: 15000 })
  const report = useQuery({ queryKey: ['report', serverId], queryFn: () => api.report(serverId!), enabled: !!server })
  const ran = (!!run && run.status !== 'running') || !!report.data?.total_experiments
  const done = [!!server, !!server, !!server, ran, ran]
  const online = status.isSuccess

  return (
    <aside className={`sidebar${open ? ' open' : ''}`} aria-label="Console navigation">
      <div className="flex items-center justify-between" style={{ padding: '2px 6px' }}>
        <Link to="/" aria-label="AckForge home"><Logo /></Link>
        <button className="btn btn-ghost btn-sm btn-icon lg:hidden" onClick={onClose} aria-label="Close menu"><X size={15} /></button>
      </div>

      <Link to="/connect" aria-label={server ? `Selected server ${server.name}. Switch server` : 'Connect a server'}
            className="card card-sm hover-lift flex items-center gap-3" style={{ padding: '10px 12px' }}>
        <span style={{
          width: 30, height: 30, borderRadius: 9, flexShrink: 0, display: 'grid', placeItems: 'center',
          background: server ? 'var(--grad)' : 'var(--surface-3)', color: 'var(--on-primary)', fontWeight: 700, fontSize: 13,
        }}>{server ? server.name[0] : <Plug size={14} color="var(--muted)" />}</span>
        <span style={{ minWidth: 0, flex: 1 }}>
          <span className="block" style={{ fontSize: 13, fontWeight: 550, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {server ? server.name : 'No server'}
          </span>
          <span className="block mono" style={{ fontSize: 11, color: 'var(--muted)' }}>
            {server ? `${server.tools.length} tools · ${server.transport}` : 'Connect one to start'}
          </span>
        </span>
        <ChevronsUpDown size={14} color="var(--muted)" />
      </Link>

      <nav className="flex flex-col gap-1">
        <NavLink to="/dashboard" onClick={onClose} className={({ isActive }) => `side-link${isActive ? ' active' : ''}`}>
          <LayoutDashboard size={16} /> Overview
        </NavLink>
        <div className="kpi-label" style={{ padding: '16px 10px 6px' }}>Workflow</div>
        {STEPS.map((s, i) => (
          <NavLink key={s.to} to={s.to} onClick={onClose} className={({ isActive }) => `side-link${isActive ? ' active' : ''}`}>
            <span className={`side-step${done[i] ? ' done' : ''}`}>{done[i] ? <Check size={11} /> : i + 1}</span>
            {s.label}
            {s.to === '/experiments' && run?.status === 'running' && (
              <span className="mono" style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--success)' }}>
                {run.experiments.length}/{run.total}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div style={{ marginTop: 'auto' }} className="flex flex-col gap-2">
        <a className="side-link" href="https://github.com/HarshitSaini111/AckForge#readme" target="_blank" rel="noreferrer">
          <BookOpen size={16} /> Documentation
        </a>
        <div className="inset flex flex-col gap-2" style={{ padding: 12 }}>
          <div className="flex items-center gap-2" style={{ fontSize: 12.5 }}>
            {online ? <span className="live-dot" /> : <span style={{ width: 7, height: 7, borderRadius: 9, background: 'var(--danger)' }} />}
            {online ? 'Engine online' : 'Backend offline'}
          </div>
          <div className="flex items-center gap-2 mono" style={{ fontSize: 11, color: 'var(--muted)' }}>
            <Sparkles size={12} /> {status.data?.llm_enabled ? 'LLM contracts' : 'Heuristic contracts'}
          </div>
          {!online && !status.isLoading && <div className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>run: make backend</div>}
        </div>
      </div>
    </aside>
  )
}

export default function Shell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const { server } = useWorkspace()
  useEffect(() => { setOpen(false); window.scrollTo(0, 0) }, [pathname])

  return (
    <div className="shell">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <AnimatePresence>{open && <motion.div className="scrim lg:hidden" onClick={() => setOpen(false)}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />}</AnimatePresence>
      <div style={{ minWidth: 0 }}>
        <div className="mobile-bar">
          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={17} /></button>
          <Link to="/"><Logo /></Link>
          <span style={{ width: 32 }} />
        </div>
        <main className="main">
          <div className="topline">
            <div className="crumbs">
              <span>Console</span><span>/</span>
              {server && pathname !== '/connect' && <><span>{server.name}</span><span>/</span></>}
              <b>{TITLES[pathname] ?? ''}</b>
            </div>
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}>
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}
