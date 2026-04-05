import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { RedisService } from '../redis/redis.service'

@Injectable()
export class HealthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async checkDatabase(): Promise<boolean> {
    try {
      await this.prisma.$queryRaw`SELECT 1`
      return true
    } catch {
      return false
    }
  }

  async checkRedis(): Promise<boolean> {
    try {
      await this.redis.set('health-check', true, 10)
      return true
    } catch {
      return false
    }
  }

  async getHealth() {
    const database = await this.checkDatabase()
    const redis = await this.checkRedis()

    return {
      status: database && redis ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      services: {
        database,
        redis,
      },
    }
  }
}
