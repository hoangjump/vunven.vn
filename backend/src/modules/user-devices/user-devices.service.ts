import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserDevice } from './entities/user-device.entity';
import { RegisterDeviceDto, UpdatePushTokenDto } from './dto/user-device.dto';
import { BrandContextService } from '@common/brand';

@Injectable()
export class UserDevicesService {
  private readonly logger = new Logger(UserDevicesService.name);

  constructor(
    @InjectRepository(UserDevice)
    private readonly deviceRepo: Repository<UserDevice>,
    private readonly brandContext: BrandContextService,
  ) {}

  // ══════════════════════════════════════════════════════════
  // Device Registration (upsert pattern)
  // ══════════════════════════════════════════════════════════

  /**
   * Register or update a device for a user
   * Uses upsert on (user_id, device_id) unique constraint
   */
  async registerDevice(
    userId: number,
    dto: RegisterDeviceDto,
    ip?: string,
  ): Promise<UserDevice> {
    // Check if device already exists
    let device = await this.deviceRepo.findOne({
      where: {
        userId,
        deviceId: dto.deviceId,
        brand: this.brandContext.brandId,
      },
    });

    if (device) {
      // Update existing device
      device.deviceName = dto.deviceName || device.deviceName;
      device.deviceType = dto.deviceType || device.deviceType;
      device.platform = dto.platform || device.platform;
      device.sourceApp = this.brandContext.sourceApp;
      device.browser = dto.browser || device.browser;
      device.os = dto.os || device.os;
      device.appVersion = dto.appVersion || device.appVersion;
      device.lastIp = ip || device.lastIp;
      device.lastActiveAt = new Date();

      if (dto.pushToken) {
        device.pushToken = dto.pushToken;
        device.pushProvider = dto.pushProvider || device.pushProvider;
      }

      return this.deviceRepo.save(device);
    }

    // Create new device
    device = this.deviceRepo.create({
      userId,
      brand: this.brandContext.brandId,
      sourceApp: this.brandContext.sourceApp,
      deviceId: dto.deviceId,
      deviceName: dto.deviceName || null,
      deviceType: dto.deviceType || 'unknown',
      platform: dto.platform || 'web',
      browser: dto.browser || null,
      os: dto.os || null,
      appVersion: dto.appVersion || null,
      pushToken: dto.pushToken || null,
      pushProvider: dto.pushProvider || null,
      lastIp: ip || null,
    });

    this.logger.log(
      `Device registered: user=${userId} brand=${device.brand} type=${device.deviceType} platform=${device.platform}`,
    );

    return this.deviceRepo.save(device);
  }

  /**
   * Update push token for a specific device
   */
  async updatePushToken(
    userId: number,
    deviceId: string,
    dto: UpdatePushTokenDto,
  ): Promise<void> {
    const device = await this.deviceRepo.findOne({
      where: { userId, deviceId, brand: this.brandContext.brandId },
    });
    if (!device) {
      throw new NotFoundException('Thiết bị không tồn tại');
    }

    await this.deviceRepo.update(device.id, {
      pushToken: dto.pushToken,
      pushProvider: dto.pushProvider,
      sourceApp: this.brandContext.sourceApp,
    });
  }

  /**
   * Touch device — update last active timestamp
   */
  async touchDevice(
    userId: number,
    deviceId: string,
    ip?: string,
  ): Promise<void> {
    await this.deviceRepo.update(
      { userId, deviceId, brand: this.brandContext.brandId },
      {
        lastActiveAt: new Date(),
        lastIp: ip || undefined,
        sourceApp: this.brandContext.sourceApp,
      },
    );
  }

  // ══════════════════════════════════════════════════════════
  // Device Queries
  // ══════════════════════════════════════════════════════════

  /**
   * Get all devices for a user
   */
  async getUserDevices(userId: number): Promise<UserDevice[]> {
    return this.deviceRepo.find({
      where: { userId, brand: this.brandContext.brandId },
      order: { lastActiveAt: 'DESC' },
    });
  }

  /**
   * Get devices with push tokens for a user (for sending notifications)
   */
  async getDevicesWithPushToken(userId: number): Promise<UserDevice[]> {
    return this.deviceRepo
      .createQueryBuilder('d')
      .where('d.user_id = :userId', { userId })
      .andWhere('d.brand = :brand', { brand: this.brandContext.brandId })
      .andWhere('d.push_token IS NOT NULL')
      .orderBy('d.last_active_at', 'DESC')
      .getMany();
  }

  /**
   * Get push tokens for multiple users (batch notification sending)
   */
  async getPushTokensForUsers(
    userIds: number[],
  ): Promise<
    Array<{ userId: number; pushToken: string; pushProvider: string }>
  > {
    if (userIds.length === 0) return [];

    return this.deviceRepo
      .createQueryBuilder('d')
      .select([
        'd.user_id AS "userId"',
        'd.push_token AS "pushToken"',
        'd.push_provider AS "pushProvider"',
      ])
      .where('d.user_id IN (:...userIds)', { userIds })
      .andWhere('d.brand = :brand', { brand: this.brandContext.brandId })
      .andWhere('d.push_token IS NOT NULL')
      .getRawMany();
  }

  /**
   * Get trusted devices for a user
   */
  async getTrustedDevices(userId: number): Promise<UserDevice[]> {
    return this.deviceRepo.find({
      where: { userId, isTrusted: true, brand: this.brandContext.brandId },
      order: { trustedAt: 'DESC' },
    });
  }

