import { Injectable, Logger } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class TenantsService {
  private readonly logger = new Logger(TenantsService.name)

  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string) {
    this.logger.debug(`Finding tenant by id: ${id}`)
    return this.prisma.tenant.findUnique({
      where: { id },
      include: {
        memberships: {
          include: {
            user: true,
          },
        },
      },
    })
  }

  async findBySlug(slug: string) {
    this.logger.debug(`Finding tenant by slug: ${slug}`)
    return this.prisma.tenant.findUnique({
      where: { slug },
    })
  }

  async findByUserId(userId: string) {
    this.logger.debug(`Finding tenants for user: ${userId}`)
    return this.prisma.tenant.findMany({
      where: {
        memberships: {
          some: { userId },
        },
      },
      include: {
        memberships: {
          include: {
            user: true,
          },
        },
      },
    })
  }

  async create(data: { name: string; slug: string; logo?: string }, ownerId: string) {
    this.logger.debug(`Creating tenant: ${data.name}`)
    return this.prisma.tenant.create({
      data: {
        name: data.name,
        slug: data.slug,
        logo: data.logo,
        memberships: {
          create: {
            userId: ownerId,
            role: 'OWNER',
          },
        },
      },
      include: {
        memberships: {
          include: {
            user: true,
          },
        },
      },
    })
  }

  async update(id: string, data: { name?: string; slug?: string; logo?: string; plan?: string }) {
    this.logger.debug(`Updating tenant: ${id}`)
    return this.prisma.tenant.update({
      where: { id },
      data,
    })
  }

  async delete(id: string) {
    this.logger.debug(`Deleting tenant: ${id}`)
    return this.prisma.tenant.delete({
      where: { id },
    })
  }
}
