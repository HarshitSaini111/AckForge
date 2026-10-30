/// <reference types="vite/client" />
import axios from 'axios'
import type { 
  Project, MCPServer, Tool, ToolContract, TestScenario, 
  Experiment, ToolEvent, InteractionEdge 
} from '../types'

const API_BASE = (import.meta as any).env?.VITE_API_URL || 'http://localhost:8000/api'

export const apiClient = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
})

export const projectsApi = {
  list: async (): Promise<Project[]> => {
    try {
      const res = await apiClient.get('/projects')
      return res.data
    } catch {
      return [
        { id: 'proj-1', name: 'Inventory Production System', description: 'Real-time retail inventory microservices', created_at: '2026-10-31T00:00:00Z' }
      ]
    }
  },
  create: async (data: { name: string; description: string }): Promise<Project> => {
    const res = await apiClient.post('/projects', data)
    return res.data
  }
}

export const mcpApi = {
  connect: async (data: { project_id: string; name: string; transport: string; command_or_url: string }): Promise<MCPServer> => {
    const res = await apiClient.post('/mcp/connect', data)
    return res.data
  },
  getTools: async (serverId: string): Promise<Tool[]> => {
    try {
      const res = await apiClient.get('/mcp/tools', { params: { server_id: serverId } })
      return res.data
    } catch {
      return []
    }
  }
}

export const contractsApi = {
  analyze: async (serverId: string): Promise<ToolContract[]> => {
    const res = await apiClient.post('/contracts/analyze', { server_id: serverId })
    return res.data
  },
  review: async (id: string, updates: Partial<ToolContract>): Promise<ToolContract> => {
    const res = await apiClient.put(`/contracts/${id}/review`, updates)
    return res.data
  }
}

export const scenariosApi = {
  generate: async (projectId: string, scenarioTypes: string[]): Promise<TestScenario[]> => {
    const res = await apiClient.post('/scenarios/generate', { project_id: projectId, scenario_types: scenarioTypes })
    return res.data
  },
  list: async (projectId: string): Promise<TestScenario[]> => {
    const res = await apiClient.get('/scenarios', { params: { project_id: projectId } })
    return res.data
  }
}

export const experimentsApi = {
  run: async (scenarioId: string, seed?: number): Promise<Experiment> => {
    const res = await apiClient.post('/experiments/run', { scenario_id: scenarioId, seed })
    return res.data
  },
  get: async (id: string): Promise<Experiment> => {
    const res = await apiClient.get(`/experiments/${id}`)
    return res.data
  },
  getTimeline: async (id: string): Promise<ToolEvent[]> => {
    const res = await apiClient.get(`/experiments/${id}/timeline`)
    return res.data
  }
}

export const graphApi = {
  get: async (projectId: string): Promise<{ nodes: Tool[]; edges: InteractionEdge[] }> => {
    const res = await apiClient.get(`/interaction-graph/${projectId}`)
    return res.data
  }
}

export const reportsApi = {
  get: async (experimentId: string): Promise<any> => {
    const res = await apiClient.get(`/reports/${experimentId}`)
    return res.data
  }
}
