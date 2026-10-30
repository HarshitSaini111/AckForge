import { BrowserRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import { 
  LayoutDashboard, Server, Wrench, FlaskConical, 
  Activity, GitBranch, FileBarChart, Zap, Menu, X
} from 'lucide-react'
import { useState } from 'react'

import Dashboard from './pages/Dashboard'
import MCPConnect from './pages/MCPConnect'
import ToolExplorer from './pages/ToolExplorer'
import ScenarioBuilder from './pages/ScenarioBuilder'
import ExperimentMonitor from './pages/ExperimentMonitor'
import InteractionGraphPage from './pages/InteractionGraphPage'
import ReliabilityReport from './pages/ReliabilityReport'

const queryClient = new QueryClient()

const navItems = [
  { path: '/', label: 'Overview', icon: LayoutDashboard },
  { path: '/connect', label: 'MCP Connect', icon: Server },
  { path: '/tools', label: 'Tool Explorer', icon: Wrench },
  { path: '/scenarios', label: 'Scenarios', icon: FlaskConical },
  { path: '/experiments', label: 'Experiments', icon: Activity },
  { path: '/graph', label: 'Interaction Graph', icon: GitBranch },
  { path: '/reports', label: 'Reports', icon: FileBarChart },
]

function Navbar({ sidebarOpen, setSidebarOpen }: { sidebarOpen: boolean; setSidebarOpen: (v: boolean) => void }) {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border-subtle"
      style={{ background: 'rgba(18,19,23,0.9)', backdropFilter: 'blur(16px)' }}>
      <div className="w-full px-4 md:px-6 flex items-center justify-between h-14">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="btn-ghost md:hidden p-1.5"
          >
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
          <div className="flex items-center gap-2.5">
            <div className="relative w-8 h-8 rounded-lg bg-surface-high border border-border-subtle flex items-center justify-center"
              style={{ boxShadow: '0 0 16px rgba(0,240,255,0.2)' }}>
              <Zap size={16} className="text-cyan-primary" />
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-cyan-primary animate-pulse-glow" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-display font-semibold text-lg text-cyan-primary tracking-tight">AckForge</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold border border-cyan-primary/30 text-cyan-primary bg-surface-high">
                v1.0-DEV
              </span>
            </div>
          </div>
        </div>

        {/* Nav (desktop) */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map(({ path, label, icon: Icon }) => (
            <NavLink key={path} to={path} end={path === '/'}
              className={({ isActive }) =>
                `flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-body transition-all duration-150 ${
                  isActive
                    ? 'text-cyan-primary bg-cyan-primary/10 border border-cyan-primary/20'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-high'
                }`
              }>
              <Icon size={14} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Right status */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-surface-high border border-border-subtle">
            <span className="w-2 h-2 rounded-full dot-green animate-pulse-glow" />
            <span className="font-mono text-xs text-text-secondary">API Online</span>
          </div>
          <div className="w-8 h-8 rounded-full bg-surface-high border border-cyan-primary/30 flex items-center justify-center">
            <span className="font-mono text-xs font-semibold text-cyan-primary">AF</span>
          </div>
        </div>
      </div>
    </header>
  )
}

function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={onClose} />
      )}
      <aside className={`fixed left-0 top-14 h-[calc(100vh-56px)] z-40 w-56 border-r border-border-subtle transition-transform duration-200
        md:hidden ${open ? 'translate-x-0' : '-translate-x-full'}`}
        style={{ background: 'rgba(18,19,23,0.98)', backdropFilter: 'blur(20px)' }}>
        <nav className="p-3 space-y-1">
          {navItems.map(({ path, label, icon: Icon }) => (
            <NavLink key={path} to={path} end={path === '/'} onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-body transition-all duration-150 ${
                  isActive
                    ? 'text-cyan-primary bg-cyan-primary/10 border border-cyan-primary/20'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-high'
                }`
              }>
              <Icon size={15} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  )
}

function AppContent() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()

  return (
    <div className="min-h-screen bg-cyber-black relative overflow-x-hidden">
      {/* Ambient background */}
      <div className="fixed inset-0 pointer-events-none z-0 ambient-bg" />
      <div className="fixed inset-0 pointer-events-none z-0 cyber-grid opacity-50" />

      {/* App */}
      <div className="relative z-10 flex flex-col min-h-screen">
        <Navbar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <main className="flex-1 max-w-[1920px] w-full mx-auto px-4 md:px-6 py-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              <Routes location={location}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/connect" element={<MCPConnect />} />
                <Route path="/tools" element={<ToolExplorer />} />
                <Route path="/scenarios" element={<ScenarioBuilder />} />
                <Route path="/experiments" element={<ExperimentMonitor />} />
                <Route path="/graph" element={<InteractionGraphPage />} />
                <Route path="/reports" element={<ReliabilityReport />} />
              </Routes>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </QueryClientProvider>
  )
}
