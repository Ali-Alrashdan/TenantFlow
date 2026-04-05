'use client'

import { memo } from 'react'
import type { TaskPriority } from '@shared/types'
import type { WorkspaceMember } from '@shared/types'
import type { BoardFilters as BoardFiltersType } from '@/hooks/useBoard'

interface BoardFiltersProps {
  filters: BoardFiltersType
  members: WorkspaceMember[]
  onFiltersChange: (filters: BoardFiltersType) => void
}

const PRIORITIES: Array<{ value: TaskPriority | ''; label: string }> = [
  { value: '', label: 'Priority: All' },
  { value: 'URGENT', label: 'Priority: Urgent' },
  { value: 'HIGH', label: 'Priority: High' },
  { value: 'MEDIUM', label: 'Priority: Medium' },
  { value: 'LOW', label: 'Priority: Low' },
]

function BoardFiltersComponent({ filters, members, onFiltersChange }: BoardFiltersProps) {
  const handleAssigneeChange = (value: string) => {
    if (value === 'my-tasks') {
      onFiltersChange({ ...filters, myTasks: true, assigneeId: null })
    } else if (value === '') {
      onFiltersChange({ ...filters, myTasks: false, assigneeId: null })
    } else {
      onFiltersChange({ ...filters, myTasks: false, assigneeId: value })
    }
  }

  const handlePriorityChange = (value: string) => {
    onFiltersChange({ 
      ...filters, 
      priority: value ? (value as TaskPriority) : null 
    })
  }

  const hasActiveFilters = filters.assigneeId || filters.myTasks || filters.priority

  const clearFilters = () => {
    onFiltersChange({})
  }

  return (
    <div className="flex flex-wrap items-center gap-4 py-4 px-6 bg-surface-container-low rounded-2xl">
      <div className="flex items-center gap-2 text-on-surface-variant">
        <span className="material-symbols-outlined text-lg">filter_list</span>
        <span className="text-sm font-semibold">Filter by:</span>
      </div>
      
      <div className="h-6 w-px bg-outline-variant/30" />
      
      <div className="flex items-center gap-4">
        <div className="relative">
          <select
            value={filters.myTasks ? 'my-tasks' : (filters.assigneeId || '')}
            onChange={(e) => handleAssigneeChange(e.target.value)}
            className="appearance-none bg-surface-container-lowest border-none rounded-lg py-1.5 pl-3 pr-8 text-xs font-medium focus:ring-2 focus:ring-primary/20 cursor-pointer"
          >
            <option value="">All Assignees</option>
            <option value="my-tasks">My Tasks</option>
            {members.map((member) => (
              <option key={member.id} value={member.user.id}>
                {member.user.firstName} {member.user.lastName}
              </option>
            ))}
          </select>
          <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 text-xs pointer-events-none">
            expand_more
          </span>
        </div>

        <div className="relative">
          <select
            value={filters.priority || ''}
            onChange={(e) => handlePriorityChange(e.target.value)}
            className="appearance-none bg-surface-container-lowest border-none rounded-lg py-1.5 pl-3 pr-8 text-xs font-medium focus:ring-2 focus:ring-primary/20 cursor-pointer"
          >
            {PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
          <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 text-xs pointer-events-none">
            expand_more
          </span>
        </div>

        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/10 rounded-lg transition-colors"
          >
            <span className="material-symbols-outlined text-sm">close</span>
            Clear filters
          </button>
        )}
      </div>

      <div className="ml-auto flex items-center gap-2">
        <button className="p-2 bg-primary/10 rounded-lg text-primary transition-colors">
          <span className="material-symbols-outlined">view_kanban</span>
        </button>
        <button className="p-2 hover:bg-surface-container-high rounded-lg text-on-surface-variant transition-colors">
          <span className="material-symbols-outlined">list</span>
        </button>
      </div>
    </div>
  )
}

export const BoardFilters = memo(BoardFiltersComponent)
export default BoardFilters
