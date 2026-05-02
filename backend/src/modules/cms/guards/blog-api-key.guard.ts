import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Blog API Key Guard
 * Validates X-API-Key header for blog rewriter automation endpoints
 * Uses BLOG_API_KEY env variable (falls back to PUBLIC_API_KEYS)
 */
@Injectable()
export class BlogApiKeyGuard implements CanActivate {
  private readonly logger = new Logger(BlogApiKeyGuard.name);
  private readonly validApiKeys: Set<string>;

  constructor(private readonly configService: ConfigService) {
    const keys: string[] = [];

    // Primary: BLOG_API_KEY
    const blogKey = this.configService.get<string>('BLOG_API_KEY', '');
    if (blogKey) keys.push(blogKey);

    // Secondary: PUBLIC_API_KEYS (comma-separated)
    const publicKeys = this.configService.get<string>('PUBLIC_API_KEYS', '');
    if (publicKeys) {
      keys.push(
        ...publicKeys
          .split(',')
          .map((k) => k.trim())
          .filter((k) => k.length > 0),
      );
    }

    // Fallback dev key
    if (keys.length === 0) {
      keys.push('vunven-blog-api-key-2026');
      this.logger.warn(
        'Using default blog API key. Set BLOG_API_KEY in production!',
      );
    }

    this.validApiKeys = new Set(keys);
    this.logger.log(
      `BlogApiKeyGuard initialized with ${this.validApiKeys.size} API key(s)`,
    );
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();

    // Support both X-API-Key header and Bearer token in Authorization
    let apiKey = request.headers['x-api-key'] || request.headers['X-API-Key'];

    if (!apiKey) {
      const authHeader = request.headers['authorization'] || '';
      if (authHeader.startsWith('Bearer ')) {
        apiKey = authHeader.substring(7);
      }
    }

    if (!apiKey) {
      throw new UnauthorizedException(
        'Missing API key. Provide X-API-Key header or Authorization: Bearer <key>.',
      );
    }

    if (!this.validApiKeys.has(apiKey)) {
      this.logger.warn(
        `Invalid blog API key attempt: ${apiKey.substring(0, 8)}...`,
      );
      throw new UnauthorizedException('Invalid API key');
    }

    request.apiKeyUsed = apiKey.substring(0, 8) + '...';
    return true;
  }
}
