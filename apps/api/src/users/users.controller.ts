import { Controller, Get, Patch, Post, Body, Param, UseGuards } from '@nestjs/common'
import { UsersService, UpdateProfileDto, ChangePasswordDto } from './users.service'
import { JwtAuthGuard } from '../auth/guards'
import { TenantGuard } from '../common/guards/tenant.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { TenantId, SkipTenantGuard } from '../common/decorators/tenant.decorator'
import { CurrentUser, CurrentUserData } from '../common/decorators/current-user.decorator'
import { Roles } from '../common/decorators/roles.decorator'

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @SkipTenantGuard()
  async getCurrentUser(@CurrentUser() user: CurrentUserData) {
    return this.usersService.findById(user.userId)
  }

  @Get('me/profile')
  @SkipTenantGuard()
  async getFullProfile(@CurrentUser() user: CurrentUserData) {
    return this.usersService.getFullProfile(user.userId)
  }

  @Patch('me/profile')
  @SkipTenantGuard()
  async updateProfile(
    @CurrentUser() user: CurrentUserData,
    @Body() data: UpdateProfileDto,
  ) {
    return this.usersService.updateProfile(user.userId, data)
  }

  @Post('me/change-password')
  @SkipTenantGuard()
  async changePassword(
    @CurrentUser() user: CurrentUserData,
    @Body() data: ChangePasswordDto,
  ) {
    return this.usersService.changePassword(user.userId, data)
  }

  @Get('tenant')
  @UseGuards(TenantGuard, RolesGuard)
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getTenantUsers(@TenantId() tenantId: string) {
    return this.usersService.findByTenantId(tenantId)
  }

  @Get(':id')
  @UseGuards(TenantGuard, RolesGuard)
  @Roles('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  async getUser(
    @TenantId() tenantId: string,
    @Param('id') id: string,
  ) {
    return this.usersService.findByIdInTenant(id, tenantId)
  }
}
