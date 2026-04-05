import { Injectable, Logger } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { DashboardStats, DashboardSummary, ActivityFeedItem, ProjectPreview } from '@shared/types'
import { logDashboard } from '../common/utils/structured-logger'

@Injectable()
export class DashboardService {
  private readonly logger = new Logger(DashboardService.name)

  constructor(private prisma: PrismaService) {}

  async getStats(tenantId: string): Promise<DashboardStats> {
    this.logger.debug(`Getting dashboard stats for tenant: ${tenantId}`)

    const now = new Date()
    const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000)

    const [
      totalProjects,
      openTasks,
      urgentTasks,
      dueSoonTasks,
      activeMembers,
      completedTasks,
      totalTasks,
    ] = await Promise.all([
      this.prisma.project.count({
        where: { tenantId, status: 'active' },
      }),
      this.prisma.task.count({
        where: {
          tenantId,
          status: { in: ['TODO', 'IN_PROGRESS'] },
        },
      }),
      this.prisma.task.count({
        where: {
          tenantId,
          priority: 'URGENT',
          status: { in: ['TODO', 'IN_PROGRESS'] },
        },
      }),
      this.prisma.task.count({
        where: {
          tenantId,
          status: { in: ['TODO', 'IN_PROGRESS'] },
          dueDate: {
            gte: now,
            lte: threeDaysFromNow,
          },
        },
      }),
      this.prisma.membership.count({
        where: { tenantId },
      }),
      this.prisma.task.count({
        where: { tenantId, status: 'DONE' },
      }),
      this.prisma.task.count({
        where: { tenantId },
      }),
    ])

    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

    logDashboard('GET_STATS', '', tenantId, 'SUCCESS', { totalProjects, openTasks, urgentTasks, activeMembers, completionRate })
    return {
      totalProjects,
      openTasks,
      urgentTasks,
      dueSoonTasks,
      activeMembers,
      completionRate,
    }
  }

  async getSummary(tenantId: string): Promise<DashboardSummary> {
    this.logger.debug(`Getting dashboard summary for tenant: ${tenantId}`)

    const [stats, activeProjects, recentActivity] = await Promise.all([
      this.getStats(tenantId),
      this.getActiveProjectsPreview(tenantId),
      this.getRecentActivity(tenantId),
    ])

    return {
      stats,
      activeProjects,
      recentActivity,
    }
  }

  async getActiveProjectsPreview(tenantId: string, limit = 5): Promise<ProjectPreview[]> {
    this.logger.debug(`Getting active projects preview for tenant: ${tenantId}`)

    const projects = await this.prisma.project.findMany({
      where: { tenantId, status: 'active' },
      take: limit,
      orderBy: { updatedAt: 'desc' },
    })

    return Promise.all(
      projects.map(async (project) => {
        const [total, todo, inProgress, done] = await Promise.all([
          this.prisma.task.count({ where: { projectId: project.id } }),
          this.prisma.task.count({ where: { projectId: project.id, status: 'TODO' } }),
          this.prisma.task.count({ where: { projectId: project.id, status: 'IN_PROGRESS' } }),
          this.prisma.task.count({ where: { projectId: project.id, status: 'DONE' } }),
        ])

        const progress = total > 0 ? Math.round((done / total) * 100) : 0

        return {
          id: project.id,
          name: project.name,
          icon: project.icon,
          color: project.color,
          progress,
          taskCounts: { total, todo, inProgress, done },
        }
      }),
    )
  }

  async getRecentActivity(tenantId: string, limit = 10): Promise<ActivityFeedItem[]> {
    this.logger.debug(`Getting recent activity for tenant: ${tenantId}`)

    const activities = await this.prisma.taskActivity.findMany({
      where: { tenantId },
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
        task: {
          select: {
            id: true,
            title: true,
            projectId: true,
            project: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    })

    return activities.map((activity) => ({
      id: activity.id,
      type: activity.type,
      description: this.getActivityDescription(activity.type, activity.oldValue, activity.newValue),
      userId: activity.userId,
      user: {
        id: activity.user.id,
        firstName: activity.user.firstName,
        lastName: activity.user.lastName,
        avatar: activity.user.avatar,
      },
      taskId: activity.taskId,
      task: {
        id: activity.task.id,
        title: activity.task.title,
      },
      projectId: activity.task.projectId,
      project: {
        id: activity.task.project.id,
        name: activity.task.project.name,
      },
      metadata: activity.metadata ? JSON.parse(activity.metadata) : null,
      createdAt: activity.createdAt.toISOString(),
    }))
  }

  private getActivityDescription(type: string, oldValue: string | null, newValue: string | null): string {
    const descriptions: Record<string, string> = {
      TASK_CREATED: 'created a new task',
      TASK_UPDATED: 'updated the task',
      TASK_STATUS_CHANGED: `changed status from ${oldValue || 'unknown'} to ${newValue || 'unknown'}`,
      TASK_ASSIGNED: newValue ? `assigned the task to a team member` : 'unassigned the task',
      TASK_COMMENTED: 'commented on the task',
      TASK_DELETED: 'deleted the task',
      PROJECT_CREATED: 'created a new project',
      PROJECT_UPDATED: 'updated the project',
      MEMBER_ADDED: 'added a new member',
      MEMBER_REMOVED: 'removed a member',
    }

    return descriptions[type] || 'performed an action'
  }
}
