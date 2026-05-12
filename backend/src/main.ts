import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { SlowRequestInterceptor } from './common/interceptors/slow-request.interceptor';
import {
  getBackendRole,
  isFeatureEnabled,
  shouldRunSchedulers,
} from '@common/utils/runtime-flags';

function parseCorsOrigins(value?: string): string[] {
  if (!value) {
    return [];
  }

  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // ══════════════════════════════════════════════════════════
  // SECURITY: Validate critical secrets at startup (C2, C3)
  // ══════════════════════════════════════════════════════════
  const jwtSecret = configService.get<string>('JWT_SECRET', '');
  const jwtRefreshSecret = configService.get<string>('JWT_REFRESH_SECRET', '');
  const weakSecrets = ['secret', 'jwt_secret', 'change_me', 'your-secret', ''];
  if (weakSecrets.includes(jwtSecret) || jwtSecret.length < 32) {
    console.warn(
      '⚠️  WARNING: JWT_SECRET is weak or too short (< 32 chars). Recommend >= 32 characters.',
    );
    console.warn(
      "   Generate with: node -e \"console.log(require('crypto').randomBytes(64).toString('hex'))\"",
    );
  }
  if (weakSecrets.includes(jwtRefreshSecret) || jwtRefreshSecret.length < 32) {
    console.warn(
      '⚠️  WARNING: JWT_REFRESH_SECRET is weak or too short (< 32 chars).',
    );
  }

  // Warn about default database credentials
  const dbPassword = configService.get<string>('DATABASE_PASSWORD', 'postgres');
  if (
    dbPassword === 'postgres' &&
    configService.get<string>('NODE_ENV') === 'production'
  ) {
    console.warn('⚠️  WARNING: Using default database password in production!');
  }

  // Trust proxy — required for Cloudflare Tunnel (cloudflared)
  // Ensures req.ip reads from X-Forwarded-For instead of Docker internal IP
  app.getHttpAdapter().getInstance().set('trust proxy', true);

  // Increase body size limit for leaderboard data (raw Shopee offers ~5MB)
  app.use(require('express').json({ limit: '10mb' }));
  app.use(require('express').urlencoded({ extended: true, limit: '10mb' }));

  // Cookie parser — required to read tv_at cookie for clicker_user_id
  app.use(cookieParser());

  // ══════════════════════════════════════════════════════════
  // DDoS Hardening: Reject invalid HTTP versions & POST to root
  // Fixes: ddos-test.com "HTTP/1.3 accepted" & "POST to / accepted"
  // ══════════════════════════════════════════════════════════
  app.use((req: any, res: any, next: any) => {
    // Reject invalid HTTP versions (only allow 1.0, 1.1, 2.0)
    const httpVersion = req.httpVersion;
    if (httpVersion && !['1.0', '1.1', '2.0'].includes(httpVersion)) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      return res.end(
        JSON.stringify({ statusCode: 400, message: 'Invalid HTTP version' }),
      );
    }

    // Block POST/PUT/PATCH/DELETE to root URL (only GET/HEAD/OPTIONS allowed)
    if (req.url === '/' && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      res.writeHead(405, {
        'Content-Type': 'application/json',
        Allow: 'GET, HEAD, OPTIONS',
      });
      return res.end(
        JSON.stringify({ statusCode: 405, message: 'Method Not Allowed' }),
      );
    }

    next();
  });

  // Global prefix - exclude /s route for short URLs and /facebook for extension
  const apiPrefix = configService.get<string>('API_PREFIX', 'api/v1');
  app.setGlobalPrefix(apiPrefix, {
    exclude: ['s/:shortCode', 's/(.*)', 'facebook'],
  });

  // Security - Helmet middleware (adds security headers)
  app.use(
    helmet({
      contentSecurityPolicy: false, // Disable CSP — API doesn't serve HTML
      crossOriginEmbedderPolicy: false, // Allow embedding
      crossOriginOpenerPolicy: false, // Disable COOP — required for Google OAuth popup
      crossOriginResourcePolicy: false, // Disable CORP — API is cross-origin by nature
    }),
  );

  // Hide X-Powered-By header
  app.getHttpAdapter().getInstance().disable('x-powered-by');

  const tunnelOrigins = parseCorsOrigins(
    configService.get<string>('CORS_ORIGINS') ||
      configService.get<string>('TUNNEL_CORS_ORIGINS'),
  );

  // CORS — array + RegExp for chrome-extension://
  app.enableCors({
    origin: [
      'http://localhost:3001',
      'http://localhost:3002',
      'http://localhost:3003',
      'http://localhost:3004',
      'https://vunven.vn',
      'https://www.vunven.vn',
      'https://app.vunven.vn',
      'https://api.vunven.vn',
      'https://admin.vunven.vn',
      'https://nhanvien.vunven.vn',
      'https://events.vunven.vn',
      'https://payments.vunven.vn',
      'https://tool.vunven.vn',
      /^chrome-extension:\/\//,
      configService.get<string>('FRONTEND_URL', 'http://localhost:3001'),
      configService.get<string>('ADMIN_URL', 'http://localhost:3002'),
      configService.get<string>('STAFF_URL', 'http://localhost:3003'),
      configService.get<string>('EVENTS_URL', 'http://localhost:3004'),
      ...tunnelOrigins,
    ].filter(Boolean) as (string | RegExp)[],
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-API-Token',
      'X-API-Key',
      'X-Extension-Client',
      'Idempotency-Key',
      'X-VunVen-Internal-Key',
      'X-VunVen-Caller',
      'X-VunVen-Timestamp',
      'X-VunVen-Nonce',
      'X-VunVen-Signature',
      'X-Request-Id',
      'X-VunVen-App-Key',
      'X-VunVen-Web-Token',
      'X-Platform',
      'X-Requested-With',
      'Accept',
      'Origin',
      'Sec-GPC',
    ],
  });

  // Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Global Exception Filter — handles all errors consistently
  app.useGlobalFilters(new GlobalExceptionFilter());

  // Slow Request Logger — logs requests taking > 3s
  app.useGlobalInterceptors(new SlowRequestInterceptor());

  const port = configService.get<number>('PORT', 3000);
  const backendRole = getBackendRole();

  // L1: Swagger - Only enable in development (not staging or production)
  const nodeEnv = configService.get<string>('NODE_ENV', 'development');
  if (nodeEnv === 'development') {
    const config = new DocumentBuilder()
      .setTitle('Vun Vén Rewards API')
      .setDescription('API documentation for Vun Vén')
      .setVersion('1.0')
      .addBearerAuth()
      .addTag('auth', 'Authentication endpoints')
      .addTag('users', 'User management')
      .addTag('merchants', 'Merchant directory')
      .addTag('cashback', 'Reward transactions')
      .addTag('tracking', 'Click tracking')
      .addTag('withdrawal', 'Reward exchange requests')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, document);
    console.log(`📚 Swagger docs: http://localhost:${port}/docs`);
  }

  await app.listen(port);

  // ══════════════════════════════════════════════════════════
  // DDoS Hardening: Reduce keep-alive & headers timeout
  // Fixes: ddos-test.com "keeps idle TCP connections open for 46s"
  // ══════════════════════════════════════════════════════════
  const server = app.getHttpServer();
  server.keepAliveTimeout = 20_000; // 20s (was 46s default)
  server.headersTimeout = 25_000; // 25s (must be > keepAliveTimeout)
  server.requestTimeout = 30_000; // 30s max for entire request
  server.maxHeadersCount = 50; // Limit number of headers

  console.log(
    `🚀 Application is running on: http://localhost:${port}/${apiPrefix}`,
  );
  console.log(`🌍 Environment: ${nodeEnv}`);
  if (tunnelOrigins.length > 0) {
    console.log(`🌐 Extra CORS origins: ${tunnelOrigins.join(', ')}`);
  }
  console.log(
    `🧩 Backend role: ${backendRole} | Schedulers: ${shouldRunSchedulers() ? 'enabled' : 'disabled'}`,
  );
  console.log(
    `🎛️ Feature flags: wrapped=${isFeatureEnabled('FEATURE_WRAPPED', true)} social=${isFeatureEnabled('FEATURE_SOCIAL', true)} events=${isFeatureEnabled('FEATURE_EVENTS', true)}`,
  );
  console.log(
    `🛡️  Keep-alive: ${server.keepAliveTimeout}ms | Headers: ${server.headersTimeout}ms`,
  );
}

bootstrap();
// v2
