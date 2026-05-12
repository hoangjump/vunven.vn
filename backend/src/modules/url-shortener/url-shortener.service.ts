import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { UrlShortenerRepository } from './url-shortener.repository';
import { ShortenedUrl } from './entities';
import {
  CreateShortenedUrlDto,
  UrlAnalyticsDto,
  DetailedAnalyticsDto,
  TopUrlDto,
} from './dto';
import { generateShortCode, isValidBase62 } from '@common/utils/short-code';

/**
 * User agent parser interface
 */
interface ParsedUserAgent {
  browser: string;
  os: string;
  deviceType: string;
}

/**
 * URL Shortener Service
 * Handles business logic for URL shortening and analytics
 */
@Injectable()
export class UrlShortenerService {
  constructor(
    private readonly urlShortenerRepository: UrlShortenerRepository,
  ) {}

  /**
   * Create a new shortened URL
   */
  async create(
    userId: number,
    dto: CreateShortenedUrlDto,
  ): Promise<ShortenedUrl> {
    // Validate custom code if provided
    if (dto.customCode) {
      if (!isValidBase62(dto.customCode)) {
        throw new BadRequestException(
          'Custom code must contain only alphanumeric characters',
        );
      }

      const exists = await this.urlShortenerRepository.existsByShortCode(
        dto.customCode,
      );
      if (exists) {
        throw new ConflictException('This custom code is already taken');
      }
    }

    // Generate short code
    const shortCode = dto.customCode || (await this.generateUniqueCode());

    // Create shortened URL
    const shortenedUrl = await this.urlShortenerRepository.createShortenedUrl({
      userId,
      shortCode,
      originalUrl: dto.originalUrl,
      title: dto.title || null,
    });

    return shortenedUrl;
  }

  /**
   * Get shortened URL by short code (for redirect)
   */
  async findByShortCode(shortCode: string): Promise<ShortenedUrl> {
    const url = await this.urlShortenerRepository.findByShortCode(shortCode);

    if (!url) {
      throw new NotFoundException('URL not found or has been deactivated');
    }

    return url;
  }

  /**
   * Log a click and return the original URL for redirect
   */
  async handleClick(
    shortCode: string,
    ipAddress: string | null,
    userAgent: string | null,
    referrer: string | null,
    countryCode: string | null = null,
    city: string | null = null,
    deviceFingerprint: string | null = null,
    fingerprintConfidence: number = 0,
    clickerUserId: number | null = null, // CRITICAL: Track who clicked for Share Deal
  ): Promise<string> {
    const url = await this.findByShortCode(shortCode);

    // Parse user agent
    const parsedUA = this.parseUserAgent(userAgent);

    // Log the click (click_count is auto-updated by database trigger)
    await this.urlShortenerRepository.logClick({
      urlId: url.urlId,
      ipAddress,
      userAgent,
      referrer,
      deviceType: parsedUA.deviceType,
      browser: parsedUA.browser,
      os: parsedUA.os,
      // Geo info from Cloudflare headers
      countryCode,
      city,
      // Device fingerprint for anti-fraud
      deviceFingerprint,
      fingerprintConfidence,
      // Clicker's userId (essential for Share Deal buyer identification)
      clickerUserId,
    });

    return url.originalUrl;
  }

