export interface ProjectCreateRequest {
  name: string
  description?: string
  icon?: string
  category?: string
}

export interface ProjectUpdateRequest {
  name?: string
  description?: string
  icon?: string
  category?: string
  status?: 'active' | 'archived'
}

export interface ProjectDTO {
  id: string
  workspaceId: string
  name: string
  description?: string
  icon?: string
  category?: string
  status: 'active' | 'archived'
  progress: number
  createdAt: string
  updatedAt: string
  members: ProjectMember[]
  taskCounts?: {
    total: number
    todo: number
    inProgress: number
    done: number
  }
}

export interface ProjectMember {
  id: string
  userId: string
  projectId: string
  role: 'owner' | 'lead' | 'member'
  user: {
    id: string
    email: string
    firstName: string
    lastName: string
    avatar?: string
  }
}
