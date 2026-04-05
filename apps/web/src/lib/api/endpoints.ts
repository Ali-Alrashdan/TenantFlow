import apiClient from './client'
import type {
  LoginRequest,
  RegisterRequest,
  AuthResponse,
  AuthUserDTO,
  TenantMembershipDTO,
} from '@shared/types'
import type {
  ProjectDTO,
  ProjectCreateRequest,
  ProjectUpdateRequest,
} from '@shared/types'
import type {
  TaskDTO,
  TaskDetailDTO,
  TaskCreateRequest,
  TaskUpdateRequest,
  TaskMoveRequest,
  TaskCommentCreateRequest,
  TaskComment,
  BoardDTO,
  TaskStatus,
} from '@shared/types'
import type {
  WorkspaceMember,
  MemberWithStats,
  MemberStats,
  MemberRole,
  InvitationDTO,
  InvitationListResponse,
} from '@shared/types'
import type {
  UserDTO,
  UpdateProfileRequest,
  ChangePasswordRequest,
  SessionDTO,
  RevokeSessionsResponse,
} from '@shared/types'

// ============================================
// AUTH ENDPOINTS
// ============================================

export const authApi = {
  login: (data: LoginRequest) =>
    apiClient.post<AuthResponse>('/auth/login', data),

  register: (data: RegisterRequest) =>
    apiClient.post<AuthResponse>('/auth/register', data),

  logout: () => apiClient.post<void>('/auth/logout'),

  me: () => apiClient.get<AuthUserDTO>('/auth/me'),

  refresh: () => apiClient.post<AuthResponse>('/auth/refresh'),
}

// ============================================
// TENANT ENDPOINTS
// ============================================

export const tenantApi = {
  list: () => apiClient.get<TenantMembershipDTO[]>('/tenants'),

  get: (tenantId: string) =>
    apiClient.get<TenantMembershipDTO>(`/tenants/${tenantId}`),

  getMembers: (tenantId: string) =>
    apiClient.get<WorkspaceMember[]>(`/tenants/${tenantId}/members`),

  inviteMember: (tenantId: string, email: string, role: string) =>
    apiClient.post(`/tenants/${tenantId}/invites`, { email, role }),

  removeMember: (tenantId: string, memberId: string) =>
    apiClient.delete(`/tenants/${tenantId}/members/${memberId}`),

  updateMemberRole: (tenantId: string, memberId: string, role: string) =>
    apiClient.patch(`/tenants/${tenantId}/members/${memberId}`, { role }),
}

// ============================================
// MEMBERS ENDPOINTS
// ============================================

export const membersApi = {
  list: (tenantId: string, withStats = true) =>
    apiClient.get<MemberWithStats[]>(
      '/members',
      { withStats: withStats.toString() },
      { 'x-tenant-id': tenantId }
    ),

  getStats: (tenantId: string) =>
    apiClient.get<MemberStats>(
      '/members/stats',
      undefined,
      { 'x-tenant-id': tenantId }
    ),

  search: (tenantId: string, query: string) =>
    apiClient.get<MemberWithStats[]>(
      '/members/search',
      { q: query },
      { 'x-tenant-id': tenantId }
    ),

  get: (tenantId: string, memberId: string) =>
    apiClient.get<MemberWithStats>(
      `/members/${memberId}`,
      undefined,
      { 'x-tenant-id': tenantId }
    ),

  updateRole: (tenantId: string, memberId: string, role: MemberRole) =>
    apiClient.patch<MemberWithStats>(
      `/members/${memberId}/role`,
      { role },
      { 'x-tenant-id': tenantId }
    ),

  remove: (tenantId: string, memberId: string) =>
    apiClient.delete(
      `/members/${memberId}`,
      { 'x-tenant-id': tenantId }
    ),
}

// ============================================
// INVITATIONS ENDPOINTS
// ============================================

export const invitationsApi = {
  list: (tenantId: string) =>
    apiClient.get<InvitationListResponse>(
      '/invitations',
      undefined,
      { 'x-tenant-id': tenantId }
    ),

  create: (tenantId: string, email: string, role: MemberRole) =>
    apiClient.post<InvitationDTO>(
      '/invitations',
      { email, role },
      { 'x-tenant-id': tenantId }
    ),

  getByToken: (token: string) =>
    apiClient.get<InvitationDTO>(`/invitations/token/${token}`),

  accept: (token: string) =>
    apiClient.post('/invitations/accept', { token }),

  resend: (tenantId: string, invitationId: string) =>
    apiClient.post<InvitationDTO>(
      `/invitations/${invitationId}/resend`,
      undefined,
      { 'x-tenant-id': tenantId }
    ),

  cancel: (tenantId: string, invitationId: string) =>
    apiClient.delete(
      `/invitations/${invitationId}`,
      { 'x-tenant-id': tenantId }
    ),
}

