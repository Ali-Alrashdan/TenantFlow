'use client'

import { memo, useState, useCallback } from 'react'
import type { TaskDTO, TaskStatus } from '@shared/types'
import { TaskCard } from './TaskCard'
import type { LiveUpdateIndicator } from '@/hooks/useBoard'

interface BoardColumnProps {
  status: TaskStatus
  tasks: TaskDTO[]
  liveUpdates: LiveUpdateIndicator[]
  onAddTask?: (status: TaskStatus) => void
  onEditTask: (task: TaskDTO) => void
  onMoveTask?: (taskId: string, targetStatus: TaskStatus, targetPosition: number, version: number) => void
}

const STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: 'Todo',
  IN_PROGRESS: 'In Progress',
  DONE: 'Done',
}

const STATUS_COUNT_STYLES: Record<TaskStatus, string> = {
  TODO: 'bg-surface-container-high text-on-surface-variant',
  IN_PROGRESS: 'bg-primary-container/20 text-primary',
  DONE: 'bg-surface-container-high text-on-surface-variant',
}

function BoardColumnComponent({
  status,
  tasks,
  liveUpdates,
  onAddTask,
  onEditTask,
  onMoveTask,
}: BoardColumnProps) {
  const [isDragOver, setIsDragOver] = useState(false)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setIsDragOver(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDragOver(false)
      setDragOverIndex(null)
    }
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    setDragOverIndex(null)

    try {
      const data = JSON.parse(e.dataTransfer.getData('application/json'))
      const { taskId, version, sourceStatus } = data
      
      if (!taskId) return

      // Calculate target position
      let targetPosition = dragOverIndex !== null ? dragOverIndex : tasks.length

      // If moving within the same column and the task is being moved down,
      // we need to account for the task being removed from its original position
      if (sourceStatus === status) {
        const currentIndex = tasks.findIndex(t => t.id === taskId)
        if (currentIndex !== -1 && targetPosition > currentIndex) {
          targetPosition = Math.max(0, targetPosition - 1)
        }
      }

      onMoveTask?.(taskId, status, targetPosition, version)
    } catch (err) {
      console.error('Failed to parse drag data:', err)
    }
  }, [status, tasks, dragOverIndex, onMoveTask])

  const handleTaskDragStart = useCallback((e: React.DragEvent, task: TaskDTO) => {
    e.dataTransfer.setData('application/json', JSON.stringify({
      taskId: task.id,
      version: task.version,
      sourceStatus: task.status,
    }))
    e.dataTransfer.effectAllowed = 'move'
  }, [])

  const handleTaskDragOverIndex = useCallback((e: React.DragEvent, index: number) => {
    e.preventDefault()
    e.stopPropagation()
    setDragOverIndex(index)
  }, [])

  const getLiveUpdate = (taskId: string) => {
    return liveUpdates.find(u => u.taskId === taskId)
  }

  return (
    <div className="w-80 flex flex-col">
      <div className="flex items-center justify-between mb-4 px-1">
        <div className="flex items-center gap-2">
          <h3 className="font-bold text-sm tracking-tight">{STATUS_LABELS[status]}</h3>
          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${STATUS_COUNT_STYLES[status]}`}>
            {tasks.length}
          </span>
        </div>
        <button className="p-1 hover:bg-surface-container-low rounded-md text-on-surface-variant">
          <span className="material-symbols-outlined text-lg">more_horiz</span>
        </button>
      </div>

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          flex-1 space-y-4 overflow-y-auto pb-4 min-h-[200px] rounded-xl transition-colors
          ${isDragOver ? 'bg-primary/5 ring-2 ring-primary/20 ring-dashed' : ''}
        `}
      >
        {tasks.length === 0 && !isDragOver ? (
          <div className="text-center py-8 text-on-surface-variant text-sm">
            No tasks
          </div>
        ) : (
          tasks.map((task, index) => (
            <div
              key={task.id}
              onDragOver={(e) => handleTaskDragOverIndex(e, index)}
              className="relative"
            >
              {dragOverIndex === index && isDragOver && (
                <div className="absolute -top-2 left-0 right-0 h-1 bg-primary rounded-full" />
              )}
              <TaskCard
                task={task}
                isLiveUpdated={!!getLiveUpdate(task.id)}
                liveUpdateType={getLiveUpdate(task.id)?.type}
                onEdit={onEditTask}
                onDragStart={handleTaskDragStart}
              />
            </div>
          ))
        )}

        {tasks.length > 0 && (
          <div
            onDragOver={(e) => {
              e.preventDefault()
              e.stopPropagation()
              setDragOverIndex(tasks.length)
            }}
            className="h-8 -mt-2"
          >
            {dragOverIndex === tasks.length && isDragOver && (
              <div className="h-1 bg-primary rounded-full mt-2" />
            )}
          </div>
        )}

        {isDragOver && dragOverIndex === null && tasks.length === 0 && (
          <div className="h-1 bg-primary rounded-full" />
        )}

        {onAddTask && (
          <button
            onClick={() => onAddTask(status)}
            className="w-full py-3 border-2 border-dashed border-outline-variant/30 rounded-xl flex items-center justify-center gap-2 text-on-surface-variant hover:bg-surface-container-low hover:border-primary/40 transition-all group"
          >
            <span className="material-symbols-outlined text-lg group-hover:text-primary transition-colors">add_circle</span>
            <span className="text-xs font-bold uppercase tracking-wider">Add Task</span>
          </button>
        )}
      </div>
    </div>
  )
}

export const BoardColumn = memo(BoardColumnComponent)
export default BoardColumn