  /**
   * Check if a device is trusted
   */
  async isDeviceTrusted(userId: number, deviceId: string): Promise<boolean> {
    const device = await this.deviceRepo.findOne({
      where: {
        userId,
        deviceId,
        isTrusted: true,
        brand: this.brandContext.brandId,
      },
    });
    return !!device;
  }

  // ══════════════════════════════════════════════════════════
  // Trust Management
  // ══════════════════════════════════════════════════════════

  /**
   * Mark a device as trusted (skip 2FA next time)
   */
  async trustDevice(userId: number, deviceId: string): Promise<void> {
    const device = await this.deviceRepo.findOne({
      where: { userId, deviceId, brand: this.brandContext.brandId },
    });
    if (!device) {
      throw new NotFoundException('Thiết bị không tồn tại');
    }

    await this.deviceRepo.update(device.id, {
      isTrusted: true,
      trustedAt: new Date(),
    });
  }

  /**
   * Revoke trust from a device
   */
  async untrustDevice(userId: number, deviceId: string): Promise<void> {
    await this.deviceRepo.update(
      { userId, deviceId, brand: this.brandContext.brandId },
      { isTrusted: false, trustedAt: null },
    );
  }

  /**
   * Revoke trust from all devices (security reset)
   */
  async untrustAllDevices(userId: number): Promise<void> {
    await this.deviceRepo.update(
      { userId, brand: this.brandContext.brandId },
      { isTrusted: false, trustedAt: null },
    );
  }

  // ══════════════════════════════════════════════════════════
  // Device Removal
  // ══════════════════════════════════════════════════════════

  /**
   * Remove a device (user removes their own device)
   */
  async removeDevice(userId: number, deviceId: string): Promise<void> {
    const result = await this.deviceRepo.delete({
      userId,
      deviceId,
      brand: this.brandContext.brandId,
    });
    if (result.affected === 0) {
      throw new NotFoundException('Thiết bị không tồn tại');
    }
  }

  /**
   * Remove all devices for a user (account security reset)
   */
  async removeAllDevices(userId: number): Promise<number> {
    const result = await this.deviceRepo.delete({
      userId,
      brand: this.brandContext.brandId,
    });
    return result.affected || 0;
  }

  async getAdminUserDevices(userId: number): Promise<UserDevice[]> {
    return this.deviceRepo.find({
      where: { userId },
      order: { lastActiveAt: 'DESC' },
    });
  }

  async adminTrustDevice(id: number): Promise<void> {
    const result = await this.deviceRepo.update(id, {
      isTrusted: true,
      trustedAt: new Date(),
    });
    if (!result.affected) {
      throw new NotFoundException('Thiết bị không tồn tại');
    }
  }

  async adminUntrustDevice(id: number): Promise<void> {
    const result = await this.deviceRepo.update(id, {
      isTrusted: false,
      trustedAt: null,
    });
    if (!result.affected) {
      throw new NotFoundException('Thiết bị không tồn tại');
    }
  }

  async adminRemoveDevice(id: number): Promise<void> {
    const result = await this.deviceRepo.delete(id);
    if (!result.affected) {
      throw new NotFoundException('Thiết bị không tồn tại');
    }
  }

  async adminRevokeUserDevices(userId: number): Promise<number> {
    const result = await this.deviceRepo.update(
      { userId },
      {
        isTrusted: false,
        trustedAt: null,
        pushToken: null,
        pushProvider: null,
      },
    );
    return result.affected || 0;
  }

  /**
   * Clear push token when user logs out from a device
   */
  async clearPushToken(userId: number, deviceId: string): Promise<void> {
    await this.deviceRepo.update(
      { userId, deviceId, brand: this.brandContext.brandId },
      { pushToken: null, pushProvider: null },
    );
  }

  // ══════════════════════════════════════════════════════════
  // Admin/Stats
  // ══════════════════════════════════════════════════════════

  /**
   * Get device stats (admin)
   */
  async getStats(): Promise<{
    totalDevices: number;
    byPlatform: Record<string, number>;
    byType: Record<string, number>;
    withPushToken: number;
    trustedDevices: number;
  }> {
    const [total, platformStats, typeStats, pushCount, trustedCount] =
      await Promise.all([
        this.deviceRepo.count(),
        this.deviceRepo
          .createQueryBuilder('d')
          .select('d.platform', 'platform')
          .addSelect('COUNT(*)', 'count')
          .groupBy('d.platform')
          .getRawMany(),
        this.deviceRepo
          .createQueryBuilder('d')
          .select('d.device_type', 'type')
          .addSelect('COUNT(*)', 'count')
          .groupBy('d.device_type')
          .getRawMany(),
        this.deviceRepo
          .createQueryBuilder('d')
          .where('d.push_token IS NOT NULL')
          .getCount(),
        this.deviceRepo.count({ where: { isTrusted: true } }),
      ]);

    const byPlatform: Record<string, number> = {};
    for (const row of platformStats) {
      byPlatform[row.platform] = parseInt(row.count, 10);
    }

    const byType: Record<string, number> = {};
    for (const row of typeStats) {
      byType[row.type] = parseInt(row.count, 10);
    }

    return {
      totalDevices: total,
      byPlatform,
      byType,
      withPushToken: pushCount,
      trustedDevices: trustedCount,
    };
  }
}
