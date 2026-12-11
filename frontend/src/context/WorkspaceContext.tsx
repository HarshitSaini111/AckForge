import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import type { Run, Server } from '../types'

interface Workspace {
  serverId: string | null
  server: Server | undefined
  serverLoading: boolean
  selectServer: (id: string | null) => void
  run: Run | undefined
  startRun: (scenarioIds?: string[]) => Promise<void>
}

const Ctx = createContext<Workspace | null>(null)
const KEY = 'ackforge.server'

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const [serverId, setServerId] = useState<string | null>(() => localStorage.getItem(KEY))
  const [runId, setRunId] = useState<string | null>(null)

  const selectServer = useCallback((id: string | null) => {
    setServerId(id)
    setRunId(null)
    if (id) localStorage.setItem(KEY, id)
    else localStorage.removeItem(KEY)
  }, [])

  const serverQ = useQuery({
    queryKey: ['server', serverId],
    queryFn: () => api.server(serverId!),
    enabled: !!serverId,
    retry: false,
  })
  // the backend keeps servers in memory; after a restart the remembered id is gone
  useEffect(() => { if (serverQ.isError) selectServer(null) }, [serverQ.isError, selectServer])

  const runQ = useQuery({
    queryKey: ['run', runId],
    queryFn: () => api.run(runId!),
    enabled: !!runId,
    refetchInterval: q => (q.state.data?.status === 'running' ? 400 : false),
  })

  useEffect(() => {
    if (runQ.data && runQ.data.status !== 'running' && serverId) {
      qc.invalidateQueries({ queryKey: ['report', serverId] })
      qc.invalidateQueries({ queryKey: ['experiments', serverId] })
    }
  }, [runQ.data?.status, runQ.data?.experiments.length, serverId, qc])

  const startRun = useCallback(async (scenarioIds?: string[]) => {
    if (!serverId) return
    const run = await api.startRun(serverId, scenarioIds)
    qc.setQueryData(['run', run.id], run)
    setRunId(run.id)
  }, [serverId, qc])

  return (
    <Ctx.Provider value={{ serverId, server: serverQ.data, serverLoading: serverQ.isLoading, selectServer, run: runQ.data, startRun }}>
      {children}
    </Ctx.Provider>
  )
}

export function useWorkspace(): Workspace {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider')
  return ctx
}
