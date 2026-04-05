import { Controller, Get, Post, Put, Delete, Param, UseGuards, Body, ForbiddenException, Query } from '@nestjs/common'
import { TenantsService } from './tenants.service'
import { JwtAuthGuard } from '../auth/guards'
import { TenantGuard } from '../common/guards/tenant.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { TenantId, SkipTenantGuard } from '../common/decorators/tenant.decorator'
import { CurrentUser, CurrentUserData } from '../common/decorators/current-user.decorator'
import { Roles } from '../common/decorators/roles.decorator'
import { TenantService } from '../common/services/tenant.service'
import { ProjectsService } from '../projects/projects.service'

@Controller('tenants')
export class TenantsController {
  constructor(
    private readonly tenantsService: TenantsService,
    private readonly tenantService: TenantService,
    private readonly projectsService: ProjectsService,
  ) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  @SkipTenantGuard()
  async getTenants(@CurrentUser() user: CurrentUserData) {
    return this.tenantsService.findByUserId(user.userId)
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @SkipTenantGuard()
  async createTenant(
    @CurrentUser() user: CurrentUserData,
    @Body() data: { name: string; slug: string; logo?: string },
  ) {
    return this.tenantsService.create(data, user.userId)
  }

  @Get('current')
  @UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getCurrentTenant(@TenantId() tenantId: string) {
    return this.tenantsService.findById(tenantId)
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getTenant(
    @TenantId() tenantId: string,
    @Param('id') id: string,
  ) {
    if (tenantId !== id) {
      throw new ForbiddenException('Access denied: Cannot access other tenants')
    }
    return this.tenantsService.findById(id)
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
  @Roles('OWNER', 'ADMIN')
  async updateTenant(
    @TenantId() tenantId: string,
    @Param('id') id: string,
    @Body() data: { name?: string; slug?: string; logo?: string; plan?: string },
  ) {
    if (tenantId !== id) {
      throw new ForbiddenException('Access denied: Cannot modify other tenants')
    }
    return this.tenantsService.update(id, data)
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
  @Roles('OWNER')
  async deleteTenant(
    @TenantId() tenantId: string,
    @Param('id') id: string,
  ) {
    if (tenantId !== id) {
      throw new ForbiddenException('Access denied: Cannot delete other tenants')
    }
    return this.tenantsService.delete(id)
  }

  @Get(':id/projects')
  @UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getTenantProjects(
    @TenantId() tenantId: string,
    @Param('id') id: string,
    @Query('page') page = 1,
    @Query('pageSize') pageSize = 10,
    @Query('status') status?: string,
  ) {
    if (tenantId !== id) {
      throw new ForbiddenException('Access denied: Cannot access other tenants')
    }
    return this.projectsService.findByTenantId(
      id,
      Number(page),
      Number(pageSize),
      status,
    )
  }
}
