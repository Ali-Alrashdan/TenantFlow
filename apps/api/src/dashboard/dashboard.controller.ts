import { Controller, Get, Query, UseGuards } from '@nestjs/common'
import { DashboardService } from './dashboard.service'
import { JwtAuthGuard } from '../auth/guards'
import { TenantGuard } from '../common/guards/tenant.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { TenantId } from '../common/decorators/tenant.decorator'
import { Roles } from '../common/decorators/roles.decorator'

@Controller('dashboard')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
export class DashboardController {
  constructor(private dashboardService: DashboardService) {}

  @Get('summary')
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getSummary(@TenantId() tenantId: string) {
    return this.dashboardService.getSummary(tenantId)
  }

  @Get('stats')
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getStats(@TenantId() tenantId: string) {
    return this.dashboardService.getStats(tenantId)
  }

  @Get('activity')
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getRecentActivity(
    @TenantId() tenantId: string,
    @Query('limit') limit = 10,
  ) {
    return this.dashboardService.getRecentActivity(tenantId, Number(limit))
  }

  @Get('projects')
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getActiveProjects(
    @TenantId() tenantId: string,
    @Query('limit') limit = 5,
  ) {
    return this.dashboardService.getActiveProjectsPreview(tenantId, Number(limit))
  }
}
