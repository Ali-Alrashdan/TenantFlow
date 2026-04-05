import { NestFactory } from '@nestjs/core'
import { Logger } from '@nestjs/common'
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger'
import { AppModule } from './app.module'
import { CustomValidationPipe } from './common/pipes/validation.pipe'
import { HttpExceptionFilter } from './common/filters/http-exception.filter'
import { LoggingInterceptor } from './common/interceptors/logging.interceptor'
import { TransformInterceptor } from './common/interceptors/transform.interceptor'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  const logger = new Logger('Bootstrap')

  const port = process.env.PORT || 3001
  const apiVersion = 'v1'
  const apiPrefix = 'api'

  app.setGlobalPrefix(`${apiPrefix}/${apiVersion}`)

  app.useGlobalPipes(new CustomValidationPipe())

  app.useGlobalFilters(new HttpExceptionFilter())

  app.useGlobalInterceptors(
    new LoggingInterceptor(),
    new TransformInterceptor(),
  )

  app.enableCors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-tenant-id'],
  })

  const config = new DocumentBuilder()
    .setTitle('TenantFlow API')
    .setDescription('Multi-tenant workspace collaboration platform API')
    .setVersion(apiVersion)
    .addBearerAuth()
    .build()

  const document = SwaggerModule.createDocument(app, config)
  SwaggerModule.setup(`${apiPrefix}/${apiVersion}/docs`, app, document)

  await app.listen(port)
  logger.log(`✅ Application is running on: http://localhost:${port}/${apiPrefix}/${apiVersion}`)
  logger.log(`📚 Swagger docs available at: http://localhost:${port}/${apiPrefix}/${apiVersion}/docs`)
}

bootstrap().catch((error) => {
  console.error('Failed to start application:', error)
  process.exit(1)
})
