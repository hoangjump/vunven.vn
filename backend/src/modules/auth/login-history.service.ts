import { Injectable, Logger, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Repository } from 'typeorm';
import { UserLoginHistory } from './entities/user-login-history.entity';
import { SecurityService } from '@modules/security/security.service';

// Lockout config
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MINUTES = 15;
const HISTORY_WINDOW_MINUTES = 30;
const IP_FAILED_ATTEMPT_THRESHOLD = 10;

export type LoginStatus = 'success' | 'failed' | 'blocked' | 'locked';
export type LoginMethod =
  | 'password'
  | 'google'
  | 'facebook'
  | 'apple'
  | 'api_token';

interface LogLoginParams {
  userId?: number;
  email: string;
  ipAddress?: string;
  userAgent?: string;
  loginMethod: LoginMethod;
  status: LoginStatus;
  failureReason?: string;
}

interface ParsedDevice {
  deviceType: string;
  browser: string;
  browserVersion: string;
  os: string;
  osVersion: string;
}

/**
 * Login History Service
 * Logs all login attempts and implements account lockout
 */
@Injectable()
export class LoginHistoryService {
  private readonly logger = new Logger(LoginHistoryService.name);

  constructor(
    @InjectRepository(UserLoginHistory)
    private readonly loginHistoryRepo: Repository<UserLoginHistory>,
    @Optional()
    private readonly securityService?: SecurityService,
  ) {}

  /**
   * Log a login attempt
   */
  async log(params: LogLoginParams): Promise<UserLoginHistory> {
    try {
      const device = this.parseUserAgent(params.userAgent || '');

      // Async IP geolocation — never blocks login flow
      let country: string | undefined;
      let city: string | undefined;
      if (
        params.ipAddress &&
        !params.ipAddress.startsWith('127.') &&
        !params.ipAddress.startsWith('::')
      ) {
        try {
          const geo = await fetch(
            `http://ip-api.com/json/${params.ipAddress}?fields=country,city`,
            {
              signal: AbortSignal.timeout(1500),
            },
          );
          if (geo.ok) {
            const geoData = (await geo.json()) as {
              country?: string;
              city?: string;
            };
            country = geoData.country;
            city = geoData.city;
          }
        } catch {
          /* no-op */
        }
      }

      const entry = this.loginHistoryRepo.create({
        userId: params.userId || undefined,
        email: params.email,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
        deviceType: device.deviceType,
        browser: device.browser,
        browserVersion: device.browserVersion,
        os: device.os,
        osVersion: device.osVersion,
        country,
        city,
        loginMethod: params.loginMethod,
        status: params.status,
        failureReason: params.failureReason,
      });

      const saved = await this.loginHistoryRepo.save(entry);
      await this.emitSecuritySignalIfNeeded(saved);
      return saved;
    } catch (error) {
      // Never let logging failure block login flow
      this.logger.error(
        `Failed to log login attempt: ${error.message}`,
        error.stack,
      );
      return null as unknown as UserLoginHistory;
    }
  }

  /**
   * Check if account is locked due to too many failed attempts
   * Returns minutes remaining if locked, 0 if not locked
   */
  async isAccountLocked(email: string): Promise<number> {
    try {
      const windowStart = new Date();
      windowStart.setMinutes(windowStart.getMinutes() - HISTORY_WINDOW_MINUTES);

      const failedCount = await this.loginHistoryRepo.count({
        where: {
          email,
          status: 'failed',
          createdAt: MoreThan(windowStart),
        },
      });

      if (failedCount >= MAX_FAILED_ATTEMPTS) {
        // Find the last failed attempt to calculate remaining lockout time
        const lastFailed = await this.loginHistoryRepo.findOne({
          where: { email, status: 'failed' },
          order: { createdAt: 'DESC' },
        });

        if (lastFailed) {
          const lockoutEnd = new Date(lastFailed.createdAt);
          lockoutEnd.setMinutes(
            lockoutEnd.getMinutes() + LOCKOUT_DURATION_MINUTES,
          );

          const now = new Date();
          if (now < lockoutEnd) {
            return Math.ceil((lockoutEnd.getTime() - now.getTime()) / 60000);
          }
        }
      }

      return 0;
    } catch (error) {
      this.logger.error(`Failed to check account lock: ${error.message}`);
      return 0; // Fail open — don't block legitimate users
    }
  }

