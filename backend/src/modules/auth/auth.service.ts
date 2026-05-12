import {
  Injectable,
  Inject,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  Logger,
  NotFoundException,
  forwardRef,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { randomInt } from 'crypto';
import { UsersService } from '@modules/users/users.service';
import { CoinsService } from '@modules/coins/coins.service';
import { LoginHistoryService } from './login-history.service';
import { SessionService } from './session.service';
import {
  RegisterDto,
  LoginDto,
  AuthResponseDto,
  CheckEmailResponseDto,
} from './dto';
import { JwtPayload } from '@common/interfaces';

// Redis key prefixes for token management
const REFRESH_TOKEN_PREFIX = 'refresh_token:'; // refresh_token:{jti} -> userId
const USER_TOKENS_PREFIX = 'user_tokens:'; // user_tokens:{userId} -> Set of JTIs

/**
 * Authentication Service
 * Handles user authentication, registration, and token management
 */
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @Inject(forwardRef(() => UsersService))
    private readonly usersService: UsersService,
    private readonly coinsService: CoinsService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @InjectRedis() private readonly redis: Redis,
    private readonly loginHistoryService: LoginHistoryService,
    private readonly sessionService: SessionService,
  ) {}

  /**
   * Register a new user
   * @param registerDto - Registration data
   * @returns Authentication response with tokens
   */
  async register(
    registerDto: RegisterDto,
    meta?: { ip?: string; userAgent?: string },
  ): Promise<AuthResponseDto> {
    const { email, password, fullName, phone, referralCode } = registerDto;

    // Check if user already exists
    const existingUser = await this.usersService.findByEmail(email);
    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    // Find referrer if referral code provided
    let referrerId: number | null = null;
    if (referralCode) {
      const referrer = await this.usersService.findByReferralCode(referralCode);
      if (!referrer) {
        throw new BadRequestException('Invalid referral code');
      }
      referrerId = referrer.userId;
    }

    // Hash password
    const passwordHash = await this.hashPassword(password);

    // Generate unique referral code
    const newReferralCode = await this.generateReferralCode();

    // Create user
    const user = await this.usersService.create({
      email,
      passwordHash,
      fullName,
      phone: phone || null,
      referralCode: newReferralCode,
      referredBy: referrerId,
    });

    // Give signup bonus if referred
    if (referrerId) {
      try {
        await this.coinsService.addReferralBonus(referrerId, user.userId);
        this.logger.log(
          `Referral bonus given: referrer=${referrerId}, referee=${user.userId}`,
        );
      } catch (err) {
        this.logger.warn(`Referral bonus failed: ${err.message}`);
      }
    }

    // Generate tokens + session
    return this.generateAuthResponse(user, {
      ip: meta?.ip,
      userAgent: meta?.userAgent,
      loginMethod: 'password',
    });
  }

  /**
   * Login user
   * @param loginDto - Login credentials
   * @returns Authentication response with tokens
   */
  async login(
    loginDto: LoginDto,
    meta?: { ip?: string; userAgent?: string },
  ): Promise<AuthResponseDto> {
    const { email, password } = loginDto;

    // Check account lockout
    const lockedMinutes = await this.loginHistoryService.isAccountLocked(email);
    if (lockedMinutes > 0) {
      await this.loginHistoryService.log({
        email,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
        loginMethod: 'password',
        status: 'locked',
        failureReason: `Account locked for ${lockedMinutes} more minutes`,
      });
      throw new UnauthorizedException(
        `Tài khoản tạm khóa do đăng nhập sai quá nhiều. Thử lại sau ${lockedMinutes} phút.`,
      );
    }

    const user = await this.usersService.findByEmail(email);
    if (!user) {
      await this.loginHistoryService.log({
        email,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
        loginMethod: 'password',
        status: 'failed',
        failureReason: 'User not found',
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check if user has a password (not Google-only account)
    if (!user.passwordHash) {
      await this.loginHistoryService.log({
        userId: user.userId,
        email,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
        loginMethod: 'password',
        status: 'failed',
        failureReason: 'Google-only account',
      });
      throw new UnauthorizedException(
        'Tài khoản này được đăng ký bằng Google. Vui lòng đăng nhập bằng Google.',
      );
    }

    const isPasswordValid = await this.verifyPassword(
      password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      await this.loginHistoryService.log({
        userId: user.userId,
        email,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
        loginMethod: 'password',
        status: 'failed',
        failureReason: 'Invalid password',
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    // Success — log it
    await this.loginHistoryService.log({
      userId: user.userId,
      email,
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
      loginMethod: 'password',
      status: 'success',
    });

    return this.generateAuthResponse(user, {
      ip: meta?.ip,
      userAgent: meta?.userAgent,
      loginMethod: 'password',
    });
  }

  async reactivateAccount(
    loginDto: LoginDto,
    meta?: { ip?: string; userAgent?: string },
  ): Promise<AuthResponseDto> {
    const { email, password } = loginDto;
    const user = await this.usersService.findByEmail(email);
    if (!user || !user.passwordHash) {
      await this.loginHistoryService.log({
        email,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
        loginMethod: 'password',
        status: 'failed',
        failureReason: 'Reactivate invalid credentials',
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await this.verifyPassword(
      password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      await this.loginHistoryService.log({
        userId: user.userId,
        email,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
        loginMethod: 'password',
        status: 'failed',
        failureReason: 'Reactivate invalid password',
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.accountStatus !== 'deletion_scheduled') {
      throw new BadRequestException('Account is not scheduled for deletion');
    }

    if (user.scheduledDeletionAt && user.scheduledDeletionAt < new Date()) {
      throw new BadRequestException('Account deletion grace period has expired');
    }

    const reactivatedUser = await this.usersService.cancelScheduledDeletion(
      user.userId,
    );

    await this.loginHistoryService.log({
      userId: reactivatedUser.userId,
      email,
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
      loginMethod: 'password',
      status: 'success',
    });

    return this.generateAuthResponse(reactivatedUser, {
      ip: meta?.ip,
      userAgent: meta?.userAgent,
      loginMethod: 'password',
    });
  }

  /**
   * Refresh access token with token rotation
   * @param refreshToken - Refresh token
   * @returns New authentication response with rotated tokens
   *
   * Security: Implements refresh token rotation
   * - Each refresh token can only be used once
   * - If a used token is presented again, it's a reuse attack → revoke ALL user tokens
   */
  async refreshToken(refreshToken: string): Promise<AuthResponseDto> {
    try {
      const payload = this.jwtService.verify<JwtPayload & { jti?: string }>(
        refreshToken,
        {
          secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
        },
      );

      if (payload.type !== 'refresh') {
        throw new UnauthorizedException('Invalid token type');
      }

      const jti = payload.jti;
      if (!jti) {
        // Legacy token without JTI - still valid but needs rotation
        this.logger.warn(
          `Legacy refresh token without JTI for user ${payload.sub}`,
        );
        const user = await this.usersService.findById(payload.sub);
        if (!user) {
          throw new UnauthorizedException('User not found');
        }
        return this.generateAuthResponse(user);
      }

      // Check if JTI exists in Redis (token not used before)
      const storedUserId = await this.redis.get(
        `${REFRESH_TOKEN_PREFIX}${jti}`,
      );

      if (!storedUserId) {
        // Token was already used or doesn't exist
        // This could be a reuse attack - revoke ALL user tokens
        this.logger.warn(
          `Refresh token reuse detected for user ${payload.sub}, JTI: ${jti}`,
        );
        await this.revokeAllUserTokens(payload.sub);
        throw new UnauthorizedException(
          'Token reuse detected. All sessions have been invalidated. Please login again.',
        );
      }

      // Verify the token belongs to the right user
      if (parseInt(storedUserId, 10) !== payload.sub) {
        throw new UnauthorizedException('Token mismatch');
      }

      // Invalidate the used refresh token (can't be used again)
      await this.redis.del(`${REFRESH_TOKEN_PREFIX}${jti}`);
      await this.redis.srem(`${USER_TOKENS_PREFIX}${payload.sub}`, jti);

      // Get user and generate new tokens (with new JTI)
      const user = await this.usersService.findById(payload.sub);
      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      this.logger.log(`Token rotated for user ${payload.sub}`);
      const response = await this.generateAuthResponse(user);

      // Update session with new JTI (token rotation)
      if (jti) {
        try {
          const newPayload = this.jwtService.decode(response.refreshToken) as {
            jti?: string;
          };
          if (newPayload?.jti) {
            await this.sessionService.updateSessionJti(jti, newPayload.jti);
          }
        } catch {
          // Never block auth flow
        }
      }

      return response;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  /**
   * Revoke all refresh tokens for a user
   * Used when token reuse is detected or user logs out from all devices
   */
  async revokeAllUserTokens(userId: number): Promise<void> {
    const userTokensKey = `${USER_TOKENS_PREFIX}${userId}`;
    const jtis = await this.redis.smembers(userTokensKey);

    if (jtis.length > 0) {
      // Delete all refresh token entries
      const pipeline = this.redis.pipeline();
      for (const jti of jtis) {
        pipeline.del(`${REFRESH_TOKEN_PREFIX}${jti}`);
      }
      pipeline.del(userTokensKey);
      await pipeline.exec();
      this.logger.log(`Revoked ${jtis.length} tokens for user ${userId}`);
    }

    // Also revoke all sessions in DB
    await this.sessionService.revokeAllSessionsForUser(userId);
  }

  /**
   * Logout user (revoke current token)
   */
  async logout(refreshToken: string): Promise<void> {
    try {
      const payload = this.jwtService.verify<JwtPayload & { jti?: string }>(
        refreshToken,
        {
          secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
        },
      );

      if (payload.jti) {
        await this.redis.del(`${REFRESH_TOKEN_PREFIX}${payload.jti}`);
        await this.redis.srem(
          `${USER_TOKENS_PREFIX}${payload.sub}`,
          payload.jti,
        );
        await this.sessionService.revokeSessionByJti(payload.jti);
        this.logger.log(`Logged out user ${payload.sub}, token ${payload.jti}`);
      }
    } catch {
      // Token invalid, nothing to revoke
    }
  }

  /**
   * Validate user from JWT payload
   * @param payload - JWT payload
   * @returns User or null
   */
  async validateUser(payload: JwtPayload) {
    const user = await this.usersService.findById(payload.sub);
    if (
      user?.accountStatus &&
      ['deletion_scheduled', 'deleted'].includes(user.accountStatus)
    ) {
      return null;
    }
    return user;
  }

  /**
   * Hash password using bcrypt
   */
  private async hashPassword(password: string): Promise<string> {
    const saltRounds = 12;
    return bcrypt.hash(password, saltRounds);
  }

  /**
   * Verify password against hash
   */
  private async verifyPassword(
    password: string,
    hash: string,
  ): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  /**
   * Generate authentication response with tokens
   * Uses refresh token rotation with JTI for security
   */
  private async generateAuthResponse(
    user: {
      userId: number;
      email: string;
      fullName: string;
      balance: number;
      isVerified: boolean;
      referralCode?: string | null;
      role?: string;
      accountStatus?: string;
    },
    meta?: { ip?: string; userAgent?: string; loginMethod?: string },
  ): Promise<AuthResponseDto> {
    if (
      user.accountStatus &&
      ['deletion_scheduled', 'deleted'].includes(user.accountStatus)
    ) {
      throw new UnauthorizedException('Account is scheduled for deletion');
    }

    // Generate unique JTI for refresh token (for rotation)
    const jti = uuidv4();

    // SECURITY (M1): Minimal JWT payload — no email to reduce exposure
    const accessTokenPayload: JwtPayload = {
      sub: user.userId,
      type: 'access',
    };

    const refreshTokenPayload: JwtPayload & { jti: string } = {
      sub: user.userId,
      type: 'refresh',
      jti, // Unique token ID for rotation tracking
    };

    // Access token: 1 hour (configurable, but default to 1h for security)
    const accessExpiresIn = this.configService.get<string>(
      'JWT_EXPIRES_IN',
      '1h',
    );
    const accessToken = this.jwtService.sign(accessTokenPayload, {
      secret: this.configService.get<string>('JWT_SECRET'),
      expiresIn: accessExpiresIn,
    });

    // Refresh token: 30 days (with rotation on each use)
    const refreshExpiresIn = this.configService.get<string>(
      'JWT_REFRESH_EXPIRES_IN',
      '30d',
    );
    const refreshToken = this.jwtService.sign(refreshTokenPayload, {
      secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      expiresIn: refreshExpiresIn,
    });

    // Store JTI in Redis for refresh token validation
    // Key: refresh_token:{jti} -> userId
    // TTL: 30 days (same as refresh token expiry)
    const refreshTtlSeconds = 30 * 24 * 60 * 60; // 30 days
    await this.redis.setex(
      `${REFRESH_TOKEN_PREFIX}${jti}`,
      refreshTtlSeconds,
      user.userId.toString(),
    );

    // Also track all JTIs for this user (for revocation)
    // Key: user_tokens:{userId} -> Set of JTIs
    await this.redis.sadd(`${USER_TOKENS_PREFIX}${user.userId}`, jti);
    await this.redis.expire(
      `${USER_TOKENS_PREFIX}${user.userId}`,
      refreshTtlSeconds,
    );

    // Create session record if meta available (login/register/oauth)
    if (meta) {
      try {
        await this.sessionService.createSession({
          userId: user.userId,
          jti,
          ipAddress: meta.ip,
          userAgent: meta.userAgent,
          loginMethod: meta.loginMethod || 'password',
          expiresAt: new Date(Date.now() + refreshTtlSeconds * 1000),
        });
      } catch (err) {
        this.logger.error(`Session creation failed: ${err.message}`);
      }
    }

    // Calculate expiresIn for access token
    const accessExpiresInSeconds = this.parseExpiresIn(accessExpiresIn);

    return {
      accessToken,
      refreshToken,
      expiresIn: accessExpiresInSeconds,
      user: {
        userId: user.userId,
        email: user.email,
        fullName: user.fullName,
        balance: user.balance,
        isVerified: user.isVerified,
        referralCode: user.referralCode || undefined,
        role: user.role,
      },
    };
  }

  /**
   * Parse expiration string (e.g., '1h', '7d', '30d') to seconds
   */
  private parseExpiresIn(expiresIn: string): number {
    const match = expiresIn.match(/^(\d+)([smhd])$/);
    if (!match) {
      return 3600; // Default 1 hour
    }
    const value = parseInt(match[1], 10);
    const unit = match[2];
    switch (unit) {
      case 's':
        return value;
      case 'm':
        return value * 60;
      case 'h':
        return value * 60 * 60;
      case 'd':
        return value * 24 * 60 * 60;
      default:
        return 3600;
    }
  }

  /**
   * Generate unique referral code
   */
  private async generateReferralCode(): Promise<string> {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code: string;
    let exists = true;

    while (exists) {
      code = 'REF';
      for (let i = 0; i < 8; i++) {
        code += characters.charAt(randomInt(characters.length));
      }
      const existingUser = await this.usersService.findByReferralCode(code);
      exists = !!existingUser;
    }

    return code!;
  }

  /**
   * Authenticate with Google Access Token
   * @param tokenOrCredential - Google access token (implicit flow) OR JWT credential (Sign-In flow)
   * @param referralCode - Optional referral code for new users
   * @returns Authentication response with tokens
   */
  async googleAuth(
    tokenOrCredential: string,
    referralCode?: string,
    meta?: { ip?: string; userAgent?: string },
  ): Promise<AuthResponseDto> {
    try {
      let email: string;
      let name: string | undefined;
      let picture: string | undefined;
      let googleId: string | undefined;

      // Detect if this is a JWT credential (from google.accounts.id / Sign In With Google)
      // JWT has 3 base64 parts separated by dots
      const isJwtCredential =
        tokenOrCredential.split('.').length === 3 &&
        tokenOrCredential.startsWith('eyJ');

      if (isJwtCredential) {
        // Decode JWT payload (Google Sign-In credential)
        // The JWT is signed by Google — verify via Google's tokeninfo endpoint
        const verifyResponse = await fetch(
          `https://oauth2.googleapis.com/tokeninfo?id_token=${tokenOrCredential}`,
        );

        if (!verifyResponse.ok) {
          throw new UnauthorizedException('Invalid Google credential');
        }

        const payload = await verifyResponse.json();

        const allowedClientIds = [
          this.configService.get<string>('GOOGLE_CLIENT_ID'),
          this.configService.get<string>('GOOGLE_WEB_CLIENT_ID'),
          this.configService.get<string>('GOOGLE_IOS_CLIENT_ID'),
        ]
          .flatMap((value) => value?.split(',') ?? [])
          .map((value) => value.trim())
          .filter((value): value is string => value.length > 0);

        if (allowedClientIds.length > 0 && !allowedClientIds.includes(payload.aud)) {
          throw new UnauthorizedException('Invalid Google credential audience');
        }

        email = payload.email;
        name = payload.name;
        picture = payload.picture;
        googleId = payload.sub;
      } else {
        // Access token flow — fetch user info from Google
        const response = await fetch(
          `https://www.googleapis.com/oauth2/v3/userinfo?access_token=${tokenOrCredential}`,
        );

        if (!response.ok) {
          throw new UnauthorizedException('Invalid Google token');
        }

        const payload = await response.json();

        if (!payload || !payload.email) {
          throw new UnauthorizedException('Invalid Google token');
        }

        email = payload.email;
        name = payload.name;
        picture = payload.picture;
        googleId = payload.sub;
      }

      if (!email) {
        throw new UnauthorizedException(
          'Google authentication failed: no email',
        );
      }

      // Check if user exists
      let user = await this.usersService.findByEmail(email);

      if (user) {
        // User exists, update Google ID if not set
        if (!user.googleId) {
          await this.usersService.update(user.userId, { googleId });
        }
      } else {
        // Find referrer if referral code provided
        let referrerId: number | null = null;
        if (referralCode) {
          const referrer =
            await this.usersService.findByReferralCode(referralCode);
          if (referrer) {
            referrerId = referrer.userId;
          }
        }

        // Generate unique referral code for new user
        const newReferralCode = await this.generateReferralCode();

        // Create new user with Google info
        user = await this.usersService.create({
          email,
          passwordHash: null, // No password for Google users
          fullName: name || email.split('@')[0],
          googleId,
          referralCode: newReferralCode,
          referredBy: referrerId,
          isVerified: true, // Google accounts are verified
        });

        // Give signup bonus if referred
        if (referrerId) {
          try {
            await this.coinsService.addReferralBonus(referrerId, user.userId);
          } catch {
            /* never block auth flow */
          }
        }
      }

      // Log Google login to history
      try {
        await this.loginHistoryService.log({
          userId: user.userId,
          email: user.email,
          ipAddress: meta?.ip,
          userAgent: meta?.userAgent,
          loginMethod: 'google',
          status: 'success',
        });
      } catch {
        /* never block auth flow */
      }

      return this.generateAuthResponse(
        user,
        meta ? { ...meta, loginMethod: 'google' } : undefined,
      );
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      const message = error instanceof Error ? error.message : String(error);
      const stack = error instanceof Error ? error.stack : undefined;
      this.logger.error(`Google authentication failed: ${message}`, stack);
      throw new UnauthorizedException('Google authentication failed');
    }
  }

  /**
   * Authenticate with Apple Sign In
   * Decodes Apple identity token JWT and creates/logs in user
   */
  async appleAuth(
    identityToken: string,
    fullName?: string,
    email?: string,
    referralCode?: string,
    meta?: { ip?: string; userAgent?: string },
  ): Promise<AuthResponseDto> {
    try {
      // Decode Apple JWT payload (base64url)
      const parts = identityToken.split('.');
      if (parts.length !== 3) {
        throw new UnauthorizedException('Invalid Apple identity token');
      }

      const payload = JSON.parse(
        Buffer.from(
          parts[1].replace(/-/g, '+').replace(/_/g, '/'),
          'base64',
        ).toString(),
      );

      // Verify issuer is Apple
      if (payload.iss !== 'https://appleid.apple.com') {
        throw new UnauthorizedException('Invalid Apple token issuer');
      }

      // Apple only sends email on first sign-in, use sub as unique ID
      const appleId = payload.sub;
      const appleEmail = email || payload.email;

      if (!appleEmail && !appleId) {
        throw new UnauthorizedException(
          'Apple authentication failed: no email or ID',
        );
      }

      // Check if user exists by email or by appleId stored in googleId field (reuse field)
      let user = appleEmail
        ? await this.usersService.findByEmail(appleEmail)
        : null;

      // Also check by Apple ID stored in googleId (for users who signed in before without email)
      if (!user && appleId) {
        user = await this.usersService.findByGoogleId(appleId);
      }

      if (user) {
        // Update googleId to store Apple ID if not set
        if (!user.googleId) {
          await this.usersService.update(user.userId, { googleId: appleId });
        }
      } else {
        // Create new user
        let referrerId: number | null = null;
        if (referralCode) {
          const referrer =
            await this.usersService.findByReferralCode(referralCode);
          if (referrer) referrerId = referrer.userId;
        }

        const newReferralCode = await this.generateReferralCode();

        user = await this.usersService.create({
          email: appleEmail || `apple_${appleId}@vunven.vn`,
          passwordHash: null,
          fullName: fullName || appleEmail?.split('@')[0] || 'Apple User',
          googleId: appleId, // Reuse googleId field for Apple ID
          referralCode: newReferralCode,
          referredBy: referrerId,
          isVerified: true,
        });

        // Give signup bonus if referred
        if (referrerId) {
          try {
            await this.coinsService.addReferralBonus(referrerId, user.userId);
          } catch {
            /* never block auth flow */
          }
        }
      }

      // Log Apple login
      try {
        await this.loginHistoryService.log({
          userId: user.userId,
          email: user.email,
          ipAddress: meta?.ip,
          userAgent: meta?.userAgent,
          loginMethod: 'apple',
          status: 'success',
        });
      } catch {
        /* never block auth flow */
      }

      return this.generateAuthResponse(
        user,
        meta ? { ...meta, loginMethod: 'apple' } : undefined,
      );
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException('Apple authentication failed');
    }
  }

  /**
   * Authenticate with Facebook Access Token
   * @param accessToken - Facebook access token from frontend
   * @param referralCode - Optional referral code for new users
   * @returns Authentication response with tokens
   */
  async facebookAuth(
    accessToken: string,
    referralCode?: string,
    meta?: { ip?: string; userAgent?: string },
  ): Promise<AuthResponseDto> {
    try {
      // SECURITY (C7): Build appsecret_proof for secure server-side API calls
      const appSecret = this.configService.get<string>(
        'FACEBOOK_APP_SECRET',
        '',
      );
      let fbUrl = `https://graph.facebook.com/v18.0/me?fields=id,email,name,picture.type(large)&access_token=${accessToken}`;
      if (appSecret) {
        const { createHmac } = await import('crypto');
        const proof = createHmac('sha256', appSecret)
          .update(accessToken)
          .digest('hex');
        fbUrl += `&appsecret_proof=${proof}`;
      }

      // Fetch user info from Facebook using access token
      const response = await fetch(fbUrl);

      if (!response.ok) {
        throw new UnauthorizedException('Invalid Facebook token');
      }

      const payload = await response.json();

      if (!payload || !payload.id) {
        throw new UnauthorizedException('Invalid Facebook token');
      }

      const { id: facebookId, email, name, picture } = payload;

      // Check if user exists by Facebook ID first
      let user = await this.usersService.findByFacebookId(facebookId);

      if (user) {
        // User found by Facebook ID
        try {
          await this.loginHistoryService.log({
            userId: user.userId,
            email: user.email,
            ipAddress: meta?.ip,
            userAgent: meta?.userAgent,
            loginMethod: 'facebook',
            status: 'success',
          });
        } catch {
          /* no-op */
        }
        return this.generateAuthResponse(
          user,
          meta ? { ...meta, loginMethod: 'facebook' } : undefined,
        );
      }

      // Check if user exists by email
      if (email) {
        user = await this.usersService.findByEmail(email);
        if (user) {
          // User exists, update Facebook ID if not set
          if (!user.facebookId) {
            await this.usersService.update(user.userId, { facebookId });
          }
          try {
            await this.loginHistoryService.log({
              userId: user.userId,
              email: user.email,
              ipAddress: meta?.ip,
              userAgent: meta?.userAgent,
              loginMethod: 'facebook',
              status: 'success',
            });
          } catch {
            /* no-op */
          }
          return this.generateAuthResponse(
            user,
            meta ? { ...meta, loginMethod: 'facebook' } : undefined,
          );
        }
      }

      // Create new user
      // Find referrer if referral code provided
      let referrerId: number | null = null;
      if (referralCode) {
        const referrer =
          await this.usersService.findByReferralCode(referralCode);
        if (referrer) {
          referrerId = referrer.userId;
        }
      }

      // Generate unique referral code for new user
      const newReferralCode = await this.generateReferralCode();

      // Create new user with Facebook info
      user = await this.usersService.create({
        email: email || `fb_${facebookId}@vunven.vn`,
        passwordHash: null, // No password for Facebook users
        fullName: name || 'Facebook User',
        facebookId,
        referralCode: newReferralCode,
        referredBy: referrerId,
        isVerified: true, // Facebook accounts are verified
      });

      // Give signup bonus if referred
      if (referrerId) {
        try {
          await this.coinsService.addReferralBonus(referrerId, user.userId);
        } catch {
          /* never block auth flow */
        }
      }

      try {
        await this.loginHistoryService.log({
          userId: user.userId,
          email: user.email,
          ipAddress: meta?.ip,
          userAgent: meta?.userAgent,
          loginMethod: 'facebook',
          status: 'success',
        });
      } catch {
        /* no-op */
      }
      return this.generateAuthResponse(
        user,
        meta ? { ...meta, loginMethod: 'facebook' } : undefined,
      );
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Facebook authentication failed');
    }
  }

  /**
   * Check if email exists in the system
   * @param email - Email to check
   * @returns Information about the email
   */
  async checkEmail(email: string): Promise<CheckEmailResponseDto> {
    const user = await this.usersService.findByEmail(email);

    if (!user) {
      return { exists: false };
    }

    // SECURITY (C6): Only expose minimal info — no userId, no provider details
    // Frontend only needs to know: exists + has password (for login form)
    return {
      exists: true,
      hasPassword: !!user.passwordHash,
    };
  }

  /**
   * Generate a merge code for account linking
   * @param userId - User ID generating the code
   * @returns The merge code and expiration time
   */
  async generateMergeCode(
    userId: number,
  ): Promise<{ code: string; expiresIn: number }> {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Generate 6-character alphanumeric code (SECURITY H4: use crypto.randomInt)
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += characters.charAt(randomInt(characters.length));
    }

    // Store in Redis with 10 minute expiry
    const key = `merge_code:${userId}`;
    await this.redis.setex(key, 600, code);

    this.logger.log(`Generated merge code for user ${userId}`);

    return {
      code,
      expiresIn: 600, // 10 minutes
    };
  }

  /**
   * Verify merge code and merge accounts
   * @param currentUserId - The current logged-in user (FB account to be merged)
   * @param targetUserId - The target account to merge into
   * @param code - The merge code
   * @returns Merge result
   */
  async verifyAndMergeAccounts(
    currentUserId: number,
    targetUserId: number,
    code: string,
  ): Promise<{ success: boolean; email: string; message: string }> {
    // Get current user (FB account)
    const currentUser = await this.usersService.findById(currentUserId);
    if (!currentUser) {
      throw new NotFoundException('Current user not found');
    }

    // Check if current user is a Facebook user
    if (!currentUser.facebookId) {
      throw new BadRequestException('Only Facebook accounts can be merged');
    }

    // Get target user
    const targetUser = await this.usersService.findById(targetUserId);
    if (!targetUser) {
      throw new NotFoundException('Target user not found');
    }

    // Verify the merge code
    const key = `merge_code:${targetUserId}`;
    const storedCode = await this.redis.get(key);

    if (!storedCode || storedCode !== code.toUpperCase()) {
      throw new BadRequestException('Invalid or expired merge code');
    }

    // Check if target account already has Facebook linked
    if (targetUser.facebookId) {
      throw new ConflictException(
        'Target account already has a Facebook account linked',
      );
    }

    // Merge: Link Facebook ID to target account
    await this.usersService.update(targetUser.userId, {
      facebookId: currentUser.facebookId,
    });

    // Transfer balance from current user to target user if any
    if (currentUser.balance > 0) {
      await this.usersService.updateBalance(
        targetUser.userId,
        Number(currentUser.balance),
      );
    }

    // Delete the merge code
    await this.redis.del(key);

    // Soft delete the old FB account (mark as merged)
    await this.usersService.update(currentUser.userId, {
      email: `merged_${currentUser.userId}_${currentUser.email}`,
      facebookId: null,
    });

    this.logger.log(`Merged account ${currentUserId} into ${targetUserId}`);

    return {
      success: true,
      email: targetUser.email,
      message:
        'Accounts merged successfully. Please login again with your original account.',
    };
  }

  /**
   * Update email for Facebook user
   * @param userId - User ID
   * @param newEmail - New email address
   * @returns Updated user
   */
  async updateFacebookUserEmail(
    userId: number,
    newEmail: string,
  ): Promise<AuthResponseDto> {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check if the user is a Facebook user with auto-generated email
    if (!user.facebookId || !user.email.startsWith('fb_')) {
      throw new BadRequestException(
        'This operation is only for Facebook users with auto-generated emails',
      );
    }

    // Check if new email already exists
    const existingUser = await this.usersService.findByEmail(newEmail);
    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    // Update email
    const updatedUser = await this.usersService.update(userId, {
      email: newEmail,
    });
    if (!updatedUser) {
      throw new BadRequestException('Failed to update email');
    }

    return this.generateAuthResponse(updatedUser);
  }
}
