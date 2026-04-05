import { Controller, Post, Get, Body, UseGuards } from '@nestjs/common'
import { AuthService } from './auth.service'
import { RegisterDto, LoginDto } from './dto'
import { JwtAuthGuard } from './guards'
import { AuthResponse, AuthUserDTO } from '@shared/types'
import { CurrentUser, CurrentUserData } from '../common/decorators/current-user.decorator'
import { TenantService } from '../common/services/tenant.service'

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private tenantService: TenantService,
  ) {}

  @Post('register')
  async register(@Body() data: RegisterDto): Promise<AuthResponse> {
    return this.authService.register(data)
  }

  @Post('login')
  async login(@Body() data: LoginDto): Promise<AuthResponse> {
    return this.authService.login(data)
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async me(@CurrentUser() user: CurrentUserData): Promise<AuthUserDTO> {
    return this.authService.getCurrentUser(user.userId)
  }

  @UseGuards(JwtAuthGuard)
  @Get('memberships')
  async getMemberships(@CurrentUser() user: CurrentUserData) {
    return this.tenantService.getUserMemberships(user.userId)
  }
}
