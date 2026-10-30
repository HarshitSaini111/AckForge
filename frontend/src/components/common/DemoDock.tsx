import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Zap, Play, Database, ShieldCheck, ExternalLink } from 'lucide-react'

interface DemoDockProps {
  onTriggerSimulator?: () => void
  onTriggerLedger?: () => void
  onTriggerInvariants?: () => void
}

export default function DemoDock({ onTriggerSimulator, onTriggerLedger, onTriggerInvariants }: DemoDockProps) {
  const navigate = useNavigate()

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return

      if (e.key === '1') {
        onTriggerSimulator?.()
        document.getElementById('simulator')?.scrollIntoView({ behavior: 'smooth' })
      } else if (e.key === '2') {
        onTriggerLedger?.()
        document.getElementById('ledger-section')?.scrollIntoView({ behavior: 'smooth' })
      } else if (e.key === '3') {
        onTriggerInvariants?.()
        document.getElementById('invariants-section')?.scrollIntoView({ behavior: 'smooth' })
      } else if (e.key === '4') {
        navigate('/dashboard')
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onTriggerSimulator, onTriggerLedger, onTriggerInvariants, navigate])

  return (
    <div className="dock" role="toolbar" aria-label="Quick Demo Dock">
      <button
        onClick={() => {
          onTriggerSimulator?.()
          document.getElementById('simulator')?.scrollIntoView({ behavior: 'smooth' })
        }}
        className="dock-step"
      >
        <Play size={13} className="text-cyan-primary" />
        <span>1. Race Simulator</span>
        <kbd>1</kbd>
      </button>

      <div className="dock-sep" />

      <button
        onClick={() => {
          onTriggerLedger?.()
          document.getElementById('ledger-section')?.scrollIntoView({ behavior: 'smooth' })
        }}
        className="dock-step"
      >
        <Database size={13} className="text-violet-primary" />
        <span>2. Effect Ledger</span>
        <kbd>2</kbd>
      </button>

      <div className="dock-sep" />

      <button
        onClick={() => {
          onTriggerInvariants?.()
          document.getElementById('invariants-section')?.scrollIntoView({ behavior: 'smooth' })
        }}
        className="dock-step"
      >
        <ShieldCheck size={13} className="text-emerald-signal" />
        <span>3. Invariants</span>
        <kbd>3</kbd>
      </button>

      <div className="dock-sep" />

      <Link to="/dashboard" className="dock-step">
        <Zap size={13} className="text-amber-signal" />
        <span>4. Open Console</span>
        <kbd>4</kbd>
      </Link>
    </div>
  )
}
