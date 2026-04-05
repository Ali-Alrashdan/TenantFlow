import { Module } from '@nestjs/common'
import { PrismaModule } from '../prisma/prisma.module'
import { CommonModule } from '../common/common.module'
import { MembersService } from './members.service'
import { MembersController } from './members.controller'

@Module({
  imports: [PrismaModule, CommonModule],
  providers: [MembersService],
  controllers: [MembersController],
  exports: [MembersService],
})
export class MembersModule {}
