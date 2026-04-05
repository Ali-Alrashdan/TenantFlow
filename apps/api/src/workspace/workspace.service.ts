import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class WorkspaceService {
  constructor(private prisma: PrismaService) {}

  async getWorkspaces(userId: string) {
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

  async getWorkspace(workspaceId: string) {
    return this.prisma.tenant.findUnique({
      where: { id: workspaceId },
      include: {
        memberships: {
          include: {
            user: true,
          },
        },
      },
    })
  }
}
