import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export const getDatabaseConfig = (
  configService: ConfigService,
): TypeOrmModuleOptions => {
  const sslEnabled =
    configService.get<string>('DATABASE_SSL', 'false') === 'true';
  // SECURITY (M4): Use proper SSL cert validation in production
  const sslRejectUnauthorized =
    configService.get<string>('DATABASE_SSL_REJECT_UNAUTHORIZED', 'true') ===
    'true';

  return {
    type: 'postgres',
    host: configService.get<string>('DATABASE_HOST', 'localhost'),
    port: configService.get<number>('DATABASE_PORT', 5432),
    username: configService.get<string>('DATABASE_USERNAME', 'postgres'),
    password: configService.get<string>('DATABASE_PASSWORD', 'postgres'),
    database: configService.get<string>('DATABASE_NAME', 'cashback_platform'),
    entities: [__dirname + '/../**/*.entity{.ts,.js}'],
    synchronize: false,
    logging: configService.get<string>('NODE_ENV') !== 'production',
    ssl: sslEnabled ? { rejectUnauthorized: sslRejectUnauthorized } : false,
  };
};
