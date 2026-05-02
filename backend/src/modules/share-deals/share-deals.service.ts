import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ShareDealsRepository } from './share-deals.repository';
import { FraudCheckService } from './fraud-check.service';
import { UrlShortenerService } from '@modules/url-shortener/url-shortener.service';
import { RankConfigService } from '@modules/platform-config/rank-config.service';
import { CoinsService } from '@modules/coins/coins.service';
import {
  ShareDeal,
  ShareDealConversion,
  ShareDealLeaderboard,
} from './entities';
import { FraudCheckInput } from './dto/fraud-check.dto';
import {
  CreateShareDealDto,
  ShareDealResponseDto,
  ShareDealListItemDto,
  ShareDealStatsDto,
} from './dto/share-deal.dto';
import {
  ConversionListItemDto,
  EarningsHistoryDto,
} from './dto/conversion.dto';
import {
  LeaderboardResponseDto,
  LeaderboardEntryDto,
} from './dto/leaderboard.dto';
import { User } from '@modules/users/entities/user.entity';
import { UrlClickLog } from '@modules/url-shortener/entities/url-click-log.entity';
import { PlatformConfig } from '@modules/platform-config/entities/platform-config.entity';
import { generateShortCode } from '@common/utils/short-code';
import { shouldRunSchedulers } from '@common/utils/runtime-flags';

// Share Deal TTL in days
const SHARE_DEAL_TTL_DAYS = 14;
// Bonus rate (percentage of buyer's cashback)
const BONUS_RATE = 10;
// hạt gạo to VND rate (1 hạt gạo = 10 VND)
const XU_TO_VND_RATE = 10;

// Leaderboard rewards configuration (1 hạt gạo = 10 VND)
const LEADERBOARD_REWARDS: { minRank: number; maxRank: number; xu: number }[] =
  [
    { minRank: 1, maxRank: 1, xu: 50000 }, // Top 1: 50,000 hạt gạo = 500,000 VND
    { minRank: 2, maxRank: 2, xu: 30000 }, // Top 2: 30,000 hạt gạo = 300,000 VND
    { minRank: 3, maxRank: 3, xu: 20000 }, // Top 3: 20,000 hạt gạo = 200,000 VND
    { minRank: 4, maxRank: 10, xu: 5555 }, // Top 4-10: 5,555 hạt gạo = 55,550 VND
    { minRank: 11, maxRank: 100, xu: 1000 }, // Top 11-100: 1,000 hạt gạo = 10,000 VND
  ];

// Cron config key in platform_configs table
const CRON_CONFIG_KEY = 'share_deal_cron';

// Helper to get reward for a rank
function getRewardXuForRank(rank: number): number {
  for (const r of LEADERBOARD_REWARDS) {
    if (rank >= r.minRank && rank <= r.maxRank) {
      return r.xu;
    }
  }
  return 0;
}

/**
 * Request info for capturing sharer's info
 */
export interface SharerRequestInfo {
  ip: string | null;
  country: string | null;
  city: string | null;
  userAgent: string | null;
}

/**
 * Share Deals Service
 * Main business logic for Share Deal feature
 */
@Injectable()
export class ShareDealsService {
  private readonly logger = new Logger(ShareDealsService.name);

  // Cron settings key
  private readonly CRON_CONFIG_KEY = 'share_deal_cron';
  // Feature enabled key
  private readonly FEATURE_CONFIG_KEY = 'share_deal_feature';

  constructor(
    private readonly repository: ShareDealsRepository,
    private readonly fraudCheckService: FraudCheckService,
    private readonly urlShortenerService: UrlShortenerService,
    @Inject(forwardRef(() => RankConfigService))
    private readonly rankConfigService: RankConfigService,
    @Inject(forwardRef(() => CoinsService))
    private readonly coinsService: CoinsService,
    @InjectRepository(UrlClickLog)
    private readonly clickLogRepo: Repository<UrlClickLog>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(PlatformConfig)
    private readonly platformConfigRepo: Repository<PlatformConfig>,
  ) {}

  // ============================================
  // Feature Toggle
  // ============================================

  /**
   * Check if Share Deal feature is enabled
   * When disabled: Order sync will skip processing share deal conversions
   */
  async isShareDealEnabled(): Promise<boolean> {
    const config = await this.platformConfigRepo.findOne({
      where: { platform: this.FEATURE_CONFIG_KEY },
    });

    if (!config?.extraConfig) {
      // Default: DISABLED for safety (new deployment)
      return false;
    }

    const extra = config.extraConfig as Record<string, any>;
    return extra.enabled === true;
  }

