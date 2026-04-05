import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  ConnectedSocket,
  MessageBody,
  WsException,
} from '@nestjs/websockets'
import { Logger } from '@nestjs/common'
import { Server, Socket } from 'socket.io'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../prisma/prisma.service'
import { RedisService } from '../redis/redis.service'
import { logWebSocket } from '../common/utils/structured-logger'
import {
  BoardEvent,
  PresenceInfo,
  JoinProjectMessage,
  LeaveProjectMessage,
  JoinTenantMessage,
  LeaveTenantMessage,
  HeartbeatMessage,
  GetViewersMessage,
  JoinProjectResponse,
  JoinTenantResponse,
  GetViewersResponse,
  HeartbeatResponse,
} from '@shared/types'

interface AuthenticatedSocket extends Socket {
  user?: {
    userId: string
    email: string
    firstName?: string
    lastName?: string
  }
  tenants?: Map<string, 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER'>
  activeBoards?: Set<string>
}

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  },
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit {
  @WebSocketServer()
  server!: Server

  private readonly logger = new Logger(RealtimeGateway.name)
  private connectedClients = new Map<string, AuthenticatedSocket>()
  private boardSubscriptions = new Map<string, () => Promise<void>>()

  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    private prisma: PrismaService,
    private redis: RedisService,
  ) {}

  afterInit() {
    this.logger.log('WebSocket Gateway initialized')
  }

  async handleConnection(client: AuthenticatedSocket) {
    this.logger.debug(`Client attempting connection: ${client.id}`)

    try {
      const token = this.extractToken(client)
      if (!token) {
        this.logger.warn(`Client ${client.id} connection rejected: No token`)
        client.emit('error', { message: 'Authentication required' })
        client.disconnect()
        return
      }

      const payload = this.jwtService.verify(token, {
        secret: this.configService.get('JWT_SECRET'),
      })

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, email: true, firstName: true, lastName: true },
      })

      if (!user) {
        this.logger.warn(`Client ${client.id} connection rejected: User not found`)
        client.emit('error', { message: 'User not found' })
        client.disconnect()
        return
      }

      client.user = {
        userId: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      }
      client.activeBoards = new Set()

      logWebSocket('CONNECTION', user.id, undefined, 'SUCCESS', { clientId: client.id })

      const memberships = await this.prisma.membership.findMany({
        where: { userId: payload.sub },
        select: { tenantId: true, role: true },
      })

      client.tenants = new Map(
        memberships.map((m) => [m.tenantId, m.role as 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER']),
      )

      this.connectedClients.set(client.id, client)
      this.logger.debug(`Client ${client.id} authenticated as user ${payload.sub}`)
    } catch (error) {
      this.logger.warn(`Client ${client.id} connection rejected: Invalid token`)
      logWebSocket('CONNECTION', undefined, undefined, 'FAILURE', { clientId: client.id }, 'Invalid token')
      client.emit('error', { message: 'Invalid or expired token' })
      client.disconnect()
    }
  }

  async handleDisconnect(client: AuthenticatedSocket) {
    this.logger.debug(`Client disconnected: ${client.id}`)
    logWebSocket('DISCONNECT', client.user?.userId, undefined, 'SUCCESS', { clientId: client.id })
    
    if (client.user && client.activeBoards) {
      for (const boardKey of client.activeBoards) {
        const [tenantId, projectId] = boardKey.split(':')
        if (tenantId && projectId) {
          await this.redis.leaveBoard(tenantId, projectId, client.user.userId)
        }
      }
    }
    
    this.connectedClients.delete(client.id)
  }

  @SubscribeMessage('join-tenant')
  async handleJoinTenant(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: JoinTenantMessage,
  ): Promise<JoinTenantResponse> {
    if (!client.user) {
      throw new WsException('Authentication required')
    }

    if (!client.tenants?.has(data.tenantId)) {
      throw new WsException('Access denied: You are not a member of this tenant')
    }

    const roomId = `tenant:${data.tenantId}`
    this.logger.debug(`Client ${client.id} joining tenant room ${roomId}`)
    client.join(roomId)

    logWebSocket('JOIN_TENANT', client.user.userId, data.tenantId, 'SUCCESS', { roomId })
    return { success: true, roomId }
  }

  @SubscribeMessage('leave-tenant')
  handleLeaveTenant(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: LeaveTenantMessage,
  ) {
    const roomId = `tenant:${data.tenantId}`
    this.logger.debug(`Client ${client.id} leaving tenant room ${roomId}`)
    client.leave(roomId)

    return { success: true }
  }

  @SubscribeMessage('join-project')
  async handleJoinProject(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: JoinProjectMessage,
  ): Promise<JoinProjectResponse> {
    if (!client.user) {
      throw new WsException('Authentication required')
    }

    if (!client.tenants?.has(data.tenantId)) {
      throw new WsException('Access denied: You are not a member of this tenant')
    }

    const project = await this.prisma.project.findFirst({
      where: { id: data.projectId, tenantId: data.tenantId },
    })

    if (!project) {
      throw new WsException('Project not found or access denied')
    }

    const roomId = `project:${data.projectId}`
    const boardKey = `${data.tenantId}:${data.projectId}`
    
    this.logger.debug(`Client ${client.id} joining project room ${roomId}`)
    client.join(roomId)
    client.activeBoards?.add(boardKey)

    const userName = `${client.user.firstName || ''} ${client.user.lastName || ''}`.trim() || client.user.email
    const viewers = await this.redis.joinBoard(
      data.tenantId,
      data.projectId,
      client.user.userId,
      userName,
    )

    await this.setupBoardSubscription(data.tenantId, data.projectId)

    this.broadcastPresenceUpdate(data.projectId, data.tenantId, viewers, 'joined', client.user.userId, userName)

    client.emit('project:joined', {
      tenantId: data.tenantId,
      projectId: data.projectId,
      userId: client.user.userId,
      viewers,
      timestamp: new Date().toISOString(),
    })

    logWebSocket('JOIN_PROJECT', client.user.userId, data.tenantId, 'SUCCESS', { projectId: data.projectId, viewerCount: viewers.length })
    return { success: true, roomId, viewers }
  }

  @SubscribeMessage('leave-project')
  async handleLeaveProject(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: LeaveProjectMessage,
  ) {
    if (!client.user) {
      throw new WsException('Authentication required')
    }

    const roomId = `project:${data.projectId}`
    const boardKey = `${data.tenantId}:${data.projectId}`
    
    this.logger.debug(`Client ${client.id} leaving project room ${roomId}`)
    client.leave(roomId)
    client.activeBoards?.delete(boardKey)

    await this.redis.leaveBoard(data.tenantId, data.projectId, client.user.userId)

    const viewers = await this.redis.getBoardViewers(data.tenantId, data.projectId)
    this.broadcastPresenceUpdate(data.projectId, data.tenantId, viewers, 'left', client.user.userId)

    return { success: true }
  }

  @SubscribeMessage('heartbeat')
  async handleHeartbeat(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: HeartbeatMessage,
  ): Promise<HeartbeatResponse> {
    if (!client.user) {
      throw new WsException('Authentication required')
    }

    await this.redis.heartbeat(data.tenantId, data.projectId, client.user.userId)
    return { success: true }
  }

  @SubscribeMessage('get-viewers')
  async handleGetViewers(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: GetViewersMessage,
  ): Promise<GetViewersResponse> {
    if (!client.user) {
      throw new WsException('Authentication required')
    }

    if (!client.tenants?.has(data.tenantId)) {
      throw new WsException('Access denied: You are not a member of this tenant')
    }

    const viewers = await this.redis.getBoardViewers(data.tenantId, data.projectId)
    return { success: true, viewers }
  }

  @SubscribeMessage('task-update')
  async handleTaskUpdate(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { tenantId: string; projectId: string; taskId: string; changes: any },
  ) {
    if (!client.user) {
      throw new WsException('Authentication required')
    }

    const role = client.tenants?.get(data.tenantId)
    if (!role) {
      throw new WsException('Access denied: You are not a member of this tenant')
    }

    if (role === 'VIEWER') {
      throw new WsException('Access denied: Viewers cannot update tasks')
    }

    const task = await this.prisma.task.findFirst({
      where: { id: data.taskId, tenantId: data.tenantId, projectId: data.projectId },
    })

    if (!task) {
      throw new WsException('Task not found or access denied')
    }

    const roomId = `project:${data.projectId}`
    this.logger.debug(`Task update from ${client.id} for task ${data.taskId}`)

    this.server.to(roomId).emit('task-updated', {
      taskId: data.taskId,
      projectId: data.projectId,
      tenantId: data.tenantId,
      changes: data.changes,
      updatedBy: client.user.userId,
      timestamp: new Date().toISOString(),
    })

    return { success: true }
  }

  broadcastToTenant(tenantId: string, event: string, data: any) {
    const roomId = `tenant:${tenantId}`
    this.server.to(roomId).emit(event, {
      ...data,
      timestamp: new Date().toISOString(),
    })
  }

  broadcastToProject(projectId: string, event: string, data: any) {
    const roomId = `project:${projectId}`
    this.server.to(roomId).emit(event, {
      ...data,
      timestamp: new Date().toISOString(),
    })
  }

  private async setupBoardSubscription(tenantId: string, projectId: string): Promise<void> {
    const subscriptionKey = `${tenantId}:${projectId}`
    
    if (this.boardSubscriptions.has(subscriptionKey)) {
      return
    }

    const unsubscribe = await this.redis.subscribeToBoardEvents(
      tenantId,
      projectId,
      (event: BoardEvent) => {
        this.handleBoardEvent(event)
      },
    )

    this.boardSubscriptions.set(subscriptionKey, unsubscribe)
    this.logger.debug(`Subscribed to board events for ${subscriptionKey}`)
  }

  private handleBoardEvent(event: BoardEvent): void {
    const roomId = `project:${event.projectId}`
    
    switch (event.type) {
      case 'task-created':
        this.server.to(roomId).emit('task:created', {
          taskId: event.taskId,
          projectId: event.projectId,
          tenantId: event.tenantId,
          task: event.data.task,
          triggeredBy: event.triggeredBy,
          timestamp: event.timestamp,
        })
        break

      case 'task-updated':
        this.server.to(roomId).emit('task:updated', {
          taskId: event.taskId,
          projectId: event.projectId,
          tenantId: event.tenantId,
          changes: event.data.changes,
          task: event.data.task,
          triggeredBy: event.triggeredBy,
          timestamp: event.timestamp,
        })
        break

      case 'task-moved':
        this.server.to(roomId).emit('task:moved', {
          taskId: event.taskId,
          projectId: event.projectId,
          tenantId: event.tenantId,
          fromStatus: event.data.fromStatus,
          toStatus: event.data.toStatus,
          fromPosition: event.data.fromPosition,
          toPosition: event.data.toPosition,
          task: event.data.task,
          triggeredBy: event.triggeredBy,
          timestamp: event.timestamp,
        })
        break

      case 'task-deleted':
        this.server.to(roomId).emit('task:deleted', {
          taskId: event.taskId,
          projectId: event.projectId,
          tenantId: event.tenantId,
          triggeredBy: event.triggeredBy,
          timestamp: event.timestamp,
        })
        break

      case 'task-commented':
        this.server.to(roomId).emit('task:commented', {
          taskId: event.taskId,
          projectId: event.projectId,
          tenantId: event.tenantId,
          comment: event.data.comment,
          triggeredBy: event.triggeredBy,
          timestamp: event.timestamp,
        })
        break

      case 'tasks-reordered':
        this.server.to(roomId).emit('tasks:reordered', {
          taskIds: event.taskIds,
          projectId: event.projectId,
          tenantId: event.tenantId,
          status: event.data.status,
          tasks: event.data.tasks,
          triggeredBy: event.triggeredBy,
          timestamp: event.timestamp,
        })
        break

      case 'user-joined':
      case 'user-left':
      case 'presence-updated':
        break

      default:
        this.server.to(roomId).emit('board:refresh', {
          tenantId: event.tenantId,
          projectId: event.projectId,
          reason: 'sync',
          timestamp: event.timestamp,
        })
    }
  }

  private broadcastPresenceUpdate(
    projectId: string,
    tenantId: string,
    viewers: PresenceInfo[],
    action: 'joined' | 'left' | 'heartbeat',
    userId: string,
    userName?: string,
  ): void {
    const roomId = `project:${projectId}`
    this.server.to(roomId).emit('presence:updated', {
      tenantId,
      projectId,
      viewers,
      action,
      userId,
      userName,
      timestamp: new Date().toISOString(),
    })
  }

  broadcastBoardRefresh(projectId: string, tenantId: string, reason: 'reconnect' | 'sync' | 'force'): void {
    const roomId = `project:${projectId}`
    this.server.to(roomId).emit('board:refresh', {
      tenantId,
      projectId,
      reason,
      timestamp: new Date().toISOString(),
    })
  }

  private extractToken(client: Socket): string | null {
    const authHeader = client.handshake?.headers?.authorization
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7)
    }

    const token = client.handshake?.auth?.token
    if (token) {
      return token
    }

    return client.handshake?.query?.token as string | null
  }
}