  /**
   * Get recent login history for a user (user-facing)
   */
  async getUserHistory(
    userId: number,
    limit = 20,
    page = 1,
  ): Promise<{ data: UserLoginHistory[]; total: number }> {
    const [data, total] = await this.loginHistoryRepo.findAndCount({
      where: { userId, status: 'success' },
      order: { createdAt: 'DESC' },
      take: limit,
      skip: (page - 1) * limit,
      select: [
        'id',
        'ipAddress',
        'deviceType',
        'browser',
        'browserVersion',
        'os',
        'osVersion',
        'country',
        'city',
        'loginMethod',
        'status',
        'createdAt',
      ],
    });

    return { data, total };
  }

  /**
   * Get full login history for admin (includes failures)
   */
  async getAdminHistory(
    filters: {
      userId?: number;
      email?: string;
      ipAddress?: string;
      status?: LoginStatus;
    },
    limit = 50,
    page = 1,
  ): Promise<{ data: UserLoginHistory[]; total: number }> {
    const qb = this.loginHistoryRepo
      .createQueryBuilder('h')
      .orderBy('h.created_at', 'DESC')
      .take(limit)
      .skip((page - 1) * limit);

    if (filters.userId) {
      qb.andWhere('h.user_id = :userId', { userId: filters.userId });
    }
    if (filters.email) {
      qb.andWhere('h.email = :email', { email: filters.email });
    }
    if (filters.ipAddress) {
      qb.andWhere('h.ip_address = :ip', { ip: filters.ipAddress });
    }
    if (filters.status) {
      qb.andWhere('h.status = :status', { status: filters.status });
    }

    const [data, total] = await qb.getManyAndCount();
    return { data, total };
  }

  /**
   * Get failed attempt count for an email (for admin risk view)
   */
  async getRecentFailedCount(email: string, minutes = 60): Promise<number> {
    const since = new Date();
    since.setMinutes(since.getMinutes() - minutes);

    return this.loginHistoryRepo.count({
      where: {
        email,
        status: 'failed',
        createdAt: MoreThan(since),
      },
    });
  }

  /**
   * Get suspicious IPs — IPs with multiple failed logins
   */
  async getSuspiciousIPs(
    limit = 20,
  ): Promise<
    { ip_address: string; fail_count: string; unique_emails: string }[]
  > {
    const since = new Date();
    since.setHours(since.getHours() - 24);

    return this.loginHistoryRepo
      .createQueryBuilder('h')
      .select('h.ip_address', 'ip_address')
      .addSelect('COUNT(*)', 'fail_count')
      .addSelect('COUNT(DISTINCT h.email)', 'unique_emails')
      .where('h.status = :status', { status: 'failed' })
      .andWhere('h.created_at > :since', { since })
      .groupBy('h.ip_address')
      .having('COUNT(*) >= 3')
      .orderBy('fail_count', 'DESC')
      .limit(limit)
      .getRawMany();
  }

