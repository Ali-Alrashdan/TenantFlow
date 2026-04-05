'use client'

import { useState, useCallback, useEffect, useRef, memo } from 'react'
import Image from 'next/image'
import type {
  TaskDetailDTO,
  TaskDTO,
  TaskStatus,
  TaskPriority,
  TaskUpdateRequest,
  TaskComment,
  TaskActivity,
  PresenceInfo,
} from '@shared/types'
import type { WorkspaceMember } from '@shared/types'
import { useTaskDetail } from '@/hooks/useBoard'
import { useTenantId } from '@/stores'
import { useAuthStore } from '@/stores/auth'
import { taskApi } from '@/lib/api'
import { wsClient } from '@/lib/websocket'

interface TaskDetailDrawerProps {
  taskId: string | null
  projectId: string
  members: WorkspaceMember[]
  viewers: PresenceInfo[]
  onClose: () => void
  onTaskUpdated: (task: TaskDTO) => void
  onTaskDeleted: (taskId: string) => void
}

type SaveState = 'idle' | 'saving' | 'saved' | 'error'

interface ConflictState {
  hasConflict: boolean
  serverVersion: number
  message: string
}

const PRIORITIES: TaskPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT']
const STATUSES: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'DONE']

const PRIORITY_STYLES: Record<TaskPriority, { bg: string; text: string; icon: string }> = {
  URGENT: { bg: 'bg-error-container', text: 'text-on-error-container', icon: 'error' },
  HIGH: { bg: 'bg-tertiary-container/20', text: 'text-tertiary', icon: 'priority_high' },
  MEDIUM: { bg: 'bg-secondary-container/20', text: 'text-secondary', icon: 'remove' },
  LOW: { bg: 'bg-surface-container-high', text: 'text-on-surface-variant', icon: 'arrow_downward' },
}

const STATUS_STYLES: Record<TaskStatus, { bg: string; text: string; dot: string }> = {
  TODO: { bg: 'bg-surface-container-highest', text: 'text-on-surface', dot: 'bg-outline' },
  IN_PROGRESS: { bg: 'bg-primary-container/20', text: 'text-primary', dot: 'bg-primary animate-pulse' },
  DONE: { bg: 'bg-green-100', text: 'text-green-700', dot: 'bg-green-500' },
}

const ACTIVITY_ICONS: Record<string, string> = {
  TASK_CREATED: 'add_circle',
  TASK_UPDATED: 'edit',
  TASK_STATUS_CHANGED: 'swap_horiz',
  TASK_ASSIGNED: 'person_add',
  TASK_COMMENTED: 'chat_bubble',
  TASK_DELETED: 'delete',
  TASK_PRIORITY_CHANGED: 'flag',
  TASK_TITLE_CHANGED: 'title',
  TASK_DESCRIPTION_CHANGED: 'description',
}

