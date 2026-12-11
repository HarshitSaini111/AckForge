import { useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight, ArrowUpRight, Check, Copy, Database, Eye, FileSearch, FlaskConical, GitBranch, Github, Minimize2,
  Plug, RotateCcw, ShieldCheck, Sparkles, Wrench,
} from 'lucide-react'
import SmoothScroll from '../components/common/SmoothScroll'
import { Logo } from '../components/common/Logo'
import HeroFibers from '../components/landing/HeroFibers'
import RaceDemo from '../components/landing/RaceDemo'

const REPO = 'https://github.com/HarshitSaini111/AckForge'
const ease = [0.16, 1, 0.3, 1] as const

function Reveal({ children, delay = 0, className, style }: { children: ReactNode; delay?: number; className?: string; style?: CSSProperties }) {
  return (
    <motion.div className={className} style={style} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-80px' }} transition={{ duration: 0.8, delay, ease }}>
      {children}
    </motion.div>
  )
}

function SectionHead({ kicker, title, sub }: { kicker: string; title: ReactNode; sub?: ReactNode }) {
  return (
    <Reveal className="flex flex-col items-center text-center" style={{ marginBottom: 48 }}>
      <span className="eyebrow" style={{ marginBottom: 18 }}>{kicker}</span>
      <h2 className="display-xl" style={{ maxWidth: 880 }}>{title}</h2>
      {sub && <p className="page-sub" style={{ textAlign: 'center', maxWidth: 620, marginTop: 16, fontSize: 16 }}>{sub}</p>}
    </Reveal>
  )
}

const STEPS = [
  { icon: Plug, title: 'Discover', text: 'A real MCP client lists every tool, its schema and the hints it claims.' },
  { icon: Wrench, title: 'Infer contracts', text: 'Which shared resources each tool reads and writes, by LLM or heuristic. You can correct them.' },
  { icon: GitBranch, title: 'Map interactions', text: 'Tools that write the same resource become race candidates on a graph.' },
  { icon: FlaskConical, title: 'Generate schedules', text: 'A → B, B → A, A ∥ B and retries, from a seed. Same seed, same tests.' },
  { icon: Database, title: 'Run in a fresh sandbox', text: 'New server process and database per scenario. Triggers record every committed row.' },
  { icon: FileSearch, title: 'Verify and report', text: 'Invariants on committed state decide. Failures shrink to a minimal counterexample.' },
]

const PRINCIPLES = [
  { icon: Database, title: 'Committed state decides', text: 'A tool that answers success but commits nothing is flagged, not trusted.' },
  { icon: Eye, title: 'UNKNOWN over false-safe', text: 'No access to a server’s state means UNKNOWN, never a green tick.' },
  { icon: Sparkles, title: 'Hints are claims', text: 'readOnlyHint and idempotentHint get tested. One lies in the canary; AckForge catches it.' },
  { icon: ShieldCheck, title: 'Evidence, not proof', text: 'Every finding links to the experiments behind it, with replayable seeds.' },
]

const STACK = ['Model Context Protocol', 'FastAPI', 'NetworkX', 'SQLite triggers', 'asyncio', 'React 18', 'TypeScript', 'React Flow', 'TanStack Query', 'Framer Motion']

