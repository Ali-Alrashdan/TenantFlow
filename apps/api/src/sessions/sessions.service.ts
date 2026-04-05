import { Injectable, Logger, NotFoundException, ForbiddenException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { ConfigService } from '@nestjs/config'
import * as crypto from 'crypto'

export interface SessionInfo {
  id: string
  userAgent: string | null
  ipAddress: string | null
  deviceType: string | null
  browser: string | null
  os: string | null
  location: string | null
  lastActiveAt: Date
  createdAt: Date
  isCurrent: boolean
}

export interface CreateSessionData {
  userId: string
  userAgent?: string
  ipAddress?: string
}

@Injectable()
export class SessionsService {
  private readonly logger = new Logger(SessionsService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async createSession(data: CreateSessionData): Promise<string> {
    const token = crypto.randomBytes(32).toString('hex')
    const expirationDays = this.configService.get<number>('SESSION_EXPIRATION_DAYS', 30)
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + expirationDays)

    const { deviceType, browser, os } = this.parseUserAgent(data.userAgent || '')

    await this.prisma.session.create({
      data: {
        userId: data.userId,
        token,
        userAgent: data.userAgent,
        ipAddress: data.ipAddress,
        deviceType,
        browser,
        os,
        expiresAt,
      },
    })

    this.logger.debug(`Created session for user ${data.userId}`)
    return token
  }

  async validateSession(token: string): Promise<{ userId: string; sessionId: string } | null> {
    const session = await this.prisma.session.findUnique({
      where: { token },
      select: { id: true, userId: true, expiresAt: true, revokedAt: true },
    })

    if (!session) return null
    if (session.revokedAt) return null
    if (session.expiresAt < new Date()) return null

    await this.prisma.session.update({
      where: { id: session.id },
      data: { lastActiveAt: new Date() },
    })

    return { userId: session.userId, sessionId: session.id }
  }

  async getUserSessions(userId: string, currentToken?: string): Promise<SessionInfo[]> {
    const sessions = await this.prisma.session.findMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { lastActiveAt: 'desc' },
      select: {
        id: true,
        token: true,
        userAgent: true,
        ipAddress: true,
        deviceType: true,
        browser: true,
        os: true,
        location: true,
        lastActiveAt: true,
        createdAt: true,
      },
    })

    return sessions.map((session) => ({
      id: session.id,
      userAgent: session.userAgent,
      ipAddress: session.ipAddress,
      deviceType: session.deviceType,
      browser: session.browser,
      os: session.os,
      location: session.location,
      lastActiveAt: session.lastActiveAt,
      createdAt: session.createdAt,
      isCurrent: currentToken ? session.token === currentToken : false,
    }))
  }

  async revokeSession(userId: string, sessionId: string): Promise<void> {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      select: { userId: true },
    })

    if (!session) {
      throw new NotFoundException('Session not found')
    }

    if (session.userId !== userId) {
      throw new ForbiddenException('Cannot revoke another user\'s session')
    }

    await this.prisma.session.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
    })

    this.logger.debug(`Revoked session ${sessionId} for user ${userId}`)
  }

  async revokeAllSessions(userId: string, exceptToken?: string): Promise<number> {
    const where: any = {
      userId,
      revokedAt: null,
    }

    if (exceptToken) {
      where.token = { not: exceptToken }
    }

    const result = await this.prisma.session.updateMany({
      where,
      data: { revokedAt: new Date() },
    })

    this.logger.debug(`Revoked ${result.count} sessions for user ${userId}`)
    return result.count
  }

  async revokeSessionByToken(token: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { token },
      data: { revokedAt: new Date() },
    })
  }

  async cleanupExpiredSessions(): Promise<number> {
    const result = await this.prisma.session.deleteMany({
      where: {
        OR: [
          { expiresAt: { lt: new Date() } },
          { revokedAt: { not: null } },
        ],
      },
    })

    this.logger.debug(`Cleaned up ${result.count} expired/revoked sessions`)
    return result.count
  }

  private parseUserAgent(userAgent: string): { deviceType: string; browser: string; os: string } {
    let deviceType = 'Desktop'
    let browser = 'Unknown'
    let os = 'Unknown'

    if (/mobile/i.test(userAgent)) {
      deviceType = 'Mobile'
    } else if (/tablet/i.test(userAgent)) {
      deviceType = 'Tablet'
    }

    if (/chrome/i.test(userAgent) && !/edge/i.test(userAgent)) {
      browser = 'Chrome'
    } else if (/firefox/i.test(userAgent)) {
      browser = 'Firefox'
    } else if (/safari/i.test(userAgent) && !/chrome/i.test(userAgent)) {
      browser = 'Safari'
    } else if (/edge/i.test(userAgent)) {
      browser = 'Edge'
    } else if (/opera|opr/i.test(userAgent)) {
      browser = 'Opera'
    }

    if (/windows/i.test(userAgent)) {
      os = 'Windows'
    } else if (/macintosh|mac os/i.test(userAgent)) {
      os = 'macOS'
    } else if (/linux/i.test(userAgent)) {
      os = 'Linux'
    } else if (/android/i.test(userAgent)) {
      os = 'Android'
    } else if (/iphone|ipad|ipod/i.test(userAgent)) {
      os = 'iOS'
    }

    return { deviceType, browser, os }
  }
}
