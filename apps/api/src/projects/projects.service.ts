import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { CreateProjectDto, UpdateProjectDto } from './dto'

export interface ProjectResponse {
  id: string
  tenantId: string
  name: string
  description: string | null
  icon: string | null
  color: string | null
  status: string
  createdAt: Date
  updatedAt: Date
  taskCounts: {
    total: number
    todo: number
    inProgress: number
    done: number
  }
}

export interface ProjectListResponse {
  data: ProjectResponse[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

@Injectable()
export class ProjectsService {
  private readonly logger = new Logger(ProjectsService.name)

  constructor(private readonly prisma: PrismaService) {}

  async findById(tenantId: string, id: string): Promise<ProjectResponse> {
    this.logger.debug(`Finding project by id: ${id}`)
    
    const project = await this.prisma.project.findFirst({
      where: { id, tenantId },
    })

    if (!project) {
      throw new NotFoundException('Project not found')
    }

    const taskCounts = await this.getTaskCounts(id)

    return {
      ...project,
      taskCounts,
    }
  }

  async findByTenantId(
    tenantId: string,
    page = 1,
    pageSize = 10,
    status?: string,
  ): Promise<ProjectListResponse> {
    this.logger.debug(`Finding projects for tenant: ${tenantId}`)

    const skip = (page - 1) * pageSize
    const where = {
      tenantId,
      ...(status && { status }),
    }

    const [projects, total] = await Promise.all([
      this.prisma.project.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.project.count({ where }),
    ])

    const projectsWithCounts = await Promise.all(
      projects.map(async (project) => {
        const taskCounts = await this.getTaskCounts(project.id)
        return {
          ...project,
          taskCounts,
        }
      }),
    )

    return {
      data: projectsWithCounts,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    }
  }

  async countByTenantId(tenantId: string, status?: string): Promise<number> {
    this.logger.debug(`Counting projects for tenant: ${tenantId}`)
    return this.prisma.project.count({
      where: {
        tenantId,
        ...(status && { status }),
      },
    })
  }

  async create(tenantId: string, data: CreateProjectDto): Promise<ProjectResponse> {
    this.logger.debug(`Creating project for tenant: ${tenantId}`)
    
    const project = await this.prisma.project.create({
      data: {
        tenantId,
        name: data.name,
        description: data.description,
        icon: data.icon,
        color: data.color,
      },
    })

    return {
      ...project,
      taskCounts: {
        total: 0,
        todo: 0,
        inProgress: 0,
        done: 0,
      },
    }
  }

  async update(tenantId: string, id: string, data: UpdateProjectDto): Promise<ProjectResponse> {
    this.logger.debug(`Updating project: ${id}`)

    const existing = await this.prisma.project.findFirst({
      where: { id, tenantId },
    })

    if (!existing) {
      throw new NotFoundException('Project not found')
    }

    const project = await this.prisma.project.update({
      where: { id },
      data,
    })

    const taskCounts = await this.getTaskCounts(id)

    return {
      ...project,
      taskCounts,
    }
  }

  async delete(tenantId: string, id: string): Promise<{ success: boolean; id: string }> {
    this.logger.debug(`Deleting project: ${id}`)

    const existing = await this.prisma.project.findFirst({
      where: { id, tenantId },
    })

    if (!existing) {
      throw new NotFoundException('Project not found')
    }

    await this.prisma.project.delete({
      where: { id },
    })

    return { success: true, id }
  }

  async getActiveProjectsPreview(tenantId: string, limit = 5) {
    this.logger.debug(`Getting active projects preview for tenant: ${tenantId}`)

    const projects = await this.prisma.project.findMany({
      where: { tenantId, status: 'active' },
      take: limit,
      orderBy: { updatedAt: 'desc' },
    })

    return Promise.all(
      projects.map(async (project) => {
        const taskCounts = await this.getTaskCounts(project.id)
        const progress = taskCounts.total > 0
          ? Math.round((taskCounts.done / taskCounts.total) * 100)
          : 0

        return {
          id: project.id,
          name: project.name,
          icon: project.icon,
          color: project.color,
          progress,
          taskCounts,
        }
      }),
    )
  }

  private async getTaskCounts(projectId: string) {
    const [total, todo, inProgress, done] = await Promise.all([
      this.prisma.task.count({ where: { projectId } }),
      this.prisma.task.count({ where: { projectId, status: 'TODO' } }),
      this.prisma.task.count({ where: { projectId, status: 'IN_PROGRESS' } }),
      this.prisma.task.count({ where: { projectId, status: 'DONE' } }),
    ])

    return { total, todo, inProgress, done }
  }
}
