import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  UseGuards,
  Req,
} from '@nestjs/common'
import { Request } from 'express'
import { SessionsService, SessionInfo } from './sessions.service'
import { JwtAuthGuard } from '../auth/guards'
import { CurrentUser, CurrentUserData } from '../common/decorators/current-user.decorator'
import { SkipTenantGuard } from '../common/decorators/tenant.decorator'

@Controller('sessions')
@UseGuards(JwtAuthGuard)
@SkipTenantGuard()
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Get()
  async getSessions(
    @CurrentUser() user: CurrentUserData,
    @Req() req: Request,
  ): Promise<SessionInfo[]> {
    const currentToken = this.extractToken(req)
    return this.sessionsService.getUserSessions(user.userId, currentToken)
  }

  @Delete(':sessionId')
  async revokeSession(
    @CurrentUser() user: CurrentUserData,
    @Param('sessionId') sessionId: string,
  ): Promise<{ message: string }> {
    await this.sessionsService.revokeSession(user.userId, sessionId)
    return { message: 'Session revoked successfully' }
  }

  @Post('revoke-all')
  async revokeAllSessions(
    @CurrentUser() user: CurrentUserData,
    @Req() req: Request,
  ): Promise<{ message: string; count: number }> {
    const currentToken = this.extractToken(req)
    const count = await this.sessionsService.revokeAllSessions(user.userId, currentToken)
    return { message: 'All other sessions revoked', count }
  }

  @Post('revoke-all-including-current')
  async revokeAllSessionsIncludingCurrent(
    @CurrentUser() user: CurrentUserData,
  ): Promise<{ message: string; count: number }> {
    const count = await this.sessionsService.revokeAllSessions(user.userId)
    return { message: 'All sessions revoked', count }
  }

  private extractToken(req: Request): string | undefined {
    const authHeader = req.headers.authorization
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7)
    }
    return undefined
  }
}
