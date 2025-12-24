import { Module, Global } from '@nestjs/common';
import { RedisService } from './redis.service';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { IORedisKey } from './redis.constants';

@Global()
@Module({
  providers: [
    RedisService,
    {
      provide: IORedisKey,
      useFactory: (configService: ConfigService) => {
        const client = new Redis({
          host: configService.get('REDIS_HOST'),
          port: configService.get('REDIS_PORT'),
        });

        client.on('connect', () => {
          console.log('[Redis] Connected');
        });
        client.on('error', (err) => {
          console.error('[Redis] Connection error:', err);
        });

        return client;
      },
      inject: [ConfigService],
    },
  ],
  exports: [RedisService],
})
export class RedisModule {}
