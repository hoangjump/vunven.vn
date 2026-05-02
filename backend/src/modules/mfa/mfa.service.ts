import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { generateSecret, verify, generateURI } from 'otplib';
import { UserMfaSettings } from './entities/user-mfa-settings.entity';
import { User } from '@modules/users/entities/user.entity';
import * as crypto from 'crypto';

// DTOs
import {
  SetupMfaDto,
  VerifyMfaDto,
  EnableMfaDto,
  DisableMfaDto,
  ValidateMfaDto,
  RegenerateBackupCodesDto,
} from './dto/mfa.dto';
import { MfaSetupResponseDto, MfaStatusDto } from './dto/mfa.dto';

/**
 * MFA Service
 * Multi-factor authentication using TOTP and Telegram OTP
 */
@Injectable()
export class MfaService {
  private readonly logger = new Logger(MfaService.name);
  private readonly otpExpiry = 5 * 60; // 5 minutes in seconds
  private readonly backupCodeLength = 10;
  private readonly backupCodeDigits = 8;

  constructor(
    @InjectRepository(UserMfaSettings)
    private readonly mfaRepo: Repository<UserMfaSettings>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {
    // Note: otplib v13 doesn't have global options, configure per call
  }

  // ═══════════════════════════════════════════════════════════
  // TOTP (Google Authenticator) Methods
  // ═══════════════════════════════════════════════════════════

  /**
   * Setup TOTP - Generate secret and QR code
   */
  async setupTOTP(userId: number): Promise<MfaSetupResponseDto> {
    const user = await this.userRepo.findOne({ where: { userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check if already has TOTP enabled
    const existing = await this.mfaRepo.findOne({
      where: { userId, mfaType: 'totp' },
    });

    const secret = existing?.secretKey || this.generateSecret();

    // Generate QR code URL (Google Authenticator format)
    const qrCodeUrl = generateURI({
      issuer: 'VunVen.vn',
      label: user.email,
      secret,
    });

    // Generate backup codes if new setup
    let backupCodes: string[] = [];
    if (
      !existing ||
      !existing.backupCodes ||
      existing.backupCodes.length === 0
    ) {
      backupCodes = this.generateBackupCodes();
    } else {
      backupCodes = existing.backupCodes;
    }

    // Save/update settings (not enabled yet, needs verification)
    if (existing) {
      existing.secretKey = secret;
      existing.backupCodes = backupCodes;
      await this.mfaRepo.save(existing);
    } else {
      await this.mfaRepo.save({
        userId,
        mfaType: 'totp',
        secretKey: secret,
        backupCodes,
        isEnabled: false,
      });
    }

    return {
      secret,
      qrCodeUrl,
      backupCodes,
      mfaType: 'totp',
    };
  }

  /**
   * Verify TOTP code during setup
   */
  async verifyTOTP(userId: number, dto: VerifyMfaDto): Promise<boolean> {
    const settings = await this.mfaRepo.findOne({
      where: { userId, mfaType: 'totp' },
    });

    if (!settings || !settings.secretKey) {
      throw new BadRequestException('TOTP not setup for this user');
    }

    const result = await verify({
      secret: settings.secretKey,
      token: dto.code,
    });
    const isValid = result.valid;

    if (isValid) {
      // Mark as verified but not enabled
      settings.verifiedAt = new Date();
      await this.mfaRepo.save(settings);
    }

    return isValid;
  }

  /**
   * Enable MFA after verification
   */
  async enableMFA(userId: number, dto: EnableMfaDto): Promise<UserMfaSettings> {
    const settings = await this.mfaRepo.findOne({
      where: { userId, mfaType: dto.mfaType || 'totp' },
    });

    if (!settings) {
      throw new BadRequestException('MFA not setup. Please setup first.');
    }

    // Verify code one more time
    const isValid = await this.validateMFAInternal(userId, dto.code, settings);
    if (!isValid) {
      throw new BadRequestException('Invalid verification code');
    }

    settings.isEnabled = true;
    if (dto.backupCodes) {
      settings.backupCodes = dto.backupCodes;
    }

    return await this.mfaRepo.save(settings);
  }

  /**
   * Disable MFA
   */
  async disableMFA(userId: number, dto: DisableMfaDto): Promise<void> {
    const settings = await this.mfaRepo.findOne({
      where: { userId, isEnabled: true },
    });

    if (!settings) {
      throw new BadRequestException('MFA not enabled for this user');
    }

    // Verify code before disabling
    const isValid = await this.validateMFAInternal(userId, dto.code, settings);
    if (!isValid) {
      throw new BadRequestException('Invalid verification code');
    }

    await this.mfaRepo.remove(settings);
  }

  // ═══════════════════════════════════════════════════════════
  // Telegram OTP Methods
  // ═══════════════════════════════════════════════════════════

  /**
   * Setup Telegram OTP - Generate and send OTP via Telegram
   */
  async setupTelegramOTP(
    userId: number,
    telegramService: any,
  ): Promise<{ message: string }> {
    const user = await this.userRepo.findOne({ where: { userId } });
    if (!user || !user.telegramId) {
      throw new BadRequestException('Telegram account not linked');
    }

    // Generate 6-digit OTP
    const code = this.generateOTPCode();

    // Store in Redis with expiry (will implement later)
    // For now, we'll use a temporary table or in-memory storage
    const otpData = {
      code: this.hashOTP(code),
      userId,
      expiresAt: new Date(Date.now() + this.otpExpiry * 1000),
    };

    // Send via Telegram bot
    await telegramService.sendMessage(
      user.telegramId,
      `🔐 *Mã xác minh VunVen.vn*\n\nMã của bạn: ${code}\n\nHết hạn sau 5 phút.`,
      { parse_mode: 'Markdown' },
    );

    return { message: 'OTP sent via Telegram' };
  }

  /**
   * Validate Telegram OTP
   */
  async validateTelegramOTP(userId: number, code: string): Promise<boolean> {
    // This would check against Redis or database
    // For now, placeholder
    return true;
  }

  // ═══════════════════════════════════════════════════════════
  // Common Validation Methods
  // ═══════════════════════════════════════════════════════════

  /**
   * Validate MFA code (used during login)
   */
  async validateMFA(dto: ValidateMfaDto): Promise<boolean> {
    const settings = await this.mfaRepo.findOne({
      where: { userId: dto.userId, isEnabled: true },
    });

    if (!settings) {
      throw new BadRequestException('MFA not enabled for this user');
    }

    // Check backup code first
    if (dto.backupCode) {
      return this.validateBackupCode(settings, dto.backupCode);
    }

    return await this.validateMFAInternal(dto.userId, dto.code, settings);
  }

  /**
   * Regenerate backup codes
   */
  async regenerateBackupCodes(
    userId: number,
    dto: RegenerateBackupCodesDto,
  ): Promise<string[]> {
    const settings = await this.mfaRepo.findOne({
      where: { userId, isEnabled: true },
    });

    if (!settings) {
      throw new BadRequestException('MFA not enabled');
    }

    // Verify current code
    const isValid = await this.validateMFAInternal(userId, dto.code, settings);
    if (!isValid) {
      throw new BadRequestException('Invalid verification code');
    }

    const newBackupCodes = this.generateBackupCodes();
    settings.backupCodes = newBackupCodes;
    await this.mfaRepo.save(settings);

    return newBackupCodes;
  }

  /**
   * Get MFA status for user
   */
  async getMfaStatus(userId: number): Promise<MfaStatusDto> {
    const settings = await this.mfaRepo.findOne({
      where: { userId },
      order: { createdAt: 'DESC' },
    });

    return {
      isEnabled: settings?.isEnabled || false,
      mfaType: settings?.mfaType,
      hasBackupCodes:
        !!settings?.backupCodes && settings.backupCodes.length > 0,
      verifiedAt: settings?.verifiedAt,
    };
  }

  /**
   * Check if user has MFA enabled
   */
  async isMfaEnabled(userId: number): Promise<boolean> {
    const settings = await this.mfaRepo.findOne({
      where: { userId, isEnabled: true },
    });

    return !!settings;
  }

  // ═══════════════════════════════════════════════════════════
  // Private Helpers
  // ═══════════════════════════════════════════════════════════

  /**
   * Generate random secret key for TOTP (Base32 format for authenticator apps)
   */
  private generateSecret(): string {
    return generateSecret();
  }

  /**
   * Generate 6-digit OTP code for Telegram
   */
  private generateOTPCode(): string {
    const min = 100000;
    const max = 999999;
    return Math.floor(Math.random() * (max - min + 1) + min).toString();
  }

  /**
   * Hash OTP for storage
   */
  private hashOTP(code: string): string {
    return crypto.createHash('sha256').update(code).digest('hex');
  }

  /**
   * Generate backup codes
   */
  private generateBackupCodes(): string[] {
    const codes: string[] = [];
    for (let i = 0; i < this.backupCodeLength; i++) {
      let code = '';
      for (let j = 0; j < this.backupCodeDigits; j++) {
        code += Math.floor(Math.random() * 10);
      }
      codes.push(code);
    }
    return codes;
  }

  /**
   * Validate backup code
   */
  private validateBackupCode(
    settings: UserMfaSettings,
    backupCode: string,
  ): boolean {
    if (!settings.backupCodes || settings.backupCodes.length === 0) {
      return false;
    }

    const codeIndex = settings.backupCodes.findIndex((c) => c === backupCode);
    if (codeIndex === -1) {
      return false;
    }

    // Remove used backup code
    settings.backupCodes.splice(codeIndex, 1);
    this.mfaRepo.save(settings);

    return true;
  }

  /**
   * Internal MFA validation
   */
  private async validateMFAInternal(
    userId: number,
    code: string,
    settings?: UserMfaSettings,
  ): Promise<boolean> {
    if (!settings) {
      settings = await this.mfaRepo.findOne({
        where: { userId, isEnabled: true },
      });
    }

    if (!settings) {
      return false;
    }

    if (settings.mfaType === 'totp') {
      const result = await verify({
        secret: settings.secretKey,
        token: code,
      });
      return result.valid;
    }

    if (settings.mfaType === 'telegram') {
      return await this.validateTelegramOTP(userId, code);
    }

    return false;
  }
}
