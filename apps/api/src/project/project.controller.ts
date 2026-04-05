import { Controller, Get, UseGuards, Param } from '@nestjs/common'
import { ProjectService } from './project.service'
import { JwtAuthGuard } from '../auth/guards'
import { TenantGuard } from '../common/guards/tenant.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { TenantId } from '../common/decorators/tenant.decorator'
import { Roles } from '../common/decorators/roles.decorator'
import { TenantService } from '../common/services/tenant.service'

@Controller('api/projects')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
export class ProjectController {
  constructor(
    private projectService: ProjectService,
    private tenantService: TenantService,
  ) {}

  @Get()
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getProjects(@TenantId() tenantId: string) {
    return this.projectService.getProjects(tenantId)
  }

  @Get(':id')
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getProject(
    @TenantId() tenantId: string,
    @Param('id') id: string,
  ) {
    await this.tenantService.validateProjectAccess(tenantId, id)
    return this.projectService.getProject(id)
  }
}
