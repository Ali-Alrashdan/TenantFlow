import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { MembershipRole } from '../decorators/roles.decorator'

@Injectable()
export class TenantService {
  constructor(private prisma: PrismaService) {}

  async validateMembership(
    userId: string,
    tenantId: string,
  ): Promise<{ role: MembershipRole; membershipId: string }> {
    const membership = await this.prisma.membership.findUnique({
      where: {
        userId_tenantId: {
          userId,
          tenantId,
        },
      },
    })

    if (!membership) {
      throw new ForbiddenException('Access denied: You are not a member of this tenant')
    }

    return {
      role: membership.role as MembershipRole,
      membershipId: membership.id,
    }
  }

  async requireRole(
    userId: string,
    tenantId: string,
    requiredRoles: MembershipRole[],
  ): Promise<void> {
    const { role } = await this.validateMembership(userId, tenantId)

    const roleHierarchy: Record<MembershipRole, number> = {
      OWNER: 4,
      ADMIN: 3,
      MEMBER: 2,
      VIEWER: 1,
    }

    const hasRequiredRole = requiredRoles.some(
      (requiredRole) => roleHierarchy[role] >= roleHierarchy[requiredRole],
    )

    if (!hasRequiredRole) {
      throw new ForbiddenException(
        `Access denied: Requires one of the following roles: ${requiredRoles.join(', ')}`,
      )
    }
  }

  async getUserMemberships(userId: string) {
    return this.prisma.membership.findMany({
      where: { userId },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            slug: true,
            logo: true,
            plan: true,
            createdAt: true,
          },
        },
      },
      orderBy: { joinedAt: 'desc' },
    })
  }

  async validateProjectAccess(
    tenantId: string,
    projectId: string,
  ): Promise<void> {
    const project = await this.prisma.project.findFirst({
      where: {
        id: projectId,
        tenantId: tenantId,
      },
    })

    if (!project) {
      throw new NotFoundException('Project not found or access denied')
    }
  }

  async validateTaskAccess(
    tenantId: string,
    taskId: string,
  ): Promise<void> {
    const task = await this.prisma.task.findFirst({
      where: {
        id: taskId,
        tenantId: tenantId,
      },
    })

    if (!task) {
      throw new NotFoundException('Task not found or access denied')
    }
  }

  async ensureResourceBelongsToTenant(
    tenantId: string,
    resourceType: 'project' | 'task' | 'member',
    resourceId: string,
  ): Promise<void> {
    switch (resourceType) {
      case 'project':
        await this.validateProjectAccess(tenantId, resourceId)
        break
      case 'task':
        await this.validateTaskAccess(tenantId, resourceId)
        break
      case 'member':
        const membership = await this.prisma.membership.findFirst({
          where: {
            id: resourceId,
            tenantId: tenantId,
          },
        })
        if (!membership) {
          throw new NotFoundException('Member not found or access denied')
        }
        break
      default:
        throw new Error(`Unknown resource type: ${resourceType}`)
    }
  }
}
