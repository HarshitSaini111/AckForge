import { BrowserRouter, Routes, Route, NavLink, useLocation, Link } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import { 
  LayoutDashboard, Server, Wrench, FlaskConical, 
  Activity, GitBranch, FileBarChart, Zap, Menu, X, ArrowLeft, ArrowRight, Sparkles
} from 'lucide-react'
import { useState } from 'react'

import SmoothScroll from './components/common/SmoothScroll'
import CyberCanvas from './components/common/CyberCanvas'

import LandingPage from './pages/LandingPage'
import Dashboard from './pages/Dashboard'
import MCPConnect from './pages/MCPConnect'
import ToolExplorer from './pages/ToolExplorer'
import ScenarioBuilder from './pages/ScenarioBuilder'
import ExperimentMonitor from './pages/ExperimentMonitor'
import InteractionGraphPage from './pages/InteractionGraphPage'
import ReliabilityReport from './pages/ReliabilityReport'

const queryClient = new QueryClient()

const consoleNavItems = [
  { path: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { path: '/connect', label: 'MCP Connect', icon: Server },
  { path: '/tools', label: 'Tool Explorer', icon: Wrench },
  { path: '/scenarios', label: 'Scenarios', icon: FlaskConical },
  { path: '/experiments', label: 'Experiments', icon: Activity },
  { path: '/graph', label: 'Graph', icon: GitBranch },
  { path: '/reports', label: 'Reports', icon: FileBarChart },
]

function Navbar({ sidebarOpen, setSidebarOpen }: { sidebarOpen: boolean; setSidebarOpen: (v: boolean) => void }) {
  const location = useLocation()
  const isLanding = location.pathname === '/'

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/[0.08]"
      style={{ background: 'rgba(3,4,7,0.85)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' }}>
      <div className="w-full max-w-[1920px] mx-auto px-4 md:px-8 flex items-center justify-between h-16">
        {/* Brand */}
        <div className="flex items-center gap-3">
          {!isLanding && (
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="btn-ghost md:hidden p-1.5"
            >
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          )}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="relative w-8 h-8 rounded-lg bg-surface-high border border-cyan-primary/40 flex items-center justify-center shadow-[0_0_15px_rgba(0,240,255,0.3)] group-hover:scale-105 transition-transform">
              <Zap size={16} className="text-cyan-primary" />
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-cyan-primary animate-pulse-glow" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-xl text-text-primary tracking-tight group-hover:text-cyan-primary transition-colors">
                AckForge
              </span>
              <span className="hidden sm:inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold border border-cyan-primary/30 text-cyan-primary bg-cyan-primary/10">
                v1.0
              </span>
            </div>
          </Link>
        </div>

        {/* Center Nav */}
        {isLanding ? (
          <nav className="hidden md:flex items-center gap-6 font-display text-sm font-medium text-text-secondary">
            <a href="#simulator" className="hover:text-cyan-primary transition-colors flex items-center gap-1.5">
              <span>Interactive Simulator</span>
            </a>
            <a href="#pipeline" className="hover:text-cyan-primary transition-colors">
              How It Works
            </a>
            <NavLink to="/graph" className="hover:text-cyan-primary transition-colors">
              Interaction Graph
            </NavLink>
            <NavLink to="/tools" className="hover:text-cyan-primary transition-colors">
              Tool Explorer
            </NavLink>
          </nav>
        ) : (
          <nav className="hidden md:flex items-center gap-1">
            <Link to="/" className="flex items-center gap-1.5 px-3 py-1.5 mr-2 rounded-lg text-xs font-mono text-text-muted hover:text-cyan-primary hover:bg-white/5 transition-all">
              <ArrowLeft size={12} />
              <span>Landing</span>
            </Link>
            {consoleNavItems.map(({ path, label, icon: Icon }) => (
              <NavLink key={path} to={path} end={path === '/dashboard'}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-display font-semibold transition-all duration-150 ${
                    isActive
                      ? 'text-cyan-primary bg-cyan-primary/10 border border-cyan-primary/30 shadow-[0_0_15px_rgba(0,240,255,0.15)]'
                      : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
                  }`
                }>
                <Icon size={14} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        )}

        {/* Right Action */}
        <div className="flex items-center gap-3">
          {isLanding ? (
            <Link to="/dashboard">
              <button className="btn-primary text-xs py-2 px-4 font-bold flex items-center gap-2">
                <span>Console Dashboard</span>
                <ArrowRight size={14} />
              </button>
            </Link>
          ) : (
            <>
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-high/60 border border-border-subtle">
                <span className="w-2 h-2 rounded-full dot-green animate-pulse-glow" />
                <span className="font-mono text-xs text-text-secondary">Engine Online</span>
              </div>
              <div className="w-8 h-8 rounded-full bg-cyan-primary/10 border border-cyan-primary/30 flex items-center justify-center">
                <span className="font-mono text-xs font-bold text-cyan-primary">AF</span>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <>
      {open && (
        <div className="fixed inset-0 z-30 bg-black/70 md:hidden backdrop-blur-sm" onClick={onClose} />
      )}
      <aside className={`fixed left-0 top-16 h-[calc(100vh-64px)] z-40 w-64 border-r border-white/10 transition-transform duration-200
        md:hidden ${open ? 'translate-x-0' : '-translate-x-full'}`}
        style={{ background: 'rgba(5,7,12,0.96)', backdropFilter: 'blur(20px)' }}>
        <nav className="p-4 space-y-1.5">
          <Link to="/" onClick={onClose} className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs font-mono text-cyan-primary bg-cyan-primary/10 mb-3">
            <ArrowLeft size={13} />
            <span>← Back to Story / Landing</span>
          </Link>
          {consoleNavItems.map(({ path, label, icon: Icon }) => (
            <NavLink key={path} to={path} end={path === '/dashboard'} onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-display font-medium transition-all ${
                  isActive
                    ? 'text-cyan-primary bg-cyan-primary/10 border border-cyan-primary/30'
                    : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
                }`
              }>
              <Icon size={16} />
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
  const isLanding = location.pathname === '/'

  return (
    <div className="min-h-screen bg-[#030407] text-[#e3e2e8] relative overflow-x-hidden selection:bg-cyan-primary/20 selection:text-white">
      {/* Interactive 3D Canvas Particle Mesh */}
      <CyberCanvas />

      {/* Atmospheric Radial Gradients */}
      <div className="fixed inset-0 pointer-events-none z-0 ambient-glow-mesh" />
      <div className="fixed inset-0 pointer-events-none z-0 cyber-grid opacity-40" />

      {/* App Shell */}
      <div className="relative z-10 flex flex-col min-h-screen">
        <Navbar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        {!isLanding && <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />}

        <main className={`flex-1 w-full mx-auto ${isLanding ? 'max-w-7xl px-4 md:px-6' : 'max-w-[1920px] px-4 md:px-8 py-6'}`}>
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <Routes location={location}>
                {/* Landing page explaining what AckForge does */}
                <Route path="/" element={<LandingPage />} />
                
                {/* 7 Console screens */}
                <Route path="/dashboard" element={<Dashboard />} />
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
      <SmoothScroll>
        <BrowserRouter>
          <AppContent />
        </BrowserRouter>
      </SmoothScroll>
    </QueryClientProvider>
  )
}
