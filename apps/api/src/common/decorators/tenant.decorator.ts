import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common'

export const TENANT_KEY = 'tenant'

export interface TenantContext {
  tenantId: string
  userId: string
  role: 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER'
}

export const Tenant = createParamDecorator(
  (data: keyof TenantContext | undefined, ctx: ExecutionContext): TenantContext | string => {
    const request = ctx.switchToHttp().getRequest()
    const tenant = request.tenant as TenantContext

    if (data) {
      return tenant[data]
    }

    return tenant
  },
)

export const TenantId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest()
    return request.tenant?.tenantId
  },
)

export const SkipTenantGuard = () => SetMetadata('skipTenantGuard', true)
