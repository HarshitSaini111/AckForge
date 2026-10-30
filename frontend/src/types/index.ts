export type OutcomeClass = 'verified_safe' | 'invariant_violation' | 'ambiguous_outcome' | 'error' | 'unknown'
export type RiskLevel = 'green' | 'yellow' | 'red' | 'grey'
export type ContractSource = 'llm' | 'developer' | 'instrumented'
export type ExperimentStatus = 'pending' | 'running' | 'completed' | 'failed'
export type ScenarioType = 'sequential' | 'reverse' | 'concurrent' | 'repeated' | 'partial_failure' | 'multi_step' | 'fault_injection'
export type Transport = 'stdio' | 'http'

export interface Project {
  id: string
  name: string
  description: string
  created_at: string
}

export interface MCPServer {
  id: string
  project_id: string
  name: string
  transport: Transport
  command_or_url: string
  status: 'connected' | 'disconnected' | 'error'
  tools_count: number
}

export interface Tool {
  id: string
  server_id: string
  name: string
  description: string
  input_schema: Record<string, unknown>
  output_schema: Record<string, unknown>
}

export interface ToolContract {
  id: string
  tool_id: string
  tool_name: string
  reads: string[]
  writes: string[]
  preconditions: string[]
  postconditions: string[]
  source: ContractSource
  confidence: number
  review_status: 'pending' | 'approved' | 'rejected'
}

export interface TestScenario {
  id: string
  project_id: string
  name: string
  scenario_type: ScenarioType
  schedule: unknown[]
  seed: number
  fault_schedule: unknown[]
  generator: string
  created_at: string
}

export interface Experiment {
  id: string
  scenario_id: string
  project_id: string
  seed: number
  status: ExperimentStatus
  outcome_class: OutcomeClass
  reproducibility_token: string
  started_at: string | null
  completed_at: string | null
  created_at: string
}

export interface ToolEvent {
  id: string
  experiment_id: string
  seq: number
  tool_name: string
  request_payload: Record<string, unknown>
  response_payload: Record<string, unknown>
  called_at: string
  duration_ms: number
  success: boolean
  error_msg: string | null
}

export interface EffectLedgerEntry {
  id: string
  experiment_id: string
  seq: number
  resource: string
  operation: string
  before_state: Record<string, unknown>
  after_state: Record<string, unknown>
  committed_at: string
  capture_source: 'audit_trigger' | 'instrumentation'
  checksum: string
}

export interface Invariant {
  id: string
  name: string
  expression: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  enabled: boolean
}

export interface InvariantResult {
  id: string
  invariant_id: string
  invariant_name: string
  passed: boolean
  actual_value: string
  expected_expression: string
}

export interface InteractionEdge {
  id: string
  tool_a: Tool
  tool_b: Tool
  relation: 'write_write' | 'read_write' | 'order_dependency' | 'duplicate_effect' | 'unknown'
  risk_level: RiskLevel
  status: 'candidate' | 'confirmed' | 'refuted'
  evidence_experiment_id: string | null
}

export interface MetricCardData {
  label: string
  value: string | number
  subtitle: string
  trend?: string
  color: 'cyan' | 'violet' | 'rose' | 'emerald' | 'amber'
  icon: string
}
