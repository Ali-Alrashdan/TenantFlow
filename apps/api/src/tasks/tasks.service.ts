import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { RedisService } from '../redis/redis.service'
import { BoardEvent } from '@shared/types'
import { logTask, logConcurrency } from '../common/utils/structured-logger'

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE'
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
export type ActivityType =
  | 'TASK_CREATED'
  | 'TASK_UPDATED'
  | 'TASK_STATUS_CHANGED'
  | 'TASK_ASSIGNED'
  | 'TASK_COMMENTED'
  | 'TASK_DELETED'

export interface UserSummary {
  id: string
  email: string
  firstName: string
  lastName: string
  avatar?: string
}

export interface TaskDTO {
  id: string
  projectId: string
  title: string
  description?: string
  status: TaskStatus
  priority: TaskPriority
  position: number
  version: number
  assigneeId?: string
  assignee?: UserSummary
  dueDate?: string
  createdAt: string
  updatedAt: string
  commentCount?: number
  attachmentCount?: number
}

export interface TaskDetailDTO extends TaskDTO {
  comments: TaskCommentDTO[]
  activities: TaskActivityDTO[]
}

export interface TaskCommentDTO {
  id: string
  taskId: string
  userId: string
  content: string
  createdAt: string
  updatedAt: string
  user: UserSummary
}

export interface TaskActivityDTO {
  id: string
  taskId: string
  userId: string
  type: ActivityType
  oldValue?: string
  newValue?: string
  metadata?: string
  createdAt: string
  user: UserSummary
}

export interface BoardColumn {
  status: TaskStatus
  tasks: TaskDTO[]
}

export interface BoardDTO {
  projectId: string
  columns: BoardColumn[]
}

interface CreateTaskInput {
  title: string
  description?: string
  status?: TaskStatus
  priority?: TaskPriority
  assigneeId?: string
  dueDate?: Date
}

interface UpdateTaskInput {
  title?: string
  description?: string
  status?: TaskStatus
  priority?: TaskPriority
  assigneeId?: string | null
  dueDate?: Date | null
  version: number
}

interface MoveTaskInput {
  targetStatus: TaskStatus
  targetPosition: number
  version: number
}

