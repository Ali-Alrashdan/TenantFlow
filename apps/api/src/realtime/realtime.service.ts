import { Injectable, Logger } from '@nestjs/common'
import { RealtimeGateway } from './realtime.gateway'
import {
  TaskDTO,
  TaskComment,
  TaskStatus,
} from '@shared/types'

@Injectable()
export class RealtimeService {
  private readonly logger = new Logger(RealtimeService.name)

  constructor(private readonly gateway: RealtimeGateway) {}

  // ============================================
  // TASK EVENTS
  // ============================================

  notifyTaskCreated(
    tenantId: string,
    projectId: string,
    taskId: string,
    task: TaskDTO,
    triggeredBy: string,
  ): void {
    this.logger.debug(`Notifying task created: ${taskId}`)
    this.gateway.broadcastToProject(projectId, 'task:created', {
      tenantId,
      projectId,
      taskId,
      task,
      triggeredBy,
    })
  }

  notifyTaskUpdated(
    tenantId: string,
    projectId: string,
    taskId: string,
    task: TaskDTO,
    changes: Record<string, any>,
    triggeredBy: string,
  ): void {
    this.logger.debug(`Notifying task updated: ${taskId}`)
    this.gateway.broadcastToProject(projectId, 'task:updated', {
      tenantId,
      projectId,
      taskId,
      task,
      changes,
      triggeredBy,
    })
  }

  notifyTaskMoved(
    tenantId: string,
    projectId: string,
    taskId: string,
    task: TaskDTO,
    fromStatus: TaskStatus,
    toStatus: TaskStatus,
    fromPosition: number,
    toPosition: number,
    triggeredBy: string,
  ): void {
    this.logger.debug(`Notifying task moved: ${taskId} from ${fromStatus} to ${toStatus}`)
    this.gateway.broadcastToProject(projectId, 'task:moved', {
      tenantId,
      projectId,
      taskId,
      task,
      fromStatus,
      toStatus,
      fromPosition,
      toPosition,
      triggeredBy,
    })
  }

  notifyTaskDeleted(
    tenantId: string,
    projectId: string,
    taskId: string,
    triggeredBy: string,
  ): void {
    this.logger.debug(`Notifying task deleted: ${taskId}`)
    this.gateway.broadcastToProject(projectId, 'task:deleted', {
      tenantId,
      projectId,
      taskId,
      triggeredBy,
    })
  }

  notifyTaskCommented(
    tenantId: string,
    projectId: string,
    taskId: string,
    comment: TaskComment,
    triggeredBy: string,
  ): void {
    this.logger.debug(`Notifying task commented: ${taskId}`)
    this.gateway.broadcastToProject(projectId, 'task:commented', {
      tenantId,
      projectId,
      taskId,
      comment,
      triggeredBy,
    })
  }

  notifyTasksReordered(
    tenantId: string,
    projectId: string,
    taskIds: string[],
    status: TaskStatus,
    tasks: TaskDTO[],
    triggeredBy: string,
  ): void {
    this.logger.debug(`Notifying tasks reordered in ${status}: ${taskIds.length} tasks`)
    this.gateway.broadcastToProject(projectId, 'tasks:reordered', {
      tenantId,
      projectId,
      taskIds,
      status,
      tasks,
      triggeredBy,
    })
  }

  // ============================================
  // BOARD EVENTS
  // ============================================

  notifyBoardRefresh(
    tenantId: string,
    projectId: string,
    reason: 'reconnect' | 'sync' | 'force',
  ): void {
    this.logger.debug(`Notifying board refresh: ${projectId} (${reason})`)
    this.gateway.broadcastBoardRefresh(projectId, tenantId, reason)
  }

  // ============================================
  // PROJECT EVENTS
  // ============================================

  notifyProjectUpdate(tenantId: string, projectId: string, data: any): void {
    this.logger.debug(`Notifying project update: ${projectId}`)
    this.gateway.broadcastToTenant(tenantId, 'project:updated', {
      projectId,
      ...data,
    })
  }

  // ============================================
  // MEMBER EVENTS
  // ============================================

  notifyMemberJoined(tenantId: string, userId: string, userName: string): void {
    this.logger.debug(`Notifying member joined: ${userId}`)
    this.gateway.broadcastToTenant(tenantId, 'member:joined', {
      userId,
      userName,
    })
  }

  notifyMemberLeft(tenantId: string, userId: string): void {
    this.logger.debug(`Notifying member left: ${userId}`)
    this.gateway.broadcastToTenant(tenantId, 'member:left', {
      userId,
    })
  }
}
