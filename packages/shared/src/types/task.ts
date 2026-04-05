export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE'
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'

export type ActivityType =
  | 'TASK_CREATED'
  | 'TASK_UPDATED'
  | 'TASK_STATUS_CHANGED'
  | 'TASK_ASSIGNED'
  | 'TASK_COMMENTED'
  | 'TASK_DELETED'
  | 'TASK_PRIORITY_CHANGED'
  | 'TASK_TITLE_CHANGED'
  | 'TASK_DESCRIPTION_CHANGED'

export interface UserSummary {
  id: string
  email: string
  firstName: string
  lastName: string
  avatar?: string
}

export interface TaskCreateRequest {
  title: string
  description?: string
  projectId: string
  status?: TaskStatus
  priority?: TaskPriority
  assigneeId?: string
  dueDate?: string
}

export interface TaskUpdateRequest {
  title?: string
  description?: string
  status?: TaskStatus
  priority?: TaskPriority
  assigneeId?: string | null
  dueDate?: string | null
  version: number
}

export interface TaskMoveRequest {
  targetStatus: TaskStatus
  targetPosition: number
  version: number
}

export interface TaskReorderRequest {
  taskIds: string[]
  status: TaskStatus
}

export interface TaskAssignRequest {
  assigneeId: string | null
  version: number
}

export interface TaskCommentCreateRequest {
  content: string
}

export interface TaskComment {
  id: string
  taskId: string
  userId: string
  content: string
  createdAt: string
  updatedAt: string
  user: UserSummary
}

export interface TaskActivity {
  id: string
  taskId: string
  userId: string
  type: ActivityType
  oldValue?: string
  newValue?: string
  metadata?: string
  createdAt: string
  user: UserSummary
}

export interface TaskDTO {
  id: string
  projectId: string
  title: string
  description?: string
  status: TaskStatus
  priority: TaskPriority
  position: number
  version: number
  assigneeId?: string
  assignee?: UserSummary
  dueDate?: string
  createdAt: string
  updatedAt: string
  commentCount?: number
  attachmentCount?: number
}

export interface TaskDetailDTO extends TaskDTO {
  comments: TaskComment[]
  activities: TaskActivity[]
}

export interface BoardColumn {
  status: TaskStatus
  tasks: TaskDTO[]
}

export interface BoardDTO {
  projectId: string
  columns: BoardColumn[]
}
