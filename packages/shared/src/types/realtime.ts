import { TaskDTO, TaskComment, TaskStatus } from './task'
import { UserSummary } from './task'

// ============================================
// REALTIME EVENT TYPES
// ============================================

export type RealtimeEventType =
  | 'project:joined'
  | 'board:refresh'
  | 'task:created'
  | 'task:updated'
  | 'task:moved'
  | 'task:deleted'
  | 'task:commented'
  | 'tasks:reordered'
  | 'presence:updated'
  | 'user:joined'
  | 'user:left'

// ============================================
// PRESENCE TYPES
// ============================================

export interface PresenceInfo {
  userId: string
  userName: string
  joinedAt: string
  lastHeartbeat: string
}

export interface PresenceUpdatePayload {
  tenantId: string
  projectId: string
  viewers: PresenceInfo[]
  action: 'joined' | 'left' | 'heartbeat'
  userId: string
  userName?: string
  timestamp: string
}

// ============================================
// TASK EVENT PAYLOADS
// ============================================

export interface TaskCreatedPayload {
  tenantId: string
  projectId: string
  taskId: string
  task: TaskDTO
  triggeredBy: string
  timestamp: string
}

export interface TaskUpdatedPayload {
  tenantId: string
  projectId: string
  taskId: string
  task: TaskDTO
  changes: {
    title?: string
    description?: string
    status?: TaskStatus
    priority?: string
    assigneeId?: string | null
    dueDate?: string | null
  }
  triggeredBy: string
  timestamp: string
}

export interface TaskMovedPayload {
  tenantId: string
  projectId: string
  taskId: string
  task: TaskDTO
  fromStatus: TaskStatus
  toStatus: TaskStatus
  fromPosition: number
  toPosition: number
  triggeredBy: string
  timestamp: string
}

export interface TaskDeletedPayload {
  tenantId: string
  projectId: string
  taskId: string
  triggeredBy: string
  timestamp: string
}

export interface TaskCommentedPayload {
  tenantId: string
  projectId: string
  taskId: string
  comment: TaskComment
  triggeredBy: string
  timestamp: string
}

export interface TasksReorderedPayload {
  tenantId: string
  projectId: string
  taskIds: string[]
  status: TaskStatus
  tasks: TaskDTO[]
  triggeredBy: string
  timestamp: string
}

// ============================================
// PROJECT/BOARD EVENT PAYLOADS
// ============================================

export interface ProjectJoinedPayload {
  tenantId: string
  projectId: string
  userId: string
  viewers: PresenceInfo[]
  timestamp: string
}

export interface BoardRefreshPayload {
  tenantId: string
  projectId: string
  reason: 'reconnect' | 'sync' | 'force'
  timestamp: string
}

// ============================================
// BOARD EVENT (REDIS PUB/SUB)
// ============================================

export type BoardEventType =
  | 'task-created'
  | 'task-updated'
  | 'task-moved'
  | 'task-deleted'
  | 'task-commented'
  | 'tasks-reordered'
  | 'user-joined'
  | 'user-left'
  | 'presence-updated'

export interface BoardEvent {
  type: BoardEventType
  tenantId: string
  projectId: string
  taskId?: string
  taskIds?: string[]
  data: Record<string, any>
  triggeredBy: string
  timestamp: string
}

// ============================================
// CLIENT -> SERVER MESSAGES
// ============================================

export interface JoinTenantMessage {
  tenantId: string
}

export interface LeaveTenantMessage {
  tenantId: string
}

export interface JoinProjectMessage {
  tenantId: string
  projectId: string
}

export interface LeaveProjectMessage {
  tenantId: string
  projectId: string
}

export interface HeartbeatMessage {
  tenantId: string
  projectId: string
}

export interface GetViewersMessage {
  tenantId: string
  projectId: string
}

// ============================================
// SERVER -> CLIENT RESPONSE TYPES
// ============================================

export interface JoinTenantResponse {
  success: boolean
  roomId: string
}

export interface JoinProjectResponse {
  success: boolean
  roomId: string
  viewers: PresenceInfo[]
}

export interface GetViewersResponse {
  success: boolean
  viewers: PresenceInfo[]
}

export interface HeartbeatResponse {
  success: boolean
}
