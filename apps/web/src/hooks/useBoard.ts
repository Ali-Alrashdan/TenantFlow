'use client'

import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import type {
  TaskDTO,
  TaskDetailDTO,
  TaskCreateRequest,
  TaskUpdateRequest,
  TaskMoveRequest,
  TaskCommentCreateRequest,
  BoardDTO,
  BoardColumn,
  TaskStatus,
  TaskPriority,
  PresenceInfo,
} from '@shared/types'
import { taskApi } from '@/lib/api'
import { wsClient } from '@/lib/websocket'
import { useTenantId } from '@/stores'
import { useAuthStore } from '@/stores/auth'

export interface BoardFilters {
  assigneeId?: string | null
  priority?: TaskPriority | null
  status?: TaskStatus | null
  myTasks?: boolean
}

export interface ConflictError {
  taskId: string
  message: string
  serverVersion: number
  localVersion: number
}

export interface LiveUpdateIndicator {
  taskId: string
  type: 'created' | 'updated' | 'moved'
  timestamp: number
}

interface UseBoardReturn {
  columns: BoardColumn[]
  filteredColumns: BoardColumn[]
  isLoading: boolean
  error: string | null
  conflictError: ConflictError | null
  clearConflictError: () => void
  viewers: PresenceInfo[]
  liveUpdates: LiveUpdateIndicator[]
  filters: BoardFilters
  setFilters: (filters: BoardFilters) => void
  refresh: () => Promise<void>
  createTask: (data: Omit<TaskCreateRequest, 'projectId'>) => Promise<TaskDTO | null>
  updateTask: (taskId: string, data: TaskUpdateRequest) => Promise<TaskDTO | null>
  moveTask: (taskId: string, targetStatus: TaskStatus, targetPosition: number, version: number) => Promise<TaskDTO | null>
  reorderTasks: (taskIds: string[], status: TaskStatus) => Promise<boolean>
  deleteTask: (taskId: string) => Promise<boolean>
  getTaskVersion: (taskId: string) => number | null
}

const LIVE_UPDATE_DURATION = 3000

