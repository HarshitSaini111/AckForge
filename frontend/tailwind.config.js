/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: '#07080B',
        surface: '#101219',
        'surface-2': '#151822',
        'surface-3': '#1B1F2B',
        ink: '#F3F4F8',
        'ink-2': '#C9CCD6',
        muted: '#868B9A',
        'muted-2': '#5E6372',
        line: 'rgba(255,255,255,0.07)',
        'line-2': 'rgba(255,255,255,0.12)',
        primary: '#A78BFA',
        accent: '#A78BFA',
        peach: '#FDBA8C',
        success: '#34D399',
        danger: '#FB7185',
        warning: '#FBBF24',
        unknown: '#94A3B8',
        'danger-border': 'rgba(251,113,133,0.3)',
      },
      fontFamily: {
        display: ['Geist', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Geist', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}