function TaskDetailDrawerComponent({
  taskId,
  projectId,
  members,
  viewers,
  onClose,
  onTaskUpdated,
  onTaskDeleted,
}: TaskDetailDrawerProps) {
  const tenantId = useTenantId()
  const currentUser = useAuthStore((s) => s.user)
  
  const { task, isLoading, error, refresh, addComment } = useTaskDetail(projectId, taskId)
  
  // Editable fields
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<TaskStatus>('TODO')
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM')
  const [assigneeId, setAssigneeId] = useState<string>('')
  const [dueDate, setDueDate] = useState('')
  const [localVersion, setLocalVersion] = useState(1)
  
  // UI state
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [saveError, setSaveError] = useState<string | null>(null)
  const [conflict, setConflict] = useState<ConflictState | null>(null)
  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [isEditingDescription, setIsEditingDescription] = useState(false)
  const [showStatusDropdown, setShowStatusDropdown] = useState(false)
  const [showPriorityDropdown, setShowPriorityDropdown] = useState(false)
  const [showAssigneeDropdown, setShowAssigneeDropdown] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [isAddingComment, setIsAddingComment] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  
  const titleInputRef = useRef<HTMLInputElement>(null)
  const descriptionRef = useRef<HTMLTextAreaElement>(null)
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  
  // Sync local state with task data
  useEffect(() => {
    if (task) {
      setTitle(task.title)
      setDescription(task.description || '')
      setStatus(task.status)
      setPriority(task.priority)
      setAssigneeId(task.assigneeId || '')
      setDueDate(task.dueDate ? task.dueDate.split('T')[0] : '')
      setLocalVersion(task.version)
      setConflict(null)
      setSaveError(null)
    }
  }, [task])
  
  // Subscribe to real-time updates for this task
  useEffect(() => {
    if (!taskId) return
    
    const unsubUpdated = wsClient.on('task:updated', (payload: any) => {
      if (payload.taskId === taskId && payload.triggeredBy !== currentUser?.id) {
        // Another user updated this task - show conflict if we have unsaved changes
        if (saveState === 'saving') {
          setConflict({
            hasConflict: true,
            serverVersion: payload.task.version,
            message: 'This task was modified by another user while you were editing.',
          })
        } else {
          // Auto-refresh if no pending changes
          refresh()
        }
      }
    })
    
    const unsubCommented = wsClient.on('task:commented', (payload: any) => {
      if (payload.taskId === taskId && payload.triggeredBy !== currentUser?.id) {
        refresh()
      }
    })
    
    return () => {
      unsubUpdated()
      unsubCommented()
    }
  }, [taskId, currentUser?.id, saveState, refresh])
  
  // Auto-save with debounce
  const saveChanges = useCallback(async (updates: Partial<TaskUpdateRequest>) => {
    if (!tenantId || !taskId || !task) return
    
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }
    
    setSaveState('saving')
    setSaveError(null)
    
    try {
      const updateData: TaskUpdateRequest = {
        ...updates,
        version: localVersion,
      }
      
      const updatedTask = await taskApi.update(tenantId, taskId, updateData)
      setLocalVersion(updatedTask.version)
      setSaveState('saved')
      onTaskUpdated(updatedTask)
      
      // Reset to idle after showing "saved"
      saveTimeoutRef.current = setTimeout(() => {
        setSaveState('idle')
      }, 2000)
    } catch (err: any) {
      setSaveState('error')
      
      if (err.statusCode === 409) {
        const serverVersion = parseInt(err.message?.match(/current version is (\d+)/)?.[1] || '0')
        setConflict({
          hasConflict: true,
          serverVersion,
          message: 'This task was modified by another user. Reload to see the latest version.',
        })
      } else {
        setSaveError(err.message || 'Failed to save changes')
      }
    }
  }, [tenantId, taskId, task, localVersion, onTaskUpdated])
  
  const handleTitleBlur = useCallback(() => {
    setIsEditingTitle(false)
    if (title.trim() && title !== task?.title) {
      saveChanges({ title: title.trim() })
    }
  }, [title, task?.title, saveChanges])
  
  const handleDescriptionBlur = useCallback(() => {
    setIsEditingDescription(false)
    if (description !== (task?.description || '')) {
      saveChanges({ description: description.trim() || undefined })
    }
  }, [description, task?.description, saveChanges])
  
  const handleStatusChange = useCallback((newStatus: TaskStatus) => {
    setStatus(newStatus)
    setShowStatusDropdown(false)
    saveChanges({ status: newStatus })
  }, [saveChanges])
  
  const handlePriorityChange = useCallback((newPriority: TaskPriority) => {
    setPriority(newPriority)
    setShowPriorityDropdown(false)
    saveChanges({ priority: newPriority })
  }, [saveChanges])
  
  const handleAssigneeChange = useCallback((newAssigneeId: string) => {
    setAssigneeId(newAssigneeId)
    setShowAssigneeDropdown(false)
    saveChanges({ assigneeId: newAssigneeId || null })
  }, [saveChanges])
  
  const handleDueDateChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newDate = e.target.value
    setDueDate(newDate)
    saveChanges({ dueDate: newDate || null })
  }, [saveChanges])
  
  const handleAddComment = useCallback(async () => {
    if (!commentText.trim()) return
    
    setIsAddingComment(true)
    const success = await addComment(commentText.trim())
    if (success) {
      setCommentText('')
    }
    setIsAddingComment(false)
  }, [commentText, addComment])
  
  const handleReloadTask = useCallback(() => {
    setConflict(null)
    refresh()
  }, [refresh])
  
  const handleDelete = useCallback(async () => {
    if (!tenantId || !taskId) return
    
    setIsDeleting(true)
    try {
      await taskApi.delete(tenantId, taskId)
      onTaskDeleted(taskId)
      onClose()
    } catch (err: any) {
      setSaveError(err.message || 'Failed to delete task')
    } finally {
      setIsDeleting(false)
      setShowDeleteConfirm(false)
    }
  }, [tenantId, taskId, onTaskDeleted, onClose])
  
  const handleClose = useCallback(() => {
    if (saveState !== 'saving' && !isDeleting) {
      onClose()
    }
  }, [saveState, isDeleting, onClose])
  
  // Get other viewers editing this task
  const otherViewers = viewers.filter(v => v.userId !== currentUser?.id)
  
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }
  
  const formatRelativeTime = (dateStr: string) => {
    const date = new Date(dateStr)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)
    
    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins} min ago`
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`
    return formatDate(dateStr)
  }
  
  const getAssignee = (id?: string) => {
    if (!id) return null
    const member = members.find(m => m.user.id === id)
    return member?.user
  }
  
  const assignee = getAssignee(assigneeId)
  
  if (!taskId) return null
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-on-surface/20 backdrop-blur-sm"
        onClick={handleClose}
      />
      
      {/* Drawer */}
      <div className="relative h-[calc(100vh-2rem)] w-full max-w-4xl mr-4 rounded-2xl bg-white/95 backdrop-blur-xl shadow-[0px_20px_40px_rgba(25,28,30,0.12)] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300">
        
        {/* Header */}
        <header className="px-8 py-6 flex items-center justify-between border-b border-outline-variant/15 bg-surface-container-lowest/50">
          <div className="flex items-center gap-3">
            {task && (
              <>
                <div className="bg-primary/10 text-primary px-2 py-1 rounded text-xs font-bold uppercase tracking-wider">
                  {task.id.slice(0, 8).toUpperCase()}
                </div>
                <div className={`flex items-center gap-1.5 ${PRIORITY_STYLES[priority].text} text-sm font-medium`}>
                  <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
                    {PRIORITY_STYLES[priority].icon}
                  </span>
                  {priority} Priority
                </div>
              </>
            )}
          </div>
          
          <div className="flex items-center gap-4">
            {/* Collaborative Presence */}
            {otherViewers.length > 0 && (
              <div className="flex items-center gap-2 bg-secondary-container/20 px-3 py-1.5 rounded-full border border-secondary-container/30">
                <div className="relative">
                  <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-on-primary text-[10px] font-bold">
                    {otherViewers[0].userName.charAt(0).toUpperCase()}
                  </div>
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-white" />
                </div>
                <span className="text-xs text-on-secondary-container font-medium">
                  {otherViewers[0].userName} is also viewing...
                </span>
              </div>
            )}
            
            {/* Save State Indicator */}
            {saveState === 'saving' && (
              <div className="flex items-center gap-2 text-on-surface-variant text-xs">
                <span className="material-symbols-outlined animate-spin text-sm">progress_activity</span>
                Saving...
              </div>
            )}
            {saveState === 'saved' && (
              <div className="flex items-center gap-2 text-green-600 text-xs">
                <span className="material-symbols-outlined text-sm">check_circle</span>
                Saved
              </div>
            )}
            {saveState === 'error' && !conflict && (
              <div className="flex items-center gap-2 text-error text-xs">
                <span className="material-symbols-outlined text-sm">error</span>
                Error saving
              </div>
            )}
            
            <button 
              onClick={handleClose}
              disabled={saveState === 'saving' || isDeleting}
              className="text-on-surface-variant hover:bg-surface-container-high p-2 rounded-full transition-colors disabled:opacity-50"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        </header>
        
        {/* Loading State */}
        {isLoading && (
          <div className="flex-1 flex items-center justify-center">
            <div className="flex flex-col items-center gap-4">
              <span className="material-symbols-outlined text-4xl text-primary animate-spin">progress_activity</span>
              <span className="text-on-surface-variant text-sm">Loading task details...</span>
            </div>
          </div>
        )}
        
        {/* Error State */}
        {error && !isLoading && (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="bg-error-container/20 rounded-2xl p-8 text-center max-w-md">
              <span className="material-symbols-outlined text-4xl text-error mb-4">error</span>
              <h3 className="font-bold text-on-surface mb-2">Failed to load task</h3>
              <p className="text-on-surface-variant text-sm mb-4">{error}</p>
              <button
                onClick={refresh}
                className="px-6 py-2 bg-primary text-on-primary rounded-lg font-semibold text-sm"
              >
                Try Again
              </button>
            </div>
          </div>
        )}
        
        {/* Conflict Banner */}
        {conflict?.hasConflict && (
          <div className="mx-8 mt-4 p-4 bg-error-container rounded-xl flex items-start gap-3">
            <span className="material-symbols-outlined text-error text-xl">warning</span>
            <div className="flex-1">
              <h4 className="font-bold text-on-error-container text-sm mb-1">Conflict Detected</h4>
              <p className="text-on-error-container/80 text-xs mb-3">{conflict.message}</p>
              <button
                onClick={handleReloadTask}
                className="px-4 py-1.5 bg-error text-on-error rounded-lg font-bold text-xs hover:opacity-90 transition-opacity flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-sm">refresh</span>
                Reload Task
              </button>
            </div>
          </div>
        )}
        
        {/* Content */}
        {task && !isLoading && (
          <div className="flex flex-1 overflow-hidden">
            {/* Left Column: Content */}
            <div className="flex-1 overflow-y-auto px-8 py-10 space-y-8">
              {/* Title Section */}
              <section>
                {isEditingTitle ? (
                  <input
                    ref={titleInputRef}
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    onBlur={handleTitleBlur}
                    onKeyDown={(e) => e.key === 'Enter' && handleTitleBlur()}
                    className="w-full text-3xl font-extrabold text-on-surface tracking-tight leading-tight bg-transparent border-none outline-none focus:ring-0 font-headline"
                    autoFocus
                  />
                ) : (
                  <h1 
                    onClick={() => setIsEditingTitle(true)}
                    className="text-3xl font-extrabold text-on-surface tracking-tight leading-tight cursor-text hover:bg-surface-container-low/50 rounded-lg px-2 -mx-2 py-1 transition-colors font-headline"
                  >
                    {title}
                  </h1>
                )}
                <p className="mt-2 text-sm text-on-surface-variant flex items-center gap-2">
                  Created {formatRelativeTime(task.createdAt)}
                </p>
              </section>
              
              {/* Description Section */}
              <section className="space-y-4">
                <label className="text-[10px] font-bold uppercase tracking-widest text-outline">Description</label>
                {isEditingDescription ? (
                  <textarea
                    ref={descriptionRef}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    onBlur={handleDescriptionBlur}
                    placeholder="Add a description..."
                    className="w-full min-h-[150px] bg-surface-container-lowest p-6 rounded-xl border border-outline-variant/10 shadow-sm text-on-surface leading-relaxed resize-none focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                    autoFocus
                  />
                ) : (
                  <div 
                    onClick={() => setIsEditingDescription(true)}
                    className="prose prose-slate max-w-none bg-surface-container-lowest p-6 rounded-xl border border-outline-variant/10 shadow-sm cursor-text hover:border-primary/20 transition-colors min-h-[100px]"
                  >
                    {description ? (
                      <p className="text-on-surface leading-relaxed whitespace-pre-wrap">{description}</p>
                    ) : (
                      <p className="text-outline italic">Click to add a description...</p>
                    )}
                  </div>
                )}
              </section>
              
              {/* Activity Feed */}
              <section className="space-y-6">
                <label className="text-[10px] font-bold uppercase tracking-widest text-outline flex items-center gap-2">
                  <span className="material-symbols-outlined text-base">history</span> Activity
                </label>
                
                <div className="space-y-6 relative before:absolute before:left-4 before:top-2 before:bottom-2 before:w-px before:bg-outline-variant/30">
                  {/* Comments */}
                  {task.comments.map((comment) => (
                    <CommentItem key={comment.id} comment={comment} formatRelativeTime={formatRelativeTime} />
                  ))}
                  
                  {/* Activity Items */}
                  {task.activities.slice(0, 10).map((activity) => (
                    <ActivityItem key={activity.id} activity={activity} formatRelativeTime={formatRelativeTime} />
                  ))}
                  
                  {task.comments.length === 0 && task.activities.length === 0 && (
                    <div className="pl-12 text-on-surface-variant text-sm italic">
                      No activity yet
                    </div>
                  )}
                </div>
                
                {/* Comment Input */}
                <div className="flex gap-4 mt-8">
                  <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-on-primary text-xs font-bold">
                    {currentUser?.firstName?.charAt(0) || 'U'}
                  </div>
                  <div className="flex-1 relative">
                    <textarea
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Add a comment..."
                      className="w-full bg-surface-container-lowest border border-outline-variant/20 rounded-xl p-4 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all resize-none h-24"
                      disabled={isAddingComment}
                    />
                    <div className="absolute bottom-3 right-3 flex gap-2">
                      <button 
                        onClick={handleAddComment}
                        disabled={!commentText.trim() || isAddingComment}
                        className="px-4 py-1.5 bg-primary text-on-primary rounded-lg font-semibold text-xs disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                      >
                        {isAddingComment ? (
                          <span className="material-symbols-outlined animate-spin text-sm">progress_activity</span>
                        ) : (
                          <span className="material-symbols-outlined text-sm">send</span>
                        )}
                        Send
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            </div>
            
            {/* Right Column: Metadata Panel */}
            <aside className="w-80 bg-surface-container-low/50 border-l border-outline-variant/15 p-8 space-y-10 overflow-y-auto">
              {/* Status */}
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-outline block mb-3">Current Status</label>
                <div className="relative">
                  <button
                    onClick={() => setShowStatusDropdown(!showStatusDropdown)}
                    className="w-full bg-surface-container-lowest border border-outline-variant/20 p-4 rounded-xl flex items-center justify-between group cursor-pointer hover:border-primary/50 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-2.5 h-2.5 rounded-full ${STATUS_STYLES[status].dot}`} />
                      <span className="text-sm font-semibold">{status.replace('_', ' ')}</span>
                    </div>
                    <span className="material-symbols-outlined text-outline group-hover:translate-x-0.5 transition-transform">expand_more</span>
                  </button>
                  
                  {showStatusDropdown && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-surface-container-lowest rounded-xl shadow-xl border border-outline-variant/20 overflow-hidden z-10">
                      {STATUSES.map((s) => (
                        <button
                          key={s}
                          onClick={() => handleStatusChange(s)}
                          className={`w-full px-4 py-3 flex items-center gap-3 hover:bg-surface-container-low transition-colors ${s === status ? 'bg-primary/5' : ''}`}
                        >
                          <div className={`w-2.5 h-2.5 rounded-full ${STATUS_STYLES[s].dot}`} />
                          <span className="text-sm">{s.replace('_', ' ')}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              
              {/* Priority */}
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-outline block mb-3">Priority</label>
                <div className="relative">
                  <button
                    onClick={() => setShowPriorityDropdown(!showPriorityDropdown)}
                    className={`w-full ${PRIORITY_STYLES[priority].bg} border border-outline-variant/20 p-4 rounded-xl flex items-center justify-between group cursor-pointer hover:border-primary/50 transition-all`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`material-symbols-outlined text-sm ${PRIORITY_STYLES[priority].text}`} style={{ fontVariationSettings: "'FILL' 1" }}>
                        {PRIORITY_STYLES[priority].icon}
                      </span>
                      <span className={`text-sm font-semibold ${PRIORITY_STYLES[priority].text}`}>{priority}</span>
                    </div>
                    <span className="material-symbols-outlined text-outline group-hover:translate-x-0.5 transition-transform">expand_more</span>
                  </button>
                  
                  {showPriorityDropdown && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-surface-container-lowest rounded-xl shadow-xl border border-outline-variant/20 overflow-hidden z-10">
                      {PRIORITIES.map((p) => (
                        <button
                          key={p}
                          onClick={() => handlePriorityChange(p)}
                          className={`w-full px-4 py-3 flex items-center gap-3 hover:bg-surface-container-low transition-colors ${p === priority ? 'bg-primary/5' : ''}`}
                        >
                          <span className={`material-symbols-outlined text-sm ${PRIORITY_STYLES[p].text}`} style={{ fontVariationSettings: "'FILL' 1" }}>
                            {PRIORITY_STYLES[p].icon}
                          </span>
                          <span className="text-sm">{p}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              
              {/* Assignee */}
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-outline block mb-3">Assignee</label>
                <div className="relative">
                  <button
                    onClick={() => setShowAssigneeDropdown(!showAssigneeDropdown)}
                    className="w-full flex items-center gap-3 bg-surface-container-lowest border border-outline-variant/20 p-3 rounded-xl hover:shadow-sm transition-all cursor-pointer hover:border-primary/50"
                  >
                    {assignee ? (
                      <>
                        <Image
                          alt={`${assignee.firstName} ${assignee.lastName}`}
                          className="w-9 h-9 rounded-full"
                          src={assignee.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${assignee.id}`}
                          width={36}
                          height={36}
                          unoptimized
                        />
                        <div className="flex-1 text-left">
                          <p className="text-sm font-bold">{assignee.firstName} {assignee.lastName}</p>
                          <p className="text-[11px] text-outline">{assignee.email}</p>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="w-9 h-9 rounded-full bg-surface-container-high flex items-center justify-center">
                          <span className="material-symbols-outlined text-outline text-lg">person_add</span>
                        </div>
                        <span className="text-sm text-outline">Unassigned</span>
                      </>
                    )}
                    <span className="material-symbols-outlined text-outline">expand_more</span>
                  </button>
                  
                  {showAssigneeDropdown && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-surface-container-lowest rounded-xl shadow-xl border border-outline-variant/20 overflow-hidden z-10 max-h-64 overflow-y-auto">
                      <button
                        onClick={() => handleAssigneeChange('')}
                        className={`w-full px-4 py-3 flex items-center gap-3 hover:bg-surface-container-low transition-colors ${!assigneeId ? 'bg-primary/5' : ''}`}
                      >
                        <div className="w-8 h-8 rounded-full bg-surface-container-high flex items-center justify-center">
                          <span className="material-symbols-outlined text-outline text-sm">person_off</span>
                        </div>
                        <span className="text-sm">Unassigned</span>
                      </button>
                      {members.map((member) => (
                        <button
                          key={member.id}
                          onClick={() => handleAssigneeChange(member.user.id)}
                          className={`w-full px-4 py-3 flex items-center gap-3 hover:bg-surface-container-low transition-colors ${member.user.id === assigneeId ? 'bg-primary/5' : ''}`}
                        >
                          <Image
                            alt={`${member.user.firstName} ${member.user.lastName}`}
                            className="w-8 h-8 rounded-full"
                            src={member.user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${member.user.id}`}
                            width={32}
                            height={32}
                            unoptimized
                          />
                          <span className="text-sm">{member.user.firstName} {member.user.lastName}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              
              {/* Metadata Grid */}
              <div className="space-y-5 pt-6 border-t border-outline-variant/20">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-on-surface-variant font-medium">Due Date</span>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={handleDueDateChange}
                    className="text-xs font-bold text-on-surface bg-transparent border-none outline-none cursor-pointer hover:text-primary transition-colors"
                  />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-on-surface-variant font-medium">Version</span>
                  <span className="text-xs font-bold text-on-surface">v{localVersion}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-on-surface-variant font-medium">Comments</span>
                  <span className="text-xs font-bold text-on-surface">{task.comments.length}</span>
                </div>
              </div>
              
              {/* Collaborators */}
              {otherViewers.length > 0 && (
                <div className="pt-6">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-outline block mb-3">Currently Viewing</label>
                  <div className="flex -space-x-2">
                    {otherViewers.slice(0, 4).map((viewer) => (
                      <div
                        key={viewer.userId}
                        className="w-8 h-8 rounded-full bg-primary border-2 border-surface flex items-center justify-center text-on-primary text-[10px] font-bold ring-1 ring-outline-variant/10"
                        title={viewer.userName}
                      >
                        {viewer.userName.charAt(0).toUpperCase()}
                      </div>
                    ))}
                    {otherViewers.length > 4 && (
                      <div className="w-8 h-8 rounded-full bg-surface-container-high border-2 border-surface flex items-center justify-center text-[10px] font-bold text-outline">
                        +{otherViewers.length - 4}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </aside>
          </div>
        )}
        
        {/* Footer */}
        {task && !isLoading && (
          <footer className="px-8 py-5 border-t border-outline-variant/15 bg-surface-container-lowest flex items-center justify-between">
            <div className="flex items-center gap-6">
              {showDeleteConfirm ? (
                <div className="flex items-center gap-3">
                  <span className="text-sm text-error font-medium">Delete this task?</span>
                  <button
                    onClick={handleDelete}
                    disabled={isDeleting}
                    className="px-4 py-2 bg-error text-on-error rounded-lg font-bold text-xs flex items-center gap-1.5"
                  >
                    {isDeleting && <span className="material-symbols-outlined animate-spin text-sm">progress_activity</span>}
                    Yes, Delete
                  </button>
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    disabled={isDeleting}
                    className="px-4 py-2 text-on-surface-variant hover:bg-surface-container-low rounded-lg font-semibold text-xs"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button 
                  onClick={() => setShowDeleteConfirm(true)}
                  className="flex items-center gap-2 text-error hover:bg-error-container/20 px-4 py-2 rounded-lg text-sm transition-colors group"
                >
                  <span className="material-symbols-outlined text-xl group-hover:scale-110 transition-transform">delete</span>
                  Delete Task
                </button>
              )}
            </div>
            
            <div className="flex items-center gap-3">
              {saveError && (
                <span className="text-error text-xs">{saveError}</span>
              )}
              <button
                onClick={handleClose}
                disabled={saveState === 'saving' || isDeleting}
                className="px-6 py-2.5 text-on-surface-variant hover:bg-surface-container-high rounded-lg font-semibold text-sm transition-colors disabled:opacity-50"
              >
                Close
              </button>
            </div>
          </footer>
        )}
      </div>
    </div>
  )
}

// Comment Item Component
const CommentItem = memo(function CommentItem({ 
  comment, 
  formatRelativeTime 
}: { 
  comment: TaskComment
  formatRelativeTime: (date: string) => string 
}) {
  return (
    <div className="relative flex gap-4">
      <Image
        alt={`${comment.user.firstName} ${comment.user.lastName}`}
        className="w-8 h-8 rounded-full z-10 ring-4 ring-surface-container-lowest"
        src={comment.user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${comment.user.id}`}
        width={32}
        height={32}
        unoptimized
      />
      <div className="flex-1 bg-surface-container-low rounded-lg p-4">
        <div className="flex justify-between items-center mb-1">
          <span className="text-sm font-bold">{comment.user.firstName} {comment.user.lastName}</span>
          <span className="text-xs text-outline">{formatRelativeTime(comment.createdAt)}</span>
        </div>
        <p className="text-sm text-on-surface-variant whitespace-pre-wrap">{comment.content}</p>
      </div>
    </div>
  )
})

// Activity Item Component
const ActivityItem = memo(function ActivityItem({ 
  activity, 
  formatRelativeTime 
}: { 
  activity: TaskActivity
  formatRelativeTime: (date: string) => string 
}) {
  const getActivityDescription = () => {
    switch (activity.type) {
      case 'TASK_CREATED':
        return 'created this task'
      case 'TASK_STATUS_CHANGED':
        return (
          <>
            moved this task from{' '}
            <span className="px-2 py-0.5 bg-surface-container-highest rounded text-xs">{activity.oldValue?.replace('_', ' ')}</span>
            {' '}to{' '}
            <span className="px-2 py-0.5 bg-primary-container/20 text-primary rounded text-xs">{activity.newValue?.replace('_', ' ')}</span>
          </>
        )
      case 'TASK_ASSIGNED':
        return activity.newValue ? 'assigned this task' : 'unassigned this task'
      case 'TASK_COMMENTED':
        return 'added a comment'
      case 'TASK_UPDATED':
        try {
          const meta = activity.metadata ? JSON.parse(activity.metadata) : {}
          return `updated the ${meta.field || 'task'}`
        } catch {
          return 'updated this task'
        }
      default:
        return 'made changes'
    }
  }
  
  return (
    <div className="relative flex gap-4 items-center">
      <div className="w-8 h-8 rounded-full bg-surface-container-high flex items-center justify-center z-10 ring-4 ring-surface-container-lowest">
        <span className="material-symbols-outlined text-sm">{ACTIVITY_ICONS[activity.type] || 'info'}</span>
      </div>
      <div className="flex-1">
        <p className="text-sm text-on-surface-variant">
          <span className="font-semibold text-on-surface">{activity.user.firstName} {activity.user.lastName}</span>
          {' '}{getActivityDescription()}
        </p>
        <span className="text-xs text-outline">{formatRelativeTime(activity.createdAt)}</span>
      </div>
    </div>
  )
})

export const TaskDetailDrawer = memo(TaskDetailDrawerComponent)
export default TaskDetailDrawer
