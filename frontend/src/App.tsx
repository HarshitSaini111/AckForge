import { BrowserRouter, Routes, Route, NavLink, useLocation, Link } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import { 
  LayoutDashboard, Server, Wrench, FlaskConical, 
  Activity, GitBranch, FileBarChart, Zap, Menu, X, ArrowLeft, ArrowRight
} from 'lucide-react'
import { useState } from 'react'

import SmoothScroll from './components/common/SmoothScroll'
import AmbientNodeField from './components/common/AmbientNodeField'
import IntroSequence from './components/common/IntroSequence'
import { ToastProvider } from './context/ToastContext'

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
    <header className="topbar">
      {/* Brand */}
      <div className="flex items-center gap-3">
        {!isLanding && (
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="btn btn-ghost lg:hidden p-1.5 h-8 w-8"
            aria-label="Toggle Navigation"
          >
            {sidebarOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        )}
        <Link to="/" className="logo">
          <div className="w-8 h-8 rounded-lg bg-surface-2 border border-line flex items-center justify-center">
            <Zap size={16} className="text-cyan-primary" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-display font-bold text-lg text-ink tracking-tight">
              AckForge
            </span>
            <span className="mono text-xs text-muted font-normal">
              kavach
            </span>
          </div>
        </Link>
      </div>

      {/* Center Navigation with Generous Spacing */}
      {isLanding ? (
        <nav className="nav hidden lg:flex">
          <a href="#simulator" className="navlink">
            PoC-1 Collision
          </a>
          <a href="#ledger-section" className="navlink">
            Effect Ledger
          </a>
          <a href="#pipeline" className="navlink">
            Architecture
          </a>
          <NavLink to="/graph" className="navlink">
            Interaction Graph
          </NavLink>
        </nav>
      ) : (
        <nav className="nav hidden lg:flex">
          <Link to="/" className="navlink text-muted hover:text-ink mr-2">
            <ArrowLeft size={13} />
            <span>Landing</span>
          </Link>
          <div className="w-px h-5 bg-line mx-1" />
          {consoleNavItems.map(({ path, label, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === '/dashboard'}
              className={({ isActive }) => `navlink ${isActive ? 'active' : ''}`}
            >
              <Icon size={14} className="flex-shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      )}

      {/* Right Action Cluster */}
      <div className="topbar-right">
        {isLanding ? (
          <Link to="/dashboard">
            <button className="top-pill">
              <span>Launch Console</span>
              <ArrowRight size={13} />
            </button>
          </Link>
        ) : (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-2 border border-line mono text-xs text-muted">
              <span className="live-dot" />
              <span className="hidden sm:inline">Engine Active</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-surface-2 border border-line flex items-center justify-center mono text-xs font-bold text-ink">
              AF
            </div>
          </div>
        )}
      </div>
    </header>
  )
}

function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <>
      {open && (
        <div className="fixed inset-0 z-30 bg-black/80 lg:hidden backdrop-blur-sm" onClick={onClose} />
      )}
      <aside className={`fixed left-0 top-16 h-[calc(100vh-64px)] z-40 w-64 border-r border-line transition-transform duration-200
        lg:hidden ${open ? 'translate-x-0' : '-translate-x-full'}`}
        style={{ background: 'var(--surface)' }}>
        <nav className="p-4 space-y-2">
          <Link to="/" onClick={onClose} className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs mono text-cyan-primary bg-surface-2 mb-3">
            <ArrowLeft size={13} />
            <span>← Back to Story / Landing</span>
          </Link>
          {consoleNavItems.map(({ path, label, icon: Icon }) => (
            <NavLink key={path} to={path} end={path === '/dashboard'} onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-cyan-soft text-cyan border border-cyan/30 font-semibold'
                    : 'text-muted hover:text-ink hover:bg-surface-2'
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
    <div className="min-h-screen relative overflow-x-hidden">
      {/* Abhed-inspired Ambient Node Canvas */}
      <AmbientNodeField beat={location.pathname ? 1 : 0} />

      {/* Cinematic Title Reveal Sequence */}
      <IntroSequence />

      {/* App Shell */}
      <div className="relative z-10 flex flex-col min-h-screen">
        <Navbar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        {!isLanding && <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />}

        <main className={`flex-1 w-full mx-auto ${isLanding ? 'max-w-[1400px] px-4 md:px-8' : 'max-w-[1600px] px-4 md:px-8 py-6'}`}>
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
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
        <ToastProvider>
          <BrowserRouter>
            <AppContent />
          </BrowserRouter>
        </ToastProvider>
      </SmoothScroll>
    </QueryClientProvider>
  )
}
