import { BadRequestException, ValidationPipe } from '@nestjs/common'
import { ValidationError } from 'class-validator'

export class CustomValidationPipe extends ValidationPipe {
  constructor() {
    super({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
      exceptionFactory: (errors: ValidationError[]) => {
        const messages = errors
          .map((error) => {
            const constraints = error.constraints
              ? Object.values(error.constraints)
              : []
            return {
              field: error.property,
              messages: constraints,
            }
          })
          .filter((item) => item.messages.length > 0)

        return new BadRequestException({
          message: 'Validation failed',
          errors: messages,
        })
      },
    })
  }
}