  private async emitSecuritySignalIfNeeded(entry: UserLoginHistory): Promise<void> {
    if (!this.securityService) return;

    try {
      if (entry.status === 'locked') {
        await this.securityService.createEvent({
          eventType: 'auth_account_locked',
          severity: 'medium',
          userId: entry.userId,
          ipAddress: entry.ipAddress,
          userAgent: entry.userAgent,
          details: {
            email: entry.email,
            loginMethod: entry.loginMethod,
            failureReason: entry.failureReason,
          },
          actionTaken: 'logged',
        });
        return;
      }

      if (entry.status !== 'failed') return;

      const since = new Date();
      since.setMinutes(since.getMinutes() - HISTORY_WINDOW_MINUTES);
      const [emailFailures, ipFailures] = await Promise.all([
        this.loginHistoryRepo.count({
          where: {
            email: entry.email,
            status: 'failed',
            createdAt: MoreThan(since),
          },
        }),
        entry.ipAddress
          ? this.loginHistoryRepo.count({
              where: {
                ipAddress: entry.ipAddress,
                status: 'failed',
                createdAt: MoreThan(since),
              },
            })
          : Promise.resolve(0),
      ]);

      if (emailFailures === MAX_FAILED_ATTEMPTS) {
        await this.securityService.createEvent({
          eventType: 'brute_force_email',
          severity: 'high',
          userId: entry.userId,
          ipAddress: entry.ipAddress,
          userAgent: entry.userAgent,
          details: {
            email: entry.email,
            failedCount: emailFailures,
            windowMinutes: HISTORY_WINDOW_MINUTES,
            loginMethod: entry.loginMethod,
          },
          actionTaken: 'logged',
        });
      }

      if (entry.ipAddress && ipFailures === IP_FAILED_ATTEMPT_THRESHOLD) {
        await this.securityService.createEvent({
          eventType: 'brute_force_ip',
          severity: 'high',
          userId: entry.userId,
          ipAddress: entry.ipAddress,
          userAgent: entry.userAgent,
          details: {
            failedCount: ipFailures,
            windowMinutes: HISTORY_WINDOW_MINUTES,
            loginMethod: entry.loginMethod,
          },
          actionTaken: 'logged',
        });
      }
    } catch (error) {
      this.logger.warn(`Failed to emit login security signal: ${error.message}`);
    }
  }

  /**
   * Parse User-Agent string into device info with version numbers
   */
  private parseUserAgent(ua: string): ParsedDevice {
    const result: ParsedDevice = {
      deviceType: 'unknown',
      browser: 'unknown',
      browserVersion: '',
      os: 'unknown',
      osVersion: '',
    };

    if (!ua) return result;

    // Device type
    if (/mobile|android|iphone|ipad/i.test(ua)) {
      result.deviceType = /ipad|tablet/i.test(ua) ? 'tablet' : 'mobile';
    } else {
      result.deviceType = 'desktop';
    }

    // Browser + version
    let match: RegExpMatchArray | null;
    if (/edg\//i.test(ua)) {
      result.browser = 'Edge';
      match = ua.match(/Edg\/(\d+)/i);
      result.browserVersion = match?.[1] || '';
    } else if (/chrome/i.test(ua) && !/chromium/i.test(ua)) {
      result.browser = 'Chrome';
      match = ua.match(/Chrome\/(\d+)/i);
      result.browserVersion = match?.[1] || '';
    } else if (/firefox/i.test(ua)) {
      result.browser = 'Firefox';
      match = ua.match(/Firefox\/(\d+)/i);
      result.browserVersion = match?.[1] || '';
    } else if (/safari/i.test(ua) && !/chrome/i.test(ua)) {
      result.browser = 'Safari';
      match = ua.match(/Version\/(\d+)/i);
      result.browserVersion = match?.[1] || '';
    } else if (/opera|opr\//i.test(ua)) {
      result.browser = 'Opera';
      match = ua.match(/(?:OPR|Opera)\/(\d+)/i);
      result.browserVersion = match?.[1] || '';
    }

    // OS + version
    if (/windows/i.test(ua)) {
      result.os = 'Windows';
      match = ua.match(/Windows NT (\d+\.\d+)/i);
      const winVer: Record<string, string> = {
        '10.0': '10/11',
        '6.3': '8.1',
        '6.2': '8',
        '6.1': '7',
      };
      result.osVersion = match ? winVer[match[1]] || match[1] : '';
    } else if (/macintosh|mac os/i.test(ua)) {
      result.os = 'macOS';
      match = ua.match(/Mac OS X (\d+[_\.]\d+)/i);
      result.osVersion = match ? match[1].replace(/_/g, '.') : '';
    } else if (/android/i.test(ua)) {
      result.os = 'Android';
      match = ua.match(/Android (\d+(?:\.\d+)?)/i);
      result.osVersion = match?.[1] || '';
    } else if (/iphone|ipad|ios/i.test(ua)) {
      result.os = 'iOS';
      match = ua.match(/OS (\d+[_\.]\d+)/i);
      result.osVersion = match ? match[1].replace(/_/g, '.') : '';
    } else if (/linux/i.test(ua)) {
      result.os = 'Linux';
    }

    return result;
  }
}
