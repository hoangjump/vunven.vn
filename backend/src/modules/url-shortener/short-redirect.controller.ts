import { Controller, Get, Param, Req, Res } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiExcludeController,
} from '@nestjs/swagger';
import { Request, Response } from 'express';
import { JwtService } from '@nestjs/jwt';
import { UrlShortenerService } from './url-shortener.service';

/**
 * Short Redirect Controller
 * Handles short URL redirects at /s/:shortCode (without /api/v1 prefix)
 * This controller is excluded from global prefix
 */
@ApiExcludeController()
@Controller()
export class ShortRedirectController {
  constructor(
    private readonly urlShortenerService: UrlShortenerService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Extract userId from JWT token in cookie or Authorization header
   * Returns null if not logged in or token invalid
   */
  private extractUserId(req: Request): number | null {
    try {
      // Cookie name = tv_at (set by frontend on .vunven.vn domain)
      const tokenFromCookie = req.cookies?.['tv_at'];

      // Or from Authorization header
      const authHeader = req.headers['authorization'];
      const tokenFromHeader = authHeader?.startsWith('Bearer ')
        ? authHeader.substring(7)
        : null;

      const token = tokenFromCookie || tokenFromHeader;
      if (!token) return null;

      // Decode token (verify=false because we just need the payload)
      const decoded = this.jwtService.decode(token) as any;
      return decoded?.sub || decoded?.userId || null;
    } catch {
      return null;
    }
  }

  /**
   * Redirect short URL to original URL
   * Route: GET /s/:shortCode
   */
  @Get('s/:shortCode')
  @ApiOperation({ summary: 'Redirect short URL to original' })
  @ApiResponse({ status: 302, description: 'Redirecting to original URL' })
  @ApiResponse({ status: 404, description: 'URL not found' })
  async redirect(
    @Param('shortCode') shortCode: string,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    // Get real IP from Cloudflare or fallback
    const cfConnectingIp = req.headers['cf-connecting-ip'] as string;
    const xForwardedFor = req.headers['x-forwarded-for']?.toString();
    const ipAddress =
      cfConnectingIp || xForwardedFor?.split(',')[0]?.trim() || req.ip || null;

    // Get user agent and referrer
    const userAgent = req.headers['user-agent'] || null;
    const referrer = req.headers['referer'] || null;

    // Get geo info from Cloudflare headers
    const countryCode = (req.headers['cf-ipcountry'] as string) || null;
    const city = (req.headers['cf-ipcity'] as string) || null;

    // Get device fingerprint from custom header (sent by frontend JS)
    const deviceFingerprint =
      (req.headers['x-device-fingerprint'] as string) || null;
    const fingerprintConfidence = parseInt(
      (req.headers['x-fp-confidence'] as string) || '0',
      10,
    );

    // CRITICAL: Get clicker's userId if they're logged in
    // This is essential for Share Deal - identifies the actual BUYER
    const clickerUserId = this.extractUserId(req);

    const originalUrl = await this.urlShortenerService.handleClick(
      shortCode,
      ipAddress,
      userAgent,
      referrer,
      countryCode,
      city,
      deviceFingerprint,
      fingerprintConfidence,
      clickerUserId, // Pass to track who clicked
    );

    res.redirect(302, originalUrl);
  }
}
