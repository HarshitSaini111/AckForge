import axios from 'axios'
import type {
  Contract, Experiment, ExperimentSummary, Pattern, Preset, ReduceResult, ReplayResult, Report, Run, Scenario,
  Server, ServerSummary,
} from '../types'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

export const http = axios.create({ baseURL: API_BASE, headers: { 'Content-Type': 'application/json' } })

/** Turns an axios error into the backend's `detail` message when there is one. */
export function errorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    if (!err.response) return 'Backend not reachable. Start it with `make backend`.'
    const detail = (err.response.data as { detail?: unknown })?.detail
    return typeof detail === 'string' ? detail : `Request failed (${err.response.status})`
  }
  return String(err)
}

const get = <T,>(url: string) => http.get<T>(url).then(r => r.data)
const post = <T,>(url: string, body: unknown = {}) => http.post<T>(url, body).then(r => r.data)

export const api = {
  status: () => get<{ llm_enabled: boolean; servers: number; experiments: number }>('/status'),
  presets: () => get<Preset[]>('/presets'),
  servers: () => get<ServerSummary[]>('/servers'),
  server: (id: string) => get<Server>(`/servers/${id}`),
  connect: (body: { preset?: string; name?: string; transport?: string; command_or_url?: string }) => post<Server>('/servers', body),
  reviewContract: (id: string, tool: string, c: Pick<Contract, 'reads' | 'writes' | 'read_only' | 'idempotent'>) =>
    http.put<Server>(`/servers/${id}/contracts/${tool}`, c).then(r => r.data),
  generate: (id: string, seed: number, patterns: Pattern[]) => post<Scenario[]>(`/servers/${id}/scenarios`, { seed, patterns }),
  startRun: (id: string, scenarioIds?: string[]) => post<Run>(`/servers/${id}/runs`, { scenario_ids: scenarioIds }),
  run: (runId: string) => get<Run>(`/runs/${runId}`),
  experiments: (id: string) => get<ExperimentSummary[]>(`/servers/${id}/experiments`),
  experiment: (eid: string) => get<Experiment>(`/experiments/${eid}`),
  replay: (eid: string) => post<ReplayResult>(`/experiments/${eid}/replay`),
  reduce: (eid: string) => post<ReduceResult>(`/experiments/${eid}/reduce`),
  report: (id: string) => get<Report>(`/servers/${id}/report`),
}
