import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';
import { UserSession } from './entities/user-session.entity';

// Must match auth.service.ts prefixes
const REFRESH_TOKEN_PREFIX = 'refresh_token:';
const USER_TOKENS_PREFIX = 'user_tokens:';

interface CreateSessionParams {
  userId: number;
  jti: string;
  ipAddress?: string;
  userAgent?: string;
  loginMethod?: string;
  expiresAt: Date;
}

interface ParsedDevice {
  deviceType: string;
  browser: string;
  os: string;
}

/**
 * Session Service
 * Manages active user sessions for device management and remote logout
 */
@Injectable()
export class SessionService {
  private readonly logger = new Logger(SessionService.name);

  constructor(
    @InjectRepository(UserSession)
    private readonly sessionRepo: Repository<UserSession>,
    @InjectRedis() private readonly redis: Redis,
  ) {}

  /**
   * Create a new session when user logs in
   * Never blocks auth flow on error
   */
  async createSession(
    params: CreateSessionParams,
  ): Promise<UserSession | null> {
    try {
      const device = this.parseUserAgent(params.userAgent || '');
      const session = this.sessionRepo.create({
        userId: params.userId,
        jti: params.jti,
        deviceType: device.deviceType,
        browser: device.browser,
        os: device.os,
        ipAddress: params.ipAddress,
        loginMethod: params.loginMethod || 'password',
        expiresAt: params.expiresAt,
        lastActiveAt: new Date(),
      });
      const saved = await this.sessionRepo.save(session);
      this.logger.log(
        `Session created for user ${params.userId} (${device.browser}/${device.os})`,
      );
      return saved;
    } catch (err) {
      this.logger.error(`Failed to create session: ${err.message}`);
      return null;
    }
  }

  /**
   * Update session JTI on token rotation (refresh)
   */
  async updateSessionJti(oldJti: string, newJti: string): Promise<void> {
    try {
      await this.sessionRepo.update(
        { jti: oldJti, isRevoked: false },
        { jti: newJti, lastActiveAt: new Date() },
      );
    } catch (err) {
      this.logger.error(`Failed to update session JTI: ${err.message}`);
    }
  }

  /**
   * Get all active (non-revoked, non-expired) sessions for a user
   */
  async getActiveSessions(userId: number): Promise<Partial<UserSession>[]> {
    const sessions = await this.sessionRepo.find({
      where: { userId, isRevoked: false },
      order: { lastActiveAt: 'DESC' },
      select: [
        'id',
        'deviceType',
        'browser',
        'os',
        'ipAddress',
        'loginMethod',
        'lastActiveAt',
        'createdAt',
        'expiresAt',
      ],
    });

    // Filter out expired sessions
    const now = new Date();
    return sessions.filter((s) => s.expiresAt > now);
  }

  /**
   * Revoke a specific session by ID (remote logout)
   * Also invalidates the refresh token in Redis
   */
  async revokeSession(sessionId: number, userId: number): Promise<boolean> {
    const session = await this.sessionRepo.findOne({
      where: { id: sessionId, userId, isRevoked: false },
    });
    if (!session) return false;

    // Revoke in DB
    session.isRevoked = true;
    session.revokedAt = new Date();
    await this.sessionRepo.save(session);

    // Also revoke in Redis (invalidate refresh token immediately)
    await this.redis.del(`${REFRESH_TOKEN_PREFIX}${session.jti}`);
    await this.redis.srem(`${USER_TOKENS_PREFIX}${userId}`, session.jti);

    this.logger.log(
      `Revoked session ${sessionId} for user ${userId} (${session.browser}/${session.os})`,
    );
    return true;
  }

  /**
   * Revoke all sessions except the current one
   * Used for "log out everywhere else"
   */
  async revokeAllOtherSessions(
    userId: number,
    currentJti: string,
  ): Promise<number> {
    const sessions = await this.sessionRepo.find({
      where: { userId, isRevoked: false },
    });

    let count = 0;
    const pipeline = this.redis.pipeline();

    for (const session of sessions) {
      if (session.jti === currentJti) continue; // Skip current session

      session.isRevoked = true;
      session.revokedAt = new Date();
      await this.sessionRepo.save(session);

      pipeline.del(`${REFRESH_TOKEN_PREFIX}${session.jti}`);
      pipeline.srem(`${USER_TOKENS_PREFIX}${userId}`, session.jti);
      count++;
    }

    if (count > 0) {
      await pipeline.exec();
    }

    this.logger.log(`Revoked ${count} other sessions for user ${userId}`);
    return count;
  }

  /**
   * Revoke ALL sessions for a user (used on security events)
   */
  async revokeAllSessionsForUser(userId: number): Promise<void> {
    try {
      await this.sessionRepo.update(
        { userId, isRevoked: false },
        { isRevoked: true, revokedAt: new Date() },
      );
      this.logger.log(`Revoked all sessions for user ${userId}`);
    } catch (err) {
      this.logger.error(`Failed to revoke all sessions: ${err.message}`);
    }
  }

  /**
   * Revoke session by its JTI (used on logout)
   */
  async revokeSessionByJti(jti: string): Promise<void> {
    try {
      await this.sessionRepo.update(
        { jti, isRevoked: false },
        { isRevoked: true, revokedAt: new Date() },
      );
    } catch (err) {
      this.logger.error(`Failed to revoke session by JTI: ${err.message}`);
    }
  }

  /**
   * Parse User-Agent string into device info
   */
  parseUserAgent(ua: string): ParsedDevice {
    let deviceType = 'desktop';
    let browser = 'Unknown';
    let os = 'Unknown';

    if (!ua) return { deviceType, browser, os };

    // Device type
    if (/tablet|ipad/i.test(ua)) deviceType = 'tablet';
    else if (/mobile|android|iphone/i.test(ua)) deviceType = 'mobile';

    // Browser
    if (/edg\//i.test(ua)) browser = 'Edge';
    else if (/opr\//i.test(ua) || /opera/i.test(ua)) browser = 'Opera';
    else if (/chrome/i.test(ua) && !/edg/i.test(ua)) browser = 'Chrome';
    else if (/firefox/i.test(ua)) browser = 'Firefox';
    else if (/safari/i.test(ua) && !/chrome/i.test(ua)) browser = 'Safari';

    // OS
    if (/windows/i.test(ua)) os = 'Windows';
    else if (/mac os|macintosh/i.test(ua) && !/iphone|ipad/i.test(ua))
      os = 'macOS';
    else if (/android/i.test(ua)) os = 'Android';
    else if (/iphone|ipad|ios/i.test(ua)) os = 'iOS';
    else if (/linux/i.test(ua)) os = 'Linux';

    return { deviceType, browser, os };
  }
}
