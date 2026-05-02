import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FacebookAuthRepository } from './facebook-auth.repository';
import { FacebookAuth } from './entities/facebook-auth.entity';
import { FacebookProfileDto } from './dto';
import { UsersService } from '@modules/users/users.service';

/**
 * Facebook Auth Service
 * Business logic for Facebook OAuth authentication
 */
@Injectable()
export class FacebookAuthService {
  private readonly graphApiUrl = 'https://graph.facebook.com/v18.0';

  constructor(
    private readonly facebookAuthRepository: FacebookAuthRepository,
    private readonly usersService: UsersService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Get Facebook OAuth URL for login
   */
  getLoginUrl(redirectUri?: string): string {
    const appId = this.configService.get<string>('FACEBOOK_APP_ID');
    const defaultRedirectUri = this.configService.get<string>(
      'FACEBOOK_REDIRECT_URI',
    );
    const finalRedirectUri = redirectUri || defaultRedirectUri;

    const params = new URLSearchParams({
      client_id: appId,
      redirect_uri: finalRedirectUri,
      scope: 'email,public_profile',
      response_type: 'code',
      state: this.generateState(),
    });

    return `https://www.facebook.com/v18.0/dialog/oauth?${params.toString()}`;
  }

  /**
   * Exchange authorization code for access token
   */
  async exchangeCodeForToken(
    code: string,
    redirectUri?: string,
  ): Promise<string> {
    const appId = this.configService.get<string>('FACEBOOK_APP_ID');
    const appSecret = this.configService.get<string>('FACEBOOK_APP_SECRET');
    const defaultRedirectUri = this.configService.get<string>(
      'FACEBOOK_REDIRECT_URI',
    );
    const finalRedirectUri = redirectUri || defaultRedirectUri;

    const params = new URLSearchParams({
      client_id: appId,
      client_secret: appSecret,
      redirect_uri: finalRedirectUri,
      code,
    });

    const response = await fetch(
      `${this.graphApiUrl}/oauth/access_token?${params.toString()}`,
    );

    if (!response.ok) {
      throw new UnauthorizedException('Failed to exchange code for token');
    }

    const data = await response.json();
    return data.access_token;
  }

  /**
   * Get Facebook user profile from access token
   */
  async getProfile(accessToken: string): Promise<FacebookProfileDto> {
    const fields = 'id,email,name,picture.type(large)';
    const response = await fetch(
      `${this.graphApiUrl}/me?fields=${fields}&access_token=${accessToken}`,
    );

    if (!response.ok) {
      throw new UnauthorizedException('Failed to get Facebook profile');
    }

    return response.json();
  }

  /**
   * Handle Facebook OAuth callback
   * - If user exists with facebook_id → login directly
   * - If user exists with email → link Facebook and login
   * - If user doesn't exist → create new user and login
   * Returns user data for frontend to use with auth
   */
  async handleCallback(
    code: string,
    redirectUri?: string,
  ): Promise<{
    user: any;
    facebookAuth: FacebookAuth | null;
    isNewUser: boolean;
  }> {
    // Exchange code for token
    const fbAccessToken = await this.exchangeCodeForToken(code, redirectUri);

    // Get Facebook profile
    const profile = await this.getProfile(fbAccessToken);

    if (!profile.id) {
      throw new BadRequestException('Invalid Facebook profile');
    }

    // Check if Facebook ID already exists in users table (unified approach)
    let user = await this.usersService.findByFacebookId(profile.id);

    if (user) {
      // User already linked via users.facebook_id → return user
      // Optionally update facebook_auth metadata
      let facebookAuth = await this.facebookAuthRepository.findByFacebookId(
        profile.id,
      );
      if (!facebookAuth) {
        facebookAuth = await this.facebookAuthRepository.create({
          userId: user.userId,
          facebookId: profile.id,
          facebookEmail: profile.email,
          facebookName: profile.name,
          facebookAvatarUrl: profile.picture?.data?.url,
        });
      }

      return {
        user,
        facebookAuth,
        isNewUser: false,
      };
    }

    // Check if email exists in users table
    user = profile.email
      ? await this.usersService.findByEmail(profile.email)
      : null;

    let isNewUser = false;
    let facebookAuth: FacebookAuth;

    if (user) {
      // Link Facebook to existing user (update users.facebook_id)
      await this.usersService.update(user.userId, { facebookId: profile.id });

      // Also create facebook_auth metadata
      facebookAuth = await this.facebookAuthRepository.create({
        userId: user.userId,
        facebookId: profile.id,
        facebookEmail: profile.email,
        facebookName: profile.name,
        facebookAvatarUrl: profile.picture?.data?.url,
      });
    } else {
      // Create new user (similar to Google Auth pattern)
      isNewUser = true;

      // Generate unique referral code
      const referralCode = this.generateReferralCode();

      user = await this.usersService.create({
        email: profile.email || `fb_${profile.id}@vunven.vn`,
        passwordHash: null, // No password for Facebook users
        fullName: profile.name || 'Facebook User',
        facebookId: profile.id, // Store facebook_id in users table
        referralCode,
        referredBy: null,
        isVerified: true, // Facebook accounts are verified
      });

      // Also create facebook_auth metadata
      facebookAuth = await this.facebookAuthRepository.create({
        userId: user.userId,
        facebookId: profile.id,
        facebookEmail: profile.email,
        facebookName: profile.name,
        facebookAvatarUrl: profile.picture?.data?.url,
      });
    }

    return {
      user,
      facebookAuth,
      isNewUser,
    };
  }

  /**
   * Generate a random referral code
   */
  private generateReferralCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  /**
   * Link Facebook to existing user (for logged-in users)
   */
  async linkToUser(userId: number, accessToken: string): Promise<FacebookAuth> {
    // Check if user already has Facebook linked
    const existingLink = await this.facebookAuthRepository.findByUserId(userId);
    if (existingLink) {
      throw new BadRequestException('User already has Facebook linked');
    }

    // Get Facebook profile
    const profile = await this.getProfile(accessToken);

    // Check if Facebook ID already used by another user
    const existingFbAuth = await this.facebookAuthRepository.findByFacebookId(
      profile.id,
    );
    if (existingFbAuth) {
      throw new BadRequestException(
        'This Facebook account is already linked to another user',
      );
    }

    // Create link
    return this.facebookAuthRepository.create({
      userId,
      facebookId: profile.id,
      facebookEmail: profile.email,
      facebookName: profile.name,
      facebookAvatarUrl: profile.picture?.data?.url,
    });
  }

  /**
   * Unlink Facebook from user
   */
  async unlinkFromUser(userId: number): Promise<void> {
    await this.facebookAuthRepository.deleteByUserId(userId);
  }

  /**
   * Find Facebook auth by Facebook ID
   */
  async findByFacebookId(facebookId: string): Promise<FacebookAuth | null> {
    return this.facebookAuthRepository.findByFacebookId(facebookId);
  }

  /**
   * Generate random state for CSRF protection
   */
  private generateState(): string {
    return Math.random().toString(36).substring(2, 15);
  }
}