export function useBoard(projectId: string | null): UseBoardReturn {
  const tenantId = useTenantId()
  const currentUser = useAuthStore((s) => s.user)
  const [columns, setColumns] = useState<BoardColumn[]>([
    { status: 'TODO', tasks: [] },
    { status: 'IN_PROGRESS', tasks: [] },
    { status: 'DONE', tasks: [] },
  ])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [conflictError, setConflictError] = useState<ConflictError | null>(null)
  const [viewers, setViewers] = useState<PresenceInfo[]>([])
  const [liveUpdates, setLiveUpdates] = useState<LiveUpdateIndicator[]>([])
  const [filters, setFilters] = useState<BoardFilters>({})
  const heartbeatRef = useRef<NodeJS.Timeout | null>(null)
  const liveUpdateTimersRef = useRef<Map<string, NodeJS.Timeout>>(new Map())

  const clearConflictError = useCallback(() => {
    setConflictError(null)
  }, [])

  const addLiveUpdate = useCallback((taskId: string, type: LiveUpdateIndicator['type']) => {
    const existingTimer = liveUpdateTimersRef.current.get(taskId)
    if (existingTimer) {
      clearTimeout(existingTimer)
    }

    setLiveUpdates((prev) => {
      const filtered = prev.filter((u) => u.taskId !== taskId)
      return [...filtered, { taskId, type, timestamp: Date.now() }]
    })

    const timer = setTimeout(() => {
      setLiveUpdates((prev) => prev.filter((u) => u.taskId !== taskId))
      liveUpdateTimersRef.current.delete(taskId)
    }, LIVE_UPDATE_DURATION)

    liveUpdateTimersRef.current.set(taskId, timer)
  }, [])

  const refresh = useCallback(async () => {
    if (!tenantId || !projectId) return

    setIsLoading(true)
    setError(null)
    try {
      const board = await taskApi.getBoard(tenantId, projectId)
      setColumns(board.columns)
    } catch (err: any) {
      setError(err.message || 'Failed to load board')
    } finally {
      setIsLoading(false)
    }
  }, [tenantId, projectId])

  useEffect(() => {
    refresh()
  }, [refresh])

  // WebSocket connection and subscription
  useEffect(() => {
    if (!tenantId || !projectId) return

    let mounted = true

    const setupWebSocket = async () => {
      const response = await wsClient.joinProject(tenantId, projectId)
      if (response?.success && mounted) {
        setViewers(response.viewers || [])
      }
    }

    setupWebSocket()

    const unsubCreated = wsClient.on('task:created', (payload: any) => {
      if (payload.projectId === projectId && payload.triggeredBy !== currentUser?.id) {
        setColumns((prev) =>
          prev.map((col) =>
            col.status === payload.task.status
              ? { ...col, tasks: [...col.tasks, payload.task].sort((a, b) => a.position - b.position) }
              : col
          )
        )
        addLiveUpdate(payload.taskId, 'created')
      }
    })

    const unsubUpdated = wsClient.on('task:updated', (payload: any) => {
      if (payload.projectId === projectId && payload.triggeredBy !== currentUser?.id) {
        setColumns((prev) =>
          prev.map((col) => ({
            ...col,
            tasks: col.tasks.map((t) =>
              t.id === payload.taskId ? { ...payload.task } : t
            ),
          }))
        )
        addLiveUpdate(payload.taskId, 'updated')
      }
    })

    const unsubMoved = wsClient.on('task:moved', (payload: any) => {
      if (payload.projectId === projectId && payload.triggeredBy !== currentUser?.id) {
        setColumns((prev) => {
          const newColumns = prev.map((col) => ({
            ...col,
            tasks: col.tasks.filter((t) => t.id !== payload.taskId),
          }))
          return newColumns.map((col) =>
            col.status === payload.toStatus
              ? { 
                  ...col, 
                  tasks: [...col.tasks, payload.task].sort((a, b) => a.position - b.position) 
                }
              : col
          )
        })
        addLiveUpdate(payload.taskId, 'moved')
      }
    })

    const unsubDeleted = wsClient.on('task:deleted', (payload: any) => {
      if (payload.projectId === projectId) {
        setColumns((prev) =>
          prev.map((col) => ({
            ...col,
            tasks: col.tasks.filter((t) => t.id !== payload.taskId),
          }))
        )
      }
    })

    const unsubReordered = wsClient.on('tasks:reordered', (payload: any) => {
      if (payload.projectId === projectId && payload.triggeredBy !== currentUser?.id) {
        setColumns((prev) =>
          prev.map((col) => {
            if (col.status !== payload.status) return col
            const taskMap = new Map<string, TaskDTO>(payload.tasks.map((t: TaskDTO) => [t.id, t]))
            const updatedTasks = col.tasks
              .map((t): TaskDTO => taskMap.get(t.id) || t)
              .sort((a, b) => a.position - b.position)
            return {
              ...col,
              tasks: updatedTasks,
            }
          })
        )
      }
    })

    const unsubPresence = wsClient.on('presence:updated', (payload: any) => {
      if (payload.projectId === projectId) {
        setViewers(payload.viewers || [])
      }
    })

    const unsubBoardRefresh = wsClient.on('board:refresh', (payload: any) => {
      if (payload.projectId === projectId) {
        refresh()
      }
    })

    // Start heartbeat
    heartbeatRef.current = setInterval(() => {
      wsClient.sendHeartbeat(tenantId, projectId)
    }, 30000)

    const timersRef = liveUpdateTimersRef.current

    return () => {
      mounted = false
      unsubCreated()
      unsubUpdated()
      unsubMoved()
      unsubDeleted()
      unsubReordered()
      unsubPresence()
      unsubBoardRefresh()
      if (heartbeatRef.current) {
        clearInterval(heartbeatRef.current)
      }
      wsClient.leaveProject(tenantId, projectId)
      timersRef.forEach((timer) => clearTimeout(timer))
      timersRef.clear()
    }
  }, [tenantId, projectId, currentUser?.id, addLiveUpdate, refresh])

  // Filter columns based on current filters
  const filteredColumns = useMemo(() => {
    return columns.map((col) => ({
      ...col,
      tasks: col.tasks.filter((task) => {
        if (filters.assigneeId && task.assigneeId !== filters.assigneeId) {
          return false
        }
        if (filters.myTasks && task.assigneeId !== currentUser?.id) {
          return false
        }
        if (filters.priority && task.priority !== filters.priority) {
          return false
        }
        if (filters.status && task.status !== filters.status) {
          return false
        }
        return true
      }),
    }))
  }, [columns, filters, currentUser?.id])

  const getTaskVersion = useCallback(
    (taskId: string): number | null => {
      for (const col of columns) {
        const task = col.tasks.find((t) => t.id === taskId)
        if (task) return task.version
      }
      return null
    },
    [columns]
  )

  const createTask = useCallback(
    async (data: Omit<TaskCreateRequest, 'projectId'>): Promise<TaskDTO | null> => {
      if (!tenantId || !projectId) return null

      setError(null)
      try {
        const task = await taskApi.create(tenantId, projectId, { ...data, projectId })
        // Optimistically add to local state
        setColumns((prev) =>
          prev.map((col) =>
            col.status === task.status
              ? { ...col, tasks: [...col.tasks, task].sort((a, b) => a.position - b.position) }
              : col
          )
        )
        return task
      } catch (err: any) {
        setError(err.message || 'Failed to create task')
        return null
      }
    },
    [tenantId, projectId]
  )

  const updateTask = useCallback(
    async (taskId: string, data: TaskUpdateRequest): Promise<TaskDTO | null> => {
      if (!tenantId || !projectId) return null

      setError(null)
      setConflictError(null)

      // Optimistic update
      const previousColumns = columns
      setColumns((prev) =>
        prev.map((col) => ({
          ...col,
          tasks: col.tasks.map((t): TaskDTO =>
            t.id === taskId ? { ...t, ...data, version: t.version, assigneeId: data.assigneeId ?? t.assigneeId, dueDate: data.dueDate ?? t.dueDate } : t
          ),
        }))
      )

      try {
        const task = await taskApi.update(tenantId, taskId, data)
        // Update with server response
        setColumns((prev) =>
          prev.map((col) => ({
            ...col,
            tasks: col.tasks.map((t) => (t.id === taskId ? task : t)),
          }))
        )
        return task
      } catch (err: any) {
        // Rollback on error
        setColumns(previousColumns)
        
        if (err.statusCode === 409) {
          const serverVersion = parseInt(err.message?.match(/current version is (\d+)/)?.[1] || '0')
          setConflictError({
            taskId,
            message: 'This task was modified by another user. Please refresh and try again.',
            serverVersion,
            localVersion: data.version,
          })
        } else {
          setError(err.message || 'Failed to update task')
        }
        return null
      }
    },
    [tenantId, projectId, columns]
  )

  const moveTask = useCallback(
    async (
      taskId: string,
      targetStatus: TaskStatus,
      targetPosition: number,
      version: number
    ): Promise<TaskDTO | null> => {
      if (!tenantId || !projectId) return null

      setError(null)
      setConflictError(null)

      // Find the task
      let taskToMove: TaskDTO | null = null
      let sourceStatus: TaskStatus | null = null
      for (const col of columns) {
        const found = col.tasks.find((t) => t.id === taskId)
        if (found) {
          taskToMove = found
          sourceStatus = col.status
          break
        }
      }

      if (!taskToMove || !sourceStatus) return null

      // Optimistic update
      const previousColumns = columns
      setColumns((prev) => {
        const newColumns = prev.map((col) => ({
          ...col,
          tasks: col.tasks.filter((t) => t.id !== taskId),
        }))
        return newColumns.map((col) => {
          if (col.status !== targetStatus) return col
          const updatedTask = { ...taskToMove!, status: targetStatus, position: targetPosition }
          const tasks = [...col.tasks]
          tasks.splice(targetPosition, 0, updatedTask)
          return {
            ...col,
            tasks: tasks.map((t, idx) => ({ ...t, position: idx })),
          }
        })
      })

      try {
        const task = await taskApi.move(tenantId, taskId, {
          targetStatus,
          targetPosition,
          version,
        })
        // Update with server response
        setColumns((prev) =>
          prev.map((col) => ({
            ...col,
            tasks: col.tasks.map((t) => (t.id === taskId ? task : t)).sort((a, b) => a.position - b.position),
          }))
        )
        return task
      } catch (err: any) {
        // Rollback on error
        setColumns(previousColumns)
        
        if (err.statusCode === 409) {
          const serverVersion = parseInt(err.message?.match(/current version is (\d+)/)?.[1] || '0')
          setConflictError({
            taskId,
            message: 'This task was modified by another user. Please refresh and try again.',
            serverVersion,
            localVersion: version,
          })
        } else {
          setError(err.message || 'Failed to move task')
        }
        return null
      }
    },
    [tenantId, projectId, columns]
  )

  const reorderTasks = useCallback(
    async (taskIds: string[], status: TaskStatus): Promise<boolean> => {
      if (!tenantId || !projectId) return false

      setError(null)

      // Optimistic update
      const previousColumns = columns
      setColumns((prev) =>
        prev.map((col) => {
          if (col.status !== status) return col
          const taskMap = new Map(col.tasks.map((t) => [t.id, t]))
          const reorderedTasks = taskIds
            .map((id, idx) => {
              const task = taskMap.get(id)
              return task ? { ...task, position: idx } : null
            })
            .filter(Boolean) as TaskDTO[]
          return { ...col, tasks: reorderedTasks }
        })
      )

      try {
        await taskApi.reorder(tenantId, projectId, taskIds, status)
        return true
      } catch (err: any) {
        // Rollback on error
        setColumns(previousColumns)
        setError(err.message || 'Failed to reorder tasks')
        return false
      }
    },
    [tenantId, projectId, columns]
  )

  const deleteTask = useCallback(
    async (taskId: string): Promise<boolean> => {
      if (!tenantId || !projectId) return false

      setError(null)

      // Optimistic update
      const previousColumns = columns
      setColumns((prev) =>
        prev.map((col) => ({
          ...col,
          tasks: col.tasks.filter((t) => t.id !== taskId),
        }))
      )

      try {
        await taskApi.delete(tenantId, taskId)
        return true
      } catch (err: any) {
        // Rollback on error
        setColumns(previousColumns)
        setError(err.message || 'Failed to delete task')
        return false
      }
    },
    [tenantId, projectId, columns]
  )

  return {
    columns,
    filteredColumns,
    isLoading,
    error,
    conflictError,
    clearConflictError,
    viewers,
    liveUpdates,
    filters,
    setFilters,
    refresh,
    createTask,
    updateTask,
    moveTask,
    reorderTasks,
    deleteTask,
    getTaskVersion,
  }
}

