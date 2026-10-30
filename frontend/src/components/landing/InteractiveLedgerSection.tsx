import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Database, ShieldCheck, AlertCircle, RefreshCw, Key, Check } from 'lucide-react'
import { useToast } from '../../context/ToastContext'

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
  const { toast } = useToast()
  const [rows, setRows] = useState<LedgerRow[]>(INITIAL_ROWS)
  const [tampered, setTampered] = useState(false)
  const [verified, setVerified] = useState<boolean | null>(null)
  const [verifying, setVerifying] = useState(false)

  const handleVerify = () => {
    setVerifying(true)
    toast('Verifying SHA-256 Hash Chain...', 'info', 'Comparing committed audit records against cryptographic digest')

    setTimeout(() => {
      setVerifying(false)
      const isOk = !tampered
      setVerified(isOk)
      if (isOk) {
        toast('Ledger Chain Verified Safe', 'success', 'All 4 block hashes matched authoritative database state')
      } else {
        toast('Cryptographic Tamper Detected!', 'error', 'Block #3 SHA-256 mismatch: actual state diverged from hash chain')
      }
    }, 500)
  }

  const handleTamper = () => {
    setTampered(true)
    setRows(prev => prev.map(r => r.seq === 3 ? { ...r, after: '15 (TAMPERED)', checksum: '2c624232cdd22177 (BROKEN)', tampered: true } : r))
    setVerified(null)
    toast('Injected Simulated Tamper', 'error', 'Modified database balance of inventory.warehouse without audit trigger')
  }

  const handleRestore = () => {
    setTampered(false)
    setRows(INITIAL_ROWS)
    setVerified(null)
    toast('State Restored', 'info', 'Restored verified PostgreSQL audit snapshot')
  }

  return (
    <div id="ledger-section" className="panel border border-line space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-line">
        <div>
          <div className="kicker">
            <span>Independent Verification Layer</span>
          </div>
          <h3 className="font-display font-bold text-2xl text-ink">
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
            className="btn btn-solid text-xs h-9 px-4 font-bold"
          >
            <ShieldCheck size={14} className="text-[#00f0ff]" />
            <span>{verifying ? 'Verifying Hashes...' : 'Verify Chain Integrity'}</span>
          </button>

          {!tampered ? (
            <button
              onClick={handleTamper}
              className="btn btn-ghost text-xs text-[#ff6b6b] hover:bg-[#ff6b6b]/10"
              title="Simulate silent state edit directly in PostgreSQL"
            >
              Simulate Insider Tamper
            </button>
          ) : (
            <button
              onClick={handleRestore}
              className="btn btn-ghost text-xs text-[#5cc98b]"
            >
              <RefreshCw size={12} />
              <span>Restore Original State</span>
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
            className={`p-4 rounded-xl border flex items-center justify-between gap-4 ${
              verified 
                ? 'bg-[#5cc98b]/10 border-[#5cc98b]/30 text-[#5cc98b]' 
                : 'bg-[#ff6b6b]/10 border-[#ff6b6b]/30 text-[#ff6b6b]'
            }`}
          >
            <div className="flex items-center gap-3">
              {verified ? <ShieldCheck size={20} /> : <AlertCircle size={20} />}
              <div>
                <span className="mono font-bold text-xs uppercase block">
                  {verified ? 'Chain Integrity Authoritatively Verified' : 'Cryptographic Tamper Alert Detected'}
                </span>
                <span className="text-xs text-muted">
                  {verified 
                    ? 'All 4 audit records match the continuous cryptographic hash sequence in PostgreSQL.'
                    : 'Row #3 SHA-256 digest is invalid: actual warehouse balance differs from cryptographic audit trail.'}
                </span>
              </div>
            </div>

            <span className="mono text-xs px-2.5 py-1 rounded bg-black/60 border border-line text-ink">
              {verified ? '0 TAMPERED ROWS' : 'HASH MISMATCH ON SEQ #3'}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Ledger Table */}
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-line bg-surface-2/60 mono text-[10px] text-muted uppercase">
              <th className="py-2.5 px-3.5">#</th>
              <th className="py-2.5 px-3.5">Offset</th>
              <th className="py-2.5 px-3.5">MCP Tool</th>
              <th className="py-2.5 px-3.5">Resource Path</th>
              <th className="py-2.5 px-3.5">Operation</th>
              <th className="py-2.5 px-3.5">Before → After</th>
              <th className="py-2.5 px-3.5">SHA-256 Hash</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line text-xs mono">
            {rows.map((row) => (
              <tr 
                key={row.seq} 
                className={`transition-colors ${
                  row.tampered ? 'bg-[#ff6b6b]/15 text-[#ff6b6b]' : 'hover:bg-surface-2/40 text-muted'
                }`}
              >
                <td className="py-2.5 px-3.5 text-ink font-bold">{row.seq}</td>
                <td className="py-2.5 px-3.5 text-muted">{row.timestamp}</td>
                <td className="py-2.5 px-3.5 text-ink font-semibold">{row.tool}()</td>
                <td className="py-2.5 px-3.5 text-[#00f0ff]">{row.resource}</td>
                <td className="py-2.5 px-3.5">
                  <span className={`chip ${row.op === 'WRITE' ? 'chip-human' : 'chip-allow'} text-[9px] py-0 px-1`}>
                    {row.op}
                  </span>
                </td>
                <td className="py-2.5 px-3.5">
                  <span>{row.before}</span> → <span className={row.tampered ? 'font-bold text-[#ff6b6b]' : 'text-ink font-bold'}>{row.after}</span>
                </td>
                <td className="py-2.5 px-3.5">
                  <span className={`font-mono text-[11px] ${row.tampered ? 'text-[#ff6b6b] font-bold underline' : 'text-muted-2'}`}>
                    {row.checksum}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-xs mono text-muted pt-1">
        <div className="flex items-center gap-2">
          <Key size={13} className="text-[#00f0ff]" />
          <span>Genesis Hash: 0x9f83...5612</span>
        </div>
        <span>Captured via PostgreSQL `ackforge_audit_trigger`</span>
      </div>
    </div>
  )
}
