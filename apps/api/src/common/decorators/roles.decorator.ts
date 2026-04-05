import { SetMetadata } from '@nestjs/common'

export type MembershipRole = 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER'

export const ROLES_KEY = 'roles'

export const Roles = (...roles: MembershipRole[]) => SetMetadata(ROLES_KEY, roles)

export const RequireOwner = () => Roles('OWNER')
export const RequireAdmin = () => Roles('OWNER', 'ADMIN')
export const RequireMember = () => Roles('OWNER', 'ADMIN', 'MEMBER')
export const RequireViewer = () => Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
