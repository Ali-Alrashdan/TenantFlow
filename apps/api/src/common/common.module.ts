import { Module, Global } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { JwtModule } from '@nestjs/jwt'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { PrismaModule } from '../prisma/prisma.module'
import { TenantGuard } from './guards/tenant.guard'
import { RolesGuard } from './guards/roles.guard'
import { WsTenantGuard } from './guards/ws-tenant.guard'
import { TenantService } from './services/tenant.service'

@Global()
@Module({
  imports: [
    PrismaModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get('JWT_SECRET'),
        signOptions: { expiresIn: '7d' },
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [
    TenantService,
    TenantGuard,
    RolesGuard,
    WsTenantGuard,
  ],
  exports: [
    TenantService,
    TenantGuard,
    RolesGuard,
    WsTenantGuard,
    JwtModule,
  ],
})
export class CommonModule {}
