import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';
import { ShopeeService } from '@modules/shopee/shopee.service';
import { AccessTradeService } from '@modules/accesstrade/accesstrade.service';
import { User } from '@modules/users/entities/user.entity';
import {
  RANK_CONFIGS,
  UserRankCode,
} from '@common/constants/user-ranks.constant';
import {
  GetPriceHistoryDto,
  CreateAffiliateLinkDto,
  SetPriceAlertDto,
} from './dto/extension.dto';

const MAX_FREE_REQUESTS_PER_DAY = 10;

// TODO: Create PriceHistory entity when implementing real price tracking
// import { PriceHistory } from './entities/price-history.entity';

/**
 * Extension Service
 *
 * Xử lý các tác vụ cho Chrome Extension:
 * - Lấy lịch sử giá sản phẩm
 * - Tạo affiliate link
 * - Quản lý thông báo giá
 */
@Injectable()
export class ExtensionService {
  private readonly logger = new Logger(ExtensionService.name);

  constructor(
    @InjectRedis() private readonly redis: Redis,
    private readonly shopeeService: ShopeeService,
    private readonly accesstradeService: AccessTradeService,
    // @InjectRepository(PriceHistory)
    // private readonly priceHistoryRepo: Repository<PriceHistory>,
  ) {}

  /**
   * Check and increment rate limit for anonymous users
   * Returns true if request allowed, false if limit exceeded
   */
  async checkRateLimit(ip: string): Promise<boolean> {
    const key = `ext:ratelimit:${ip}`;
    const current = await this.redis.get(key);
    const count = current ? parseInt(current, 10) : 0;

    if (count >= MAX_FREE_REQUESTS_PER_DAY) {
      this.logger.warn(`Rate limit exceeded for IP: ${ip}`);
      return false;
    }

    // Increment and set TTL to end of day
    const now = new Date();
    const endOfDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      0,
      0,
      0,
    );
    const ttlSeconds = Math.floor((endOfDay.getTime() - now.getTime()) / 1000);

    await this.redis.setex(key, ttlSeconds, (count + 1).toString());
    this.logger.log(
      `Rate limit for IP ${ip}: ${count + 1}/${MAX_FREE_REQUESTS_PER_DAY}`,
    );

