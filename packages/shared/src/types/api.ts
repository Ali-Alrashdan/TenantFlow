export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: {
    code: string
    message: string
    details?: Record<string, unknown>
  }
  timestamp: string
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface DashboardStats {
  totalProjects: number
  openTasks: number
  urgentTasks: number
  dueSoonTasks: number
  activeMembers: number
  completionRate: number
}

export interface ProjectPreview {
  id: string
  name: string
  icon: string | null
  color: string | null
  progress: number
  taskCounts: {
    total: number
    todo: number
    inProgress: number
    done: number
  }
}

export interface ActivityFeedItem {
  id: string
  type: string
  description: string
  userId: string
  user: {
    id: string
    firstName: string
    lastName: string
    avatar: string | null
  }
  taskId: string
  task: {
    id: string
    title: string
  }
  projectId: string
  project: {
    id: string
    name: string
  }
  metadata: Record<string, unknown> | null
  createdAt: string
}

export interface DashboardSummary {
  stats: DashboardStats
  activeProjects: ProjectPreview[]
  recentActivity: ActivityFeedItem[]
}
