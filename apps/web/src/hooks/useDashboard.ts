'use client'

import { useState, useEffect, useCallback } from 'react'
import { statsApi, DashboardStats } from '@/lib/api'
import { useTenantId } from '@/stores'

interface UseDashboardReturn {
  stats: DashboardStats | null
  isLoading: boolean
  error: string | null
  refresh: () => Promise<void>
}

export function useDashboard(): UseDashboardReturn {
  const tenantId = useTenantId()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!tenantId) return

    setIsLoading(true)
    setError(null)
    try {
      const data = await statsApi.getDashboard(tenantId)
      setStats(data)
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard stats')
    } finally {
      setIsLoading(false)
    }
  }, [tenantId])

  useEffect(() => {
    refresh()
  }, [refresh])

  return {
    stats,
    isLoading,
    error,
    refresh,
  }
}
