export interface UserDTO {
  id: string
  email: string
  firstName: string
  lastName: string
  avatar?: string
  createdAt: string
  updatedAt: string
}

export interface UserProfile extends UserDTO {
  workspaces: WorkspaceDTO[]
}

export interface WorkspaceDTO {
  id: string
  name: string
  slug: string
  avatar?: string
  plan: 'free' | 'pro' | 'enterprise'
  createdAt: string
}

export interface UpdateProfileRequest {
  firstName?: string
  lastName?: string
  avatar?: string
}

export interface ChangePasswordRequest {
  currentPassword: string
  newPassword: string
}

export interface SessionDTO {
  id: string
  userAgent: string | null
  ipAddress: string | null
  deviceType: string | null
  browser: string | null
  os: string | null
  location: string | null
  lastActiveAt: string
  createdAt: string
  isCurrent: boolean
}

export interface RevokeSessionsResponse {
  message: string
  count: number
}