interface UseTaskDetailReturn {
  task: TaskDetailDTO | null
  isLoading: boolean
  error: string | null
  refresh: () => Promise<void>
  addComment: (content: string) => Promise<boolean>
}

export function useTaskDetail(
  projectId: string | null,
  taskId: string | null
): UseTaskDetailReturn {
  const tenantId = useTenantId()
  const [task, setTask] = useState<TaskDetailDTO | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!tenantId || !taskId) return

    setIsLoading(true)
    setError(null)
    try {
      const data = await taskApi.get(tenantId, taskId)
      setTask(data)
    } catch (err: any) {
      setError(err.message || 'Failed to load task')
    } finally {
      setIsLoading(false)
    }
  }, [tenantId, taskId])

  useEffect(() => {
    refresh()
  }, [refresh])

  const addComment = useCallback(
    async (content: string): Promise<boolean> => {
      if (!tenantId || !taskId) return false

      try {
        const comment = await taskApi.addComment(tenantId, taskId, { content })
        setTask((prev) =>
          prev ? { ...prev, comments: [...prev.comments, comment] } : null
        )
        return true
      } catch (err: any) {
        setError(err.message || 'Failed to add comment')
        return false
      }
    },
    [tenantId, taskId]
  )

  return {
    task,
    isLoading,
    error,
    refresh,
    addComment,
  }
}