const USER_SELECT = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  avatar: true,
} as const

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  private toTaskDTO(task: any): TaskDTO {
    return {
      id: task.id,
      projectId: task.projectId,
      title: task.title,
      description: task.description ?? undefined,
      status: task.status,
      priority: task.priority,
      position: task.position,
      version: task.version,
      assigneeId: task.assigneeId ?? undefined,
      assignee: task.assignee
        ? {
            id: task.assignee.id,
            email: task.assignee.email,
            firstName: task.assignee.firstName,
            lastName: task.assignee.lastName,
            avatar: task.assignee.avatar ?? undefined,
          }
        : undefined,
      dueDate: task.dueDate?.toISOString(),
      createdAt: task.createdAt.toISOString(),
      updatedAt: task.updatedAt.toISOString(),
      commentCount: task._count?.comments ?? 0,
      attachmentCount: 0,
    }
  }

  private toTaskDetailDTO(task: any): TaskDetailDTO {
    const base = this.toTaskDTO(task)
    return {
      ...base,
      comments: (task.comments || []).map((c: any): TaskCommentDTO => ({
        id: c.id,
        taskId: c.taskId,
        userId: c.userId,
        content: c.content,
        createdAt: c.createdAt.toISOString(),
        updatedAt: c.updatedAt.toISOString(),
        user: {
          id: c.user.id,
          email: c.user.email,
          firstName: c.user.firstName,
          lastName: c.user.lastName,
          avatar: c.user.avatar ?? undefined,
        },
      })),
      activities: (task.activities || []).map((a: any): TaskActivityDTO => ({
        id: a.id,
        taskId: a.taskId,
        userId: a.userId,
        type: a.type,
        oldValue: a.oldValue ?? undefined,
        newValue: a.newValue ?? undefined,
        metadata: a.metadata ?? undefined,
        createdAt: a.createdAt.toISOString(),
        user: {
          id: a.user.id,
          email: a.user.email,
          firstName: a.user.firstName,
          lastName: a.user.lastName,
          avatar: a.user.avatar ?? undefined,
        },
      })),
    }
  }

  async findById(id: string): Promise<TaskDTO | null> {
    this.logger.debug(`Finding task by id: ${id}`)
    const task = await this.prisma.task.findUnique({
      where: { id },
      include: {
        assignee: { select: USER_SELECT },
        _count: { select: { comments: true } },
      },
    })
    return task ? this.toTaskDTO(task) : null
  }

  async findByIdWithDetails(id: string): Promise<TaskDetailDTO | null> {
    this.logger.debug(`Finding task with details by id: ${id}`)
    const task = await this.prisma.task.findUnique({
      where: { id },
      include: {
        assignee: { select: USER_SELECT },
        comments: {
          include: { user: { select: USER_SELECT } },
          orderBy: { createdAt: 'asc' },
        },
        activities: {
          include: { user: { select: USER_SELECT } },
          orderBy: { createdAt: 'desc' },
          take: 50,
        },
      },
    })
    return task ? this.toTaskDetailDTO(task) : null
  }

  async findByProjectId(projectId: string, skip = 0, take = 100): Promise<TaskDTO[]> {
    this.logger.debug(`Finding tasks for project: ${projectId}`)
    const tasks = await this.prisma.task.findMany({
      where: { projectId },
      skip,
      take,
      include: {
        assignee: { select: USER_SELECT },
        _count: { select: { comments: true } },
      },
      orderBy: [{ status: 'asc' }, { position: 'asc' }],
    })
    return tasks.map((t) => this.toTaskDTO(t))
  }

  async getBoardView(projectId: string): Promise<BoardDTO> {
    this.logger.debug(`Getting board view for project: ${projectId}`)

    const tasks = await this.prisma.task.findMany({
      where: { projectId },
      include: {
        assignee: { select: USER_SELECT },
        _count: { select: { comments: true } },
      },
      orderBy: { position: 'asc' },
    })

    const columns: BoardDTO['columns'] = [
      { status: 'TODO', tasks: [] },
      { status: 'IN_PROGRESS', tasks: [] },
      { status: 'DONE', tasks: [] },
    ]

    for (const task of tasks) {
      const column = columns.find((c) => c.status === task.status)
      if (column) {
        column.tasks.push(this.toTaskDTO(task))
      }
    }

    return { projectId, columns }
  }

  async create(
    tenantId: string,
    projectId: string,
    userId: string,
    data: CreateTaskInput,
  ): Promise<TaskDTO> {
    this.logger.debug(`Creating task for project: ${projectId}`)

    const status = data.status || 'TODO'

    const maxPosition = await this.prisma.task.aggregate({
      where: { projectId, status },
      _max: { position: true },
    })

    const position = (maxPosition._max.position ?? -1) + 1

    const task = await this.prisma.$transaction(async (tx) => {
      const newTask = await tx.task.create({
        data: {
          tenantId,
          projectId,
          title: data.title,
          description: data.description,
          status,
          priority: data.priority || 'MEDIUM',
          assigneeId: data.assigneeId,
          dueDate: data.dueDate,
          position,
          version: 1,
        },
        include: {
          assignee: { select: USER_SELECT },
        },
      })

      await tx.taskActivity.create({
        data: {
          tenantId,
          taskId: newTask.id,
          userId,
          type: 'TASK_CREATED',
          newValue: newTask.title,
        },
      })

      if (data.assigneeId) {
        await tx.taskActivity.create({
          data: {
            tenantId,
            taskId: newTask.id,
            userId,
            type: 'TASK_ASSIGNED',
            newValue: data.assigneeId,
          },
        })
      }

      return newTask
    })

    await this.publishBoardEvent({
      type: 'task-created',
      tenantId,
      projectId,
      taskId: task.id,
      data: { task: this.toTaskDTO(task) },
      triggeredBy: userId,
      timestamp: new Date().toISOString(),
    })

    logTask('CREATE', userId, tenantId, task.id, 'SUCCESS', { projectId, title: data.title, status })
    return this.toTaskDTO(task)
  }

  async update(
    tenantId: string,
    taskId: string,
    userId: string,
    data: UpdateTaskInput,
  ): Promise<TaskDTO> {
    this.logger.debug(`Updating task: ${taskId}`)

    const existingTask = await this.prisma.task.findUnique({
      where: { id: taskId },
    })

    if (!existingTask) {
      throw new NotFoundException(`Task ${taskId} not found`)
    }

    if (existingTask.version !== data.version) {
      logConcurrency('VERSION_CONFLICT', tenantId, taskId, 'FAILURE', { expected: data.version, actual: existingTask.version })
      throw new ConflictException(
        `Task has been modified. Expected version ${data.version}, but current version is ${existingTask.version}`,
      )
    }

    const activities: Array<{
      tenantId: string
      taskId: string
      userId: string
      type: ActivityType
      oldValue?: string
      newValue?: string
      metadata?: string
    }> = []

    if (data.title !== undefined && data.title !== existingTask.title) {
      activities.push({
        tenantId,
        taskId,
        userId,
        type: 'TASK_UPDATED',
        oldValue: existingTask.title,
        newValue: data.title,
        metadata: JSON.stringify({ field: 'title' }),
      })
    }

    if (data.description !== undefined && data.description !== existingTask.description) {
      activities.push({
        tenantId,
        taskId,
        userId,
        type: 'TASK_UPDATED',
        oldValue: existingTask.description ?? '',
        newValue: data.description ?? '',
        metadata: JSON.stringify({ field: 'description' }),
      })
    }

    if (data.priority !== undefined && data.priority !== existingTask.priority) {
      activities.push({
        tenantId,
        taskId,
        userId,
        type: 'TASK_UPDATED',
        oldValue: existingTask.priority,
        newValue: data.priority,
        metadata: JSON.stringify({ field: 'priority' }),
      })
    }

    if (data.status !== undefined && data.status !== existingTask.status) {
      activities.push({
        tenantId,
        taskId,
        userId,
        type: 'TASK_STATUS_CHANGED',
        oldValue: existingTask.status,
        newValue: data.status,
      })
    }

    if (data.assigneeId !== undefined && data.assigneeId !== existingTask.assigneeId) {
      activities.push({
        tenantId,
        taskId,
        userId,
        type: 'TASK_ASSIGNED',
        oldValue: existingTask.assigneeId ?? '',
        newValue: data.assigneeId ?? '',
      })
    }

    const { version: _version, ...updateData } = data

    const task = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.task.update({
        where: { id: taskId, version: data.version },
        data: {
          ...updateData,
          version: { increment: 1 },
        },
        include: {
          assignee: { select: USER_SELECT },
          _count: { select: { comments: true } },
        },
      })

      if (activities.length > 0) {
        await tx.taskActivity.createMany({ data: activities })
      }

      return updated
    })

    const taskDTO = this.toTaskDTO(task)

    await this.publishBoardEvent({
      type: 'task-updated',
      tenantId,
      projectId: task.projectId,
      taskId,
      data: { 
        task: taskDTO,
        changes: {
          title: data.title,
          description: data.description,
          status: data.status,
          priority: data.priority,
          assigneeId: data.assigneeId,
        },
      },
      triggeredBy: userId,
      timestamp: new Date().toISOString(),
    })

    logTask('UPDATE', userId, tenantId, taskId, 'SUCCESS', { changes: Object.keys(data).filter(k => k !== 'version') })
    return taskDTO
  }

  async moveTask(
    tenantId: string,
    taskId: string,
    userId: string,
    data: MoveTaskInput,
  ): Promise<TaskDTO> {
    this.logger.debug(`Moving task ${taskId} to ${data.targetStatus} at position ${data.targetPosition}`)

    const lockResource = `board:${tenantId}:move`

    const result = await this.redis.withLock(
      lockResource,
      async () => {
        return this.prisma.$transaction(async (tx) => {
          const task = await tx.task.findUnique({
            where: { id: taskId },
          })

          if (!task) {
            throw new NotFoundException(`Task ${taskId} not found`)
          }

          if (task.version !== data.version) {
            logConcurrency('VERSION_CONFLICT_MOVE', tenantId, taskId, 'FAILURE', { expected: data.version, actual: task.version })
            throw new ConflictException(
              `Task has been modified. Expected version ${data.version}, but current version is ${task.version}`,
            )
          }

          const oldStatus = task.status
          const oldPosition = task.position
          const newStatus = data.targetStatus
          const newPosition = data.targetPosition

          if (oldStatus === newStatus) {
            if (newPosition > oldPosition) {
              await tx.task.updateMany({
                where: {
                  projectId: task.projectId,
                  status: oldStatus,
                  position: { gt: oldPosition, lte: newPosition },
                },
                data: { position: { decrement: 1 } },
              })
            } else if (newPosition < oldPosition) {
              await tx.task.updateMany({
                where: {
                  projectId: task.projectId,
                  status: oldStatus,
                  position: { gte: newPosition, lt: oldPosition },
                },
                data: { position: { increment: 1 } },
              })
            }
          } else {
            await tx.task.updateMany({
              where: {
                projectId: task.projectId,
                status: oldStatus,
                position: { gt: oldPosition },
              },
              data: { position: { decrement: 1 } },
            })

            await tx.task.updateMany({
              where: {
                projectId: task.projectId,
                status: newStatus,
                position: { gte: newPosition },
              },
              data: { position: { increment: 1 } },
            })
          }

          const updated = await tx.task.update({
            where: { id: taskId },
            data: {
              status: newStatus,
              position: newPosition,
              version: { increment: 1 },
            },
            include: {
              assignee: { select: USER_SELECT },
              _count: { select: { comments: true } },
            },
          })

          if (oldStatus !== newStatus) {
            await tx.taskActivity.create({
              data: {
                tenantId,
                taskId,
                userId,
                type: 'TASK_STATUS_CHANGED',
                oldValue: oldStatus,
                newValue: newStatus,
              },
            })
          }

          return updated
        })
      },
      { ttlSeconds: 5, retries: 5, retryDelayMs: 50 },
    )

    if (!result.success) {
      logConcurrency('LOCK_FAILED_MOVE', tenantId, taskId, 'FAILURE', { error: result.error })
      throw new ConflictException(result.error || 'Failed to move task due to concurrent operation')
    }

    logConcurrency('LOCK_ACQUIRED_MOVE', tenantId, taskId, 'SUCCESS', { targetStatus: data.targetStatus, targetPosition: data.targetPosition })
    const movedTask = this.toTaskDTO(result.result!)

    await this.publishBoardEvent({
      type: 'task-moved',
      tenantId,
      projectId: result.result!.projectId,
      taskId,
      data: {
        task: movedTask,
        fromStatus: result.result!.status !== data.targetStatus ? data.targetStatus : result.result!.status,
        toStatus: data.targetStatus,
        fromPosition: data.targetPosition,
        toPosition: data.targetPosition,
      },
      triggeredBy: userId,
      timestamp: new Date().toISOString(),
    })

    logTask('MOVE', userId, tenantId, taskId, 'SUCCESS', { targetStatus: data.targetStatus, targetPosition: data.targetPosition })
    return movedTask
  }

  async reorderTasks(
    tenantId: string,
    projectId: string,
    userId: string,
    taskIds: string[],
    status: TaskStatus,
  ): Promise<TaskDTO[]> {
    this.logger.debug(`Reordering ${taskIds.length} tasks in ${status} column`)

    const lockResource = `board:${tenantId}:reorder:${status}`

    const result = await this.redis.withLock(
      lockResource,
      async () => {
        return this.prisma.$transaction(async (tx) => {
          const tasks = await tx.task.findMany({
            where: {
              id: { in: taskIds },
              projectId,
              status,
            },
          })

          if (tasks.length !== taskIds.length) {
            throw new BadRequestException(
              'Some tasks do not exist or do not belong to the specified column',
            )
          }

          const updates = taskIds.map((id, index) =>
            tx.task.update({
              where: { id },
              data: {
                position: index,
                version: { increment: 1 },
              },
              include: {
                assignee: { select: USER_SELECT },
                _count: { select: { comments: true } },
              },
            }),
          )

          return Promise.all(updates)
        })
      },
      { ttlSeconds: 5, retries: 3, retryDelayMs: 50 },
    )

    if (!result.success) {
      logConcurrency('LOCK_FAILED_REORDER', tenantId, projectId, 'FAILURE', { error: result.error })
      throw new ConflictException(result.error || 'Failed to reorder tasks due to concurrent operation')
    }

    logConcurrency('LOCK_ACQUIRED_REORDER', tenantId, projectId, 'SUCCESS', { status, taskCount: taskIds.length })
    const reorderedTasks = result.result!.map((t) => this.toTaskDTO(t))

    await this.publishBoardEvent({
      type: 'tasks-reordered',
      tenantId,
      projectId,
      taskIds,
      data: {
        status,
        tasks: reorderedTasks,
      },
      triggeredBy: userId,
      timestamp: new Date().toISOString(),
    })

    logTask('REORDER', userId, tenantId, projectId, 'SUCCESS', { status, taskCount: taskIds.length })
    return reorderedTasks
  }

  async assignUser(
    tenantId: string,
    taskId: string,
    userId: string,
    assigneeId: string | null,
    version: number,
  ): Promise<TaskDTO> {
    this.logger.debug(`Assigning user ${assigneeId} to task ${taskId}`)

    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
    })

    if (!task) {
      throw new NotFoundException(`Task ${taskId} not found`)
    }

    if (task.version !== version) {
      logConcurrency('VERSION_CONFLICT_ASSIGN', tenantId, taskId, 'FAILURE', { expected: version, actual: task.version })
      throw new ConflictException(
        `Task has been modified. Expected version ${version}, but current version is ${task.version}`,
      )
    }

    if (assigneeId) {
      const membership = await this.prisma.membership.findFirst({
        where: { tenantId, userId: assigneeId },
      })
      if (!membership) {
        throw new BadRequestException('Assignee is not a member of this tenant')
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const updatedTask = await tx.task.update({
        where: { id: taskId, version },
        data: {
          assigneeId,
          version: { increment: 1 },
        },
        include: {
          assignee: { select: USER_SELECT },
          _count: { select: { comments: true } },
        },
      })

      await tx.taskActivity.create({
        data: {
          tenantId,
          taskId,
          userId,
          type: 'TASK_ASSIGNED',
          oldValue: task.assigneeId ?? '',
          newValue: assigneeId ?? '',
        },
      })

      return updatedTask
    })

    logTask('ASSIGN', userId, tenantId, taskId, 'SUCCESS', { assigneeId })
    return this.toTaskDTO(updated)
  }

  async addComment(
    tenantId: string,
    taskId: string,
    userId: string,
    content: string,
  ): Promise<TaskCommentDTO> {
    this.logger.debug(`Adding comment to task ${taskId}`)

    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
    })

    if (!task) {
      throw new NotFoundException(`Task ${taskId} not found`)
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const comment = await tx.taskComment.create({
        data: {
          taskId,
          userId,
          content,
        },
        include: {
          user: { select: USER_SELECT },
        },
      })

      await tx.taskActivity.create({
        data: {
          tenantId,
          taskId,
          userId,
          type: 'TASK_COMMENTED',
          newValue: content.substring(0, 100),
          metadata: JSON.stringify({ commentId: comment.id }),
        },
      })

      return comment
    })

    const commentDTO: TaskCommentDTO = {
      id: result.id,
      taskId: result.taskId,
      userId: result.userId,
      content: result.content,
      createdAt: result.createdAt.toISOString(),
      updatedAt: result.updatedAt.toISOString(),
      user: {
        id: result.user.id,
        email: result.user.email,
        firstName: result.user.firstName,
        lastName: result.user.lastName,
        avatar: result.user.avatar ?? undefined,
      },
    }

    await this.publishBoardEvent({
      type: 'task-commented',
      tenantId,
      projectId: task.projectId,
      taskId,
      data: { comment: commentDTO },
      triggeredBy: userId,
      timestamp: new Date().toISOString(),
    })

    logTask('COMMENT', userId, tenantId, taskId, 'SUCCESS', { commentId: result.id })
    return commentDTO
  }

  async getComments(taskId: string): Promise<TaskCommentDTO[]> {
    this.logger.debug(`Getting comments for task ${taskId}`)

    const comments = await this.prisma.taskComment.findMany({
      where: { taskId },
      include: {
        user: { select: USER_SELECT },
      },
      orderBy: { createdAt: 'asc' },
    })

    return comments.map((c) => ({
      id: c.id,
      taskId: c.taskId,
      userId: c.userId,
      content: c.content,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
      user: {
        id: c.user.id,
        email: c.user.email,
        firstName: c.user.firstName,
        lastName: c.user.lastName,
        avatar: c.user.avatar ?? undefined,
      },
    }))
  }

  async getActivities(taskId: string, take = 50): Promise<TaskActivityDTO[]> {
    this.logger.debug(`Getting activities for task ${taskId}`)

    const activities = await this.prisma.taskActivity.findMany({
      where: { taskId },
      include: {
        user: { select: USER_SELECT },
      },
      orderBy: { createdAt: 'desc' },
      take,
    })

    return activities.map((a) => ({
      id: a.id,
      taskId: a.taskId,
      userId: a.userId,
      type: a.type as TaskActivityDTO['type'],
      oldValue: a.oldValue ?? undefined,
      newValue: a.newValue ?? undefined,
      metadata: a.metadata ?? undefined,
      createdAt: a.createdAt.toISOString(),
      user: {
        id: a.user.id,
        email: a.user.email,
        firstName: a.user.firstName,
        lastName: a.user.lastName,
        avatar: a.user.avatar ?? undefined,
      },
    }))
  }

  async archive(tenantId: string, taskId: string, userId: string): Promise<TaskDTO> {
    this.logger.debug(`Archiving task: ${taskId}`)

    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
    })

    if (!task) {
      throw new NotFoundException(`Task ${taskId} not found`)
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.task.updateMany({
        where: {
          projectId: task.projectId,
          status: task.status,
          position: { gt: task.position },
        },
        data: { position: { decrement: 1 } },
      })

      const archived = await tx.task.update({
        where: { id: taskId },
        data: {
          status: 'DONE',
          position: -1,
          version: { increment: 1 },
        },
        include: {
          assignee: { select: USER_SELECT },
        },
      })

      await tx.taskActivity.create({
        data: {
          tenantId,
          taskId,
          userId,
          type: 'TASK_DELETED',
          oldValue: task.status,
          metadata: JSON.stringify({ action: 'archived' }),
        },
      })

      return archived
    })

    return this.toTaskDTO(updated)
  }

  async delete(tenantId: string, taskId: string, userId: string): Promise<void> {
    this.logger.debug(`Deleting task: ${taskId}`)

    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
    })

    if (!task) {
      throw new NotFoundException(`Task ${taskId} not found`)
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.task.updateMany({
        where: {
          projectId: task.projectId,
          status: task.status,
          position: { gt: task.position },
        },
        data: { position: { decrement: 1 } },
      })

      await tx.taskActivity.deleteMany({
        where: { taskId },
      })

      await tx.taskComment.deleteMany({
        where: { taskId },
      })

      await tx.task.delete({
        where: { id: taskId },
      })
    })

    await this.publishBoardEvent({
      type: 'task-deleted',
      tenantId,
      projectId: task.projectId,
      taskId,
      data: { status: task.status, position: task.position },
      triggeredBy: userId,
      timestamp: new Date().toISOString(),
    })
  }

  async findByTenantId(tenantId: string, skip = 0, take = 50): Promise<TaskDTO[]> {
    this.logger.debug(`Finding tasks for tenant: ${tenantId}`)
    const tasks = await this.prisma.task.findMany({
      where: { tenantId },
      skip,
      take,
      include: {
        assignee: { select: USER_SELECT },
        _count: { select: { comments: true } },
      },
      orderBy: { createdAt: 'desc' },
    })
    return tasks.map((t) => this.toTaskDTO(t))
  }

  async countByProjectId(projectId: string): Promise<number> {
    this.logger.debug(`Counting tasks for project: ${projectId}`)
    return this.prisma.task.count({
      where: { projectId },
    })
  }

  private async publishBoardEvent(event: BoardEvent): Promise<void> {
    try {
      await this.redis.publishBoardEvent(event)
    } catch (error) {
      this.logger.error(`Failed to publish board event: ${event.type}`, error)
    }
  }
}
