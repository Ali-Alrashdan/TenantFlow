import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common'
import { Request } from 'express'
import { Observable } from 'rxjs'
import { tap } from 'rxjs/operators'

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name)

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<Request>()
    const { method, url, ip } = request
    const startTime = Date.now()

    return next.handle().pipe(
      tap((data) => {
        const duration = Date.now() - startTime
        this.logger.debug(
          `${method} ${url} - ${ip} - ${duration}ms`,
          LoggingInterceptor.name,
        )
      }),
    )
  }
}
