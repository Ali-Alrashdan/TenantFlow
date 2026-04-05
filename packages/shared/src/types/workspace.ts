export interface WorkspaceCreateRequest {
  name: string
  slug: string
  description?: string
}

export interface WorkspaceUpdateRequest {
  name?: string
  description?: string
  avatar?: string
}

export type MemberRole = 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER'

export interface WorkspaceMember {
  id: string
  userId: string
  workspaceId: string
  role: 'owner' | 'admin' | 'member' | 'guest'
  joinedAt: string
  user: {
    id: string
    email: string
    firstName: string
    lastName: string
    avatar?: string
  }
}

export interface MemberWithStats {
  id: string
  userId: string
  tenantId: string
  role: MemberRole
  joinedAt: string
  updatedAt: string
  user: {
    id: string
    email: string
    firstName: string
    lastName: string
    avatar?: string
  }
  taskCount: number
  isOnline: boolean
  lastActiveAt?: string
}

export interface MemberStats {
  totalMembers: number
  activeNow: number
  totalAssignedTasks: number
  roleDistribution: {
    owners: number
    admins: number
    members: number
    viewers: number
  }
}

export interface InviteMemberRequest {
  email: string
  role: MemberRole
}

export interface UpdateMemberRoleRequest {
  role: MemberRole
}

export interface WorkspaceInvite {
  id: string
  workspaceId: string
  email: string
  role: 'admin' | 'member' | 'guest'
  token: string
  expiresAt: string
  createdAt: string
}

export interface InvitationDTO {
  id: string
  tenantId: string
  email: string
  role: MemberRole
  token: string
  expiresAt: string
  acceptedAt?: string
  createdAt: string
  invitedBy: {
    id: string
    firstName: string
    lastName: string
    email: string
  }
  tenant?: {
    id: string
    name: string
    slug: string
  }
}

export interface InvitationListResponse {
  pending: InvitationDTO[]
  accepted: InvitationDTO[]
}

export interface AcceptInvitationRequest {
  token: string
}