  /**
   * Get feature settings
   */
  async getFeatureSettings(): Promise<{
    enabled: boolean;
    bonusRate: number;
    ttlDays: number;
  }> {
    const config = await this.platformConfigRepo.findOne({
      where: { platform: this.FEATURE_CONFIG_KEY },
    });

    const defaults = {
      enabled: false,
      bonusRate: BONUS_RATE,
      ttlDays: SHARE_DEAL_TTL_DAYS,
    };

    if (!config?.extraConfig) {
      return defaults;
    }

    const extra = config.extraConfig as Record<string, any>;
    return {
      enabled: extra.enabled === true,
      bonusRate: extra.bonusRate ?? BONUS_RATE,
      ttlDays: extra.ttlDays ?? SHARE_DEAL_TTL_DAYS,
    };
  }

  /**
   * Update feature settings
   */
  async updateFeatureSettings(
    settings: Partial<{
      enabled: boolean;
      bonusRate: number;
      ttlDays: number;
    }>,
  ): Promise<void> {
    let config = await this.platformConfigRepo.findOne({
      where: { platform: this.FEATURE_CONFIG_KEY },
    });

    if (!config) {
      config = this.platformConfigRepo.create({
        platform: this.FEATURE_CONFIG_KEY,
        displayName: 'Share Deal Feature',
        isActive: true,
        extraConfig: {},
      });
    }

    config.extraConfig = {
      ...((config.extraConfig as Record<string, any>) || {}),
      ...settings,
    };

    await this.platformConfigRepo.save(config);
    this.logger.log(
      `Share Deal feature settings updated: ${JSON.stringify(settings)}`,
    );
  }

  // ============================================
  // Create Share Deal
  // ============================================

  /**
   * Create a new share deal link
   */
  async createShareDeal(
    userId: number,
    dto: CreateShareDealDto,
    requestInfo: SharerRequestInfo,
    generateAffiliateLink: (
      url: string,
      shareCode: string,
    ) => Promise<{ shortLink?: string; longLink?: string } | null>,
  ): Promise<ShareDealResponseDto> {
    // Parse product info from URL
    const productInfo = this.parseProductUrl(dto.originalUrl);
    if (!productInfo) {
      throw new BadRequestException(
        'Invalid product URL. Please use a valid Shopee product link.',
      );
    }

    // Generate unique share code
    const shareCode = await this.generateUniqueShareCode();

    // Generate affiliate link with shareCode in subId3
    const affiliateResult = (await generateAffiliateLink(
      dto.originalUrl,
      shareCode,
    )) as {
      shortLink?: string;
      longLink?: string;
      message?: string;
      success?: boolean;
    } | null;
    if (!affiliateResult?.shortLink) {
      // Pass through the actual error message from Shopee if available
      const errorMsg =
        (affiliateResult as any)?.message ||
        'Failed to generate affiliate link. Please try again.';
      throw new BadRequestException(errorMsg);
    }

    // Create shortened URL (our system's short link)
    const shortenedUrl = await this.urlShortenerService.create(userId, {
      originalUrl: affiliateResult.shortLink,
      title: `share:${shareCode}`,
    });

    // Calculate expiration
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + SHARE_DEAL_TTL_DAYS);

    // Create share deal record
    const shareDeal = await this.repository.createShareDeal({
      sharerUserId: userId,
      shareCode,
      shortUrlId: shortenedUrl.urlId,
      shortCode: shortenedUrl.shortCode,
      originalUrl: dto.originalUrl,
      platform: dto.platform || 'shopee',
      shopId: productInfo.shopId,
      itemId: productInfo.itemId,
      modelId: productInfo.modelId,
      sharerIp: requestInfo.ip,
      sharerCountry: requestInfo.country,
      sharerCity: requestInfo.city,
      sharerUa: requestInfo.userAgent,
      expiresAt,
    });

    this.logger.log(`Created share deal ${shareCode} for user ${userId}`);

    // Build share URL
    const baseUrl = process.env.FRONTEND_URL || 'https://vunven.vn';
    const shareUrl = `${baseUrl}/s/${shortenedUrl.shortCode}`;

