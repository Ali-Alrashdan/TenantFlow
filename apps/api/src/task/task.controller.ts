import { Controller, Get, UseGuards, Param } from '@nestjs/common'
import { TaskService } from './task.service'
import { JwtAuthGuard } from '../auth/guards'
import { TenantGuard } from '../common/guards/tenant.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { TenantId } from '../common/decorators/tenant.decorator'
import { Roles } from '../common/decorators/roles.decorator'
import { TenantService } from '../common/services/tenant.service'

@Controller('api/tasks')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
export class TaskController {
  constructor(
    private taskService: TaskService,
    private tenantService: TenantService,
  ) {}

  @Get('project/:projectId')
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getProjectTasks(
    @TenantId() tenantId: string,
    @Param('projectId') projectId: string,
  ) {
    await this.tenantService.validateProjectAccess(tenantId, projectId)
    return this.taskService.getTasks(projectId)
  }

  @Get(':id')
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getTask(
    @TenantId() tenantId: string,
    @Param('id') id: string,
  ) {
    await this.tenantService.validateTaskAccess(tenantId, id)
    return this.taskService.getTask(id)
  }
}
