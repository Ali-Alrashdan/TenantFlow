import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class TaskService {
  constructor(private prisma: PrismaService) {}

  async getTasks(projectId: string) {
    return this.prisma.task.findMany({
      where: { projectId },
      include: {
        assignee: true,
        comments: {
          include: {
            user: true,
          },
        },
      },
    })
  }

  async getTask(taskId: string) {
    return this.prisma.task.findUnique({
      where: { id: taskId },
      include: {
        assignee: true,
        comments: {
          include: {
            user: true,
          },
        },
      },
    })
  }
}
