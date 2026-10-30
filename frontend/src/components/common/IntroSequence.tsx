import { useEffect, useState } from 'react'

export default function IntroSequence() {
  const [state, setState] = useState<'off' | 'on' | 'out'>('off')

  useEffect(() => {
    let seen = false
    try {
      seen = sessionStorage.getItem('ackforge-intro') === '1'
    } catch {
      // Private window
    }

    if (seen || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return
    }

    setState('on')

    const end = () => {
      setState((s) => (s === 'on' ? 'out' : s))
      try {
        sessionStorage.setItem('ackforge-intro', '1')
      } catch {
        // Private window
      }
    }

    const t = setTimeout(end, 3200)
    window.addEventListener('keydown', end, { once: true })

    return () => {
      clearTimeout(t)
      window.removeEventListener('keydown', end)
    }
  }, [])

  useEffect(() => {
    if (state !== 'out') return
    const t = setTimeout(() => setState('off'), 800)
    return () => clearTimeout(t)
  }, [state])

  if (state === 'off') return null

  return (
    <div
      className={`lh-intro ${state === 'out' ? 'out' : ''}`}
      role="presentation"
      onClick={() => setState('out')}
    >
      {/* AckForge Monogram Mark */}
      <svg
        className="w-16 h-16"
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="4" y="4" width="40" height="40" rx="8" stroke="#ededed" strokeWidth="1.5" strokeOpacity="0.4" />
        <path d="M24 10L36 30H12L24 10Z" stroke="#00f0ff" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="24" cy="24" r="3" fill="#ededed" />
        <line x1="24" y1="27" x2="24" y2="38" stroke="#8b5cf6" strokeWidth="2" strokeLinecap="round" />
      </svg>

      <div className="lh-intro-word">ACKFORGE</div>
      <div className="lh-intro-rule" />
      <div className="lh-intro-dev">कर्मव्यूह</div>
      <div className="lh-intro-cap">stateful mcp reliability platform</div>
      <div className="lh-intro-skip">click or press any key to enter</div>
    </div>
  )
}
