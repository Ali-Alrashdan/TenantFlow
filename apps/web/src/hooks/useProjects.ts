'use client'

import { useState, useEffect, useCallback } from 'react'
import type { ProjectDTO, ProjectCreateRequest, ProjectUpdateRequest } from '@shared/types'
import { projectApi } from '@/lib/api'
import { useTenantId } from '@/stores'

interface UseProjectsReturn {
  projects: ProjectDTO[]
  isLoading: boolean
  error: string | null
  refresh: () => Promise<void>
  createProject: (data: ProjectCreateRequest) => Promise<ProjectDTO | null>
  updateProject: (projectId: string, data: ProjectUpdateRequest) => Promise<ProjectDTO | null>
  deleteProject: (projectId: string) => Promise<boolean>
}

export function useProjects(): UseProjectsReturn {
  const tenantId = useTenantId()
  const [projects, setProjects] = useState<ProjectDTO[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!tenantId) return

    setIsLoading(true)
    setError(null)
    try {
      const response = await projectApi.list(tenantId)
      setProjects(response.data)
    } catch (err: any) {
      setError(err.message || 'Failed to load projects')
    } finally {
      setIsLoading(false)
    }
  }, [tenantId])

  useEffect(() => {
    refresh()
  }, [refresh])

  const createProject = useCallback(
    async (data: ProjectCreateRequest): Promise<ProjectDTO | null> => {
      if (!tenantId) return null

      try {
        const project = await projectApi.create(tenantId, data)
        setProjects((prev) => [...prev, project])
        return project
      } catch (err: any) {
        setError(err.message || 'Failed to create project')
        return null
      }
    },
    [tenantId]
  )

  const updateProject = useCallback(
    async (projectId: string, data: ProjectUpdateRequest): Promise<ProjectDTO | null> => {
      if (!tenantId) return null

      try {
        const project = await projectApi.update(tenantId, projectId, data)
        setProjects((prev) =>
          prev.map((p) => (p.id === projectId ? project : p))
        )
        return project
      } catch (err: any) {
        setError(err.message || 'Failed to update project')
        return null
      }
    },
    [tenantId]
  )

  const deleteProject = useCallback(
    async (projectId: string): Promise<boolean> => {
      if (!tenantId) return false

      try {
        await projectApi.delete(tenantId, projectId)
        setProjects((prev) => prev.filter((p) => p.id !== projectId))
        return true
      } catch (err: any) {
        setError(err.message || 'Failed to delete project')
        return false
      }
    },
    [tenantId]
  )

  return {
    projects,
    isLoading,
    error,
    refresh,
    createProject,
    updateProject,
    deleteProject,
  }
}

interface UseProjectReturn {
  project: ProjectDTO | null
  isLoading: boolean
  error: string | null
  refresh: () => Promise<void>
}

export function useProject(projectId: string | null): UseProjectReturn {
  const tenantId = useTenantId()
  const [project, setProject] = useState<ProjectDTO | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!tenantId || !projectId) return

    setIsLoading(true)
    setError(null)
    try {
      const data = await projectApi.get(tenantId, projectId)
      setProject(data)
    } catch (err: any) {
      setError(err.message || 'Failed to load project')
    } finally {
      setIsLoading(false)
    }
  }, [tenantId, projectId])

  useEffect(() => {
    refresh()
  }, [refresh])

  return {
    project,
    isLoading,
    error,
    refresh,
  }
}
