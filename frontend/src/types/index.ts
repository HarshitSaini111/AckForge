export type Outcome = 'invariant_violation' | 'ambiguous' | 'verified_safe' | 'unknown'
export type Pattern = 'sequential' | 'reverse' | 'concurrent' | 'repeated' | 'probe'

export interface Preset { id: string; name: string; description: string }

export interface ToolAnnotations {
  readOnlyHint?: boolean
  destructiveHint?: boolean
  idempotentHint?: boolean
  openWorldHint?: boolean
  title?: string
}

export interface Tool {
  name: string
  description: string
  input_schema: { properties?: Record<string, { type?: string; minimum?: number }>; required?: string[] }
  annotations: ToolAnnotations
}

export interface Contract {
  reads: string[]
  writes: string[]
  read_only: boolean
  idempotent: boolean
  preconditions: string[]
  postconditions: string[]
  source: 'llm' | 'heuristic' | 'developer'
  confidence: number
  review_status: 'pending' | 'approved'
}

export interface GraphEdge {
  tool_a: string
  tool_b: string
  relation: 'write_write' | 'read_write' | 'read_read'
  risk_level: 'red' | 'yellow' | 'green'
  shared_resources: string[]
  status: 'candidate' | 'confirmed' | 'cleared' | 'unknown'
  experiment_ids?: string[]
}

export interface Step { tool: string; args: Record<string, unknown>; group: number; setup: boolean }

export interface Scenario { id: string; name: string; pattern: Pattern; tools: string[]; seed: number; steps: Step[] }

export interface Server {
  id: string
  name: string
  preset: string | null
  transport: 'stdio' | 'http'
  endpoint: string
  sandboxed: boolean
  invariants: string[]
  connected_at: string
  tools: Tool[]
  contracts: Record<string, Contract>
  graph: { nodes: { id: string; read_only: boolean; degree: number }[]; edges: GraphEdge[] }
  scenarios: Scenario[]
  scenario_seed: number
}

export interface ServerSummary {
  id: string; name: string; preset: string | null; transport: string; sandboxed: boolean
  connected_at: string; tools: number; scenarios: number
}

export interface ExperimentSummary {
  id: string; scenario_id: string; scenario_name: string; pattern: Pattern; tools: string[]
  outcome_class: Outcome; duration_ms: number; run_id?: string; created_at?: string
}

export interface Run {
  id: string; server_id: string; status: 'running' | 'completed' | 'cancelled'; total: number
  current: string | null; experiments: ExperimentSummary[]; errors: { scenario_id: string; error: string }[]
  started_at: string; finished_at: string | null
}

export interface ToolEvent {
  step: number; tool: string; args: Record<string, unknown>; group: number; setup: boolean
  start_ms: number; end_ms: number; response: unknown; is_error: boolean; claimed_success: boolean
}

export interface LedgerRow {
  seq: number; tbl: string; op: 'INSERT' | 'UPDATE' | 'DELETE'; row_id: string; at_ms: number
  before: Record<string, unknown> | null; after: Record<string, unknown> | null; checksum: string; step?: number
}

export interface InvariantResult { invariant: string; passed: boolean; offenders: string[] }
export interface ClaimFinding { kind: string; tool: string; step: number; detail: string }

export interface Experiment extends ExperimentSummary {
  server_id: string; seed: number; steps: Step[]; reproducibility_token: string
  events: ToolEvent[]
  state: null | {
    products: { id: string; total: number; available: number; reserved: number }[]
    reservations: { id: string; product_id: string; quantity: number; status: string }[]
    orders: { id: string; reservation_id: string; quantity: number; status: string }[]
    ledger: LedgerRow[]
    ledger_digest: string
  }
  verification: { outcome_class: Outcome; invariant_results: InvariantResult[]; claim_findings: ClaimFinding[]; reason?: string }
}

export interface ReduceResult {
  experiment_id: string; minimal_steps: Step[]; needs_concurrency: boolean
  original_size: number; minimal_size: number; trials: { steps: string[]; fails: boolean }[]
}

export interface ReplayResult {
  experiment_id: string
  original: { outcome_class: Outcome; ledger_digest: string | null }
  replay: { outcome_class: Outcome; ledger_digest: string | null }
  outcome_reproduced: boolean; ledger_identical: boolean
}

export interface Finding {
  id: string; pattern: Pattern; tools: string[]; scenario: string; severity: 'critical' | 'high' | 'medium'
  outcome_class: Outcome; broken_invariants: string[]; claim_findings: string[]; experiment_ids: string[]
  recommendation: { title: string; detail: string }
}

export interface Report {
  server_id: string; server_name: string; total_experiments: number; outcomes: Partial<Record<Outcome, number>>
  findings: Finding[]
  order_dependent: { tools: string[]; experiment_ids: string[]; detail: string }[]
  annotation_checks: { tool: string; hint: string; claimed: boolean; status: 'verified' | 'refuted' | 'untested' | 'unknown'; experiment_ids: string[] }[]
  edges: GraphEdge[]
}
