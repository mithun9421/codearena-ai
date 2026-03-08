import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export const databaseConfig = (config: ConfigService): TypeOrmModuleOptions => ({
  type: 'postgres',
  host: config.get('POSTGRES_HOST', 'localhost'),
  port: config.get<number>('POSTGRES_PORT', 5432),
  database: config.get('POSTGRES_DB', 'codearena'),
  username: config.get('POSTGRES_USER', 'codearena'),
  password: config.get('POSTGRES_PASSWORD', 'codearena_secret'),
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],
  migrations: [__dirname + '/../database/migrations/*{.ts,.js}'],
  synchronize: config.get('NODE_ENV') !== 'production',
  logging: config.get('NODE_ENV') === 'development',
  ssl: config.get('POSTGRES_SSL') === 'true' ? { rejectUnauthorized: false } : false,
});
