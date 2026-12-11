/** Two tool calls crossing at one point of shared state. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="af-logo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FDBA8C" /><stop offset=".5" stopColor="#F0A6CA" /><stop offset="1" stopColor="#A78BFA" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="#101219" stroke="rgba(255,255,255,.12)" />
      <path d="M7 23C12 23 14 9 25 9M7 9c11 0 13 14 18 14" fill="none" stroke="url(#af-logo)" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="16" cy="16" r="2.6" fill="#F3F4F8" />
    </svg>
  )
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span style={{ fontWeight: 650, fontSize: 16, letterSpacing: '-0.03em' }}>AckForge</span>
    </span>
  )
}