  /**
   * Get all URLs for a user
   */
  async getUserUrls(
    userId: number,
    page: number = 1,
    limit: number = 20,
  ): Promise<{
    urls: ShortenedUrl[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const offset = (page - 1) * limit;

    const [urls, total] = await Promise.all([
      this.urlShortenerRepository.findByUserId(userId, limit, offset),
      this.urlShortenerRepository.countByUserId(userId),
    ]);

    return {
      urls,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get basic analytics for a URL
   */
  async getAnalytics(
    userId: number,
    shortCode: string,
  ): Promise<UrlAnalyticsDto> {
    const url = await this.urlShortenerRepository.findByShortCode(shortCode);

    if (!url) {
      throw new NotFoundException('URL not found');
    }

    if (url.userId !== userId) {
      throw new NotFoundException('URL not found'); // Don't reveal ownership
    }

    const uniqueVisitors = await this.urlShortenerRepository.getUniqueVisitors(
      url.urlId,
    );

    return {
      shortCode: url.shortCode,
      originalUrl: url.originalUrl,
      title: url.title || undefined,
      totalClicks: url.clickCount,
      uniqueVisitors,
      createdAt: url.createdAt,
    };
  }

  /**
   * Get detailed analytics for a URL
   */
  async getDetailedAnalytics(
    userId: number,
    shortCode: string,
    days: number = 30,
  ): Promise<DetailedAnalyticsDto> {
    const basicAnalytics = await this.getAnalytics(userId, shortCode);
    const url = await this.urlShortenerRepository.findByShortCode(shortCode);

    if (!url) {
      throw new NotFoundException('URL not found');
    }

    const [
      dailyStats,
      topReferrers,
      deviceBreakdown,
      browserBreakdown,
      countryBreakdown,
    ] = await Promise.all([
      this.urlShortenerRepository.getDailyStats(url.urlId, days),
      this.urlShortenerRepository.getTopReferrers(url.urlId),
      this.urlShortenerRepository.getDeviceBreakdown(url.urlId),
      this.urlShortenerRepository.getBrowserBreakdown(url.urlId),
      this.urlShortenerRepository.getCountryBreakdown(url.urlId),
    ]);

    return {
      ...basicAnalytics,
      dailyStats,
      topReferrers,
      deviceBreakdown,
      browserBreakdown,
      countryBreakdown,
    };
  }

  /**
   * Get top URLs by clicks for a user
   */
  async getTopUrls(userId: number, limit: number = 10): Promise<TopUrlDto[]> {
    const urls = await this.urlShortenerRepository.getTopUrlsByUser(
      userId,
      limit,
    );

    return urls.map((url) => ({
      urlId: url.urlId,
      shortCode: url.shortCode,
      originalUrl: url.originalUrl,
      title: url.title || undefined,
      clickCount: url.clickCount,
      createdAt: url.createdAt,
    }));
  }

  /**
   * Update a shortened URL
   */
  async update(
    userId: number,
    shortCode: string,
    data: { title?: string; isActive?: boolean },
  ): Promise<ShortenedUrl> {
    const url = await this.urlShortenerRepository.findByShortCode(shortCode);

    if (!url || url.userId !== userId) {
      throw new NotFoundException('URL not found');
    }

    await this.urlShortenerRepository.updateShortenedUrl(url.urlId, data);

    return this.urlShortenerRepository.findById(
      url.urlId,
    ) as Promise<ShortenedUrl>;
  }

  /**
   * Delete a shortened URL
   */
  async delete(userId: number, shortCode: string): Promise<void> {
    const url = await this.urlShortenerRepository.findByShortCode(shortCode);

    if (!url || url.userId !== userId) {
      throw new NotFoundException('URL not found');
    }

    await this.urlShortenerRepository.delete(url.urlId);
  }

  /**
   * Generate a unique short code
   */
  private async generateUniqueCode(maxAttemptsPerLength: number = 10): Promise<string> {
    for (let length = 7; length <= 10; length++) {
      for (let attempt = 0; attempt < maxAttemptsPerLength; attempt++) {
        const code = generateShortCode(length);
        const exists = await this.urlShortenerRepository.existsByShortCode(code);

        if (!exists) {
          return code;
        }
      }
    }

    throw new Error('Failed to generate unique short code');
  }

  /**
   * Parse user agent string to extract browser, OS, and device type
   */
  private parseUserAgent(userAgent: string | null): ParsedUserAgent {
    if (!userAgent) {
      return { browser: 'Unknown', os: 'Unknown', deviceType: 'Unknown' };
    }

    const ua = userAgent.toLowerCase();

    // Detect device type
    let deviceType = 'Desktop';
    if (/mobile|android|iphone|ipod|blackberry|windows phone/i.test(ua)) {
      deviceType = 'Mobile';
    } else if (/ipad|tablet/i.test(ua)) {
      deviceType = 'Tablet';
    }

    // Detect browser
    let browser = 'Unknown';
    if (ua.includes('chrome') && !ua.includes('edg')) {
      browser = 'Chrome';
    } else if (ua.includes('firefox')) {
      browser = 'Firefox';
    } else if (ua.includes('safari') && !ua.includes('chrome')) {
      browser = 'Safari';
    } else if (ua.includes('edg')) {
      browser = 'Edge';
    } else if (ua.includes('opera') || ua.includes('opr')) {
      browser = 'Opera';
    } else if (ua.includes('msie') || ua.includes('trident')) {
      browser = 'IE';
    }

    // Detect OS
    let os = 'Unknown';
    if (ua.includes('windows')) {
      os = 'Windows';
    } else if (ua.includes('mac os') || ua.includes('macos')) {
      os = 'macOS';
    } else if (ua.includes('linux') && !ua.includes('android')) {
      os = 'Linux';
    } else if (ua.includes('android')) {
      os = 'Android';
    } else if (
      ua.includes('iphone') ||
      ua.includes('ipad') ||
      ua.includes('ipod')
    ) {
      os = 'iOS';
    }

    return { browser, os, deviceType };
  }
}
