import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { PrismaService } from '../../prisma/prisma.service'
import { TenantContext } from '../decorators/tenant.decorator'
import { logTenant } from '../utils/structured-logger'

export const X_TENANT_ID_HEADER = 'x-tenant-id'

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const skipTenantGuard = this.reflector.getAllAndOverride<boolean>('skipTenantGuard', [
      context.getHandler(),
      context.getClass(),
    ])

    if (skipTenantGuard) {
      return true
    }

    const request = context.switchToHttp().getRequest()
    const user = request.user

    if (!user?.userId) {
      throw new ForbiddenException('Authentication required')
    }

    const tenantId = request.headers[X_TENANT_ID_HEADER]

    if (!tenantId) {
      throw new BadRequestException('Missing x-tenant-id header')
    }

    const membership = await this.prisma.membership.findUnique({
      where: {
        userId_tenantId: {
          userId: user.userId,
          tenantId: tenantId,
        },
      },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    })

    if (!membership) {
      logTenant('TENANT_ACCESS', user.userId, tenantId, 'FAILURE', undefined, 'Not a member of tenant')
      throw new ForbiddenException('Access denied: You are not a member of this tenant')
    }

    logTenant('TENANT_ACCESS', user.userId, tenantId, 'SUCCESS', { role: membership.role })

    const tenantContext: TenantContext = {
      tenantId: membership.tenantId,
      userId: user.userId,
      role: membership.role as 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER',
    }

    request.tenant = tenantContext
    request.membership = membership

    return true
  }
}
