import {
  Controller,
  Get,
  Param,
  Query,
  HttpException,
  HttpStatus,
  Res,
  Logger,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { FlashDealsService, PriceRange } from './flash-deals.service';
import { ShopeeService } from '../shopee/shopee.service';
import { CacheService } from '@common/services/cache.service';
import { EcosystemAccessGuard } from '../security/guards/ecosystem-access.guard';

/**
 * Controller cho Flash Deals API
 * Public endpoints - không cần auth (để trang deal load nhanh)
 */
@Controller('flash-deals')
export class FlashDealsController {
  private readonly logger = new Logger(FlashDealsController.name);

  constructor(
    private readonly flashDealsService: FlashDealsService,
    private readonly shopeeService: ShopeeService,
    private readonly cacheService: CacheService,
  ) {}

  /**
   * GET /api/v1/flash-deals/time-slots
   * Lấy danh sách khung giờ flash sale
   */
  @Get('time-slots')
  @UseGuards(EcosystemAccessGuard)
  async getTimeSlots() {
    try {
      const data = await this.flashDealsService.getTimeSlots();
      return {
        success: true,
        data,
      };
    } catch (error) {
      throw new HttpException(
        { success: false, message: 'Không thể lấy danh sách khung giờ' },
        HttpStatus.BAD_GATEWAY,
      );
    }
  }

  /**
   * GET /api/v1/flash-deals/super-cheap
   * Lấy danh sách sản phẩm Shopee Siêu Rẻ
   * @query page - Trang (mặc định 1)
   * @query pageSize - Số lượng/trang (mặc định 20)
   * @query priceRange - Mức giá: 1K, 9K, 29K (không truyền = tất cả)
   */
  @Get('super-cheap')
  @UseGuards(EcosystemAccessGuard)
  async getSuperCheapProducts(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('priceRange') priceRange?: string,
  ) {
    const validRanges: PriceRange[] = ['1K', '9K', '29K'];
    const range =
      priceRange && validRanges.includes(priceRange as PriceRange)
        ? (priceRange as PriceRange)
        : undefined;

    try {
      const data = await this.flashDealsService.getSuperCheapProducts(
        parseInt(page || '1', 10),
        parseInt(pageSize || '20', 10),
        range,
      );

      return {
        success: true,
        data,
      };
    } catch (error) {
      throw new HttpException(
        { success: false, message: 'Không thể lấy danh sách Siêu Rẻ' },
        HttpStatus.BAD_GATEWAY,
      );
    }
  }

  /**
   * GET /api/v1/flash-deals/products
   * Lấy danh sách sản phẩm flash deal
   * @query startTime - Timestamp khung giờ (bắt buộc)
   * @query page - Trang (mặc định 1)
   * @query pageSize - Số lượng/trang (mặc định 20)
   * @query priceRange - Mức giá: 1K, 9K, 29K (không truyền = tất cả)
   */
  @Get('products')
  @UseGuards(EcosystemAccessGuard)
  async getProducts(
    @Query('startTime') startTime: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('priceRange') priceRange?: string,
  ) {
    // Validate startTime
    if (!startTime) {
      // Nếu không có startTime, lấy default
      try {
        const defaultStart = await this.flashDealsService.getDefaultStartTime();
        startTime = String(defaultStart);
      } catch {
        throw new HttpException(
          { success: false, message: 'startTime là bắt buộc' },
          HttpStatus.BAD_REQUEST,
        );
      }
    }

    // Validate priceRange
    const validRanges: PriceRange[] = ['1K', '9K', '29K'];
    const range =
      priceRange && validRanges.includes(priceRange as PriceRange)
        ? (priceRange as PriceRange)
        : undefined;

    try {
      const data = await this.flashDealsService.getProducts(
        parseInt(startTime, 10),
        parseInt(page || '1', 10),
        parseInt(pageSize || '20', 10),
        range,
      );

      return {
        success: true,
        data,
      };
    } catch (error) {
      throw new HttpException(
        { success: false, message: 'Không thể lấy danh sách deal' },
        HttpStatus.BAD_GATEWAY,
      );
    }
  }

  /**
   * GET /api/v1/flash-deals/partner
   * Endpoint cho đối tác / page vệ tinh
   * Trả về time-slots + products + affiliate links — gọn 1 request
   *
   * @query mode - 'flash-sale' | 'super-cheap' (default: flash-sale)
   * @query priceRange - '1K' | '9K' | '29K' (default: 1K)
   * @query page - Trang (default: 1)
   * @query pageSize - Số sản phẩm (default: 20)
   * @query startTime - Timestamp khung giờ (auto nếu không truyền)
   */
  @Get('partner')
  @UseGuards(EcosystemAccessGuard)
  async getPartnerDeals(
    @Query('mode') mode?: string,
    @Query('priceRange') priceRange?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('startTime') startTime?: string,
  ) {
    try {
      const dealMode = mode === 'super-cheap' ? 'super-cheap' : 'flash-sale';
      const validRanges: PriceRange[] = ['1K', '9K', '29K'];
      const range =
        priceRange && validRanges.includes(priceRange as PriceRange)
          ? (priceRange as PriceRange)
          : '1K';
      const pageNum = parseInt(page || '1', 10);
      const size = Math.min(parseInt(pageSize || '20', 10), 50);

      // Fetch time slots
      const timeSlots = await this.flashDealsService.getTimeSlots();

      // Fetch products
      let productsData;
      if (dealMode === 'super-cheap') {
        productsData = await this.flashDealsService.getSuperCheapProducts(
          pageNum,
          size,
          range,
        );
      } else {
        const slot = startTime
          ? parseInt(startTime, 10)
          : timeSlots.defaultStartTime;
        productsData = await this.flashDealsService.getProducts(
          slot,
          pageNum,
          size,
          range,
        );
      }

      // Build response with Shopee links
      // Note: super-cheap chỉ có id, itemId, shopId, productName, imageUrl, price
      //       flash-sale có thêm: discountPercent, priceBeforeDiscount, stock, ratingStar, startTime, endTime
      const shopeeImgBase = 'https://down-vn.img.susercontent.com/file/';
      const products = (productsData.products || []).map(
        (p: Record<string, unknown>) => {
          const base = {
            id: p.id,
            name: p.productName,
            image:
              typeof p.imageUrl === 'string' && p.imageUrl.startsWith('http')
                ? p.imageUrl
                : `${shopeeImgBase}${p.imageUrl}`,
            price: p.priceAfterDiscount ?? p.price ?? 0,
            shopeeUrl: `https://shopee.vn/product/${p.shopId}/${p.itemId}`,
            affiliateUrl: `https://api.vunven.vn/api/v1/flash-deals/go?url=${encodeURIComponent(`https://shopee.vn/product/${p.shopId}/${p.itemId}`)}`,
          };

          // Flash-sale có thêm fields
          if (dealMode === 'flash-sale') {
            return {
              ...base,
              originalPrice: p.priceBeforeDiscount,
              discount: p.discountPercent,
              stock: p.stock,
              rating: p.ratingStar,
            };
          }

          return base;
        },
      );

      return {
        success: true,
        data: {
          mode: dealMode,
          priceRange: range,
          page: pageNum,
          hasNext: productsData.hasNext,
          timeSlots: timeSlots.timeSlots,
          currentTime: timeSlots.currentTime,
          activeSlot: timeSlots.defaultStartTime,
          products,
          total: products.length,
        },
        meta: {
          source: 'vunven.vn',
          poweredBy: 'VunVen Flash Deals API',
          docs: 'https://vunven.vn/deals/1k',
        },
      };
    } catch (error) {
      throw new HttpException(
        { success: false, message: 'Không thể lấy dữ liệu deals' },
        HttpStatus.BAD_GATEWAY,
      );
    }
  }

  /**
   * GET /api/v1/flash-deals/go
   * Public redirect — convert Shopee URL → affiliate link → 302 redirect
   * Dùng cho partner/satellite pages
   *
   * @query url - Shopee product URL (bắt buộc)
   */
  @Get('go')
  async redirectToAffiliate(@Query('url') url: string, @Res() res: Response) {
    // Validate URL
    if (!url) {
      return res
        .status(400)
        .json({ success: false, message: 'Missing url parameter' });
    }

    const decoded = decodeURIComponent(url);
    if (!decoded.includes('shopee.vn') && !decoded.includes('shp.ee')) {
      return res
        .status(400)
        .json({ success: false, message: 'Only Shopee URLs are supported' });
    }

    try {
      // Generate affiliate link (public, subId1=VunVenPartner)
      const result = await this.shopeeService.generateAffiliateLinkForFacebook(
        'vn',
        decoded,
        'VunVenPartner',
      );

      if (result.success && result.shortLink) {
        this.logger.log(`[Partner Redirect] ${decoded} → ${result.shortLink}`);
        return res.redirect(302, result.shortLink);
      }

      // Fallback: redirect trực tiếp đến Shopee URL gốc
      this.logger.warn(
        `[Partner Redirect] Affiliate failed, fallback to original: ${decoded}`,
      );
      return res.redirect(302, decoded);
    } catch (error) {
      this.logger.error(`[Partner Redirect] Error: ${error.message}`);
      // Fallback: redirect to original URL
      return res.redirect(302, decoded);
    }
  }

  /**
   * GET /api/v1/flash-deals/go/:shopId/:itemId
   * Redirect Shopee product → affiliate link (for iOS Deal 1K)
   */
  @Get('go/:shopId/:itemId')
  async redirectProduct(
    @Param('shopId') shopId: string,
    @Param('itemId') itemId: string,
    @Res() res: Response,
  ) {
    const productUrl = `https://shopee.vn/product/${shopId}/${itemId}`;
    try {
      const result = await this.shopeeService.generateAffiliateLink(
        'vn',
        productUrl,
        'VunVenDeal',
        'VunVen',
      );
      if (result.success && result.shortLink) {
        return res.redirect(302, result.shortLink);
      }
      return res.redirect(302, productUrl);
    } catch {
      return res.redirect(302, productUrl);
    }
  }

  /**
   * GET /api/v1/flash-deals/shopee-hat-gao
   * Proxy cho Google Apps Script API — ẩn URL khỏi client
   */
  @Get('shopee-hat-gao')
  @UseGuards(EcosystemAccessGuard)
  async getShopeeXuData() {
    try {
      const API_URL =
        'https://script.google.com/macros/s/AKfycbyobr7LWkEQjy0Kvu-_eRoTgTG-aWEPC8Lk81l6pIYar85KIz1BoZfYijcp3zjghvYhPA/exec';

      // Check cache (5 phút)
      const cacheKey = 'flash-deals:shopee-hat-gao-data';
      const cached = await this.cacheService.get<unknown>(cacheKey);
      if (cached) {
        return { success: true, data: cached };
      }

      const res = await fetch(API_URL);
      if (!res.ok) throw new Error('Google Apps Script error');
      const data = await res.json();

      // Cache 5 phút
      await this.cacheService.set(cacheKey, data, 5 * 60);

      return { success: true, data };
    } catch (error) {
      this.logger.error(`[Shopee hạt gạo] Error: ${error.message}`);
      throw new HttpException(
        { success: false, message: 'Không thể lấy dữ liệu hạt gạo' },
        HttpStatus.BAD_GATEWAY,
      );
    }
  }
}
