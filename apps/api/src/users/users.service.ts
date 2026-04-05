import { Injectable, Logger, BadRequestException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import * as bcrypt from 'bcrypt'

export interface UpdateProfileDto {
  firstName?: string
  lastName?: string
  avatar?: string
}

export interface ChangePasswordDto {
  currentPassword: string
  newPassword: string
}

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name)

  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string) {
    this.logger.debug(`Finding user by id: ${id}`)
    return this.prisma.user.findUnique({
      where: { id },
    })
  }

  async findByEmail(email: string) {
    this.logger.debug(`Finding user by email: ${email}`)
    return this.prisma.user.findUnique({
      where: { email },
    })
  }

  async findAll(skip = 0, take = 10) {
    this.logger.debug(`Finding all users with skip: ${skip}, take: ${take}`)
    return this.prisma.user.findMany({
      skip,
      take,
    })
  }

  async findByTenantId(tenantId: string) {
    this.logger.debug(`Finding users for tenant: ${tenantId}`)
    return this.prisma.user.findMany({
      where: {
        memberships: {
          some: { tenantId },
        },
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        avatar: true,
        memberships: {
          where: { tenantId },
          select: {
            id: true,
            role: true,
            joinedAt: true,
          },
        },
      },
    })
  }

  async findByIdInTenant(id: string, tenantId: string) {
    this.logger.debug(`Finding user ${id} in tenant ${tenantId}`)
    return this.prisma.user.findFirst({
      where: {
        id,
        memberships: {
          some: { tenantId },
        },
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        avatar: true,
        memberships: {
          where: { tenantId },
          select: {
            id: true,
            role: true,
            joinedAt: true,
          },
        },
      },
    })
  }

  async updateProfile(userId: string, data: UpdateProfileDto) {
    this.logger.debug(`Updating profile for user ${userId}`)
    
    const updateData: any = {}
    if (data.firstName !== undefined) updateData.firstName = data.firstName
    if (data.lastName !== undefined) updateData.lastName = data.lastName
    if (data.avatar !== undefined) updateData.avatar = data.avatar

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    return user
  }

  async changePassword(userId: string, data: ChangePasswordDto) {
    this.logger.debug(`Changing password for user ${userId}`)

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { password: true },
    })

    if (!user) {
      throw new BadRequestException('User not found')
    }

    const isCurrentPasswordValid = await bcrypt.compare(data.currentPassword, user.password)
    if (!isCurrentPasswordValid) {
      throw new BadRequestException('Current password is incorrect')
    }

    const hashedPassword = await bcrypt.hash(data.newPassword, 12)

    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    })

    return { message: 'Password changed successfully' }
  }

  async getFullProfile(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        avatar: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
        memberships: {
          include: {
            tenant: {
              select: {
                id: true,
                name: true,
                slug: true,
                logo: true,
                plan: true,
              },
            },
          },
        },
      },
    })
  }
}
