import { Module, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { createClient } from 'redis'
import { RedisService } from './redis.service'

const logger = new Logger('RedisModule')

@Module({
  providers: [
    {
      provide: 'REDIS_CLIENT',
      useFactory: async (configService: ConfigService) => {
        const redisUrl = configService.get<string>('redis.url')
        const client = createClient({
          url: redisUrl,
        })

        client.on('error', (err) => logger.error('Redis Client Error', err))
        client.on('connect', () => logger.log('Redis Client Connected'))

        await client.connect()
        return client
      },
      inject: [ConfigService],
    },
    {
      provide: 'REDIS_SUBSCRIBER',
      useFactory: async (configService: ConfigService) => {
        const redisUrl = configService.get<string>('redis.url')
        const subscriber = createClient({
          url: redisUrl,
        })

        subscriber.on('error', (err) => logger.error('Redis Subscriber Error', err))
        subscriber.on('connect', () => logger.log('Redis Subscriber Connected'))

        await subscriber.connect()
        return subscriber
      },
      inject: [ConfigService],
    },
    RedisService,
  ],
  exports: [RedisService, 'REDIS_CLIENT'],
})
export class RedisModule {}
