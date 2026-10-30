/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'cyber-black': '#0A0B0F',
        'surface': '#121317',
        'surface-low': '#1a1b20',
        'surface-mid': '#1f1f24',
        'surface-high': '#292a2e',
        'surface-highest': '#343439',
        'border-subtle': '#3b494b',
        'text-primary': '#e3e2e8',
        'text-secondary': '#b9cacb',
        'text-muted': '#849495',
        'cyan-primary': '#00F0FF',
        'cyan-dim': '#00dbe9',
        'violet-primary': '#8B5CF6',
        'violet-bright': '#A855F7',
        'cobalt': '#3B82F6',
        'emerald-signal': '#10B981',
        'amber-signal': '#F59E0B',
        'rose-signal': '#EF4444',
      },
      fontFamily: {
        'display': ['"Space Grotesk"', 'sans-serif'],
        'body': ['Inter', 'sans-serif'],
        'mono': ['"JetBrains Mono"', 'monospace'],
      },
      animation: {
        'pulse-glow': 'pulseGlow 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
        'spin-slow': 'spin 8s linear infinite',
        'data-flow': 'dataFlow 2s linear infinite',
        'fade-up': 'fadeUp 0.5s ease-out forwards',
        'scan': 'scan 4s linear infinite',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.4', transform: 'scale(0.85)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        dataFlow: {
          '0%': { strokeDashoffset: '100' },
          '100%': { strokeDashoffset: '0' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scan: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(200%)' },
        },
      },
      boxShadow: {
        'glow-cyan': '0 0 20px rgba(0,240,255,0.35)',
        'glow-violet': '0 0 20px rgba(139,92,246,0.35)',
        'glow-rose': '0 0 15px rgba(239,68,68,0.4)',
        'glow-emerald': '0 0 12px rgba(16,185,129,0.4)',
        'glass': '0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)',
      },
      backgroundImage: {
        'cyber-gradient': 'linear-gradient(135deg, #00F0FF 0%, #3B82F6 100%)',
        'violet-gradient': 'linear-gradient(135deg, #8B5CF6 0%, #A855F7 100%)',
      },
    },
  },
  plugins: [],
}
