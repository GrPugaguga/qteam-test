import { Inject, Injectable } from '@nestjs/common';
import { IORedisKey } from './redis.constants';
import { Redis, RedisKey } from 'ioredis';

@Injectable()
export class RedisService {
  constructor(@Inject(IORedisKey) private readonly redisClient: Redis) {}

  async get(key: string): Promise<string | null> {
    return this.redisClient.get(key);
  }

  async set(key: string, value: string, ttl?: number): Promise<'OK'> {
    if (ttl) {
      return this.redisClient.set(key, value, 'EX', ttl);
    }
    return this.redisClient.set(key, value);
  }

  async del(keys: RedisKey | RedisKey[]): Promise<number> {
    const keysToDelete = Array.isArray(keys) ? keys : [keys];
    if (keysToDelete.length === 0) {
      return 0;
    }
    return this.redisClient.del(...keysToDelete);
  }

  async sadd(key: RedisKey, member: string | string[]): Promise<number> {
    const membersToAdd = Array.isArray(member) ? member : [member];
    if (membersToAdd.length === 0) {
      return 0;
    }
    return this.redisClient.sadd(key, ...membersToAdd);
  }

  async smembers(key: RedisKey): Promise<string[]> {
    return this.redisClient.smembers(key);
  }
}
