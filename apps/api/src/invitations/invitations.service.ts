import { Injectable, Logger, BadRequestException, NotFoundException, ConflictException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { randomBytes } from 'crypto'

type MemberRole = 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER'

@Injectable()
export class InvitationsService {
  private readonly logger = new Logger(InvitationsService.name)
  private readonly INVITATION_EXPIRY_DAYS = 7

  constructor(private readonly prisma: PrismaService) {}

  async createInvitation(
    tenantId: string,
    invitedById: string,
    email: string,
    role: MemberRole,
  ) {
    this.logger.debug(`Creating invitation for ${email} to tenant ${tenantId}`)

    const normalizedEmail = email.toLowerCase().trim()

    const existingUser = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    })

    if (existingUser) {
      const existingMembership = await this.prisma.membership.findUnique({
        where: {
          userId_tenantId: {
            userId: existingUser.id,
            tenantId,
          },
        },
      })

      if (existingMembership) {
        throw new ConflictException('User is already a member of this workspace')
      }
    }

    const existingInvitation = await this.prisma.invitation.findUnique({
      where: {
        tenantId_email: {
          tenantId,
          email: normalizedEmail,
        },
      },
    })

    if (existingInvitation && !existingInvitation.acceptedAt) {
      if (existingInvitation.expiresAt > new Date()) {
        throw new ConflictException('An active invitation already exists for this email')
      }
      await this.prisma.invitation.delete({
        where: { id: existingInvitation.id },
      })
    }

    const token = randomBytes(32).toString('hex')
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + this.INVITATION_EXPIRY_DAYS)

    const invitation = await this.prisma.invitation.create({
      data: {
        tenantId,
        email: normalizedEmail,
        role,
        token,
        expiresAt,
        invitedById,
      },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        invitedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    })

    return this.formatInvitation(invitation)
  }

  async findByTenantId(tenantId: string) {
    this.logger.debug(`Finding invitations for tenant: ${tenantId}`)

    const invitations = await this.prisma.invitation.findMany({
      where: { tenantId },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        invitedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    const now = new Date()
    const pending = invitations
      .filter(inv => !inv.acceptedAt && inv.expiresAt > now)
      .map(this.formatInvitation)
    
    const accepted = invitations
      .filter(inv => inv.acceptedAt)
      .map(this.formatInvitation)

    return { pending, accepted }
  }

  async findByToken(token: string) {
    this.logger.debug(`Finding invitation by token`)

    const invitation = await this.prisma.invitation.findUnique({
      where: { token },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        invitedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    })

    if (!invitation) {
      throw new NotFoundException('Invitation not found')
    }

    return this.formatInvitation(invitation)
  }

  async acceptInvitation(token: string, userId: string) {
    this.logger.debug(`Accepting invitation with token`)

    const invitation = await this.prisma.invitation.findUnique({
      where: { token },
      include: {
        tenant: true,
      },
    })

    if (!invitation) {
      throw new NotFoundException('Invitation not found')
    }

    if (invitation.acceptedAt) {
      throw new BadRequestException('Invitation has already been accepted')
    }

    if (invitation.expiresAt < new Date()) {
      throw new BadRequestException('Invitation has expired')
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    })

    if (!user) {
      throw new NotFoundException('User not found')
    }

    if (user.email.toLowerCase() !== invitation.email.toLowerCase()) {
      throw new BadRequestException('This invitation was sent to a different email address')
    }

    const existingMembership = await this.prisma.membership.findUnique({
      where: {
        userId_tenantId: {
          userId,
          tenantId: invitation.tenantId,
        },
      },
    })

    if (existingMembership) {
      throw new ConflictException('You are already a member of this workspace')
    }

    const [membership] = await this.prisma.$transaction([
      this.prisma.membership.create({
        data: {
          userId,
          tenantId: invitation.tenantId,
          role: invitation.role,
        },
        include: {
          user: true,
          tenant: true,
        },
      }),
      this.prisma.invitation.update({
        where: { id: invitation.id },
        data: { acceptedAt: new Date() },
      }),
    ])

    return membership
  }

  async cancelInvitation(id: string, tenantId: string) {
    this.logger.debug(`Canceling invitation: ${id}`)

    const invitation = await this.prisma.invitation.findFirst({
      where: { id, tenantId },
    })

    if (!invitation) {
      throw new NotFoundException('Invitation not found')
    }

    if (invitation.acceptedAt) {
      throw new BadRequestException('Cannot cancel an accepted invitation')
    }

    await this.prisma.invitation.delete({
      where: { id },
    })

    return { success: true }
  }

  async resendInvitation(id: string, tenantId: string) {
    this.logger.debug(`Resending invitation: ${id}`)

    const invitation = await this.prisma.invitation.findFirst({
      where: { id, tenantId },
    })

    if (!invitation) {
      throw new NotFoundException('Invitation not found')
    }

    if (invitation.acceptedAt) {
      throw new BadRequestException('Cannot resend an accepted invitation')
    }

    const newToken = randomBytes(32).toString('hex')
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + this.INVITATION_EXPIRY_DAYS)

    const updated = await this.prisma.invitation.update({
      where: { id },
      data: {
        token: newToken,
        expiresAt,
      },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        invitedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    })

    return this.formatInvitation(updated)
  }

  private formatInvitation(invitation: any) {
    return {
      id: invitation.id,
      tenantId: invitation.tenantId,
      email: invitation.email,
      role: invitation.role,
      token: invitation.token,
      expiresAt: invitation.expiresAt.toISOString(),
      acceptedAt: invitation.acceptedAt?.toISOString(),
      createdAt: invitation.createdAt.toISOString(),
      invitedBy: invitation.invitedBy,
      tenant: invitation.tenant,
    }
  }
}
