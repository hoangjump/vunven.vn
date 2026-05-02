import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { CacheService } from '@common/services/cache.service';
import { UsersService } from '@modules/users/users.service';

@Injectable()
export class GsheetsService {
  private readonly logger = new Logger(GsheetsService.name);

  constructor(
    private readonly cacheService: CacheService,
    private readonly usersService: UsersService,
  ) {}

  /**
   * Validate API token → return user
   */
  private async validateToken(token: string) {
    const user = await this.usersService.findByApiToken(token);
    if (!user) throw new UnauthorizedException('API token không hợp lệ');
    return user;
  }

  /**
   * Read data from Google Sheet via Apps Script (authenticated)
   */
  async getData(
    scriptUrl: string,
    token: string,
    sheetName?: string,
    limit: number = 100,
  ) {
    await this.validateToken(token);
    return this.fetchFromAppsScript(scriptUrl, token, sheetName, limit);
  }

  /**
   * Read data from Google Sheet via Apps Script (public — no token validation)
   */
  async getDataPublic(
    scriptUrl: string,
    token: string,
    sheetName?: string,
    limit: number = 100,
  ) {
    return this.fetchFromAppsScript(scriptUrl, token, sheetName, limit);
  }

  private async fetchFromAppsScript(
    scriptUrl: string,
    token: string,
    sheetName?: string,
    limit: number = 100,
  ) {
    const cacheKey = `gsheets:data:${Buffer.from(scriptUrl + (sheetName || ''))
      .toString('base64')
      .slice(0, 40)}`;
    const cached = await this.cacheService.get<{
      data: unknown[];
      total: number;
      cachedAt: string;
    }>(cacheKey);

    try {
      const params = new URLSearchParams({
        secret: token,
        limit: String(limit),
        lastN: 'true',
      });
      if (sheetName) params.set('sheetName', sheetName);

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(`${scriptUrl}?${params.toString()}`, {
        signal: controller.signal,
        redirect: 'follow',
      });
      clearTimeout(timeout);

      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Apps Script error');

      const result = {
        data: data.data || [],
        total: data.total || 0,
        cachedAt: new Date().toISOString(),
      };
      await this.cacheService.set(cacheKey, result, 5);
      return { ...result, stale: false };
    } catch (err) {
      this.logger.warn(`GSheets fetch failed: ${err.message}`);
      if (cached) return { ...cached, stale: true };
      throw err;
    }
  }

  /**
   * Write data to Google Sheet via Apps Script (authenticated)
   */
  async submit(
    scriptUrl: string,
    token: string,
    fields: Record<string, unknown>,
    sheetName?: string,
  ) {
    await this.validateToken(token);
    return this.postToAppsScript(scriptUrl, token, fields, sheetName);
  }

  /**
   * Write data to Google Sheet via Apps Script (public — no token validation)
   * Relies on rate-limiting + Apps Script secret for security.
   */
  async submitPublic(
    scriptUrl: string,
    token: string,
    fields: Record<string, unknown>,
    sheetName?: string,
  ) {
    return this.postToAppsScript(scriptUrl, token, fields, sheetName);
  }

  private async postToAppsScript(
    scriptUrl: string,
    secret: string,
    fields: Record<string, unknown>,
    sheetName?: string,
  ) {
    const body: Record<string, unknown> = { secret, fields };
    if (sheetName) body.sheetName = sheetName;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
      redirect: 'follow',
    });
    clearTimeout(timeout);

    const data = await res.json();
    if (!data.success)
      throw new Error(data.error || 'Apps Script submit error');
    return { row: data.row };
  }
}
