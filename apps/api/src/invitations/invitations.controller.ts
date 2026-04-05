import { Controller, Get, Post, Delete, Param, UseGuards, Body, ForbiddenException } from '@nestjs/common'
import { InvitationsService } from './invitations.service'
import { JwtAuthGuard } from '../auth/guards'
import { TenantGuard } from '../common/guards/tenant.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { TenantId, Tenant, TenantContext, SkipTenantGuard } from '../common/decorators/tenant.decorator'
import { Roles } from '../common/decorators/roles.decorator'
import { CurrentUser, CurrentUserData } from '../common/decorators/current-user.decorator'

type MemberRole = 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER'

@Controller('invitations')
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Get()
  @UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
  @Roles('OWNER', 'ADMIN')
  async getInvitations(@TenantId() tenantId: string) {
    return this.invitationsService.findByTenantId(tenantId)
  }

  @Post()
  @UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
  @Roles('OWNER', 'ADMIN')
  async createInvitation(
    @TenantId() tenantId: string,
    @Tenant() tenant: TenantContext,
    @CurrentUser() user: CurrentUserData,
    @Body() data: { email: string; role: MemberRole },
  ) {
    if (data.role === 'OWNER' && tenant.role !== 'OWNER') {
      throw new ForbiddenException('Only owners can invite new owners')
    }

    if (data.role === 'ADMIN' && tenant.role !== 'OWNER' && tenant.role !== 'ADMIN') {
      throw new ForbiddenException('Only owners and admins can invite admins')
    }

    return this.invitationsService.createInvitation(
      tenantId,
      user.userId,
      data.email,
      data.role,
    )
  }

  @Get('token/:token')
  @UseGuards(JwtAuthGuard)
  @SkipTenantGuard()
  async getInvitationByToken(@Param('token') token: string) {
    return this.invitationsService.findByToken(token)
  }

  @Post('accept')
  @UseGuards(JwtAuthGuard)
  @SkipTenantGuard()
  async acceptInvitation(
    @CurrentUser() user: CurrentUserData,
    @Body() data: { token: string },
  ) {
    return this.invitationsService.acceptInvitation(data.token, user.userId)
  }

  @Post(':id/resend')
  @UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
  @Roles('OWNER', 'ADMIN')
  async resendInvitation(
    @TenantId() tenantId: string,
    @Param('id') id: string,
  ) {
    return this.invitationsService.resendInvitation(id, tenantId)
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
  @Roles('OWNER', 'ADMIN')
  async cancelInvitation(
    @TenantId() tenantId: string,
    @Param('id') id: string,
  ) {
    return this.invitationsService.cancelInvitation(id, tenantId)
  }
}
