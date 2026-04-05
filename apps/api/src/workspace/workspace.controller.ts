import { Controller, Get, UseGuards, Param, ForbiddenException } from '@nestjs/common'
import { WorkspaceService } from './workspace.service'
import { JwtAuthGuard } from '../auth/guards'
import { TenantGuard } from '../common/guards/tenant.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { TenantId, SkipTenantGuard } from '../common/decorators/tenant.decorator'
import { CurrentUser, CurrentUserData } from '../common/decorators/current-user.decorator'
import { Roles } from '../common/decorators/roles.decorator'

@Controller('api/workspaces')
@UseGuards(JwtAuthGuard)
export class WorkspaceController {
  constructor(private workspaceService: WorkspaceService) {}

  @Get()
  @SkipTenantGuard()
  async getWorkspaces(@CurrentUser() user: CurrentUserData) {
    return this.workspaceService.getWorkspaces(user.userId)
  }

  @Get(':id')
  @UseGuards(TenantGuard, RolesGuard)
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getWorkspace(
    @TenantId() tenantId: string,
    @Param('id') id: string,
  ) {
    if (tenantId !== id) {
      throw new ForbiddenException('Access denied: Cannot access other workspaces')
    }
    return this.workspaceService.getWorkspace(id)
  }
}
