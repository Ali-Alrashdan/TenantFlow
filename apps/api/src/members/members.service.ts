import { Injectable, Logger } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class MembersService {
  private readonly logger = new Logger(MembersService.name)
  private readonly onlineThresholdMs = 5 * 60 * 1000

  constructor(private readonly prisma: PrismaService) {}

  async findByTenantId(tenantId: string) {
    this.logger.debug(`Finding members for tenant: ${tenantId}`)
    return this.prisma.membership.findMany({
      where: { tenantId },
      include: {
        user: true,
      },
    })
  }

  async findByTenantIdWithStats(tenantId: string) {
    this.logger.debug(`Finding members with stats for tenant: ${tenantId}`)
    
    const members = await this.prisma.membership.findMany({
      where: { tenantId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            avatar: true,
            updatedAt: true,
          },
        },
      },
      orderBy: [
        { role: 'asc' },
        { joinedAt: 'asc' },
      ],
    })

    const taskCounts = await this.prisma.task.groupBy({
      by: ['assigneeId'],
      where: {
        tenantId,
        assigneeId: { in: members.map(m => m.userId) },
        status: { not: 'DONE' },
      },
      _count: { id: true },
    })

    const taskCountMap = new Map(
      taskCounts.map(tc => [tc.assigneeId, tc._count.id])
    )

    const now = Date.now()
    return members.map(member => ({
      id: member.id,
      userId: member.userId,
      tenantId: member.tenantId,
      role: member.role,
      joinedAt: member.joinedAt.toISOString(),
      updatedAt: member.updatedAt.toISOString(),
      user: {
        id: member.user.id,
        email: member.user.email,
        firstName: member.user.firstName,
        lastName: member.user.lastName,
        avatar: member.user.avatar,
      },
      taskCount: taskCountMap.get(member.userId) || 0,
      isOnline: now - member.user.updatedAt.getTime() < this.onlineThresholdMs,
      lastActiveAt: member.user.updatedAt.toISOString(),
    }))
  }

  async getMemberStats(tenantId: string) {
    this.logger.debug(`Getting member stats for tenant: ${tenantId}`)

    const members = await this.prisma.membership.findMany({
      where: { tenantId },
      include: {
        user: {
          select: { updatedAt: true },
        },
      },
    })

    const now = Date.now()
    const activeNow = members.filter(
      m => now - m.user.updatedAt.getTime() < this.onlineThresholdMs
    ).length

    const totalAssignedTasks = await this.prisma.task.count({
      where: {
        tenantId,
        assigneeId: { not: null },
        status: { not: 'DONE' },
      },
    })

    const roleDistribution = {
      owners: members.filter(m => m.role === 'OWNER').length,
      admins: members.filter(m => m.role === 'ADMIN').length,
      members: members.filter(m => m.role === 'MEMBER').length,
      viewers: members.filter(m => m.role === 'VIEWER').length,
    }

    return {
      totalMembers: members.length,
      activeNow,
      totalAssignedTasks,
      roleDistribution,
    }
  }

  async findByTenantAndUserId(tenantId: string, userId: string) {
    this.logger.debug(`Finding member: tenant=${tenantId}, user=${userId}`)
    return this.prisma.membership.findUnique({
      where: {
        userId_tenantId: {
          userId,
          tenantId,
        },
      },
      include: {
        user: true,
      },
    })
  }

  async findById(id: string) {
    this.logger.debug(`Finding member by id: ${id}`)
    return this.prisma.membership.findUnique({
      where: { id },
      include: {
        user: true,
      },
    })
  }

  async updateRole(id: string, role: 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER') {
    this.logger.debug(`Updating member role: ${id} to ${role}`)
    return this.prisma.membership.update({
      where: { id },
      data: { role },
      include: {
        user: true,
      },
    })
  }

  async remove(id: string) {
    this.logger.debug(`Removing member: ${id}`)
    return this.prisma.membership.delete({
      where: { id },
    })
  }

  async addMember(tenantId: string, userId: string, role: 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER' = 'MEMBER') {
    this.logger.debug(`Adding member to tenant: ${tenantId}`)
    return this.prisma.membership.create({
      data: {
        tenantId,
        userId,
        role,
      },
      include: {
        user: true,
      },
    })
  }

  async searchMembers(tenantId: string, query: string) {
    this.logger.debug(`Searching members in tenant ${tenantId}: ${query}`)
    
    if (!query.trim()) {
      return this.findByTenantIdWithStats(tenantId)
    }

    const searchTerm = query.toLowerCase()
    const members = await this.findByTenantIdWithStats(tenantId)
    
    return members.filter(member => 
      member.user.firstName.toLowerCase().includes(searchTerm) ||
      member.user.lastName.toLowerCase().includes(searchTerm) ||
      member.user.email.toLowerCase().includes(searchTerm)
    )
  }

  async countByRole(tenantId: string, role: 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER') {
    this.logger.debug(`Counting ${role}s in tenant: ${tenantId}`)
    return this.prisma.membership.count({
      where: { tenantId, role },
    })
  }
}
