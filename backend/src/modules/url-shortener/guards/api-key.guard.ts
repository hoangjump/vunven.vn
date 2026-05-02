import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * API Key Guard for public endpoints
 * Validates X-API-Key header against configured API keys
 */
@Injectable()
export class ApiKeyGuard implements CanActivate {
  private readonly logger = new Logger(ApiKeyGuard.name);
  private readonly validApiKeys: Set<string>;

  constructor(private readonly configService: ConfigService) {
    // Load API keys from environment (comma-separated)
    const apiKeysString = this.configService.get<string>('PUBLIC_API_KEYS', '');
    this.validApiKeys = new Set(
      apiKeysString
        .split(',')
        .map((key) => key.trim())
        .filter((key) => key.length > 0),
    );

    // Add default development key if no keys configured
    if (this.validApiKeys.size === 0) {
      const defaultKey = this.configService.get<string>(
        'PUBLIC_API_KEY',
        'vunven-api-key-2026',
      );
      this.validApiKeys.add(defaultKey);
      this.logger.warn(
        'Using default API key. Set PUBLIC_API_KEYS in production!',
      );
    }

    this.logger.log(
      `ApiKeyGuard initialized with ${this.validApiKeys.size} API key(s)`,
    );
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const apiKey = request.headers['x-api-key'] || request.headers['X-API-Key'];

    if (!apiKey) {
      this.logger.warn('API request without X-API-Key header');
      throw new UnauthorizedException(
        'Missing API key. Please provide X-API-Key header.',
      );
    }

    if (!this.validApiKeys.has(apiKey)) {
      this.logger.warn(`Invalid API key attempt: ${apiKey.substring(0, 8)}...`);
      throw new UnauthorizedException('Invalid API key');
    }

    // Attach API key info to request for logging
    request.apiKeyUsed = apiKey.substring(0, 8) + '...';

    return true;
  }
}
