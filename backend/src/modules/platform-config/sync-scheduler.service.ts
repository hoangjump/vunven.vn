import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { ShopeeConfig } from '../shopee/entities/shopee-config.entity';
import { AccessTradeConfig } from '../accesstrade/entities/accesstrade-config.entity';
import { ShopeeService } from '../shopee/shopee.service';
import { AccessTradeService } from '../accesstrade/accesstrade.service';
import { shouldRunSchedulers } from '@common/utils/runtime-flags';

/**
 * SyncSchedulerService
 *
 * Chạy cron job mỗi phút để kiểm tra và tự động sync:
 * - Shopee orders
 * - AccessTrade conversions
 *
 * Logic:
 * 1. Check configs có autoSyncEnabled = true
 * 2. So sánh lastSyncAt + syncIntervalMinutes với thời gian hiện tại
 * 3. Nếu đến lúc sync → gọi syncOrders()
 */
@Injectable()
export class SyncSchedulerService implements OnModuleInit {
  private readonly logger = new Logger(SyncSchedulerService.name);
  private isRunning = false;

  constructor(
    @InjectRepository(ShopeeConfig)
    private shopeeConfigRepo: Repository<ShopeeConfig>,
    @InjectRepository(AccessTradeConfig)
    private accessTradeConfigRepo: Repository<AccessTradeConfig>,
    private shopeeService: ShopeeService,
    private accessTradeService: AccessTradeService,
  ) {}

  onModuleInit() {
    this.logger.log('🚀 SyncSchedulerService initialized - Auto sync enabled');
  }

