import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { ProductPriceHistory } from './entities/product-price-history.entity';
import { PaginatedResponseDto } from '@common/dto';

/**
 * Price data from external API (giarevn.com)
 */
export interface ExternalPriceData {
  product?: {
    name?: string;
    price?: string | number;
    price_before_discount?: string | number;
    original_price?: string | number;
    rating_avg?: string;
    rating_star?: string;
    item_rating?: { rating_star?: number };
    sold?: number;
    historical_sold?: number;
    shop_location?: string;
    image?: string;
    shopid?: number;
    itemid?: number;
  };
  history?: {
    prices?: number[];
    ts?: number[];
    price?: number;
  };
}

/**
 * Product Price History Service
 * Manages cached price history data
 * - Save: after external API lookup, cache result
 * - Get: return cached data if fresh, or null
 * - Trending: most looked-up products
 */
@Injectable()
export class ProductPriceHistoryService {
  private readonly logger = new Logger(ProductPriceHistoryService.name);

  /** Cache freshness: 6 hours */
  private readonly CACHE_TTL_HOURS = 6;

  constructor(
    @InjectRepository(ProductPriceHistory)
    private readonly priceHistoryRepo: Repository<ProductPriceHistory>,
  ) {}

  /**
   * Save or update price history from external API result
   */
  async saveFromExternalData(
    productUrl: string,
    data: ExternalPriceData,
    platform: string = 'shopee',
  ): Promise<ProductPriceHistory | null> {
    if (!data.product) return null;

    try {
      const product = data.product;
      const history = data.history;

      const shopId = product.shopid || null;
      const itemId = product.itemid || null;
      const parsePrice = (v: unknown): number => {
        if (typeof v === 'number') return v;
        if (typeof v === 'string')
          return parseInt(v.replace(/[.,]/g, ''), 10) || 0;
        return 0;
      };

      const currentPrice = parsePrice(product.price);
      const originalPrice =
        parsePrice(product.price_before_discount || product.original_price) ||
        currentPrice;
      const rating = parseFloat(
        product.rating_avg ||
          product.rating_star ||
          String(product.item_rating?.rating_star || 0),
      );
      const sold = product.sold || product.historical_sold || 0;

      // Build price data array
      const priceData: Array<{ ts: number; price: number }> = [];
      if (history?.prices && history?.ts) {
        const len = Math.min(history.prices.length, history.ts.length);
        for (let i = 0; i < len; i++) {
          priceData.push({ ts: history.ts[i], price: history.prices[i] });
        }
      }

      const priceValues = priceData.map((p) => p.price);
      const lowestPrice =
        priceValues.length > 0 ? Math.min(...priceValues) : currentPrice;
      const highestPrice =
        priceValues.length > 0 ? Math.max(...priceValues) : currentPrice;

      // Try to find existing record
      let existing: ProductPriceHistory | null = null;

      if (shopId && itemId) {
        existing = await this.priceHistoryRepo.findOne({
          where: { platform, shopId, itemId },
        });
      }

      if (!existing && productUrl) {
        existing = await this.priceHistoryRepo.findOne({
          where: { productUrl },
        });
      }

      if (existing) {
        // Update existing
        existing.productName =
          product.name?.substring(0, 500) || existing.productName;
        existing.productUrl = productUrl || existing.productUrl;
        existing.productImage = product.image || existing.productImage;
        existing.currentPrice = currentPrice;
        existing.originalPrice = originalPrice;
        existing.lowestPrice = lowestPrice;
        existing.highestPrice = highestPrice;
        existing.priceData = priceData;
        existing.shopLocation = product.shop_location || existing.shopLocation;
        existing.rating = rating;
        existing.sold = sold;
        existing.lookupCount = (existing.lookupCount || 0) + 1;
        existing.lastCheckedAt = new Date();

        return this.priceHistoryRepo.save(existing);
      }

      // Create new
      const record = this.priceHistoryRepo.create({
        platform,
        shopId,
        itemId,
        productName: product.name?.substring(0, 500) || null,
        productUrl,
        productImage: product.image || null,
        currentPrice,
        originalPrice,
        lowestPrice,
        highestPrice,
        priceData,
        shopLocation: product.shop_location || null,
        rating,
        sold,
        lookupCount: 1,
        lastCheckedAt: new Date(),
      });

      return this.priceHistoryRepo.save(record);
    } catch (error) {
      this.logger.error(`Failed to save price history: ${error.message}`);
      return null;
    }
  }

  /**
   * Get cached price history by URL
   * Returns null if not found or stale
   */
  async getCachedByUrl(
    productUrl: string,
  ): Promise<ProductPriceHistory | null> {
    const record = await this.priceHistoryRepo.findOne({
      where: { productUrl },
    });

    if (!record) return null;

    // Skip cache if data is invalid (price = 0 or no price history)
    if (
      !record.currentPrice ||
      record.currentPrice === 0 ||
      !record.priceData?.length
    ) {
      return null;
    }

    // Check freshness
    const ageMs = Date.now() - record.lastCheckedAt.getTime();
    const maxAgeMs = this.CACHE_TTL_HOURS * 60 * 60 * 1000;
    if (ageMs > maxAgeMs) return null;

    return record;
  }

  /**
   * Get cached price history by shop_id + item_id
   */
  async getCachedByIds(
    platform: string,
    shopId: number,
    itemId: number,
  ): Promise<ProductPriceHistory | null> {
    const record = await this.priceHistoryRepo.findOne({
      where: { platform, shopId, itemId },
    });

    if (!record) return null;

    const ageMs = Date.now() - record.lastCheckedAt.getTime();
    const maxAgeMs = this.CACHE_TTL_HOURS * 60 * 60 * 1000;
    if (ageMs > maxAgeMs) return null;

    return record;
  }

  /**
   * Get product by ID (no freshness check — for price alerts)
   */
  async getById(id: number): Promise<ProductPriceHistory | null> {
    return this.priceHistoryRepo.findOne({ where: { id } });
  }

  /**
   * Get trending/popular products (most looked up)
   */
  async getTrending(
    page: number = 1,
    limit: number = 20,
  ): Promise<PaginatedResponseDto<ProductPriceHistory>> {
    const [items, total] = await this.priceHistoryRepo.findAndCount({
      where: {
        lastCheckedAt: MoreThan(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)), // Last 7 days
      },
      order: { lookupCount: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return PaginatedResponseDto.create(items, total, page, limit);
  }

  /**
   * Get recently checked products
   */
  async getRecent(
    page: number = 1,
    limit: number = 20,
  ): Promise<PaginatedResponseDto<ProductPriceHistory>> {
    const [items, total] = await this.priceHistoryRepo.findAndCount({
      order: { lastCheckedAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return PaginatedResponseDto.create(items, total, page, limit);
  }

  /**
   * Increment lookup count (called when user views cached result)
   */
  async incrementLookup(id: number): Promise<void> {
    await this.priceHistoryRepo.increment({ id }, 'lookupCount', 1);
  }

  /**
   * Get total tracked products count
   */
  async getTrackedCount(): Promise<number> {
    return this.priceHistoryRepo.count();
  }
}
