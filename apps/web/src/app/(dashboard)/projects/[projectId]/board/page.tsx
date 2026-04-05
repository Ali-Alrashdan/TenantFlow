'use client'

import { useState, useCallback, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { useBoard } from '@/hooks'
import { useTenantStore, useTenantMembers, useCanCreate } from '@/stores'
import { LoadingSpinner, ErrorBanner } from '@/components/ui'
import {
  BoardColumn,
  CreateTaskModal,
  TaskDetailDrawer,
  PresenceIndicator,
  ConflictBanner,
  BoardFilters,
} from '@/components/board'
import type { TaskDTO, TaskStatus } from '@shared/types'
import { projectApi } from '@/lib/api'

export default function BoardPage() {
  const params = useParams()
  const projectId = params.projectId as string
  const { loadMembers } = useTenantStore()
  const members = useTenantMembers()
  const canCreate = useCanCreate()
  const [projectName, setProjectName] = useState('Project Board')
  
  const {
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
    moveTask,
  } = useBoard(projectId)

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [createModalStatus, setCreateModalStatus] = useState<TaskStatus>('TODO')
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)

  // Load members and project info on mount
  useEffect(() => {
    loadMembers()
  }, [loadMembers])

  useEffect(() => {
    const loadProject = async () => {
      try {
        const tenantId = useTenantStore.getState().currentTenant?.tenantId
        if (tenantId && projectId) {
          const project = await projectApi.get(tenantId, projectId)
          setProjectName(project.name)
        }
      } catch (err) {
        console.error('Failed to load project:', err)
      }
    }
    loadProject()
  }, [projectId])

  const handleAddTask = useCallback((status: TaskStatus) => {
    setCreateModalStatus(status)
    setIsCreateModalOpen(true)
  }, [])

  const handleEditTask = useCallback((task: TaskDTO) => {
    setSelectedTaskId(task.id)
  }, [])

  const handleMoveTask = useCallback(
    async (taskId: string, targetStatus: TaskStatus, targetPosition: number, version: number) => {
      await moveTask(taskId, targetStatus, targetPosition, version)
    },
    [moveTask]
  )

  const handleCreateTask = useCallback(
    async (data: Parameters<typeof createTask>[0]) => {
      const result = await createTask({ ...data, status: createModalStatus })
      return result
    },
    [createTask, createModalStatus]
  )

  const handleFabClick = useCallback(() => {
    setCreateModalStatus('TODO')
    setIsCreateModalOpen(true)
  }, [])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-8">
        <ErrorBanner message={error} onRetry={refresh} />
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* Project Header */}
      <div className="px-8 pt-8 pb-6 bg-surface">
        <div className="flex justify-between items-end mb-8">
          <div>
            <div className="flex items-center gap-2 text-primary mb-1">
              <span className="text-xs font-bold uppercase tracking-widest">Workspace</span>
              <span className="material-symbols-outlined text-xs">chevron_right</span>
              <span className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">
                {projectName}
              </span>
            </div>
            <h2 className="text-4xl font-extrabold tracking-tight text-on-surface font-headline">
              Development Board
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <PresenceIndicator viewers={viewers} />
          </div>
        </div>

        {/* Filter Bar */}
        <BoardFilters
          filters={filters}
          members={members}
          onFiltersChange={setFilters}
        />
      </div>

      {/* Kanban Board */}
      <div className="flex-1 px-8 pb-8 overflow-x-auto">
        <div className="flex gap-6 h-full min-w-max">
          {filteredColumns.map((column) => (
            <BoardColumn
              key={column.status}
              status={column.status}
              tasks={column.tasks}
              liveUpdates={liveUpdates}
              onAddTask={canCreate ? handleAddTask : undefined}
              onEditTask={handleEditTask}
              onMoveTask={canCreate ? handleMoveTask : undefined}
            />
          ))}

          {/* Add Column Placeholder */}
          <div className="w-80 flex flex-col h-full">
            <button className="h-full bg-surface-container-low/50 hover:bg-surface-container-low border-2 border-dashed border-outline-variant/20 rounded-2xl flex flex-col items-center justify-center gap-3 text-on-surface-variant transition-all hover:border-primary/30">
              <span className="material-symbols-outlined text-3xl opacity-40">add_box</span>
              <span className="text-xs font-bold uppercase tracking-widest">New Column</span>
            </button>
          </div>
        </div>
      </div>

      {/* Floating Action Button */}
      {canCreate && (
        <button
          onClick={handleFabClick}
          className="fixed bottom-8 right-8 w-14 h-14 bg-gradient-to-br from-primary to-primary-container text-on-primary rounded-full shadow-2xl flex items-center justify-center hover:scale-110 active:scale-95 transition-transform z-50"
        >
          <span className="material-symbols-outlined text-2xl">add</span>
        </button>
      )}

      {/* Modals */}
      <CreateTaskModal
        isOpen={isCreateModalOpen}
        initialStatus={createModalStatus}
        members={members}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreateTask}
      />

      {selectedTaskId && (
        <TaskDetailDrawer
          taskId={selectedTaskId}
          projectId={projectId}
          members={members}
          viewers={viewers}
          onClose={() => setSelectedTaskId(null)}
          onTaskUpdated={(task) => {
            // The board will be updated via WebSocket or we can manually update
            refresh()
          }}
          onTaskDeleted={(taskId) => {
            setSelectedTaskId(null)
            refresh()
          }}
        />
      )}

      {/* Conflict Banner */}
      <ConflictBanner
        conflict={conflictError}
        onRefresh={refresh}
        onDismiss={clearConflictError}
      />
    </div>
  )
}
