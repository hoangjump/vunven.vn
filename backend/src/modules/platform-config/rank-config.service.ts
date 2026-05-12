import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RankConfig } from './entities/rank-config.entity';
import { CacheService } from '@common/services/cache.service';

export interface RankConfigInterface {
  code: string;
  name: string;
  nameVi: string;
  minOrders: number;
  cashbackMinPercent: number;
  cashbackMaxPercent: number;
  cashbackWeightLow: number;
  cashbackWeightHigh: number;
  weightFactor: number;
  badgeColor: string;
  badgeIcon: string;
  colorHex: string;
  avgCashback: number;
  companyRetention: number;
  cashbackBonus: number;
  dailyWithdrawalLimit: number;
  monthlyWithdrawalLimit: number;
  maxWithdrawalPerRequest: number;
}

@Injectable()
export class RankConfigService {
  private readonly logger = new Logger(RankConfigService.name);
  private readonly CACHE_KEY = 'platform-config:rank-configs:v1';
  private rankCache: Map<string, RankConfigInterface> = new Map();
  private lastCacheUpdate: Date | null = null;
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  constructor(
    @InjectRepository(RankConfig)
    private rankConfigRepo: Repository<RankConfig>,
    private readonly cacheService: CacheService,
  ) {
    this.refreshCache();
  }

  /**
   * Refresh cache from database
   */
  async refreshCache(): Promise<void> {
    try {
      const configs = await this.rankConfigRepo.find({
        where: { isActive: true },
        order: { sortOrder: 'ASC' },
      });

      const payload = configs.map((config) => this.toInterface(config));
      this.hydrateLocalCache(payload);
      await this.cacheService.set(this.CACHE_KEY, payload, 5 * 60);
      this.lastCacheUpdate = new Date();
      this.logger.log(
        `Rank config cache refreshed: ${configs.length} ranks loaded`,
      );
    } catch (error) {
      this.logger.error(`Failed to refresh rank cache: ${error.message}`);
    }
  }

  /**
   * Get rank config by code (with cache)
   */
  async getRankByCode(code: string): Promise<RankConfigInterface | null> {
    await this.ensureCacheFresh();
    return this.rankCache.get(code) || null;
  }

  /**
   * Get rank by total orders (with cache)
   */
  async getRankByOrders(totalOrders: number): Promise<RankConfigInterface> {
    await this.ensureCacheFresh();

    const ranks = Array.from(this.rankCache.values()).sort(
      (a, b) => b.minOrders - a.minOrders,
    );

    for (const rank of ranks) {
      if (totalOrders >= rank.minOrders) {
        return rank;
      }
    }

    // Default to trainee
    return this.rankCache.get('trainee') || this.getDefaultTraineeConfig();
  }

  /**
   * Calculate weighted random cashback percentage
   */
  calculateWeightedCashback(rankConfig: RankConfigInterface): number {
    const {
      cashbackMinPercent,
      cashbackMaxPercent,
      cashbackWeightLow,
      cashbackWeightHigh,
      weightFactor,
    } = rankConfig;

    const random = Math.random();
    let result: number;

    // weightFactor probability: use weighted range (more common)
    // (1 - weightFactor) probability: use full range (less common but can get higher)
    if (random < weightFactor) {
      // Weighted range - more likely outcome
      result =
        cashbackWeightLow +
        Math.random() * (cashbackWeightHigh - cashbackWeightLow);
    } else {
      // Full range - lucky users can get higher values
      result =
        cashbackMinPercent +
        Math.random() * (cashbackMaxPercent - cashbackMinPercent);
    }

    return Math.round(result * 100) / 100;
  }

  /**
   * Get next rank config based on current rank code
   */
  async getNextRank(
    currentRankCode: string,
  ): Promise<RankConfigInterface | null> {
    await this.ensureCacheFresh();

    const ranks = Array.from(this.rankCache.values()).sort(
      (a, b) => a.minOrders - b.minOrders,
    );

    const currentIndex = ranks.findIndex((r) => r.code === currentRankCode);
    if (currentIndex === -1 || currentIndex >= ranks.length - 1) {
      return null; // No next rank
    }

    return ranks[currentIndex + 1];
  }

  /**
   * Get all rank configs
   */
  async findAll(): Promise<RankConfig[]> {
    return this.rankConfigRepo.find({
      order: { sortOrder: 'ASC' },
    });
  }

  /**
   * Get active rank configs
   */
  async findActive(): Promise<RankConfig[]> {
    return this.rankConfigRepo.find({
      where: { isActive: true },
      order: { sortOrder: 'ASC' },
    });
  }

  /**
   * Update rank config by code
   */
  async update(
    code: string,
    updateData: Partial<RankConfig>,
  ): Promise<RankConfig> {
    const config = await this.rankConfigRepo.findOne({ where: { code } });
    if (!config) {
      throw new NotFoundException(`Rank config not found: ${code}`);
    }

    Object.assign(config, updateData);
    this.validateRankConfig(config);
    const saved = await this.rankConfigRepo.save(config);

    // Refresh cache after update
    await this.refreshCache();

    return saved;
  }