  /**
   * Cron job chạy mỗi phút
   * Check và sync nếu đến thời gian
   */
  @Cron(CronExpression.EVERY_MINUTE)
  async handleAutoSync() {
    if (!shouldRunSchedulers()) {
      return;
    }

    // Prevent concurrent runs
    if (this.isRunning) {
      this.logger.debug('Previous sync still running, skipping...');
      return;
    }

    this.isRunning = true;
    try {
      await Promise.all([
        this.syncShopeeIfNeeded(),
        this.syncAccessTradeIfNeeded(),
      ]);
    } catch (error) {
      this.logger.error('Auto sync error:', error.message);
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Check và sync Shopee nếu đến lúc
   */
  private async syncShopeeIfNeeded() {
    const configs = await this.shopeeConfigRepo.find({
      where: {
        autoSyncEnabled: true,
        isActive: true,
      },
    });

    for (const config of configs) {
      if (this.shouldSync(config.lastSyncAt, config.syncIntervalMinutes)) {
        this.logger.log(`⏰ Auto syncing Shopee [${config.region}]...`);

        try {
          // Sync 7 ngày gần nhất
          const endDate = new Date();
          const startDate = new Date();
          startDate.setDate(startDate.getDate() - 7);

          const result = await this.shopeeService.syncOrders(
            config.region,
            startDate,
            endDate,
          );

          // Update last sync time
          await this.shopeeConfigRepo.update(config.id, {
            lastSyncAt: new Date(),
            lastSyncStatus: result.success ? 'success' : 'failed',
            lastSyncError: result.success ? null : result.message,
          });

          this.logger.log(
            `✅ Shopee [${config.region}] auto sync: ${result.message}`,
          );
        } catch (error) {
          this.logger.error(
            `❌ Shopee [${config.region}] auto sync failed:`,
            error.message,
          );

          await this.shopeeConfigRepo.update(config.id, {
            lastSyncAt: new Date(),
            lastSyncStatus: 'failed',
            lastSyncError: error.message,
          });
        }
      }
    }
  }

  /**
   * Check và sync AccessTrade nếu đến lúc
   */
  private async syncAccessTradeIfNeeded() {
    const configs = await this.accessTradeConfigRepo.find({
      where: {
        autoSyncEnabled: true,
        isActive: true,
      },
    });

    for (const config of configs) {
      if (this.shouldSync(config.lastSyncAt, config.syncIntervalMinutes)) {
        this.logger.log(`⏰ Auto syncing AccessTrade [${config.region}]...`);

        try {
          // Sync 7 ngày gần nhất
          const endDate = new Date();
          const startDate = new Date();
          startDate.setDate(startDate.getDate() - 7);

          const result = await this.accessTradeService.syncConversions(
            config.region,
            startDate,
            endDate,
          );

          // Update last sync time
          await this.accessTradeConfigRepo.update(config.id, {
            lastSyncAt: new Date(),
            lastSyncStatus: result.success ? 'success' : 'failed',
            lastSyncError: result.success ? null : result.message,
            lastSyncCount:
              (result.data?.new || 0) + (result.data?.updated || 0),
          });

          this.logger.log(
            `✅ AccessTrade [${config.region}] auto sync: ${result.message}`,
          );
        } catch (error) {
          this.logger.error(
            `❌ AccessTrade [${config.region}] auto sync failed:`,
            error.message,
          );

          await this.accessTradeConfigRepo.update(config.id, {
            lastSyncAt: new Date(),
            lastSyncStatus: 'failed',
            lastSyncError: error.message,
          });
        }
      }
    }
  }

  /**
   * Check xem có nên sync không
   * So sánh lastSyncAt + interval với current time
   */
  private shouldSync(
    lastSyncAt: Date | null,
    intervalMinutes: number,
  ): boolean {
    if (!lastSyncAt) {
      // Chưa sync lần nào → sync ngay
      return true;
    }

    const now = new Date();
    const nextSyncTime = new Date(
      lastSyncAt.getTime() + intervalMinutes * 60 * 1000,
    );

    return now >= nextSyncTime;
  }

  /**
   * Manual trigger sync tất cả (for admin)
   */
  async triggerSyncAll(): Promise<{ shopee: any[]; accessTrade: any[] }> {
    this.logger.log('🔄 Manual sync triggered for all platforms...');

    const shopeeResults: any[] = [];
    const accessTradeResults: any[] = [];

    // Sync all Shopee configs
    const shopeeConfigs = await this.shopeeConfigRepo.find({
      where: { isActive: true },
    });

    for (const config of shopeeConfigs) {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);

      const result = await this.shopeeService.syncOrders(
        config.region,
        startDate,
        endDate,
      );
      shopeeResults.push({ region: config.region, ...result });
    }

    // Sync all AccessTrade configs
    const accessTradeConfigs = await this.accessTradeConfigRepo.find({
      where: { isActive: true },
    });

    for (const config of accessTradeConfigs) {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);

      const result = await this.accessTradeService.syncConversions(
        config.region,
        startDate,
        endDate,
      );
      accessTradeResults.push({ region: config.region, ...result });
    }

    return { shopee: shopeeResults, accessTrade: accessTradeResults };
  }

  /**
   * Get sync status for all platforms
   */
  async getSyncStatus(): Promise<{
    shopee: any[];
    accessTrade: any[];
    nextCheckIn: string;
  }> {
    const shopeeConfigs = await this.shopeeConfigRepo.find({
      where: { isActive: true },
      select: [
        'id',
        'region',
        'displayName',
        'autoSyncEnabled',
        'syncIntervalMinutes',
        'lastSyncAt',
        'lastSyncStatus',
        'lastSyncError',
      ],
    });

    const accessTradeConfigs = await this.accessTradeConfigRepo.find({
      where: { isActive: true },
      select: [
        'id',
        'region',
        'displayName',
        'autoSyncEnabled',
        'syncIntervalMinutes',
        'lastSyncAt',
        'lastSyncStatus',
        'lastSyncError',
        'lastSyncCount',
      ],
    });

    return {
      shopee: shopeeConfigs.map((c) => ({
        ...c,
        nextSyncAt:
          c.autoSyncEnabled && c.lastSyncAt
            ? new Date(
                c.lastSyncAt.getTime() + c.syncIntervalMinutes * 60 * 1000,
              )
            : null,
      })),
      accessTrade: accessTradeConfigs.map((c) => ({
        ...c,
        nextSyncAt:
          c.autoSyncEnabled && c.lastSyncAt
            ? new Date(
                c.lastSyncAt.getTime() + c.syncIntervalMinutes * 60 * 1000,
              )
            : null,
      })),
      nextCheckIn: '~1 minute',
    };
  }
}