// ============================================
// PROJECT ENDPOINTS
// ============================================

export interface ProjectListResponse {
  data: ProjectDTO[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export const projectApi = {
  list: (tenantId: string) =>
    apiClient.get<ProjectListResponse>(
      `/tenants/${tenantId}/projects`,
      undefined,
      { 'x-tenant-id': tenantId }
    ),

  get: (tenantId: string, projectId: string) =>
    apiClient.get<ProjectDTO>(
      `/tenants/${tenantId}/projects/${projectId}`,
      undefined,
      { 'x-tenant-id': tenantId }
    ),

  create: (tenantId: string, data: ProjectCreateRequest) =>
    apiClient.post<ProjectDTO>(
      `/tenants/${tenantId}/projects`,
      data,
      { 'x-tenant-id': tenantId }
    ),

  update: (tenantId: string, projectId: string, data: ProjectUpdateRequest) =>
    apiClient.patch<ProjectDTO>(
      `/tenants/${tenantId}/projects/${projectId}`,
      data,
      { 'x-tenant-id': tenantId }
    ),

  delete: (tenantId: string, projectId: string) =>
    apiClient.delete(
      `/tenants/${tenantId}/projects/${projectId}`,
      { 'x-tenant-id': tenantId }
    ),
}

// ============================================
// TASK ENDPOINTS
// ============================================

export const taskApi = {
  getBoard: (tenantId: string, projectId: string) =>
    apiClient.get<BoardDTO>(
      `/tasks/project/${projectId}/board`,
      undefined,
      { 'x-tenant-id': tenantId }
    ),

  list: (tenantId: string, projectId: string) =>
    apiClient.get<TaskDTO[]>(
      `/tasks/project/${projectId}`,
      undefined,
      { 'x-tenant-id': tenantId }
    ),

  get: (tenantId: string, taskId: string) =>
    apiClient.get<TaskDetailDTO>(
      `/tasks/${taskId}/details`,
      undefined,
      { 'x-tenant-id': tenantId }
    ),

  create: (tenantId: string, projectId: string, data: TaskCreateRequest) =>
    apiClient.post<TaskDTO>(
      `/tasks/project/${projectId}`,
      data,
      { 'x-tenant-id': tenantId }
    ),

  update: (tenantId: string, taskId: string, data: TaskUpdateRequest) =>
    apiClient.put<TaskDTO>(
      `/tasks/${taskId}`,
      data,
      { 'x-tenant-id': tenantId }
    ),

  move: (
    tenantId: string,
    taskId: string,
    data: TaskMoveRequest
  ) =>
    apiClient.patch<TaskDTO>(
      `/tasks/${taskId}/move`,
      data,
      { 'x-tenant-id': tenantId }
    ),

  reorder: (
    tenantId: string,
    projectId: string,
    taskIds: string[],
    status: TaskStatus
  ) =>
    apiClient.patch<TaskDTO[]>(
      `/tasks/project/${projectId}/reorder`,
      { taskIds, status },
      { 'x-tenant-id': tenantId }
    ),

  delete: (tenantId: string, taskId: string) =>
    apiClient.delete(
      `/tasks/${taskId}`,
      { 'x-tenant-id': tenantId }
    ),

  addComment: (
    tenantId: string,
    taskId: string,
    data: TaskCommentCreateRequest
  ) =>
    apiClient.post<TaskComment>(
      `/tasks/${taskId}/comments`,
      data,
      { 'x-tenant-id': tenantId }
    ),
}

// ============================================
// STATS ENDPOINTS
// ============================================

export const statsApi = {
  getDashboard: (tenantId: string) =>
    apiClient.get<DashboardStats>(`/tenants/${tenantId}/stats/dashboard`),
}

export interface DashboardStats {
  totalProjects: number
  openTasks: number
  urgentTasks: number
  activeMembers: number
  projectsChange?: number
}

// ============================================
// USER PROFILE ENDPOINTS
// ============================================

export const userApi = {
  getProfile: () =>
    apiClient.get<UserDTO>('/users/me/profile'),

  updateProfile: (data: UpdateProfileRequest) =>
    apiClient.patch<UserDTO>('/users/me/profile', data),

  changePassword: (data: ChangePasswordRequest) =>
    apiClient.post<{ message: string }>('/users/me/change-password', data),
}

// ============================================
// SESSION ENDPOINTS
// ============================================

export const sessionApi = {
  list: () =>
    apiClient.get<SessionDTO[]>('/sessions'),

  revoke: (sessionId: string) =>
    apiClient.delete<{ message: string }>(`/sessions/${sessionId}`),

  revokeAll: () =>
    apiClient.post<RevokeSessionsResponse>('/sessions/revoke-all'),

  revokeAllIncludingCurrent: () =>
    apiClient.post<RevokeSessionsResponse>('/sessions/revoke-all-including-current'),
}
