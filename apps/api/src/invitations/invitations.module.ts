import { Module } from '@nestjs/common'
import { PrismaModule } from '../prisma/prisma.module'
import { CommonModule } from '../common/common.module'
import { InvitationsService } from './invitations.service'
import { InvitationsController } from './invitations.controller'

@Module({
  imports: [PrismaModule, CommonModule],
  providers: [InvitationsService],
  controllers: [InvitationsController],
  exports: [InvitationsService],
})
export class InvitationsModule {}
