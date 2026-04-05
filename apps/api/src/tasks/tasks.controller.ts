import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Param,
  UseGuards,
  Query,
  Body,
  HttpCode,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common'
import { TasksService } from './tasks.service'
import { JwtAuthGuard } from '../auth/guards'
import { TenantGuard } from '../common/guards/tenant.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { TenantId } from '../common/decorators/tenant.decorator'
import { Roles } from '../common/decorators/roles.decorator'
import { CurrentUser } from '../common/decorators/current-user.decorator'
import { TenantService } from '../common/services/tenant.service'

type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE'
type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'

interface CreateTaskDto {
  title: string
  description?: string
  status?: TaskStatus
  priority?: TaskPriority
  assigneeId?: string
  dueDate?: string
}

interface UpdateTaskDto {
  title?: string
  description?: string
  status?: TaskStatus
  priority?: TaskPriority
  assigneeId?: string | null
  dueDate?: string | null
  version: number
}

interface MoveTaskDto {
  targetStatus: TaskStatus
  targetPosition: number
  version: number
}

interface ReorderTasksDto {
  taskIds: string[]
  status: TaskStatus
}

interface AssignTaskDto {
  assigneeId: string | null
  version: number
}

interface CreateCommentDto {
  content: string
}

@Controller('tasks')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
export class TasksController {
  constructor(
    private readonly tasksService: TasksService,
    private readonly tenantService: TenantService,
  ) {}

  @Get()
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getTenantTasks(
    @TenantId() tenantId: string,
    @Query('skip') skip = 0,
    @Query('take') take = 50,
  ) {
    return this.tasksService.findByTenantId(tenantId, Number(skip), Number(take))
  }

  @Get('project/:projectId')
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getProjectTasks(
    @TenantId() tenantId: string,
    @Param('projectId') projectId: string,
    @Query('skip') skip = 0,
    @Query('take') take = 100,
  ) {
    await this.tenantService.validateProjectAccess(tenantId, projectId)
    return this.tasksService.findByProjectId(projectId, Number(skip), Number(take))
  }

  @Get('project/:projectId/board')
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getBoardView(
    @TenantId() tenantId: string,
    @Param('projectId') projectId: string,
  ) {
    await this.tenantService.validateProjectAccess(tenantId, projectId)
    return this.tasksService.getBoardView(projectId)
  }

  @Get(':id')
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getTask(
    @TenantId() tenantId: string,
    @Param('id') id: string,
  ) {
    await this.tenantService.validateTaskAccess(tenantId, id)
    const task = await this.tasksService.findById(id)
    if (!task) {
      throw new NotFoundException(`Task ${id} not found`)
    }
    return task
  }

  @Get(':id/details')
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getTaskDetails(
    @TenantId() tenantId: string,
    @Param('id') id: string,
  ) {
    await this.tenantService.validateTaskAccess(tenantId, id)
    const task = await this.tasksService.findByIdWithDetails(id)
    if (!task) {
      throw new NotFoundException(`Task ${id} not found`)
    }
    return task
  }

  @Get(':id/comments')
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getTaskComments(
    @TenantId() tenantId: string,
    @Param('id') id: string,
  ) {
    await this.tenantService.validateTaskAccess(tenantId, id)
    return this.tasksService.getComments(id)
  }

  @Get(':id/activities')
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getTaskActivities(
    @TenantId() tenantId: string,
    @Param('id') id: string,
    @Query('take') take = 50,
  ) {
    await this.tenantService.validateTaskAccess(tenantId, id)
    return this.tasksService.getActivities(id, Number(take))
  }

  @Post('project/:projectId')
  @Roles('OWNER', 'ADMIN', 'MEMBER')
  async createTask(
    @TenantId() tenantId: string,
    @CurrentUser('userId') userId: string,
    @Param('projectId') projectId: string,
    @Body() dto: CreateTaskDto,
  ) {
    await this.tenantService.validateProjectAccess(tenantId, projectId)
    return this.tasksService.create(tenantId, projectId, userId, {
      title: dto.title,
      description: dto.description,
      status: dto.status,
      priority: dto.priority,
      assigneeId: dto.assigneeId,
      dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
    })
  }

  @Put(':id')
  @Roles('OWNER', 'ADMIN', 'MEMBER')
  async updateTask(
    @TenantId() tenantId: string,
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateTaskDto,
  ) {
    await this.tenantService.validateTaskAccess(tenantId, id)
    return this.tasksService.update(tenantId, id, userId, {
      title: dto.title,
      description: dto.description,
      status: dto.status,
      priority: dto.priority,
      assigneeId: dto.assigneeId,
      dueDate: dto.dueDate !== undefined ? (dto.dueDate ? new Date(dto.dueDate) : null) : undefined,
      version: dto.version,
    })
  }

  @Patch(':id/move')
  @Roles('OWNER', 'ADMIN', 'MEMBER')
  async moveTask(
    @TenantId() tenantId: string,
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: MoveTaskDto,
  ) {
    await this.tenantService.validateTaskAccess(tenantId, id)
    return this.tasksService.moveTask(tenantId, id, userId, {
      targetStatus: dto.targetStatus,
      targetPosition: dto.targetPosition,
      version: dto.version,
    })
  }

  @Patch('project/:projectId/reorder')
  @Roles('OWNER', 'ADMIN', 'MEMBER')
  async reorderTasks(
    @TenantId() tenantId: string,
    @CurrentUser('userId') userId: string,
    @Param('projectId') projectId: string,
    @Body() dto: ReorderTasksDto,
  ) {
    await this.tenantService.validateProjectAccess(tenantId, projectId)
    return this.tasksService.reorderTasks(tenantId, projectId, userId, dto.taskIds, dto.status)
  }

  @Patch(':id/assign')
  @Roles('OWNER', 'ADMIN', 'MEMBER')
  async assignTask(
    @TenantId() tenantId: string,
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: AssignTaskDto,
  ) {
    await this.tenantService.validateTaskAccess(tenantId, id)
    return this.tasksService.assignUser(tenantId, id, userId, dto.assigneeId, dto.version)
  }

  @Post(':id/comments')
  @Roles('OWNER', 'ADMIN', 'MEMBER')
  async addComment(
    @TenantId() tenantId: string,
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: CreateCommentDto,
  ) {
    await this.tenantService.validateTaskAccess(tenantId, id)
    return this.tasksService.addComment(tenantId, id, userId, dto.content)
  }

  @Patch(':id/archive')
  @Roles('OWNER', 'ADMIN', 'MEMBER')
  async archiveTask(
    @TenantId() tenantId: string,
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
  ) {
    await this.tenantService.validateTaskAccess(tenantId, id)
    return this.tasksService.archive(tenantId, id, userId)
  }

  @Delete(':id')
  @Roles('OWNER', 'ADMIN')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteTask(
    @TenantId() tenantId: string,
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
  ) {
    await this.tenantService.validateTaskAccess(tenantId, id)
    await this.tasksService.delete(tenantId, id, userId)
  }
}