    return {
      id: shareDeal.id,
      shareCode: shareDeal.shareCode,
      shareUrl,
      shortCode: shortenedUrl.shortCode,
      originalUrl: shareDeal.originalUrl,
      platform: shareDeal.platform,
      itemId: shareDeal.itemId || undefined,
      shopId: shareDeal.shopId || undefined,
      expiresAt: shareDeal.expiresAt,
      createdAt: shareDeal.createdAt,
    };
  }

  /**
   * Parse Shopee product URL to extract shop_id, item_id, model_id
   */
  private parseProductUrl(url: string): {
    shopId: number | null;
    itemId: number | null;
    modelId: number | null;
  } | null {
    try {
      const urlObj = new URL(url);

      // Shopee URL patterns:
      // 1. shopee.vn/product/123456/789012
      // 2. shopee.vn/-i.123456.789012
      // 3. shopee.vn/shop_name/-i.123456.789012?sp_atk=...

      let shopId: number | null = null;
      let itemId: number | null = null;
      let modelId: number | null = null;

      // Try pattern 1: /product/shop_id/item_id
      const productMatch = urlObj.pathname.match(/\/product\/(\d+)\/(\d+)/);
      if (productMatch) {
        shopId = parseInt(productMatch[1], 10);
        itemId = parseInt(productMatch[2], 10);
      }

      // Try pattern 2 & 3: -i.shop_id.item_id
      const iMatch = urlObj.pathname.match(/-i\.(\d+)\.(\d+)/);
      if (iMatch) {
        shopId = parseInt(iMatch[1], 10);
        itemId = parseInt(iMatch[2], 10);
      }

      // Try to get model_id from query params
      const spAtk = urlObj.searchParams.get('sp_atk');
      if (spAtk) {
        // Model ID might be in the URL or in sp_atk param
        const modelMatch = url.match(/modelId[=:](\d+)/i);
        if (modelMatch) {
          modelId = parseInt(modelMatch[1], 10);
        }
      }

      if (!shopId || !itemId) {
        return null;
      }

      return { shopId, itemId, modelId };
    } catch {
      return null;
    }
  }

  /**
   * Generate unique share code
   */
  private async generateUniqueShareCode(): Promise<string> {
    let code: string;
    let exists: boolean;
    let attempts = 0;
    const maxAttempts = 10;

    do {
      // Format: SD-XXXXXX (8 chars total)
      code = 'SD-' + generateShortCode(6).toUpperCase();
      exists = await this.repository.shareCodeExists(code);
      attempts++;
    } while (exists && attempts < maxAttempts);

    if (exists) {
      throw new ConflictException(
        'Failed to generate unique share code. Please try again.',
      );
    }

    return code;
  }

  // ============================================
  // Process Conversion (called from Shopee sync)
  // ============================================

  /**
   * Process a potential share deal conversion from Shopee order
   * Called by Shopee sync service when order has subId3
   */
  async processConversion(params: {
    shareCode: string;
    checkoutId: string;
    orderId: string;
    orderSn: string;
    itemId: number;
    shopId: number;
    modelId?: number;
    itemName: string;
    itemPrice: number;
    actualAmount: number;
    quantity: number;
    itemCommission: number;
    orderTime: Date;
    buyerRefCode?: string; // subId2 - buyer's ref code if any
  }): Promise<ShareDealConversion | null> {
    const { shareCode, itemId, shopId } = params;

    // 1. Find share deal by share code
    const shareDeal = await this.repository.findByShareCode(shareCode);
    if (!shareDeal) {
      this.logger.warn(`Share deal not found for code: ${shareCode}`);
      return null;
    }

    // 2. Check if share deal is active
    if (shareDeal.status !== 'active') {
      this.logger.warn(
        `Share deal ${shareCode} is not active (status: ${shareDeal.status})`,
      );
      return null;
    }

    // 3. Check if not expired
    if (new Date() > shareDeal.expiresAt) {
      this.logger.warn(`Share deal ${shareCode} has expired`);
      return null;
    }

    // 4. Check if conversion already exists
    const existingConversion = await this.repository.findConversionByOrderId(
      params.orderId,
      'shopee',
      itemId,
    );
    if (existingConversion) {
      this.logger.warn(
        `Conversion already exists for order ${params.orderId} item ${itemId}`,
      );
      return existingConversion;
    }

    // 5. Get click logs for fraud check
    const clickLogs = shareDeal.shortUrlId
      ? await this.clickLogRepo.find({
          where: { urlId: shareDeal.shortUrlId },
          order: { clickedAt: 'DESC' },
          take: 10, // Get recent clicks
        })
      : [];

    // Find the most relevant click (closest to order time, before order)
    const relevantClick = this.findRelevantClick(clickLogs, params.orderTime);

    // 6. Perform fraud check
    const fraudInput: FraudCheckInput = {
      shareDeal: {
        sharerUserId: shareDeal.sharerUserId,
        sharerIp: shareDeal.sharerIp,
        sharerCountry: shareDeal.sharerCountry,
        sharerCity: shareDeal.sharerCity,
        sharerUa: shareDeal.sharerUa,
        sharerFingerprint: shareDeal.sharerFingerprint,
        itemId: shareDeal.itemId,
        shopId: shareDeal.shopId,
        createdAt: shareDeal.createdAt,
      },
      click: relevantClick
        ? {
            ipAddress: relevantClick.ipAddress,
            countryCode: relevantClick.countryCode,
            city: relevantClick.city,
            userAgent: relevantClick.userAgent,
            fingerprint: relevantClick.deviceFingerprint || null,
            referrer: relevantClick.referrer,
            clickedAt: relevantClick.clickedAt,
          }
        : {
            ipAddress: null,
            countryCode: null,
            city: null,
            userAgent: null,
            fingerprint: null,
            referrer: null,
            clickedAt: new Date(),
          },
      order: {
        itemId,
        shopId,
        // NOTE: buyerRefCode is actually the SHARER's refCode from subId2
        // NOT the actual buyer's refCode. The real buyer is from click tracking.
        buyerRefCode: params.buyerRefCode,
      },
    };

    const fraudResult = await this.fraudCheckService.checkFraud(fraudInput);

    // 7. Check for self-purchase (FIXED: buyer is from click, not from subId2)
    // subId2 (buyerRefCode param) is actually the SHARER's refCode, NOT the buyer's!
    // The REAL buyer is identified from clickerUserId in the click log
    let actualBuyerUserId: number | null = null;

    if (relevantClick?.clickerUserId) {
      actualBuyerUserId = relevantClick.clickerUserId;

      // Check if buyer is the same as sharer (self-purchase)
      if (actualBuyerUserId === shareDeal.sharerUserId) {
        fraudResult.score += 100;
        fraudResult.flags.push('SELF_PURCHASE');
        fraudResult.action = 'reject';
        this.logger.warn(
          `Self-purchase detected: buyer userId ${actualBuyerUserId} == sharer userId ${shareDeal.sharerUserId}`,
        );
      }
    } else {
      // No clicker tracked - could be someone not logged in
      // We can still give bonus to sharer, but buyer won't get cashback in their account
      this.logger.log(
        `No clicker tracked for order ${params.orderId} - buyer may not be logged in`,
      );
    }

    // 8. Calculate bonus using rank-based cashback %
    // Get buyer's rank and calculate weighted random cashback %
    let cashbackRatePercent = 25; // Default 25% if no buyer info

    if (actualBuyerUserId) {
      try {
        // Get buyer's completed orders count to determine rank
        const buyerOrders = await this.userRepo.findOne({
          where: { userId: actualBuyerUserId },
          select: ['userId', 'totalOrders'],
        });
        const completedOrders = buyerOrders?.totalOrders || 0;

        // Get rank config and calculate weighted random cashback
        const rankConfig =
          await this.rankConfigService.getRankByOrders(completedOrders);
        cashbackRatePercent =
          this.rankConfigService.calculateWeightedCashback(rankConfig);

        this.logger.log(
          `ShareDeal buyer ${actualBuyerUserId} rank: ${rankConfig.code}, cashback: ${cashbackRatePercent}%`,
        );
      } catch (error) {
        this.logger.warn(
          `Failed to get buyer rank for ${actualBuyerUserId}, using default 25%`,
        );
      }
    }

    // Buyer's cashback = itemCommission * cashback_rate (rank-based %)
    const buyerCashbackVnd =
      params.itemCommission * (cashbackRatePercent / 100);
    const sharerBonusVnd = buyerCashbackVnd * (BONUS_RATE / 100);
    const sharerBonusXu = Math.floor(sharerBonusVnd / XU_TO_VND_RATE);

    // 9. Determine status based on fraud result
    let status: 'pending' | 'approved' | 'rejected' | 'flagged';
    let statusReason: string | null = null;

    if (fraudResult.action === 'reject') {
      status = 'rejected';
      statusReason = `Auto-rejected: ${fraudResult.flags.join(', ')}`;
    } else if (fraudResult.action === 'flag') {
      status = 'flagged';
      statusReason = `Flagged for review: ${fraudResult.flags.join(', ')}`;
    } else {
      status = 'pending'; // Will be approved when Shopee order is confirmed
    }

    // 10. Buyer user ID comes from click tracking (step 7), NOT from subId2
    // actualBuyerUserId was already determined in step 7 from relevantClick.clickerUserId
    const buyerUserId = actualBuyerUserId;

    // 11. Create conversion record
    const conversion = await this.repository.createConversion({
      shareDealId: shareDeal.id,
      checkoutId: params.checkoutId,
      orderId: params.orderId,
      orderSn: params.orderSn,
      orderPlatform: 'shopee',
      orderItemId: itemId,
      orderShopId: shopId,
      orderModelId: params.modelId,
      itemName: params.itemName,
      itemPrice: params.itemPrice,
      actualAmount: params.actualAmount,
      quantity: params.quantity,
      itemCommission: params.itemCommission,
      buyerUserId,
      buyerCashbackVnd,
      sharerBonusVnd,
      sharerBonusXu,
      bonusRate: BONUS_RATE,
      fraudScore: fraudResult.score,
      fraudFlags: fraudResult.flags,
      fraudDetails: fraudResult.details,
      matchedClickId: relevantClick?.logId,
      clickIp: relevantClick?.ipAddress,
      clickCountry: relevantClick?.countryCode,
      clickCity: relevantClick?.city,
      clickUa: relevantClick?.userAgent,
      clickFingerprint: relevantClick?.deviceFingerprint,
      clickFpConfidence: relevantClick?.fingerprintConfidence || 0,
      clickTime: relevantClick?.clickedAt,
      status,
      statusReason,
      orderTime: params.orderTime,
    });

    this.logger.log(
      `Created conversion for share deal ${shareCode}: ` +
        `order=${params.orderId}, item=${itemId}, ` +
        `bonus=${sharerBonusVnd}VND/${sharerBonusXu}hạt gạo, ` +
        `fraud_score=${fraudResult.score}, status=${status}`,
    );

    return conversion;
  }

  /**
   * Find the most relevant click for an order
   */
  private findRelevantClick(
    clicks: UrlClickLog[],
    orderTime: Date,
  ): UrlClickLog | null {
    if (clicks.length === 0) return null;

    // Find clicks before order time, closest to order
    const validClicks = clicks.filter((c) => c.clickedAt < orderTime);
    if (validClicks.length > 0) {
      return validClicks[0]; // Already sorted by DESC
    }

    // If no clicks before order, return the most recent click anyway
    return clicks[0];
  }

  // ============================================
  // Approve/Reject Conversion
  // ============================================

  /**
   * Approve a pending/flagged conversion (auto or manual)
   * Credits hạt gạo to sharer when approved
   */
  async approveConversion(
    conversionId: number,
    reviewedBy?: number,
  ): Promise<void> {
    // Get conversion with ShareDeal details
    const conversion =
      await this.repository.getConversionWithShareDeal(conversionId);
    if (!conversion) {
      throw new NotFoundException(`Conversion ${conversionId} not found`);
    }

    // Skip if already approved
    if (conversion.status === 'approved') {
      this.logger.warn(`Conversion ${conversionId} already approved`);
      return;
    }

    // Update status first
    await this.repository.updateConversionStatus(
      conversionId,
      'approved',
      reviewedBy,
      'Approved',
    );

    // Credit hạt gạo to sharer if there's bonus
    if (
      conversion.sharerBonusXu &&
      conversion.sharerBonusXu > 0 &&
      conversion.shareDeal?.sharerUserId
    ) {
      await this.addXuToUser(
        conversion.shareDeal.sharerUserId,
        conversion.sharerBonusXu,
        `Share Deal bonus từ đơn #${conversion.orderId || conversionId}`,
        conversionId.toString(),
      );
      this.logger.log(
        `Credited ${conversion.sharerBonusXu} hạt gạo to user ${conversion.shareDeal.sharerUserId} for conversion ${conversionId}`,
      );
    }

    this.logger.log(`Approved conversion ${conversionId}`);
  }

  /**
   * Reject a conversion
   */
  async rejectConversion(
    conversionId: number,
    reviewedBy: number,
    reason: string,
  ): Promise<void> {
    await this.repository.updateConversionStatus(
      conversionId,
      'rejected',
      reviewedBy,
      reason,
    );
    this.logger.log(`Rejected conversion ${conversionId}: ${reason}`);
  }

  // ============================================
  // User APIs
  // ============================================

  /**
   * Get user's share deals list
   */
  async getUserShareDeals(
    userId: number,
    page: number = 1,
    limit: number = 20,
  ): Promise<{
    items: ShareDealListItemDto[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const offset = (page - 1) * limit;
    const [shareDeals, total] = await Promise.all([
      this.repository.findByUserId(userId, limit, offset),
      this.repository.countByUserId(userId),
    ]);

    const baseUrl = process.env.FRONTEND_URL || 'https://vunven.vn';

    const items: ShareDealListItemDto[] = shareDeals.map((sd) => ({
      id: sd.id,
      shareCode: sd.shareCode,
      shareUrl: `${baseUrl}/s/${sd.shortCode}`,
      shortCode: sd.shortCode || '',
      originalUrl: sd.originalUrl,
      platform: sd.platform,
      itemId: sd.itemId,
      shopId: sd.shopId,
      clickCount: sd.clickCount,
      conversionCount: sd.conversionCount,
      totalBonusVnd: sd.totalBonusVnd,
      totalBonusXu: sd.totalBonusXu,
      status: sd.status,
      expiresAt: sd.expiresAt,
      createdAt: sd.createdAt,
    }));

    return {
      items,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get user's earnings history
   */
  async getUserEarnings(
    userId: number,
    page: number = 1,
    limit: number = 50,
  ): Promise<EarningsHistoryDto> {
    const offset = (page - 1) * limit;

    const [conversions, summary] = await Promise.all([
      this.repository.findConversionsByUserId(
        userId,
        'approved',
        limit,
        offset,
      ),
      this.repository.getUserEarningsSummary(userId),
    ]);

    const earnings: ConversionListItemDto[] = conversions.map((c) => ({
      id: c.id,
      shareDealId: c.shareDealId,
      shareCode: '', // Will be populated if needed
      orderId: c.orderId || undefined,
      orderSn: c.orderSn || undefined,
      itemName: c.itemName || undefined,
      itemPrice: c.itemPrice || undefined,
      actualAmount: c.actualAmount || undefined,
      quantity: c.quantity,
      buyerCashbackVnd: c.buyerCashbackVnd || undefined,
      sharerBonusVnd: c.sharerBonusVnd || undefined,
      sharerBonusXu: c.sharerBonusXu || undefined,
      fraudScore: c.fraudScore,
      fraudFlags: c.fraudFlags || undefined,
      status: c.status,
      statusReason: c.statusReason || undefined,
      orderTime: c.orderTime || undefined,
      createdAt: c.createdAt,
    }));

    return {
      earnings,
      thisMonthVnd: summary.thisMonthVnd,
      thisMonthXu: summary.thisMonthXu,
      allTimeVnd: summary.totalVnd,
      allTimeXu: summary.totalXu,
      pendingCount: summary.pendingCount,
      pendingVnd: summary.pendingVnd,
    };
  }

  /**
   * Get user's stats
   */
  async getUserStats(userId: number): Promise<ShareDealStatsDto> {
    const stats = await this.repository.getUserStats(userId);

    const conversionRate =
      stats.totalClicks > 0
        ? (stats.totalConversions / stats.totalClicks) * 100
        : 0;

    return {
      totalShares: stats.totalShares,
      totalClicks: stats.totalClicks,
      totalConversions: stats.totalConversions,
      totalBonusVnd: stats.totalBonusVnd,
      totalBonusXu: stats.totalBonusXu,
      conversionRate: Math.round(conversionRate * 100) / 100,
      activeLinks: stats.activeLinks,
    };
  }

  // ============================================
  // Leaderboard
  // ============================================

  /**
   * Get leaderboard for a month
   */
  async getLeaderboard(
    userId: number,
    periodMonth?: string,
  ): Promise<LeaderboardResponseDto> {
    // Default to current month
    const month = periodMonth || this.getCurrentMonth();

    const [entries, userRank] = await Promise.all([
      this.repository.getLeaderboard(month, 20),
      this.repository.getUserRank(userId, month),
    ]);

    const rankings: LeaderboardEntryDto[] = entries.map((e, index) => ({
      rank: e.rankPosition || index + 1,
      userId: e.userId,
      userName: e.user?.fullName || 'Unknown',
      avatar: e.user?.avatar || undefined,
      totalConversions: e.totalConversions,
      totalBonusVnd: e.totalBonusVnd,
      totalBonusXu: e.totalBonusXu,
      isCurrentUser: e.userId === userId,
    }));

    // If user not in top 20, get their rank
    let currentUserRank: LeaderboardEntryDto | undefined;
    if (userRank && userRank > 20) {
      const userEntry = await this.repository.getOrCreateLeaderboardEntry(
        userId,
        month,
      );
      const user = await this.userRepo.findOne({ where: { userId: userId } });
      currentUserRank = {
        rank: userRank,
        userId,
        userName: user?.fullName || 'Unknown',
        avatar: user?.avatar || undefined,
        totalConversions: userEntry.totalConversions,
        totalBonusVnd: userEntry.totalBonusVnd,
        totalBonusXu: userEntry.totalBonusXu,
        isCurrentUser: true,
      };
    }

    return {
      periodMonth: month,
      rankings,
      currentUserRank,
      totalParticipants: entries.length,
      prizes: {
        rank1: '50,000 hạt gạo (500K)',
        rank2: '30,000 hạt gạo (300K)',
        rank3: '20,000 hạt gạo (200K)',
        rank4_10: '5,555 hạt gạo (55.5K)',
        rank11_100: '1,000 hạt gạo (10K)',
      },
    };
  }

  private getCurrentMonth(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }

  // ============================================
  // Maintenance
  // ============================================

  /**
   * Mark expired share deals
   */
  async markExpiredDeals(): Promise<number> {
    return this.repository.markExpiredDeals();
  }

  /**
   * Recalculate leaderboard rankings
   */
  async recalculateLeaderboard(periodMonth?: string): Promise<void> {
    const month = periodMonth || this.getCurrentMonth();
    await this.repository.recalculateRankings(month);
  }

  // ============================================
  // Monthly Leaderboard Rewards (Auto Cron)
  // ============================================

  /**
   * Cron job: Distribute leaderboard rewards on 4th of each month at 00:05
   * Check and distribute rewards for the previous month
   */
  @Cron('5 0 4 * *') // 00:05 on day 4 of every month
  async distributeMonthlyRewards(): Promise<void> {
    if (!shouldRunSchedulers()) {
      return;
    }

    // Check if cron is enabled
    const settings = await this.getCronSettings();
    if (!settings.enabled) {
      this.logger.log('[MonthlyRewards] Cron is disabled, skipping...');
      return;
    }

    this.logger.log(
      '[MonthlyRewards] Starting monthly leaderboard reward distribution...',
    );

    // Get previous month
    const now = new Date();
    const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const periodMonth = `${prevMonth.getFullYear()}-${String(prevMonth.getMonth() + 1).padStart(2, '0')}`;

    try {
      const result = await this.distributeLeaderboardRewards(periodMonth);
      this.logger.log(
        `[MonthlyRewards] Completed for ${periodMonth}: ${result.totalDistributed} users rewarded, ${result.totalXu} hạt gạo distributed`,
      );

      // Update lastRun in settings
      await this.updateCronSettings({ lastRun: now.toISOString() });
    } catch (error) {
      this.logger.error(
        `[MonthlyRewards] Failed for ${periodMonth}: ${error.message}`,
      );
    }
  }

  /**
   * Get cron settings from platform_configs
   */
  async getCronSettings(): Promise<{
    enabled: boolean;
    day: number;
    hour: number;
    minute: number;
    cronExpression: string;
    lastRun: string | null;
    nextRun: string | null;
  }> {
    const config = await this.platformConfigRepo.findOne({
      where: { platform: CRON_CONFIG_KEY },
    });

    const defaults = {
      enabled: true,
      day: 4,
      hour: 0,
      minute: 5,
      cronExpression: '5 0 4 * *',
      lastRun: null,
      nextRun: null,
    };

    if (!config?.extraConfig) {
      return defaults;
    }

    const extra = config.extraConfig as Record<string, any>;

    // Support both naming conventions (legacy: leaderboard_rewards_*, new: simple)
    const enabled = extra.enabled ?? extra.leaderboard_rewards_enabled ?? true;
    const day = extra.day ?? extra.leaderboard_rewards_day ?? 4;
    const hour = extra.hour ?? extra.leaderboard_rewards_hour ?? 0;
    const minute = extra.minute ?? extra.leaderboard_rewards_minute ?? 5;
    const cronExp =
      extra.cronExpression ?? extra.leaderboard_rewards_cron ?? '5 0 4 * *';
    const lastRun = extra.lastRun ?? extra.last_run ?? null;

    // Calculate next run
    const now = new Date();
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, day);
    nextMonth.setHours(hour, minute, 0, 0);
    if (nextMonth < now) {
      nextMonth.setMonth(nextMonth.getMonth() + 1);
    }

    return {
      enabled,
      day,
      hour,
      minute,
      cronExpression: cronExp,
      lastRun,
      nextRun: nextMonth.toISOString(),
    };
  }

  /**
   * Update cron settings in platform_configs
   */
  async updateCronSettings(updates: {
    enabled?: boolean;
    day?: number;
    hour?: number;
    minute?: number;
    lastRun?: string;
  }): Promise<{
    enabled: boolean;
    day: number;
    hour: number;
    minute: number;
    cronExpression: string;
    lastRun: string | null;
    nextRun: string | null;
  }> {
    let config = await this.platformConfigRepo.findOne({
      where: { platform: CRON_CONFIG_KEY },
    });

    const currentExtra = (config?.extraConfig as Record<string, any>) || {};

    const newSettings = {
      enabled: updates.enabled ?? currentExtra.enabled ?? true,
      day: updates.day ?? currentExtra.day ?? 4,
      hour: updates.hour ?? currentExtra.hour ?? 0,
      minute: updates.minute ?? currentExtra.minute ?? 5,
      lastRun: updates.lastRun ?? currentExtra.lastRun ?? null,
    };

    // Generate cron expression
    const cronExpression = `${newSettings.minute} ${newSettings.hour} ${newSettings.day} * *`;

    const extraConfig = {
      ...newSettings,
      cronExpression,
    };

    if (config) {
      config.extraConfig = extraConfig;
      await this.platformConfigRepo.save(config);
    } else {
      // Create new config entry
      config = this.platformConfigRepo.create({
        platform: CRON_CONFIG_KEY,
        displayName: 'Share Deal Cron',
        isActive: true,
        extraConfig,
      });
      await this.platformConfigRepo.save(config);
    }

    return this.getCronSettings();
  }

  /**
   * Distribute leaderboard rewards for a specific month
   * Can be called manually by admin or automatically by cron
   */
  async distributeLeaderboardRewards(periodMonth: string): Promise<{
    periodMonth: string;
    totalDistributed: number;
    totalXu: number;
    details: { userId: number; rank: number; xu: number }[];
  }> {
    this.logger.log(`[DistributeRewards] Processing month: ${periodMonth}`);

    // Check if already distributed for this month
    const existingDistribution =
      await this.repository.getRewardDistributionStatus(periodMonth);
    if (existingDistribution?.distributed) {
      this.logger.warn(
        `[DistributeRewards] Already distributed for ${periodMonth}`,
      );
      return {
        periodMonth,
        totalDistributed: 0,
        totalXu: 0,
        details: [],
      };
    }

    // Get top 100 for the month
    const entries = await this.repository.getLeaderboard(periodMonth, 100);

    const details: { userId: number; rank: number; xu: number }[] = [];
    let totalXu = 0;

    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const rank = i + 1;
      const rewardXu = getRewardXuForRank(rank);

      if (rewardXu > 0) {
        // Add hạt gạo to user's balance
        await this.addXuToUser(
          entry.userId,
          rewardXu,
          `Phần thưởng Share Deal Top ${rank} tháng ${periodMonth}`,
        );

        // Update leaderboard entry with reward info
        await this.repository.updateLeaderboardReward(entry.id, rewardXu);

        details.push({
          userId: entry.userId,
          rank,
          xu: rewardXu,
        });

        totalXu += rewardXu;

        this.logger.log(
          `[DistributeRewards] User ${entry.userId} - Rank ${rank}: +${rewardXu} hạt gạo`,
        );
      }
    }

    // Mark as distributed
    await this.repository.markRewardDistributed(periodMonth);

    return {
      periodMonth,
      totalDistributed: details.length,
      totalXu,
      details,
    };
  }

  /**
   * Add hạt gạo to user's balance using CoinsService
   * Creates proper coin transaction for audit trail
   */
  private async addXuToUser(
    userId: number,
    xu: number,
    description: string,
    referenceId?: string,
  ): Promise<void> {
    await this.coinsService.addCoins(userId, {
      coins: xu,
      type: 'bonus',
      description,
      referenceType: 'share_deal',
      referenceId: referenceId || undefined,
    });

    this.logger.log(`[AddXu] User ${userId}: +${xu} hạt gạo - ${description}`);
  }

  // ============================================
  // Utility methods for external services
  // ============================================

  /**
   * Find ShareDeal by share code
   * Exposed for ShopeeService to use
   */
  async findByShareCode(shareCode: string): Promise<ShareDeal | null> {
    return this.repository.findByShareCode(shareCode);
  }

  /**
   * Get click logs for a ShareDeal's shortened URL
   * Used to identify the actual buyer (clicker)
   *
   * @param shortUrlId - The URL ID from share_deals.short_url_id
   * @param beforeTime - Only get clicks before this time (order time)
   * @returns Click logs sorted by time descending (most recent first)
   */
  async getClickLogsForShareDeal(
    shortUrlId: number,
    beforeTime: Date,
  ): Promise<UrlClickLog[]> {
    // Get clicks that happened before the order, within 24 hours
    const minTime = new Date(beforeTime.getTime() - 24 * 60 * 60 * 1000);

    return this.clickLogRepo
      .createQueryBuilder('click')
      .where('click.url_id = :urlId', { urlId: shortUrlId })
      .andWhere('click.clicked_at < :beforeTime', { beforeTime })
      .andWhere('click.clicked_at > :minTime', { minTime })
      .orderBy('click.clicked_at', 'DESC')
      .limit(20)
      .getMany();
  }
}
