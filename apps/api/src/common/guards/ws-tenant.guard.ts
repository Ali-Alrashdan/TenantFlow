import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common'
import { WsException } from '@nestjs/websockets'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../prisma/prisma.service'
import { Socket } from 'socket.io'

export interface WsAuthenticatedSocket extends Socket {
  user: {
    userId: string
    email: string
  }
  tenant?: {
    tenantId: string
    role: 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER'
  }
}

@Injectable()
export class WsTenantGuard implements CanActivate {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const client = context.switchToWs().getClient<WsAuthenticatedSocket>()
    const data = context.switchToWs().getData()

    const token = this.extractToken(client)
    if (!token) {
      throw new WsException('Authentication required')
    }

    try {
      const payload = this.jwtService.verify(token, {
        secret: this.configService.get('JWT_SECRET'),
      })

      client.user = {
        userId: payload.sub,
        email: payload.email,
      }
    } catch {
      throw new WsException('Invalid or expired token')
    }

    const tenantId = data?.tenantId || client.handshake?.query?.tenantId

    if (!tenantId) {
      throw new WsException('Missing tenantId')
    }

    const membership = await this.prisma.membership.findUnique({
      where: {
        userId_tenantId: {
          userId: client.user.userId,
          tenantId: tenantId as string,
        },
      },
    })

    if (!membership) {
      throw new WsException('Access denied: You are not a member of this tenant')
    }

    client.tenant = {
      tenantId: membership.tenantId,
      role: membership.role as 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER',
    }

    return true
  }

  private extractToken(client: Socket): string | null {
    const authHeader = client.handshake?.headers?.authorization
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7)
    }

    const token = client.handshake?.auth?.token
    if (token) {
      return token
    }

    return client.handshake?.query?.token as string | null
  }
}
