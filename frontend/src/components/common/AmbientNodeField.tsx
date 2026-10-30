import { useEffect, useRef } from 'react'

/**
 * Ambient Node Field (Reference: Abhed)
 * A quiet, structured field of nodes behind every page. Signals travel along its edges.
 * Fixed deterministic seed ensures identical spatial structure across reloads.
 */
export default function AmbientNodeField({ beat = 0 }: { beat?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const fire = useRef<(n: number) => void>(() => undefined)

  useEffect(() => {
    const cv = ref.current
    const ctx = cv?.getContext('2d')
    if (!cv || !ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    type Node = { x: number; y: number; ox: number; oy: number; ph: number; nb: number[] }
    type Sig = { path: number[]; t: number; speed: number; hot: boolean }

    let nodes: Node[] = []
    let sigs: Sig[] = []
    let W = 0
    let H = 0
    let animId: number

    const layout = () => {
      W = window.innerWidth
      H = window.innerHeight
      cv.width = Math.round(W * dpr)
      cv.height = Math.round(H * dpr)
      cv.style.width = `${W}px`
      cv.style.height = `${H}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const cols = Math.max(4, Math.round(W / 240))
      const rows = Math.max(3, Math.round(H / 220))

      // Fixed seed keeps the structure deterministic
      let s = 42
      const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646

      nodes = []
      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          if (rnd() < 0.16) continue
          const x = (c / cols) * W + (rnd() - 0.5) * (W / cols) * 0.7
          const y = (r / rows) * H + (rnd() - 0.5) * (H / rows) * 0.7
          nodes.push({ x, y, ox: x, oy: y, ph: rnd() * Math.PI * 2, nb: [] })
        }
      }

      const reach = Math.max(W / cols, H / rows) * 1.35
      nodes.forEach((a, i) => {
        a.nb = nodes
          .map((b, j) => ({ j, d: Math.hypot(a.ox - b.ox, a.oy - b.oy) }))
          .filter((o) => o.j !== i && o.d < reach)
          .sort((p, q) => p.d - q.d)
          .slice(0, 3)
          .map((o) => o.j)
      })
      sigs = []
    }

    const spawn = (hot: boolean) => {
      if (!nodes.length) return
      let at = Math.floor(Math.random() * nodes.length)
      const path = [at]
      for (let k = 0; k < 3 + Math.floor(Math.random() * 3); k++) {
        const nb = nodes[at].nb.filter((j) => !path.includes(j))
        if (!nb.length) break
        at = nb[Math.floor(Math.random() * nb.length)]
        path.push(at)
      }
      if (path.length > 1) sigs.push({ path, t: 0, speed: hot ? 0.03 : 0.012, hot })
      if (sigs.length > 16) sigs.shift()
    }

    fire.current = (n: number) => {
      for (let i = 0; i < Math.min(n, 4); i++) spawn(true)
    }

    layout()
    window.addEventListener('resize', layout)

    let lastTime = 0
    const loop = (t: number) => {
      animId = requestAnimationFrame(loop)
      if (t - lastTime < 32) return // cap at ~30-40fps for battery & GPU efficiency
      lastTime = t

      ctx.clearRect(0, 0, W, H)

      // Idle signal spawn
      if (Math.random() < 0.04) spawn(false)

      // Draw edges
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)'
      ctx.lineWidth = 1
      ctx.beginPath()
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i]
        for (const j of a.nb) {
          if (j > i) {
            const b = nodes[j]
            ctx.moveTo(a.x, a.y)
            ctx.lineTo(b.x, b.y)
          }
        }
      }
      ctx.stroke()

      // Draw and advance traveling signals
      for (let sIdx = sigs.length - 1; sIdx >= 0; sIdx--) {
        const sig = sigs[sIdx]
        sig.t += sig.speed

        const totalHops = sig.path.length - 1
        const pos = sig.t * totalHops
        const hop = Math.floor(pos)
        const frac = pos - hop

        if (hop >= totalHops) {
          sigs.splice(sIdx, 1)
          continue
        }

        const n1 = nodes[sig.path[hop]]
        const n2 = nodes[sig.path[hop + 1]]
        if (!n1 || !n2) continue

        const sx = n1.x + (n2.x - n1.x) * frac
        const sy = n1.y + (n2.y - n1.y) * frac

        ctx.fillStyle = sig.hot ? '#00f0ff' : 'rgba(255, 255, 255, 0.65)'
        ctx.beginPath()
        ctx.arc(sx, sy, sig.hot ? 2.5 : 1.5, 0, Math.PI * 2)
        ctx.fill()
      }

      // Draw subtle nodes
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i]
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)'
        ctx.fillRect(n.x - 1, n.y - 1, 2, 2)
      }
    }

    animId = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', layout)
    }
  }, [])

  useEffect(() => {
    if (beat > 0) fire.current(2)
  }, [beat])

  return (
    <canvas
      ref={ref}
      className="fixed inset-0 pointer-events-none z-0"
    />
  )
}
