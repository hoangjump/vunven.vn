import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface TurnstileResponse {
  success: boolean;
  'error-codes'?: string[];
  challenge_ts?: string;
  hostname?: string;
}

/**
 * Cloudflare Turnstile Service
 * Validates CAPTCHA tokens from frontend
 * @see https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
 */
@Injectable()
export class TurnstileService {
  private readonly secretKey: string;
  private readonly verifyUrl =
    'https://challenges.cloudflare.com/turnstile/v0/siteverify';

  constructor(private readonly configService: ConfigService) {
    this.secretKey =
      this.configService.get<string>('CLOUDFLARE_TURNSTILE_SECRET_KEY') || '';
  }

  /**
   * Verify Turnstile token
   * @param token - The token from frontend widget
   * @param remoteIp - Optional client IP address
   * @returns true if valid, throws BadRequestException if invalid
   */
  async verify(token: string, remoteIp?: string): Promise<boolean> {
    // Skip validation in development if no secret key configured
    if (!this.secretKey) {
      console.warn(
        '⚠️ Turnstile secret key not configured - skipping validation',
      );
      return true;
    }

    if (!token) {
      throw new BadRequestException('CAPTCHA verification required');
    }

    try {
      const formData = new URLSearchParams();
      formData.append('secret', this.secretKey);
      formData.append('response', token);
      if (remoteIp) {
        formData.append('remoteip', remoteIp);
      }

      const response = await fetch(this.verifyUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString(),
      });

      const result: TurnstileResponse = await response.json();

      if (!result.success) {
        console.error('Turnstile verification failed:', result['error-codes']);
        throw new BadRequestException(
          'CAPTCHA verification failed. Please try again.',
        );
      }

      return true;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      console.error('Turnstile verification error:', error);
      throw new BadRequestException(
        'CAPTCHA verification failed. Please try again.',
      );
    }
  }
}