    return true;
  }

  /**
   * Lấy lịch sử giá sản phẩm từ giarevn.com
   */
  async getPriceHistory(dto: GetPriceHistoryDto) {
    this.logger.log(
      `Getting price history for product: ${dto.productId}, shop: ${dto.shopId}`,
    );

    // Tạo URL Shopee từ shopId và productId
    const shopeeUrl = `https://shopee.vn/product/${dto.shopId || '0'}/${dto.productId}`;

    // Gọi API giarevn.com qua ShopeeService
    const result = await this.shopeeService.fetchPriceHistory(shopeeUrl);

    if (!result.success || !result.history?.prices) {
      this.logger.warn(`No price history found, using mock data`);
      // Fallback to mock data
      const history = this.generateMockPriceHistory(dto.productId);
      const prices = history.map((h) => h.price);

      return {
        productId: dto.productId,
        platform: dto.platform || 'shopee',
        history,
        stats: {
          minPrice: Math.min(...prices),
          maxPrice: Math.max(...prices),
          avgPrice: Math.round(
            prices.reduce((a, b) => a + b, 0) / prices.length,
          ),
          currentPrice: prices[prices.length - 1],
          priceDropPercent: 0,
          isGoodDeal: false,
          totalRecords: history.length,
        },
        source: 'mock',
      };
    }

    // Transform giarevn data to our format
    // giarevn format: prices là array số thuần [79000, 76000, ...] - mỗi entry là 1 ngày
    const rawPrices = result.history.prices || [];
    this.logger.log(
      `Raw prices sample: ${JSON.stringify(rawPrices.slice(0, 3))}`,
    );

    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    const history = rawPrices.map((item: any, index: number) => {
      // Calculate date going backwards from today (index 0 = oldest)
      const daysAgo = rawPrices.length - 1 - index;
      const date = new Date(now - daysAgo * dayMs);
      const dateStr = date.toISOString().split('T')[0];

      // item có thể là số (65001) hoặc object ({ price: 65001 })
      const price = typeof item === 'number' ? item : item.price || item.p || 0;

      return {
        date: dateStr,
        price,
        recordedAt: dateStr,
      };
    });

    const prices = history.map((h: any) => h.price);
    const minPrice = result.history.min_price || Math.min(...prices);
    const maxPrice = result.history.max_price || Math.max(...prices);
    const currentPrice =
      result.product?.price || prices[prices.length - 1] || 0;
    const avgPrice = Math.round(
      prices.reduce((a: number, b: number) => a + b, 0) / prices.length,
    );

    // Calculate if current price is good deal
    const priceDropPercent =
      maxPrice > 0
        ? Math.round(((maxPrice - currentPrice) / maxPrice) * 100)
        : 0;
    const isGoodDeal = priceDropPercent >= 10;

    return {
      productId: dto.productId,
      platform: dto.platform || 'shopee',
      history,
      stats: {
        minPrice,
        maxPrice,
        avgPrice,
        currentPrice,
        priceDropPercent,
        isGoodDeal,
        totalRecords: history.length,
      },
      product: result.product
        ? {
            name: result.product.name,
            image: result.product.image,
            shop: result.product.shop,
            rating: result.product.rating,
          }
        : null,
      source: 'giarevn',
    };
  }

  /**
   * Tạo affiliate link
   */
  async createAffiliateLink(dto: CreateAffiliateLinkDto, user: User) {
    const { productUrl, subid2 } = dto;
    let platform = dto.platform;

    // Auto-detect platform from URL
    if (!platform) {
      if (/shopee\.vn/i.test(productUrl)) platform = 'shopee';
      else if (/tiktok/i.test(productUrl)) platform = 'tiktokshop';
      else if (/lazada\.vn/i.test(productUrl)) platform = 'lazada';
      else platform = 'shopee';
    }

    const referralCode = user.referralCode || `U${user.userId}`;
    // subId1 = platform name (always "VunVen")
    // subId2 = user's referralCode for tracking
    const platformName = 'VunVen';

    this.logger.log(
      `Creating ${platform} affiliate link for user ${user.userId}, subId1: ${platformName}, subId2: ${referralCode}`,
    );

    switch (platform) {
      case 'shopee':
        const shopeeResult = await this.shopeeService.generateAffiliateLink(
          'vn',
          productUrl,
          referralCode, // subId2 - user tracking
          platformName, // subId1 - platform name ("VunVen")
        );
        return {
          platform,
          originalUrl: productUrl,
          affiliateUrl: shopeeResult.shortLink || shopeeResult.longLink,
          shortLink: shopeeResult.shortLink,
          longLink: shopeeResult.longLink,
        };

      case 'tiktokshop':
        const tiktokResult = await this.accesstradeService.createTikTokShopLink(
          productUrl,
          referralCode,
          { utmSource: 'vunven', utmMedium: referralCode },
        );
        return {
          platform,
          originalUrl: productUrl,
          affiliateUrl:
            tiktokResult.data?.shortUrl ||
            tiktokResult.data?.affiliateUrl ||
            '',
          success: tiktokResult.success,
          message: tiktokResult.message,
        };

      case 'lazada':
        const lazadaResult = await this.accesstradeService.createLazadaLink(
          productUrl,
          referralCode,
          { utmSource: 'vunven', utmMedium: referralCode },
        );
        return {
          platform,
          originalUrl: productUrl,
          affiliateUrl:
            lazadaResult.data?.shortUrl ||
            lazadaResult.data?.affiliateUrl ||
            '',
          success: lazadaResult.success,
          message: lazadaResult.message,
        };

      default:
        throw new NotFoundException(`Platform ${platform} not supported`);
    }
  }

  /**
   * Đặt thông báo giá
   * TODO: Implement with database storage
   */
  async setPriceAlert(dto: SetPriceAlertDto, user: User) {
    this.logger.log(
      `Setting price alert for user ${user.userId}, product ${dto.productId}`,
    );

    // TODO: Save to price_alerts table
    // await this.priceAlertRepo.save({
    //   userId: user.userId,
    //   productId: dto.productId,
    //   targetPrice: dto.targetPrice,
    //   productUrl: dto.productUrl,
    //   productName: dto.productName,
    //   isActive: true,
    // });

    return {
      success: true,
      message: 'Đã đặt thông báo giá thành công',
      alert: {
        productId: dto.productId,
        targetPrice: dto.targetPrice,
        productUrl: dto.productUrl,
      },
    };
  }

  /**
   * Lấy thông tin user cho extension
   */
  getUserInfo(user: User) {
    const refCode = user.referralCode || `U${user.userId}`;
    const rankCode = (user.rankCode || 'trainee') as UserRankCode;
    const rankConfig =
      RANK_CONFIGS[rankCode] || RANK_CONFIGS[UserRankCode.TRAINEE];
    return {
      userId: user.userId,
      email: user.email,
      displayName: user.fullName || user.email?.split('@')[0],
      referralCode: refCode,
      refCode: refCode, // For subid2 tracking (same as referralCode)
      avatar: user.avatar,
      // Balance info
      totalCashback: user.totalCashbackEarned || 0,
      availableBalance: user.balance || 0,
      // Coin & Rank
      coinBalance: Number(user.coinBalance) || 0,
      rankCode: rankCode,
      rankName: rankConfig.nameVi,
      role: user.role || 'user',
    };
  }

  /**
   * Generate mock price history data
   * TODO: Remove when real price tracking is implemented
   */
  private generateMockPriceHistory(productId: string) {
    const history = [];
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    // Generate base price from productId hash
    const hash = productId.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    const basePrice = 100000 + (hash % 1000000);

    for (let i = 29; i >= 0; i--) {
      const date = new Date(now - i * dayMs);
      // Simulate price fluctuation
      const variance = Math.sin(i * 0.5) * 0.15 + (Math.random() - 0.5) * 0.1;
      const price = Math.round(basePrice * (1 + variance));

      history.push({
        date: date.toISOString().split('T')[0],
        price,
        recordedAt: date.toISOString(),
      });
    }

    return history;
  }
}
