import { useEffect, useRef } from 'react'

/**
 * Luminous strands: calls fanning in from two tools (left and right) toward one point of shared state.
 * Every few seconds two pulses arrive together and the point flashes: an interleaving.
 */
export default function HeroFibers() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0, h = 0, raf = 0, visible = true
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    type Strand = { side: -1 | 1; y0: number; c1: number; c2: number; hue: string; speed: number; offset: number }
    let strands: Strand[] = []
    const COLORS = ['#FDBA8C', '#F0A6CA', '#A78BFA', '#C4B5FD']

    const resize = () => {
      const r = canvas.getBoundingClientRect()
      w = r.width; h = r.height
      canvas.width = w * dpr; canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const n = w < 700 ? 26 : 46
      strands = Array.from({ length: n }, (_, i) => ({
        side: i % 2 ? 1 : -1,
        y0: h * (0.05 + Math.random() * 0.95),
        c1: (Math.random() - 0.5) * h * 0.7,
        c2: (Math.random() - 0.5) * h * 0.25,
        hue: COLORS[i % COLORS.length],
        speed: 0.08 + Math.random() * 0.14,
        offset: Math.random(),
      }))
    }

    const point = (s: Strand, t: number) => {
      const cx = w / 2, cy = h * 0.74
      const x0 = s.side < 0 ? -40 : w + 40
      const p0 = [x0, s.y0], p1 = [x0 + s.side * -w * 0.25, s.y0 + s.c1], p2 = [cx + s.side * w * 0.12, cy + s.c2], p3 = [cx, cy]
      const u = 1 - t
      return [
        u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
        u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
      ]
    }

    const draw = (time: number) => {
      ctx.clearRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'lighter'
      const sec = time / 1000
      const flash = Math.max(0, 1 - ((sec % 4.2) / 0.55))  // a collision every 4.2 s

      for (const s of strands) {
        ctx.beginPath()
        for (let i = 0; i <= 40; i++) {
          const [x, y] = point(s, i / 40)
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
        }
        const g = ctx.createLinearGradient(s.side < 0 ? 0 : w, 0, w / 2, 0)
        g.addColorStop(0, 'rgba(0,0,0,0)')
        g.addColorStop(1, s.hue + '55')
        ctx.strokeStyle = g
        ctx.lineWidth = 0.8
        ctx.stroke()

        if (!reduce) {
          const t = (sec * s.speed + s.offset) % 1
          const [x, y] = point(s, t)
          const r = 1.2 + t * 1.6
          ctx.fillStyle = s.hue
          ctx.shadowColor = s.hue
          ctx.shadowBlur = 12
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill()
          ctx.shadowBlur = 0
        }
      }

      const cx = w / 2, cy = h * 0.74
      const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, 90 + flash * 80)
      core.addColorStop(0, `rgba(255,255,255,${0.55 + flash * 0.4})`)
      core.addColorStop(0.15, `rgba(240,166,202,${0.35 + flash * 0.2})`)
      core.addColorStop(0.5, flash > 0.05 ? `rgba(251,113,133,${0.25 * flash})` : 'rgba(167,139,250,0.08)')
      core.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = core
      ctx.beginPath(); ctx.arc(cx, cy, 170 + flash * 80, 0, Math.PI * 2); ctx.fill()
      ctx.globalCompositeOperation = 'source-over'
      if (visible && !reduce) raf = requestAnimationFrame(draw)
    }

    resize()
    const ro = new ResizeObserver(resize); ro.observe(canvas)
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      cancelAnimationFrame(raf)
      if (visible) raf = requestAnimationFrame(draw)
    })
    io.observe(canvas)
    raf = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect() }
  }, [])

  return <canvas ref={ref} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
}
