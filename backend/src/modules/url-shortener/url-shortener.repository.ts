import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { ShortenedUrl, UrlClickLog } from './entities';

/**
 * URL Shortener Repository
 * Handles all database operations for shortened URLs
 */
@Injectable()
export class UrlShortenerRepository {
  constructor(
    @InjectRepository(ShortenedUrl)
    private readonly shortenedUrlRepository: Repository<ShortenedUrl>,
    @InjectRepository(UrlClickLog)
    private readonly urlClickLogRepository: Repository<UrlClickLog>,
  ) {}

  // =====================
  // ShortenedUrl Methods
  // =====================

  /**
   * Create a new shortened URL
   */
  async createShortenedUrl(data: Partial<ShortenedUrl>): Promise<ShortenedUrl> {
    const url = this.shortenedUrlRepository.create(data);
    return this.shortenedUrlRepository.save(url);
  }

  /**
   * Find shortened URL by short code
   */
  async findByShortCode(shortCode: string): Promise<ShortenedUrl | null> {
    return this.shortenedUrlRepository.findOne({
      where: { shortCode, isActive: true },
    });
  }

  /**
   * Check if short code already exists
   */
  async existsByShortCode(shortCode: string): Promise<boolean> {
    const count = await this.shortenedUrlRepository.count({
      where: { shortCode },
    });
    return count > 0;
  }

  /**
   * Find shortened URL by ID
   */
  async findById(urlId: number): Promise<ShortenedUrl | null> {
    return this.shortenedUrlRepository.findOne({
      where: { urlId },
    });
  }

  /**
   * Find shortened URL by ID and user
   */
  async findByIdAndUser(
    urlId: number,
    userId: number,
  ): Promise<ShortenedUrl | null> {
    return this.shortenedUrlRepository.findOne({
      where: { urlId, userId },
    });
  }

