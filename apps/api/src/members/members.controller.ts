import { Controller, Get, Post, Put, Patch, Delete, Param, Query, UseGuards, Body, ForbiddenException, BadRequestException } from '@nestjs/common'
import { MembersService } from './members.service'
import { JwtAuthGuard } from '../auth/guards'
import { TenantGuard } from '../common/guards/tenant.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { TenantId, Tenant, TenantContext } from '../common/decorators/tenant.decorator'
import { Roles } from '../common/decorators/roles.decorator'
import { TenantService } from '../common/services/tenant.service'
import { CurrentUser, CurrentUserData } from '../common/decorators/current-user.decorator'

type MemberRole = 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER'

@Controller('members')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
export class MembersController {
  constructor(
    private readonly membersService: MembersService,
    private readonly tenantService: TenantService,
  ) {}

  @Get()
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getTenantMembers(
    @TenantId() tenantId: string,
    @Query('withStats') withStats?: string,
  ) {
    if (withStats === 'true') {
      return this.membersService.findByTenantIdWithStats(tenantId)
    }
    return this.membersService.findByTenantId(tenantId)
  }

  @Get('stats')
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getMemberStats(@TenantId() tenantId: string) {
    return this.membersService.getMemberStats(tenantId)
  }

  @Get('search')
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async searchMembers(
    @TenantId() tenantId: string,
    @Query('q') query: string,
  ) {
    return this.membersService.searchMembers(tenantId, query || '')
  }

  @Get(':id')
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getMember(
    @TenantId() tenantId: string,
    @Param('id') id: string,
  ) {
    await this.tenantService.ensureResourceBelongsToTenant(tenantId, 'member', id)
    return this.membersService.findById(id)
  }

  @Post()
  @Roles('OWNER', 'ADMIN')
  async addMember(
    @TenantId() tenantId: string,
    @Body() data: { userId: string; role?: MemberRole },
  ) {
    return this.membersService.addMember(tenantId, data.userId, data.role)
  }

  @Put(':id/role')
  @Roles('OWNER', 'ADMIN')
  async updateMemberRole(
    @TenantId() tenantId: string,
    @Tenant() tenant: TenantContext,
    @CurrentUser() user: CurrentUserData,
    @Param('id') id: string,
    @Body() data: { role: MemberRole },
  ) {
    await this.tenantService.ensureResourceBelongsToTenant(tenantId, 'member', id)
    
    const targetMember = await this.membersService.findById(id)
    if (!targetMember) {
      throw new BadRequestException('Member not found')
    }

    if (targetMember.userId === user.userId) {
      throw new ForbiddenException('Cannot change your own role')
    }

    if (targetMember.role === 'OWNER' && tenant.role !== 'OWNER') {
      throw new ForbiddenException('Only owners can modify other owners')
    }

    if (data.role === 'OWNER' && tenant.role !== 'OWNER') {
      throw new ForbiddenException('Only owners can promote to owner')
    }
    
    return this.membersService.updateRole(id, data.role)
  }

  @Patch(':id/role')
  @Roles('OWNER', 'ADMIN')
  async patchMemberRole(
    @TenantId() tenantId: string,
    @Tenant() tenant: TenantContext,
    @CurrentUser() user: CurrentUserData,
    @Param('id') id: string,
    @Body() data: { role: MemberRole },
  ) {
    return this.updateMemberRole(tenantId, tenant, user, id, data)
  }

  @Delete(':id')
  @Roles('OWNER', 'ADMIN')
  async removeMember(
    @TenantId() tenantId: string,
    @Tenant() tenant: TenantContext,
    @CurrentUser() user: CurrentUserData,
    @Param('id') id: string,
  ) {
    await this.tenantService.ensureResourceBelongsToTenant(tenantId, 'member', id)
    
    const targetMember = await this.membersService.findById(id)
    if (!targetMember) {
      throw new BadRequestException('Member not found')
    }

    if (targetMember.userId === user.userId) {
      throw new ForbiddenException('Cannot remove yourself from the workspace')
    }

    if (targetMember.role === 'OWNER') {
      if (tenant.role !== 'OWNER') {
        throw new ForbiddenException('Only owners can remove other owners')
      }
      const ownerCount = await this.membersService.countByRole(tenantId, 'OWNER')
      if (ownerCount <= 1) {
        throw new ForbiddenException('Cannot remove the last owner')
      }
    }
    
    return this.membersService.remove(id)
  }
}