function Terminal() {
  const [copied, setCopied] = useState(false)
  const cmd = 'make setup && make canary'
  const lines: [string, string][] = [
    ['$', 'make canary'],
    ['', '⚡ Inventory (seeded bugs): 6 tools, 12 edges, 24 scenarios (seed 42)'],
    ['✗', 'S09 concurrent  reserve_stock ∥ transfer_stock      invariant_violation'],
    ['✗', 'S20 repeated    fulfil_order → fulfil_order (retry) invariant_violation'],
    ['', '  → 10 failing scenarios (expected)'],
    ['', '⚡ Inventory (reference): 6 tools, 12 edges, 24 scenarios (seed 42)'],
    ['✓', 'S09 concurrent  reserve_stock ∥ transfer_stock      verified_safe'],
    ['', '  → 0 failing scenarios (expected)'],
  ]
  return (
    <div className="browser-frame h-full">
      <div className="browser-bar justify-between">
        <span className="flex gap-1.5"><i /><i /><i /></span>
        <button className="btn btn-ghost btn-sm" style={{ height: 26 }} onClick={() => {
          navigator.clipboard?.writeText(cmd); setCopied(true); setTimeout(() => setCopied(false), 1600)
        }}>{copied ? <><Check size={12} /> Copied</> : <><Copy size={12} /> {cmd}</>}</button>
      </div>
      <pre className="mono" style={{ padding: '20px 22px', fontSize: 12.5, lineHeight: 1.9, overflowX: 'auto', background: 'var(--bg-2)', height: '100%' }}>
        {lines.map(([m, t], i) => (
          <motion.div key={i} initial={{ opacity: 0, x: -6 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}
                      transition={{ delay: 0.15 + i * 0.12, duration: 0.4 }}>
            <span style={{ color: m === '✗' ? 'var(--danger)' : m === '✓' ? 'var(--success)' : 'var(--accent)', display: 'inline-block', width: 20 }}>{m}</span>
            <span style={{ color: m === '$' ? 'var(--ink)' : 'var(--ink-2)' }}>{t}</span>
          </motion.div>
        ))}
      </pre>
    </div>
  )
}

export default function LandingPage() {
  return (
    <SmoothScroll>
      <div style={{ position: 'relative', overflowX: 'hidden' }}>
        <nav className="land-nav" aria-label="Main">
          <Link to="/" aria-label="AckForge home"><Logo /></Link>
          <div className="hidden md:flex items-center gap-1">
            <a href="#problem" className="navlink">Problem</a>
            <a href="#how" className="navlink">How it works</a>
            <a href="#results" className="navlink">Results</a>
            <a href={REPO} className="navlink" target="_blank" rel="noreferrer">GitHub</a>
          </div>
          <Link to="/dashboard" className="btn btn-primary btn-sm" style={{ height: 38 }}>Open console <ArrowRight size={14} /></Link>
        </nav>

        {/* Hero */}
        <header className="relative" style={{ minHeight: '100vh', paddingTop: 150, paddingBottom: 80 }}>
          <div className="grid-bg" />
          <div className="hero-glow" />
          <div style={{ position: 'absolute', inset: 0, opacity: 0.9 }}><HeroFibers /></div>
          <div className="page-container relative flex flex-col items-center text-center" style={{ zIndex: 2 }}>
            <motion.span className="eyebrow" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease }}>
              <span className="live-dot" /> Interaction testing for MCP tools
            </motion.span>
            <motion.h1 className="display-2xl" style={{ marginTop: 26, maxWidth: 1050, textTransform: 'uppercase' }}
                       initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.1, ease }}>
              Find the bugs your tools <span className="gradient-text glow-text">only make together</span>
            </motion.h1>
            <motion.p style={{ color: 'var(--ink-2)', fontSize: 'clamp(15px, 1.6vw, 18px)', maxWidth: 640, marginTop: 26 }}
                      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.25, ease }}>
              Every tool passes its own tests. AckForge runs them in every order and at the same instant on a fresh sandbox,
              then checks what was really committed, not what the tools said.
            </motion.p>
            <motion.div className="flex flex-wrap justify-center gap-3" style={{ marginTop: 36 }}
                        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.38, ease }}>
              <Link to="/connect" className="btn btn-primary btn-lg">Run it on a buggy server <ArrowRight size={16} /></Link>
              <a href={REPO} target="_blank" rel="noreferrer" className="btn btn-outline btn-lg"><Github size={16} /> View on GitHub</a>
            </motion.div>

            <motion.div className="grid grid-cols-2 md:grid-cols-4 gap-3 w-full" style={{ marginTop: 'min(22vh, 200px)', maxWidth: 940 }}
                        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.55, ease }}>
              {[
                ['24', 'scenarios from one seed'],
                ['10', 'interaction bugs caught', 'var(--danger)'],
                ['24/24', 'verified safe after the fix', 'var(--success)'],
                ['~6 s', 'for the whole suite'],
              ].map(([v, l, c]) => (
                <div key={l} className="card" style={{ background: 'rgba(16,18,25,.6)', backdropFilter: 'blur(10px)', textAlign: 'left' }}>
                  <div className="kpi-value" style={{ color: c }}>{v}</div>
                  <div className="kpi-note" style={{ marginTop: 4 }}>{l}</div>
                </div>
              ))}
            </motion.div>
          </div>
        </header>

        {/* Stack marquee */}
        <div style={{ borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)', padding: '22px 0', overflow: 'hidden',
                      maskImage: 'linear-gradient(90deg, transparent, #000 15%, #000 85%, transparent)' }}>
          <div className="marquee">
            {[...STACK, ...STACK].map((s, i) => (
              <span key={i} className="mono" style={{ color: 'var(--muted)', fontSize: 13, whiteSpace: 'nowrap' }}>✦ {s}</span>
            ))}
          </div>
        </div>

        {/* Problem */}
        <section id="problem" className="page-container" style={{ paddingTop: 130, paddingBottom: 40 }}>
          <SectionHead kicker="The problem"
            title={<>Every tool passes. <span className="gradient-text">Together, they don’t.</span></>}
            sub="An agent calls reserve_stock and transfer_stock at the same moment. Each one is correct alone. This is the real run AckForge recorded, next to the server with the fix." />
          <Reveal><RaceDemo /></Reveal>
        </section>

        {/* How */}
        <section id="how" className="page-container" style={{ paddingTop: 130 }}>
          <SectionHead kicker="How it works" title={<>From an MCP URL to <span className="gradient-text">proof</span> in six steps</>}
            sub="Nothing is hand-written per server: contracts, scenarios and arguments are all derived, and the seed makes every run repeatable." />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {STEPS.map((s, i) => (
              <Reveal key={s.title} delay={i * 0.06}>
                <article className="card hover-lift h-full" style={{ padding: 26 }}>
                  <div className="flex items-center justify-between" style={{ marginBottom: 26 }}>
                    <span style={{ width: 42, height: 42, borderRadius: 12, display: 'grid', placeItems: 'center',
                                   background: 'var(--accent-soft)', border: '1px solid var(--accent-border)' }}>
                      <s.icon size={18} color="var(--accent)" />
                    </span>
                    <span className="mono" style={{ color: 'var(--muted-2)', fontSize: 13 }}>0{i + 1}</span>
                  </div>
                  <h3 className="display-md" style={{ marginBottom: 8 }}>{s.title}</h3>
                  <p style={{ color: 'var(--muted)' }}>{s.text}</p>
                </article>
              </Reveal>
            ))}
          </div>
          <Reveal className="grid gap-4 md:grid-cols-2" style={{ marginTop: 16 }}>
            <div className="card flex gap-4 items-start">
              <RotateCcw size={18} color="var(--peach)" style={{ flexShrink: 0, marginTop: 3 }} />
              <div><div className="page-title">Replay</div><p style={{ color: 'var(--muted)', marginTop: 4 }}>
                Re-run any experiment on a fresh sandbox and compare its outcome and the ledger’s hash chain.</p></div>
            </div>
            <div className="card flex gap-4 items-start">
              <Minimize2 size={18} color="var(--peach)" style={{ flexShrink: 0, marginTop: 3 }} />
              <div><div className="page-title">Reduce</div><p style={{ color: 'var(--muted)', marginTop: 4 }}>
                Drop steps while it still fails, then serialize it. Passes serialized? Then it is a race, not a logic bug.</p></div>
            </div>
          </Reveal>
        </section>

        {/* Results */}
        <section id="results" className="page-container" style={{ paddingTop: 130 }}>
          <SectionHead kicker="Results" title={<>Same 24 scenarios. <span className="gradient-text">Two servers.</span></>}
            sub="The canary run from the repository: seeded bugs on one side, transactions and status checks on the other." />
          <div className="grid gap-4 lg:grid-cols-[1fr_1.15fr] items-stretch">
            <Reveal className="flex flex-col gap-4">
              {[
                { name: 'Seeded-bugs server', fail: 10, tone: 'var(--danger)', note: '5 lost updates, double fulfil and cancel on retry, cancel → fulfil consuming one reservation twice' },
                { name: 'Reference server', fail: 0, tone: 'var(--success)', note: 'All 6 invariants held in all 24 scenarios, and every annotation claim checked out' },
              ].map(s => (
                <div key={s.name} className="card" style={{ padding: 26 }}>
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="page-title">{s.name}</span>
                    <span className="kpi-value" style={{ color: s.tone, fontSize: 40 }}>{24 - s.fail}<span style={{ color: 'var(--muted-2)', fontSize: 20 }}>/24 safe</span></span>
                  </div>
                  <div style={{ height: 10, borderRadius: 99, background: 'rgba(255,255,255,.05)', overflow: 'hidden', margin: '18px 0 14px', display: 'flex' }}>
                    <motion.div initial={{ width: 0 }} whileInView={{ width: `${((24 - s.fail) / 24) * 100}%` }} viewport={{ once: true }}
                                transition={{ duration: 1.2, ease }} style={{ background: 'var(--success)', opacity: 0.85 }} />
                    <motion.div initial={{ width: 0 }} whileInView={{ width: `${(s.fail / 24) * 100}%` }} viewport={{ once: true }}
                                transition={{ duration: 1.2, delay: 0.2, ease }} style={{ background: 'var(--danger)' }} />
                  </div>
                  <p style={{ color: 'var(--muted)', fontSize: 13.5 }}>{s.note}</p>
                </div>
              ))}
            </Reveal>
            <Reveal delay={0.1}><Terminal /></Reveal>
          </div>
        </section>

        {/* Principles */}
        <section className="page-container" style={{ paddingTop: 130 }}>
          <SectionHead kicker="Principles" title="Built to be believed" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PRINCIPLES.map((p, i) => (
              <Reveal key={p.title} delay={i * 0.06}>
                <div className="card h-full" style={{ padding: 24 }}>
                  <p.icon size={18} color="var(--accent)" />
                  <div className="page-title" style={{ margin: '18px 0 6px' }}>{p.title}</div>
                  <p style={{ color: 'var(--muted)', fontSize: 13.5 }}>{p.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="page-container" style={{ paddingTop: 130, paddingBottom: 60 }}>
          <Reveal>
            <div className="card glow-card relative text-center" style={{ padding: 'clamp(40px, 7vw, 88px) 24px', overflow: 'hidden' }}>
              <div className="hero-glow" />
              <div className="grid-bg" />
              <div className="relative flex flex-col items-center">
                <h2 className="display-xl" style={{ maxWidth: 760 }}>Point it at your MCP server. <span className="gradient-text">See what breaks.</span></h2>
                <p className="page-sub" style={{ textAlign: 'center', marginTop: 16, fontSize: 16 }}>
                  Streamable HTTP or stdio. Discovery, contracts, graph and experiments work on any server.
                </p>
                <div className="flex flex-wrap justify-center gap-3" style={{ marginTop: 32 }}>
                  <Link to="/connect" className="btn btn-primary btn-lg">Open the console <ArrowRight size={16} /></Link>
                  <a href={`${REPO}#quickstart`} target="_blank" rel="noreferrer" className="btn btn-outline btn-lg">Quickstart <ArrowUpRight size={16} /></a>
                </div>
              </div>
            </div>
          </Reveal>
          <footer className="flex flex-wrap items-center justify-between gap-4" style={{ marginTop: 56, paddingTop: 24, borderTop: '1px solid var(--line)', color: 'var(--muted)', fontSize: 13 }}>
            <Logo />
            <span>Built by <a href="https://github.com/HarshitSaini111" target="_blank" rel="noreferrer" style={{ color: 'var(--ink)' }}>Harshit Saini</a></span>
          </footer>
        </section>
      </div>
    </SmoothScroll>
  )
}
