export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  email: string
  password: string
  firstName: string
  lastName: string
}

export interface TenantMembershipDTO {
  id: string
  tenantId: string
  role: 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER'
  tenant: {
    id: string
    name: string
    slug: string
    logo?: string
    plan: string
  }
}

export interface AuthUserDTO {
  id: string
  email: string
  firstName: string
  lastName: string
  avatar?: string
  memberships: TenantMembershipDTO[]
}

export interface AuthResponse {
  accessToken: string
  user: AuthUserDTO
}

export interface AuthPayload {
  sub: string
  email: string
  iat?: number
  exp?: number
}
