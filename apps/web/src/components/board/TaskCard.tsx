'use client'

import { memo, useState } from 'react'
import Image from 'next/image'
import type { TaskDTO, TaskPriority } from '@shared/types'

interface TaskCardProps {
  task: TaskDTO
  isLiveUpdated?: boolean
  liveUpdateType?: 'created' | 'updated' | 'moved'
  isDragging?: boolean
  onEdit?: (task: TaskDTO) => void
  onDragStart?: (e: React.DragEvent, task: TaskDTO) => void
  onDragEnd?: (e: React.DragEvent) => void
}

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  URGENT: 'bg-error-container text-on-error-container',
  HIGH: 'bg-error-container text-on-error-container',
  MEDIUM: 'bg-secondary-container text-on-secondary-container',
  LOW: 'bg-surface-container-high text-on-surface-variant',
}

const LIVE_UPDATE_STYLES: Record<string, string> = {
  created: 'ring-2 ring-green-500 ring-opacity-50',
  updated: 'ring-2 ring-blue-500 ring-opacity-50',
  moved: 'ring-2 ring-primary ring-opacity-50',
}

function TaskCardComponent({
  task,
  isLiveUpdated,
  liveUpdateType,
  isDragging,
  onEdit,
  onDragStart,
  onDragEnd,
}: TaskCardProps) {
  const [isHovered, setIsHovered] = useState(false)

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'No date'
    const date = new Date(dateStr)
    const today = new Date()
    const isToday = date.toDateString() === today.toDateString()
    
    if (isToday) return 'Today'
    
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'DONE'
  const isToday = task.dueDate && new Date(task.dueDate).toDateString() === new Date().toDateString()

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart?.(e, task)}
      onDragEnd={onDragEnd}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`
        group bg-surface-container-lowest p-4 rounded-xl border transition-all cursor-grab active:cursor-grabbing
        ${isDragging ? 'opacity-50 scale-95' : ''}
        ${isLiveUpdated && liveUpdateType ? LIVE_UPDATE_STYLES[liveUpdateType] : 'border-transparent'}
        ${!isDragging && !isLiveUpdated ? 'hover:border-primary/20 hover:shadow-[0px_20px_40px_rgba(25,28,30,0.06)]' : ''}
      `}
    >
      {isLiveUpdated && liveUpdateType && (
        <div className="absolute -top-1.5 -right-1.5 px-2 py-0.5 bg-primary text-on-primary text-[8px] font-black uppercase rounded-full shadow-lg animate-pulse">
          {liveUpdateType === 'created' ? 'New' : liveUpdateType === 'moved' ? 'Moved' : 'Updated'}
        </div>
      )}

      <div className="flex justify-between items-start mb-3">
        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${PRIORITY_STYLES[task.priority]}`}>
          {task.priority}
        </span>
        <button
          onClick={(e) => {
            e.stopPropagation()
            onEdit?.(task)
          }}
          className={`transition-opacity ${isHovered ? 'opacity-100' : 'opacity-0'}`}
        >
          <span className="material-symbols-outlined text-lg text-outline hover:text-primary">edit</span>
        </button>
      </div>

      <h4 className={`font-semibold text-sm mb-3 leading-snug ${task.status === 'DONE' ? 'text-on-surface-variant line-through' : ''}`}>
        {task.title}
      </h4>

      <div className="flex items-center justify-between mt-4 pt-4 border-t border-surface-container-low">
        <div className={`flex items-center gap-2 ${isOverdue ? 'text-error' : isToday ? 'text-primary font-bold' : 'text-on-surface-variant'}`}>
          <span className="material-symbols-outlined text-sm">
            {isToday ? 'schedule' : 'calendar_today'}
          </span>
          <span className="text-[10px] font-medium">{formatDate(task.dueDate)}</span>
        </div>

        <div className="flex items-center gap-3">
          {(task.commentCount ?? 0) > 0 && (
            <div className="flex items-center gap-1 text-on-surface-variant">
              <span className="material-symbols-outlined text-sm">chat_bubble</span>
              <span className="text-[10px] font-medium">{task.commentCount}</span>
            </div>
          )}
          {(task.attachmentCount ?? 0) > 0 && (
            <div className="flex items-center gap-1 text-on-surface-variant">
              <span className="material-symbols-outlined text-sm">attachment</span>
              <span className="text-[10px] font-medium">{task.attachmentCount}</span>
            </div>
          )}
          {task.assignee && (
            <Image
              alt={`${task.assignee.firstName} ${task.assignee.lastName}`}
              className={`rounded-full border border-surface shadow-sm ${task.status === 'DONE' ? 'grayscale opacity-60' : ''}`}
              src={task.assignee.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${task.assignee.id}`}
              width={24}
              height={24}
              unoptimized
            />
          )}
        </div>
      </div>
    </div>
  )
}

export const TaskCard = memo(TaskCardComponent)
export default TaskCard