  /**
   * Find all URLs by user
   */
  async findByUserId(
    userId: number,
    limit: number = 50,
    offset: number = 0,
  ): Promise<ShortenedUrl[]> {
    return this.shortenedUrlRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });
  }

  /**
   * Get top URLs by click count for a user
   */
  async getTopUrlsByUser(
    userId: number,
    limit: number = 10,
  ): Promise<ShortenedUrl[]> {
    return this.shortenedUrlRepository.find({
      where: { userId, isActive: true },
      order: { clickCount: 'DESC' },
      take: limit,
    });
  }

  /**
   * Count URLs by user
   */
  async countByUserId(userId: number): Promise<number> {
    return this.shortenedUrlRepository.count({
      where: { userId },
    });
  }

  /**
   * Update shortened URL
   */
  async updateShortenedUrl(
    urlId: number,
    data: Partial<ShortenedUrl>,
  ): Promise<void> {
    await this.shortenedUrlRepository.update(urlId, data);
  }

  /**
   * Soft delete (deactivate) a shortened URL
   */
  async deactivate(urlId: number): Promise<void> {
    await this.shortenedUrlRepository.update(urlId, { isActive: false });
  }

  /**
   * Hard delete a shortened URL
   */
  async delete(urlId: number): Promise<void> {
    await this.shortenedUrlRepository.delete(urlId);
  }

  // =====================
  // UrlClickLog Methods
  // =====================

  /**
   * Log a click and update last_clicked_at
   */
  async logClick(data: Partial<UrlClickLog>): Promise<UrlClickLog> {
    const log = this.urlClickLogRepository.create(data);
    const savedLog = await this.urlClickLogRepository.save(log);

    // Update last_clicked_at on the shortened URL
    if (data.urlId) {
      await this.shortenedUrlRepository.update(
        { urlId: data.urlId },
        { lastClickedAt: new Date() },
      );
    }

    return savedLog;
  }

  /**
   * Get total clicks for a URL
   */
  async getTotalClicks(urlId: number): Promise<number> {
    return this.urlClickLogRepository.count({
      where: { urlId },
    });
  }

  /**
   * Get unique visitors count (by IP)
   */
  async getUniqueVisitors(urlId: number): Promise<number> {
    const result = await this.urlClickLogRepository
      .createQueryBuilder('log')
      .select('COUNT(DISTINCT log.ip_address)', 'count')
      .where('log.url_id = :urlId', { urlId })
      .getRawOne();

    return parseInt(result?.count || '0', 10);
  }

  /**
   * Get clicks by date range
   */
  async getClicksByDateRange(
    urlId: number,
    startDate: Date,
    endDate: Date,
  ): Promise<UrlClickLog[]> {
    return this.urlClickLogRepository.find({
      where: {
        urlId,
        clickedAt: Between(startDate, endDate),
      },
      order: { clickedAt: 'DESC' },
    });
  }

  /**
   * Get daily click stats for a URL
   */
  async getDailyStats(
    urlId: number,
    days: number = 30,
  ): Promise<{ date: string; clicks: number; uniqueVisitors: number }[]> {
    const result = await this.urlClickLogRepository
      .createQueryBuilder('log')
      .select('DATE(log.clicked_at)', 'date')
      .addSelect('COUNT(*)', 'clicks')
      .addSelect('COUNT(DISTINCT log.ip_address)', 'uniqueVisitors')
      .where('log.url_id = :urlId', { urlId })
      .andWhere('log.clicked_at >= NOW() - INTERVAL :days DAY', { days })
      .groupBy('DATE(log.clicked_at)')
      .orderBy('date', 'DESC')
      .getRawMany();

    return result.map((row) => ({
      date: row.date,
      clicks: parseInt(row.clicks, 10),
      uniqueVisitors: parseInt(row.uniqueVisitors, 10),
    }));
  }

  /**
   * Get top referrers for a URL
   */
  async getTopReferrers(
    urlId: number,
    limit: number = 10,
  ): Promise<{ referrer: string; count: number }[]> {
    const result = await this.urlClickLogRepository
      .createQueryBuilder('log')
      .select("COALESCE(log.referrer, 'Direct')", 'referrer')
      .addSelect('COUNT(*)', 'count')
      .where('log.url_id = :urlId', { urlId })
      .groupBy('log.referrer')
      .orderBy('count', 'DESC')
      .limit(limit)
      .getRawMany();

    return result.map((row) => ({
      referrer: row.referrer || 'Direct',
      count: parseInt(row.count, 10),
    }));
  }

  /**
   * Get device breakdown for a URL
   */
  async getDeviceBreakdown(
    urlId: number,
  ): Promise<{ device: string; count: number; percentage: number }[]> {
    const total = await this.getTotalClicks(urlId);
    if (total === 0) return [];

    const result = await this.urlClickLogRepository
      .createQueryBuilder('log')
      .select("COALESCE(log.device_type, 'Unknown')", 'device')
      .addSelect('COUNT(*)', 'count')
      .where('log.url_id = :urlId', { urlId })
      .groupBy('log.device_type')
      .orderBy('count', 'DESC')
      .getRawMany();

    return result.map((row) => ({
      device: row.device || 'Unknown',
      count: parseInt(row.count, 10),
      percentage: Math.round((parseInt(row.count, 10) / total) * 100),
    }));
  }

  /**
   * Get browser breakdown for a URL
   */
  async getBrowserBreakdown(
    urlId: number,
  ): Promise<{ browser: string; count: number; percentage: number }[]> {
    const total = await this.getTotalClicks(urlId);
    if (total === 0) return [];

    const result = await this.urlClickLogRepository
      .createQueryBuilder('log')
      .select("COALESCE(log.browser, 'Unknown')", 'browser')
      .addSelect('COUNT(*)', 'count')
      .where('log.url_id = :urlId', { urlId })
      .groupBy('log.browser')
      .orderBy('count', 'DESC')
      .getRawMany();

    return result.map((row) => ({
      browser: row.browser || 'Unknown',
      count: parseInt(row.count, 10),
      percentage: Math.round((parseInt(row.count, 10) / total) * 100),
    }));
  }

  /**
   * Get country breakdown for a URL
   */
  async getCountryBreakdown(
    urlId: number,
  ): Promise<{ country: string; count: number; percentage: number }[]> {
    const total = await this.getTotalClicks(urlId);
    if (total === 0) return [];

    const result = await this.urlClickLogRepository
      .createQueryBuilder('log')
      .select("COALESCE(log.country_code, 'Unknown')", 'country')
      .addSelect('COUNT(*)', 'count')
      .where('log.url_id = :urlId', { urlId })
      .groupBy('log.country_code')
      .orderBy('count', 'DESC')
      .getRawMany();

    return result.map((row) => ({
      country: row.country || 'Unknown',
      count: parseInt(row.count, 10),
      percentage: Math.round((parseInt(row.count, 10) / total) * 100),
    }));
  }
}
