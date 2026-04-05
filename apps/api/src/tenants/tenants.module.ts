import { Module } from '@nestjs/common'
import { PrismaModule } from '../prisma/prisma.module'
import { ProjectsModule } from '../projects/projects.module'
import { TenantsService } from './tenants.service'
import { TenantsController } from './tenants.controller'

@Module({
  imports: [PrismaModule, ProjectsModule],
  providers: [TenantsService],
  controllers: [TenantsController],
  exports: [TenantsService],
})
export class TenantsModule {}
