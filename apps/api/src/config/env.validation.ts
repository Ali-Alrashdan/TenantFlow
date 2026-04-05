import { plainToInstance } from 'class-transformer'
import { IsEnum, IsNotEmpty, IsNumber, IsString, IsUrl, validateSync } from 'class-validator'

enum Environment {
  Development = 'development',
  Production = 'production',
  Test = 'test',
}

class EnvironmentVariables {
  @IsEnum(Environment)
  NODE_ENV: Environment = Environment.Development

  @IsNumber()
  PORT: number = 3001

  @IsString()
  @IsNotEmpty()
  DATABASE_URL!: string

  @IsString()
  REDIS_URL: string = 'redis://localhost:6379'

  @IsString()
  @IsNotEmpty()
  JWT_SECRET!: string

  @IsString()
  JWT_EXPIRATION: string = '1h'

  @IsString()
  FRONTEND_URL: string = 'http://localhost:3000'
}

export function validate(config: Record<string, unknown>) {
  const validatedConfig = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  })

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
  })

  if (errors.length > 0) {
    throw new Error(errors.toString())
  }

  return validatedConfig
}
