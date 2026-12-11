import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'framer-motion'
import { ToastProvider } from './context/ToastContext'
import { WorkspaceProvider } from './context/WorkspaceContext'
import Shell from './components/console/Shell'
import LandingPage from './pages/LandingPage'
import Dashboard from './pages/Dashboard'
import MCPConnect from './pages/MCPConnect'
import ToolExplorer from './pages/ToolExplorer'
import ExperimentMonitor from './pages/ExperimentMonitor'
import InteractionGraphPage from './pages/InteractionGraphPage'
import ReliabilityReport from './pages/ReliabilityReport'

const queryClient = new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false } } })

function Console() {
  const location = useLocation()
  return (
    <Shell>
      <Routes location={location}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/connect" element={<MCPConnect />} />
        <Route path="/tools" element={<ToolExplorer />} />
        <Route path="/graph" element={<InteractionGraphPage />} />
        <Route path="/experiments" element={<ExperimentMonitor />} />
        <Route path="/report" element={<ReliabilityReport />} />
        <Route path="/scenarios" element={<Navigate to="/experiments" replace />} />
        <Route path="/reports" element={<Navigate to="/report" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Shell>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
      <ToastProvider>
        <WorkspaceProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/*" element={<Console />} />
            </Routes>
          </BrowserRouter>
        </WorkspaceProvider>
      </ToastProvider>
      </MotionConfig>
    </QueryClientProvider>
  )
}
