import { ConfigService } from '@nestjs/config';

export const redisConfig = (config: ConfigService) => ({
  redis: {
    host: config.get('REDIS_HOST', 'localhost'),
    port: config.get<number>('REDIS_PORT', 6379),
    password: config.get('REDIS_PASSWORD') || undefined,
  },
});
