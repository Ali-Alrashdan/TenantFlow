import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { CacheModule } from '@nestjs/cache-manager'
import configuration from './config/configuration'
import { validate } from './config/env.validation'
import { PrismaModule } from './prisma/prisma.module'
import { RedisModule } from './redis/redis.module'
import { HealthModule } from './health/health.module'
import { AuthModule } from './auth/auth.module'
import { UsersModule } from './users/users.module'
import { TenantsModule } from './tenants/tenants.module'
import { MembersModule } from './members/members.module'
import { InvitationsModule } from './invitations/invitations.module'
import { ProjectsModule } from './projects/projects.module'
import { TasksModule } from './tasks/tasks.module'
import { DashboardModule } from './dashboard/dashboard.module'
import { RealtimeModule } from './realtime/realtime.module'
import { CommonModule } from './common/common.module'
import { SessionsModule } from './sessions/sessions.module'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      load: [configuration],
      validate,
    }),
    CacheModule.register({
      isGlobal: true,
      ttl: 300,
    }),
    CommonModule,
    PrismaModule,
    RedisModule,
    HealthModule,
    AuthModule,
    UsersModule,
    TenantsModule,
    MembersModule,
    InvitationsModule,
    ProjectsModule,
    TasksModule,
    DashboardModule,
    RealtimeModule,
    SessionsModule,
  ],
})
export class AppModule {}
