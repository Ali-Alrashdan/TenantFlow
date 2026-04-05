import { Injectable, BadRequestException, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { PrismaService } from '../prisma/prisma.service'
import { AuthResponse, AuthUserDTO } from '@shared/types'
import { RegisterDto, LoginDto } from './dto'
import * as bcrypt from 'bcrypt'
import { logAuth } from '../common/utils/structured-logger'

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async register(data: RegisterDto): Promise<AuthResponse> {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: data.email.toLowerCase() },
    })

    if (existingUser) {
      throw new BadRequestException('Email already in use')
    }

    const hashedPassword = await bcrypt.hash(data.password, 12)

    const user = await this.prisma.user.create({
      data: {
        email: data.email.toLowerCase(),
        password: hashedPassword,
        firstName: data.firstName,
        lastName: data.lastName,
      },
    })

    const accessToken = this.generateToken(user.id, user.email)

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        avatar: user.avatar ?? undefined,
        memberships: [],
      },
    }
  }

  async login(data: LoginDto): Promise<AuthResponse> {
    const user = await this.prisma.user.findUnique({
      where: { email: data.email.toLowerCase() },
      include: {
        memberships: {
          include: {
            tenant: true,
          },
        },
      },
    })

    if (!user) {
      logAuth('LOGIN', undefined, 'FAILURE', { email: data.email }, 'User not found')
      throw new UnauthorizedException('Invalid credentials')
    }

    const isPasswordValid = await bcrypt.compare(data.password, user.password)
    if (!isPasswordValid) {
      logAuth('LOGIN', user.id, 'FAILURE', { email: data.email }, 'Invalid password')
      throw new UnauthorizedException('Invalid credentials')
    }

    const accessToken = this.generateToken(user.id, user.email)

    logAuth('LOGIN', user.id, 'SUCCESS', { email: data.email, tenantCount: user.memberships.length })

    return {
      accessToken,
      user: this.mapUserToAuthDTO(user),
    }
  }

  async getCurrentUser(userId: string): Promise<AuthUserDTO> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        memberships: {
          include: {
            tenant: true,
          },
        },
      },
    })

    if (!user) {
      logAuth('GET_CURRENT_USER', userId, 'FAILURE', undefined, 'User not found')
      throw new UnauthorizedException('User not found')
    }

    logAuth('GET_CURRENT_USER', userId, 'SUCCESS', { email: user.email })
    return this.mapUserToAuthDTO(user)
  }

  private generateToken(userId: string, email: string): string {
    const payload = { sub: userId, email }
    return this.jwtService.sign(payload)
  }

  private mapUserToAuthDTO(user: {
    id: string
    email: string
    firstName: string
    lastName: string
    avatar: string | null
    memberships: Array<{
      id: string
      tenantId: string
      role: string
      tenant: {
        id: string
        name: string
        slug: string
        logo: string | null
        plan: string
      }
    }>
  }): AuthUserDTO {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      avatar: user.avatar ?? undefined,
      memberships: user.memberships.map((m) => ({
        id: m.id,
        tenantId: m.tenantId,
        role: m.role as 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER',
        tenant: {
          id: m.tenant.id,
          name: m.tenant.name,
          slug: m.tenant.slug,
          logo: m.tenant.logo ?? undefined,
          plan: m.tenant.plan,
        },
      })),
    }
  }
}
