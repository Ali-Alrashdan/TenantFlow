import { Controller, Get, Post, Put, Delete, Param, UseGuards, Query, Body } from '@nestjs/common'
import { ProjectsService } from './projects.service'
import { JwtAuthGuard } from '../auth/guards'
import { TenantGuard } from '../common/guards/tenant.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { TenantId } from '../common/decorators/tenant.decorator'
import { Roles } from '../common/decorators/roles.decorator'
import { CreateProjectDto, UpdateProjectDto } from './dto'

@Controller('projects')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async listProjects(
    @TenantId() tenantId: string,
    @Query('page') page = 1,
    @Query('pageSize') pageSize = 10,
    @Query('status') status?: string,
  ) {
    return this.projectsService.findByTenantId(
      tenantId,
      Number(page),
      Number(pageSize),
      status,
    )
  }

  @Get(':id')
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getProject(
    @TenantId() tenantId: string,
    @Param('id') id: string,
  ) {
    return this.projectsService.findById(tenantId, id)
  }

  @Post()
  @Roles('OWNER', 'ADMIN', 'MEMBER')
  async createProject(
    @TenantId() tenantId: string,
    @Body() data: CreateProjectDto,
  ) {
    return this.projectsService.create(tenantId, data)
  }

  @Put(':id')
  @Roles('OWNER', 'ADMIN', 'MEMBER')
  async updateProject(
    @TenantId() tenantId: string,
    @Param('id') id: string,
    @Body() data: UpdateProjectDto,
  ) {
    return this.projectsService.update(tenantId, id, data)
  }

  @Delete(':id')
  @Roles('OWNER', 'ADMIN')
  async deleteProject(
    @TenantId() tenantId: string,
    @Param('id') id: string,
  ) {
    return this.projectsService.delete(tenantId, id)
  }
}
