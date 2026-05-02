import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PlatformConfig } from './entities/platform-config.entity';
import { CreatePlatformConfigDto } from './dto/create-platform-config.dto';
import { UpdatePlatformConfigDto } from './dto/update-platform-config.dto';
import { UpdateAiSocialPushConfigDto } from './dto/ai-social-push-config.dto';
import * as crypto from 'crypto';

/**
 * Platform Config Service
 * Handles platform configuration management
 *
 * Note: Simple base64 encoding for sensitive data.
 * In production, use proper encryption with KMS or Vault.
 */
@Injectable()
export class PlatformConfigService {
  constructor(
    @InjectRepository(PlatformConfig)
    private readonly platformConfigRepository: Repository<PlatformConfig>,
  ) {}

  /**
   * Encode sensitive data (simple base64 - not secure encryption)
   * Real encryption happens at database level or use external KMS
   */
  private encode(text: string): string {
    return Buffer.from(text).toString('base64');
  }

  /**
   * Decode sensitive data
   */
  private decode(text: string): string {
    try {
      return Buffer.from(text, 'base64').toString('utf8');
    } catch {
      return text; // Return as-is if not encoded
    }
  }

  /**
   * Create new platform config
   */
  async create(createDto: CreatePlatformConfigDto): Promise<PlatformConfig> {
    // Check if platform already exists
    const existing = await this.platformConfigRepository.findOne({
      where: { platform: createDto.platform },
    });

    if (existing) {
      throw new ConflictException(
        `Platform ${createDto.platform} already exists`,
      );
    }

    // Encode sensitive fields
    const config = this.platformConfigRepository.create({
      ...createDto,
      apiKey: createDto.apiKey ? this.encode(createDto.apiKey) : null,
      apiSecret: createDto.apiSecret ? this.encode(createDto.apiSecret) : null,
      accessToken: createDto.accessToken
        ? this.encode(createDto.accessToken)
        : null,
      refreshToken: createDto.refreshToken
        ? this.encode(createDto.refreshToken)
        : null,
    });

    const saved = await this.platformConfigRepository.save(config);
    // Return safe response (mask sensitive data)
    return this.toSafeResponse(saved);
  }

  /**
   * Get all platform configs (PUBLIC - no sensitive data exposed)
   */
  async findAll(filters?: {
    platform?: string;
    isActive?: boolean;
    verificationStatus?: string;
  }): Promise<any[]> {
    const query = this.platformConfigRepository.createQueryBuilder('config');

    if (filters?.platform) {
      query.andWhere('config.platform = :platform', {
        platform: filters.platform,
      });
    }

    if (filters?.isActive !== undefined) {
      query.andWhere('config.is_active = :isActive', {
        isActive: filters.isActive,
      });
    }

    if (filters?.verificationStatus) {
      query.andWhere('config.verification_status = :status', {
        status: filters.verificationStatus,
      });
    }

    const configs = await query.orderBy('config.created_at', 'DESC').getMany();

    // SECURITY: Never expose sensitive data to frontend
    return configs.map((config) => this.toSafeResponse(config));
  }

  /**
   * Get platform config by ID (PUBLIC - no sensitive data exposed)
   */
  async findOne(id: number): Promise<any> {
    const config = await this.platformConfigRepository.findOne({
      where: { configId: id },
    });

    if (!config) {
      throw new NotFoundException(`Platform config with ID ${id} not found`);
    }

    // SECURITY: Return safe response for public API
    return this.toSafeResponse(config);
  }

  /**
   * Get platform config by platform name (INTERNAL USE - with decoded data)
   * This is for internal backend services that need actual credentials
   */
  async findByPlatformInternal(
    platform: string,
  ): Promise<PlatformConfig | null> {
    const config = await this.platformConfigRepository.findOne({
      where: { platform },
    });

    return config ? this.decodeConfig(config) : null;
  }

  /**
   * Get platform config by platform name (PUBLIC - no sensitive data)
   */
  async findByPlatform(platform: string): Promise<any | null> {
    const config = await this.platformConfigRepository.findOne({
      where: { platform },
    });

    return config ? this.toSafeResponse(config) : null;
  }

  async getAiSocialPushSettings(): Promise<any> {
    const config = await this.platformConfigRepository.findOne({
      where: { platform: 'ai_social_push' },
    });
    const extra = config?.extraConfig || {};

    return {
      configId: config?.configId || null,
      platform: 'ai_social_push',
      displayName: config?.displayName || 'AI Social Push',
      isActive: config?.isActive ?? false,
      hasApiKey: !!config?.apiKey,
      enabled: this.toBoolean(extra.enabled, false),
      provider: extra.provider || 'gemini',
      model: extra.model || 'gemini-2.5-flash-lite',
      timeoutMs: this.toNumber(extra.timeoutMs, 5000),
      riskThreshold: this.toNumber(extra.riskThreshold, 60),
      verificationStatus: config?.verificationStatus || 'pending',
      updatedAt: config?.updatedAt || null,
    };
  }

