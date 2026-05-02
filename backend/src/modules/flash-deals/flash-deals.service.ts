import { Injectable, Logger } from '@nestjs/common';
import { CacheService } from '@common/services/cache.service';

/** Piggi API base URL */
const PIGGI_API = 'https://portal.piggi.vn/api';

/** Headers giả lập browser để call Piggi API */
const PIGGI_HEADERS: Record<string, string> = {
  accept: '*/*',
  'accept-language': 'en-US,en;q=0.9',
  origin: 'https://flashsale.piggi.vn',
  referer: 'https://flashsale.piggi.vn/',
  'user-agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36',
};

/** Price ranges cho flash deals */
export type PriceRange = '1K' | '9K' | '29K';

export interface TimeSlot {
  startTime: number;
  endTime: number;
  startTimeDisplay: string;
  endTimeDisplay: string;
}

export interface TimeSlotsResponse {
  currentTime: number;
  defaultStartTime: number;
  timeSlots: TimeSlot[];
}

export interface FlashDealProduct {
  id: number;
  itemId: string;
  shopId: string;
  productName: string;
  stock: number;
  imageUrl: string;
  discountPercent: number;
  priceBeforeDiscount: number;
  priceAfterDiscount: number;
  priceFlashsale: number;
  hiddenPriceDisplay: string;
  price: string;
  ratingStar: number;
  startTime: number;
  endTime: number;
  promotionId: string;
}

export interface FlashDealsResponse {
  currentTime: number;
  defaultStartTime: number;
  products: FlashDealProduct[];
  hasNext: boolean;
}

/**
 * Service xử lý Flash Deals từ Piggi API
 * - Cache time slots 5 phút
 * - Cache products 2 phút (theo key: startTime + priceRange + page)
 * - Dùng native fetch (không cần thêm dependency)
 */
@Injectable()
export class FlashDealsService {
  private readonly logger = new Logger(FlashDealsService.name);
  private readonly CACHE_PREFIX = 'flash-deals:';

  /** Cache TTL */
  private readonly TIME_SLOTS_TTL = 5 * 60; // 5 phút
  private readonly PRODUCTS_TTL = 2 * 60; // 2 phút

  constructor(private readonly cacheService: CacheService) {}

  /**
   * Lấy danh sách time slots từ Piggi
   * Cache 5 phút vì time slots thay đổi ít
   */
  async getTimeSlots(): Promise<TimeSlotsResponse> {
    const cacheKey = `${this.CACHE_PREFIX}time-slots`;
    const cached = await this.getFromCache<TimeSlotsResponse>(cacheKey);
    if (cached) return cached;

    try {
      const res = await fetch(`${PIGGI_API}/flash-sale-products/time-slots`, {
        headers: PIGGI_HEADERS,
      });

      const json = await res.json();

      if (json?.status === 200 && json?.data) {
        await this.setCache(cacheKey, json.data, this.TIME_SLOTS_TTL);
        return json.data;
      }

      throw new Error(`Piggi API error: ${json?.message || 'Unknown'}`);
    } catch (error) {
      this.logger.error('Failed to fetch time slots', error?.message);
      throw error;
    }
  }

  /**
   * Lấy danh sách flash deal products
   * @param startTime - Timestamp bắt đầu (từ time slots)
   * @param page - Trang hiện tại (bắt đầu từ 1)
   * @param pageSize - Số sản phẩm mỗi trang (mặc định 20)
   * @param priceRange - Mức giá: '1K', '9K', '29K', hoặc undefined = tất cả
   */
  async getProducts(
    startTime: number,
    page: number = 1,
    pageSize: number = 20,
    priceRange?: PriceRange,
  ): Promise<FlashDealsResponse> {
    const cacheKey = `${this.CACHE_PREFIX}products:${startTime}:${priceRange || 'all'}:${page}:${pageSize}`;
    const cached = await this.getFromCache<FlashDealsResponse>(cacheKey);
    if (cached) return cached;

    try {
      const url = new URL(`${PIGGI_API}/flash-sale-products`);
      url.searchParams.set('page', String(page));
      url.searchParams.set('pageSize', String(pageSize));
      url.searchParams.set('startTime', String(startTime));
      url.searchParams.set('version', '1');
      if (priceRange) {
        url.searchParams.set('priceRange', priceRange);
      }

      const res = await fetch(url.toString(), {
        headers: PIGGI_HEADERS,
      });

      const json = await res.json();

      if (json?.status === 200 && json?.data) {
        await this.setCache(cacheKey, json.data, this.PRODUCTS_TTL);
        return json.data;
      }

      throw new Error(`Piggi API error: ${json?.message || 'Unknown'}`);
    } catch (error) {
      this.logger.error(
        `Failed to fetch products (page=${page}, startTime=${startTime}, priceRange=${priceRange})`,
        error?.message,
      );
      throw error;
    }
  }

  /**
   * Lấy danh sách sản phẩm Shopee Siêu Rẻ (super-cheap)
   * Không cần startTime - sản phẩm luôn available
   * @param page - Trang hiện tại
   * @param pageSize - Số sản phẩm mỗi trang
   * @param priceRange - Mức giá: '1K', '9K', '29K', hoặc undefined = tất cả
   */
  async getSuperCheapProducts(
    page: number = 1,
    pageSize: number = 20,
    priceRange?: PriceRange,
  ): Promise<FlashDealsResponse> {
    const cacheKey = `${this.CACHE_PREFIX}super-cheap:${priceRange || 'all'}:${page}:${pageSize}`;
    const cached = await this.getFromCache<FlashDealsResponse>(cacheKey);
    if (cached) return cached;

    try {
      const url = new URL(`${PIGGI_API}/flash-sale-products/super-cheap`);
      url.searchParams.set('page', String(page));
      url.searchParams.set('pageSize', String(pageSize));
      url.searchParams.set('version', '1');
      if (priceRange) {
        url.searchParams.set('priceRange', priceRange);
      }

      const res = await fetch(url.toString(), {
        headers: PIGGI_HEADERS,
      });

      const json = await res.json();

      if (json?.status === 200 && json?.data) {
        await this.setCache(cacheKey, json.data, this.PRODUCTS_TTL);
        return json.data;
      }

      throw new Error(`Piggi API error: ${json?.message || 'Unknown'}`);
    } catch (error) {
      this.logger.error(
        `Failed to fetch super-cheap products (page=${page}, priceRange=${priceRange})`,
        error?.message,
      );
      throw error;
    }
  }

  /**
   * Lấy startTime mặc định (time slot đang active hoặc sắp tới)
   */
  async getDefaultStartTime(): Promise<number> {
    const slots = await this.getTimeSlots();
    return slots.defaultStartTime;
  }

  // ─── Cache helpers ──────────────────────────────────

  private async getFromCache<T>(key: string): Promise<T | null> {
    return this.cacheService.get<T>(key);
  }

  private async setCache<T>(
    key: string,
    data: T,
    ttlSeconds: number,
  ): Promise<void> {
    await this.cacheService.set(key, data, ttlSeconds);
  }
}