  /**
   * Update rank config by ID
   */
  async updateById(
    id: number,
    updateData: Partial<RankConfig>,
  ): Promise<RankConfig | null> {
    const config = await this.rankConfigRepo.findOne({ where: { id } });
    if (!config) {
      return null;
    }

    Object.assign(config, updateData);
    this.validateRankConfig(config);
    const saved = await this.rankConfigRepo.save(config);

    // Refresh cache after update
    await this.refreshCache();

    return saved;
  }

  /**
   * Bulk update rank configs
   */
  async bulkUpdate(updates: RankConfig[]): Promise<RankConfig[]> {
    const results: RankConfig[] = [];

    for (const update of updates) {
      const config = await this.rankConfigRepo.findOne({
        where: { id: update.id },
      });
      if (config) {
        Object.assign(config, update);
        this.validateRankConfig(config);
        results.push(await this.rankConfigRepo.save(config));
      }
    }

    // Refresh cache after bulk update
    await this.refreshCache();

    return results;
  }

  // ===== Private Methods =====

  private validateRankConfig(config: RankConfig): void {
    const minOrders = Number(config.minOrders);
    const min = Number(config.cashbackMinPercent);
    const max = Number(config.cashbackMaxPercent);
    const weightLow = Number(config.cashbackWeightLow);
    const weightHigh = Number(config.cashbackWeightHigh);
    const weightFactor = Number(config.weightFactor);

    if (
      [minOrders, min, max, weightLow, weightHigh, weightFactor].some((value) =>
        Number.isNaN(value),
      )
    ) {
      throw new BadRequestException(`${config.code}: rank config contains invalid numbers`);
    }

    if (minOrders < 0) {
      throw new BadRequestException(`${config.code}: minOrders must be >= 0`);
    }

    if (weightFactor < 0 || weightFactor > 1) {
      throw new BadRequestException(`${config.code}: weightFactor must be between 0 and 1`);
    }

    if (min < 0 || weightLow < min || weightHigh < weightLow || max < weightHigh) {
      throw new BadRequestException(
        `${config.code}: cashback range must satisfy min <= weightLow <= weightHigh <= max`,
      );
    }
  }

  private async ensureCacheFresh(): Promise<void> {
    if (
      this.lastCacheUpdate &&
      Date.now() - this.lastCacheUpdate.getTime() <= this.CACHE_TTL &&
      this.rankCache.size > 0
    ) {
      return;
    }

    const loadedFromSharedCache = await this.loadFromSharedCache();
    if (!loadedFromSharedCache) {
      await this.refreshCache();
    }
  }

  private async loadFromSharedCache(): Promise<boolean> {
    const cached = await this.cacheService.get<RankConfigInterface[]>(
      this.CACHE_KEY,
    );
    if (!cached || cached.length === 0) {
      return false;
    }

    this.hydrateLocalCache(cached);
    this.lastCacheUpdate = new Date();
    return true;
  }

  private hydrateLocalCache(configs: RankConfigInterface[]): void {
    this.rankCache.clear();
    for (const config of configs) {
      this.rankCache.set(config.code, config);
    }
  }

  private toInterface(config: RankConfig): RankConfigInterface {
    return {
      code: config.code,
      name: config.name,
      nameVi: config.nameVi,
      minOrders: config.minOrders,
      cashbackMinPercent: Number(config.cashbackMinPercent),
      cashbackMaxPercent: Number(config.cashbackMaxPercent),
      cashbackWeightLow: Number(config.cashbackWeightLow),
      cashbackWeightHigh: Number(config.cashbackWeightHigh),
      weightFactor: Number(config.weightFactor),
      badgeColor: config.badgeColor,
      badgeIcon: config.badgeIcon,
      colorHex: config.colorHex,
      avgCashback: Number(config.avgCashback),
      companyRetention: Number(config.companyRetention),
      cashbackBonus: Number(config.cashbackBonus),
      dailyWithdrawalLimit: Number(config.dailyWithdrawalLimit || 0),
      monthlyWithdrawalLimit: Number(config.monthlyWithdrawalLimit || 0),
      maxWithdrawalPerRequest: Number(config.maxWithdrawalPerRequest || 0),
    };
  }

  private getDefaultTraineeConfig(): RankConfigInterface {
    return {
      code: 'trainee',
      name: 'Trainee',
      nameVi: 'Tập Sự',
      minOrders: 0,
      cashbackMinPercent: 18,
      cashbackMaxPercent: 28,
      cashbackWeightLow: 18,
      cashbackWeightHigh: 23,
      weightFactor: 0.7,
      badgeColor: '#A0522D',
      badgeIcon: '🟤',
      colorHex: '#A0522D',
      avgCashback: 20,
      companyRetention: 80,
      cashbackBonus: 0,
      dailyWithdrawalLimit: 500000,
      monthlyWithdrawalLimit: 5000000,
      maxWithdrawalPerRequest: 500000,
    };
  }
}