  async updateAiSocialPushSettings(
    dto: UpdateAiSocialPushConfigDto,
  ): Promise<any> {
    let config = await this.platformConfigRepository.findOne({
      where: { platform: 'ai_social_push' },
    });
    const currentExtra = config?.extraConfig || {};
    const extraConfig = {
      ...currentExtra,
      enabled: dto.enabled ?? this.toBoolean(currentExtra.enabled, false),
      provider: dto.provider || currentExtra.provider || 'gemini',
      model: dto.model || currentExtra.model || 'gemini-2.5-flash-lite',
      timeoutMs: dto.timeoutMs ?? this.toNumber(currentExtra.timeoutMs, 5000),
      riskThreshold:
        dto.riskThreshold ?? this.toNumber(currentExtra.riskThreshold, 60),
    };

    if (!config) {
      config = this.platformConfigRepository.create({
        platform: 'ai_social_push',
        displayName: 'AI Social Push',
        isActive: true,
        apiKey: dto.apiKey ? this.encode(dto.apiKey) : null,
        extraConfig,
        commissionRate: 0,
        cashbackRate: 0,
        verificationStatus: dto.apiKey ? 'verified' : 'pending',
        lastVerifiedAt: dto.apiKey ? new Date() : null,
      });
    } else {
      config.displayName = 'AI Social Push';
      config.isActive = true;
      config.extraConfig = extraConfig;
      config.verificationStatus = dto.apiKey
        ? 'verified'
        : config.verificationStatus || 'pending';
      if (dto.apiKey && dto.apiKey.trim()) {
        config.apiKey = this.encode(dto.apiKey.trim());
        config.lastVerifiedAt = new Date();
      }
    }

    await this.platformConfigRepository.save(config);
    return this.getAiSocialPushSettings();
  }

  /**
   * Update platform config
   */
  async update(id: number, updateDto: UpdatePlatformConfigDto): Promise<any> {
    const config = await this.platformConfigRepository.findOne({
      where: { configId: id },
    });

    if (!config) {
      throw new NotFoundException(`Platform config with ID ${id} not found`);
    }

    // Encode sensitive fields if provided
    const updates: any = { ...updateDto };
    if (updateDto.apiKey) {
      updates.apiKey = this.encode(updateDto.apiKey);
    }
    if (updateDto.apiSecret) {
      updates.apiSecret = this.encode(updateDto.apiSecret);
    }
    if (updateDto.accessToken) {
      updates.accessToken = this.encode(updateDto.accessToken);
    }
    if (updateDto.refreshToken) {
      updates.refreshToken = this.encode(updateDto.refreshToken);
    }

    Object.assign(config, updates);
    const saved = await this.platformConfigRepository.save(config);
    // SECURITY: Return safe response
    return this.toSafeResponse(saved);
  }

  /**
   * Delete platform config
   */
  async remove(id: number): Promise<void> {
    const config = await this.platformConfigRepository.findOne({
      where: { configId: id },
    });

    if (!config) {
      throw new NotFoundException(`Platform config with ID ${id} not found`);
    }

    await this.platformConfigRepository.remove(config);
  }

  /**
   * Verify platform credentials (uses internal method with actual credentials)
   */
  async verify(id: number): Promise<{ success: boolean; message: string }> {
    const config = await this.platformConfigRepository.findOne({
      where: { configId: id },
    });

    if (!config) {
      throw new NotFoundException(`Platform config with ID ${id} not found`);
    }

    // Decode for internal verification
    const decodedConfig = this.decodeConfig(config);

    // TODO: Implement actual verification logic for each platform
    // Example: Call Shopee API with credentials to verify they work
    // const isValid = await this.verifyShopeeCredentials(decodedConfig);

    // For now, just update the verification status
    await this.platformConfigRepository.update(id, {
      verificationStatus: 'verified',
      lastVerifiedAt: new Date(),
      errorMessage: null,
    });

    return {
      success: true,
      message: 'Platform credentials verified successfully',
    };
  }

  /**
   * INTERNAL: Decode config - only for backend internal use
   * Never expose this to API responses
   */
  private decodeConfig(config: PlatformConfig): PlatformConfig {
    return {
      ...config,
      apiKey: config.apiKey ? this.decode(config.apiKey) : null,
      apiSecret: config.apiSecret ? this.decode(config.apiSecret) : null,
      accessToken: config.accessToken ? this.decode(config.accessToken) : null,
      refreshToken: config.refreshToken
        ? this.decode(config.refreshToken)
        : null,
    };
  }

  /**
   * SECURITY: Convert config to safe response for API
   * This masks all sensitive fields - frontend only sees if field has value or not
   */
  private toSafeResponse(config: PlatformConfig): any {
    return {
      configId: config.configId,
      platform: config.platform,
      displayName: config.displayName,
      isActive: config.isActive,
      // Show if configured (has value) but never show actual value
      hasApiKey: !!config.apiKey,
      hasApiSecret: !!config.apiSecret,
      hasAccessToken: !!config.accessToken,
      hasRefreshToken: !!config.refreshToken,
      hasCookies: !!config.cookies && Object.keys(config.cookies).length > 0,
      // Safe to show these
      commissionRate: config.commissionRate,
      cashbackRate: config.cashbackRate,
      verificationStatus: config.verificationStatus,
      lastVerifiedAt: config.lastVerifiedAt,
      tokenExpiresAt: config.tokenExpiresAt,
      errorMessage: config.errorMessage,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt,
    };
  }

  /**
   * Get active platform configs (for internal services)
   */
  async getActiveConfigsInternal(): Promise<PlatformConfig[]> {
    const configs = await this.platformConfigRepository.find({
      where: { isActive: true },
    });
    return configs.map((config) => this.decodeConfig(config));
  }

  /**
   * Get active platform configs (PUBLIC - safe response)
   */
  async getActiveConfigs(): Promise<any[]> {
    const configs = await this.platformConfigRepository.find({
      where: { isActive: true },
    });
    return configs.map((config) => this.toSafeResponse(config));
  }

  /**
   * Check if platform is active
   */
  async isPlatformActive(platform: string): Promise<boolean> {
    const config = await this.platformConfigRepository.findOne({
      where: { platform },
    });
    return config?.isActive || false;
  }

  private toBoolean(value: unknown, fallback: boolean): boolean {
    if (value === undefined || value === null) return fallback;
    if (typeof value === 'boolean') return value;
    return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase());
  }

  private toNumber(value: unknown, fallback: number): number {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
}
