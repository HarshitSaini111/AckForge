import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Database, ShieldCheck, AlertCircle, RefreshCw, Key, Check } from 'lucide-react'

interface LedgerRow {
  seq: number
  timestamp: string
  tool: string
  resource: string
  op: 'READ' | 'WRITE'
  before: string
  after: string
  checksum: string
  tampered?: boolean
}

const INITIAL_ROWS: LedgerRow[] = [
  { seq: 1, timestamp: '00:10:00.012', tool: 'check_inventory', resource: 'inventory.stock', op: 'READ', before: '10', after: '10', checksum: 'e3b0c44298fc1c14' },
  { seq: 2, timestamp: '00:10:00.024', tool: 'reserve_stock', resource: 'inventory.reservations', op: 'WRITE', before: '0', after: '7', checksum: '8f434346648f6b96' },
  { seq: 3, timestamp: '00:10:00.038', tool: 'transfer_stock', resource: 'inventory.warehouse', op: 'WRITE', before: '0', after: '5', checksum: '2c624232cdd22177' },
  { seq: 4, timestamp: '00:10:00.045', tool: 'fulfil_order', resource: 'order.status', op: 'WRITE', before: 'pending', after: 'fulfilled', checksum: '19582f2a714a938a' },
]

export default function InteractiveLedgerSection() {
  const [rows, setRows] = useState<LedgerRow[]>(INITIAL_ROWS)
  const [tampered, setTampered] = useState(false)
  const [verified, setVerified] = useState<boolean | null>(null)
  const [verifying, setVerifying] = useState(false)

  const handleVerify = () => {
    setVerifying(true)
    setTimeout(() => {
      setVerifying(false)
      setVerified(!tampered)
    }, 400)
  }

  const handleTamper = () => {
    setTampered(true)
    setRows(prev => prev.map(r => r.seq === 3 ? { ...r, after: '15 (TAMPERED)', checksum: '2c624232cdd22177 (INVALID)', tampered: true } : r))
    setVerified(null)
  }

  const handleRestore = () => {
    setTampered(false)
    setRows(INITIAL_ROWS)
    setVerified(null)
  }

  return (
    <div id="ledger-section" className="panel border border-white/10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/5">
        <div>
          <div className="kicker">
            <span>Independent Verification Layer</span>
          </div>
          <h3 className="font-display font-bold text-2xl text-text-primary">
            The Cryptographic <em>Effect Ledger</em>
          </h3>
          <p className="page-sub text-xs sm:text-sm">
            Captured via database-level audit triggers — never from tool responses or LLM narration.
            Every mutation is SHA-256 checksum-chained over previous entries.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleVerify}
            disabled={verifying}
            className="btn btn-solid"
          >
            <ShieldCheck size={14} className="text-cyan-primary" />
            {verifying ? 'Verifying Hashes...' : 'Verify Chain Integrity'}
          </button>

          {!tampered ? (
            <button
              onClick={handleTamper}
              className="btn btn-ghost text-xs text-rose-signal hover:bg-rose-signal/10"
              title="Simulate silent state edit directly in PostgreSQL"
            >
              Simulate Insider Tamper
            </button>
          ) : (
            <button
              onClick={handleRestore}
              className="btn btn-ghost text-xs text-emerald-signal"
            >
              <RefreshCw size={12} />
              Restore Original State
            </button>
          )}
        </div>
      </div>

      {/* Verification Status Banner */}
      <AnimatePresence>
        {verified !== null && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className={`p-4 rounded-xl border ${
              verified
                ? 'bg-emerald-signal/10 border-emerald-signal/30 text-emerald-signal'
                : 'bg-rose-signal/10 border-rose-signal/40 text-rose-signal'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-bold">
              {verified ? (
                <>
                  <Check size={16} />
                  <span>All 4 Chained Records Verified. Cryptographic integrity intact — zero silent mutations.</span>
                </>
              ) : (
                <>
                  <AlertCircle size={16} />
                  <span>Cryptographic Chain Broken at Record #3! Checksum mismatch detected — database was tampered with behind the tool's back.</span>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>Seq</th>
              <th>Timestamp</th>
              <th>Tool Called</th>
              <th>Target Resource</th>
              <th>Op</th>
              <th>Before → After State</th>
              <th>SHA-256 Checksum</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.seq}
                className={row.tampered ? 'bg-rose-signal/10' : ''}
              >
                <td className="mono font-bold text-cyan-primary">#{row.seq}</td>
                <td className="mono text-text-muted">{row.timestamp}</td>
                <td className="font-mono text-text-primary">{row.tool}()</td>
                <td className="mono text-violet-primary">{row.resource}</td>
                <td>
                  <span className={`chip ${row.op === 'WRITE' ? 'chip-human' : 'chip-cyan'}`}>
                    {row.op}
                  </span>
                </td>
                <td className="mono">
                  <span className="text-text-muted">{row.before}</span>
                  <span className="mx-1 text-white/30">→</span>
                  <span className={row.tampered ? 'text-rose-signal font-bold' : 'text-text-primary'}>
                    {row.after}
                  </span>
                </td>
                <td className="mono text-xs">
                  <span className={`px-2 py-0.5 rounded border ${
                    row.tampered
                      ? 'border-rose-signal text-rose-signal bg-rose-signal/10'
                      : 'border-white/10 bg-white/5 text-text-muted'
                  }`}>
                    {row.checksum}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-xs text-text-muted font-mono pt-2">
        <span>Source: PostgreSQL Audit Triggers</span>
        <span>Chained Formula: sha256(seq : resource : op : prev_hash)</span>
      </div>
    </div>
  )
}
