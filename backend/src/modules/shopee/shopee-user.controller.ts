import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
  Query,
  Param,
  Req,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiQuery,
  ApiParam,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { Request as ExpressRequest } from 'express';
import { ShopeeService } from './shopee.service';
import { UrlShortenerService } from '@modules/url-shortener/url-shortener.service';
import { ProductPriceHistoryService } from '@modules/price-bot/product-price-history.service';
import { ConfigService } from '@nestjs/config';
import { ShopeeOrderSyncService } from './services/shopee-order-sync.service';
import {
  GenerateAffiliateLinkDto,
  GenerateAffiliateLinksBatchDto,
} from './dto/generate-affiliate-link.dto';
import { PriceHistoryDto } from './dto/price-history.dto';

/**
 * Shopee User Controller
 * Endpoints cho user thường (không cần admin role)
 */
@ApiTags('Shopee - User')
@ApiBearerAuth()
@Controller('shopee')
@UseGuards(JwtAuthGuard)
export class ShopeeUserController {
  constructor(
    private readonly shopeeService: ShopeeService,
    private readonly urlShortenerService: UrlShortenerService,
    private readonly priceHistoryService: ProductPriceHistoryService,
    private readonly configService: ConfigService,
    private readonly shopeeOrderSyncService: ShopeeOrderSyncService,
  ) {}

  @Post('generate-link')
  @ApiOperation({
    summary: 'Tạo affiliate link từ link Shopee',
    description:
      'User nhập link Shopee gốc, hệ thống tạo affiliate link và trả về shortLink để chia sẻ',
  })
  @ApiResponse({
    status: 200,
    description: 'Tạo link thành công',
    schema: {
      example: {
        success: true,
        shortLink: 'https://vunven.vn/s/abc123',
        message: 'Tạo link thành công!',
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Link không hợp lệ' })
  @ApiResponse({ status: 401, description: 'Chưa đăng nhập' })
  async generateLink(@Request() req, @Body() dto: GenerateAffiliateLinkDto) {
    const user = req.user;
    const region = dto.region || 'vn';
    const userRefCode = user.refCode || `U${user.userId}`;

    // Generate affiliate link (no subId3 — collection links handled separately)
    const result = await this.shopeeService.generateAffiliateLink(
      region,
      dto.originalLink,
      userRefCode,
      'VunVen',
      dto.subId3 || 'VVWeb',
      this.getShopeeSubId4(req),
    );

    if (!result.success) {
      throw new Error(result.message || 'Failed to generate affiliate link');
    }

    // Shorten via URL shortener for clean vunven.vn/s/xxx link
    const shortenedUrl = await this.urlShortenerService.create(
      user.sub || user.userId,
      {
        originalUrl: result.shortLink,
        title: `Shopee Hoàn Tiền`,
      },
    );

    const shortUrl = `${this.getShortUrlBase()}/${shortenedUrl.shortCode}`;

    return {
      success: true,
      shortLink: shortUrl,
      shareCode: null,
      originalUrl: dto.originalLink,
      expiresAt: null,
      message: 'Tạo link thành công!',
    };
  }

  @Post('generate-links-batch')
  @ApiOperation({
    summary: 'Tạo nhiều affiliate links cùng lúc',
    description:
      'Gửi danh sách links, mỗi link sẽ tạo một Share Deal record và trả về shortLink',
  })
  @ApiResponse({
    status: 200,
    description: 'Xử lý batch thành công',
    schema: {
      example: {
        success: true,
        results: [
          {
            originalLink: 'https://shopee.vn/product/1',
            shortLink: 'https://vunven.vn/s/abc',
            shareCode: 'ABC123',
          },
          {
            originalLink: 'https://shopee.vn/product/2',
            shortLink: 'https://vunven.vn/s/def',
            shareCode: 'DEF456',
          },
        ],
        message: 'Đã xử lý 2 links',
      },
    },
  })
  async generateLinksBatch(
    @Request() req,
    @Body() dto: GenerateAffiliateLinksBatchDto,
  ) {
    const user = req.user;
    const region = dto.region || 'vn';
    const userRefCode = user.refCode || `U${user.userId}`;

    const results = [];
    for (const link of dto.links) {
      try {
        const result = await this.shopeeService.generateAffiliateLink(
          region,
          link,
          userRefCode,
          'VunVen',
          'VVWeb',
          this.getShopeeSubId4(req),
        );

        if (result.success && result.shortLink) {
          const shortenedUrl = await this.urlShortenerService.create(
            user.sub || user.userId,
            {
              originalUrl: result.shortLink,
              title: `Shopee Hoàn Tiền`,
            },
          );
          const baseUrl = process.env.FRONTEND_URL || 'https://vunven.vn';
          results.push({
            originalLink: link,
            shortLink: `${baseUrl}/s/${shortenedUrl.shortCode}`,
            shareCode: null,
            success: true,
          });
        } else {
          results.push({
            originalLink: link,
            shortLink: null,
            shareCode: null,
            success: false,
            error: result.message,
          });
        }
      } catch (error) {
        results.push({
          originalLink: link,
          shortLink: null,
          shareCode: null,
          success: false,
          error: error.message,
        });
      }
    }

    return {
      success: true,
      results,
      message: `Đã xử lý ${results.length} links`,
    };
  }

  @Post('price-history')
  @ApiOperation({
    summary: 'Lấy lịch sử giá sản phẩm',
    description: 'Proxy API giarevn.com để tránh CORS',
  })
  @ApiResponse({
    status: 200,
    description: 'Lấy lịch sử giá thành công',
  })
  async getPriceHistory(@Body() dto: PriceHistoryDto) {
    // Try cache first (skip if missing product name — force re-fetch to get it)
    const cached = await this.priceHistoryService.getCachedByUrl(dto.url);
    if (cached && cached.productName) {
      await this.priceHistoryService.incrementLookup(cached.id);
      // TypeORM returns decimal columns as strings like "570000.00"
      // Must convert to integer to avoid frontend parsePrice bug
      const toInt = (v: unknown): number => Math.round(Number(v) || 0);

      return {
        success: true,
        product: {
          name: cached.productName,
          price: toInt(cached.currentPrice),
          price_before_discount: toInt(
            cached.originalPrice || cached.currentPrice,
          ),
          rating_avg: String(cached.rating || 0),
          historical_sold: cached.sold,
          shop_location: cached.shopLocation,
          image: cached.productImage,
        },
        history: {
          prices: cached.priceData.map((p) => p.price),
          ts: cached.priceData.map((p) => p.ts),
          price: toInt(cached.currentPrice),
        },
        cached: true,
      };
    }

    // Fetch from external API
    const result = await this.shopeeService.fetchPriceHistory(dto.url);

    // Cache result async
    if (result?.success && result?.product) {
      this.priceHistoryService
        .saveFromExternalData(dto.url, result)
        .catch(() => {});
    }

    return result;
  }

  private getShortUrlBase(): string {
    return this.configService.get<string>('SHORT_URL_BASE', 'https://vunven.vn/s');
  }

  private getShopeeSubId4(req: ExpressRequest): string {
    const cfConnectingIp = req.headers['cf-connecting-ip']?.toString();
    const xForwardedFor = req.headers['x-forwarded-for']?.toString();
    const cfIpCountry = req.headers['cf-ipcountry']?.toString();
    const cfIpCity = req.headers['cf-ipcity']?.toString();
    const ip = cfConnectingIp || xForwardedFor?.split(',')[0]?.trim() || req.ip;
    const ipv4 = ip
      ?.split(',')
      .map((value) => value.trim())
      .find((value) => /^\d{1,3}(\.\d{1,3}){3}$/.test(value));

    if (ipv4) {
      return ipv4.replace(/\./g, '');
    }

    return [cfIpCountry, cfIpCity]
      .filter(Boolean)
      .join('')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 50);
  }

  // ==========================================
  // USER SHOPEE ORDERS & COMMISSION TRACKING
  // ==========================================

  @Get('my-orders/:region')
  @ApiOperation({
    summary: 'Xem danh sách đơn hàng của tôi',
    description:
      'Lấy danh sách đơn hàng Shopee affiliate mà user đã tạo qua link của mình. Chỉ hiển thị orders có subId2 = refCode của user.',
  })
  @ApiParam({ name: 'region', description: 'Region code (vn, th, id, etc.)' })
  @ApiQuery({
    name: 'status',
    required: false,
    description: 'Filter by order status',
  })
  @ApiQuery({
    name: 'startDate',
    required: false,
    description: 'Start date (YYYY-MM-DD)',
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    description: 'End date (YYYY-MM-DD)',
  })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page' })
  @ApiResponse({
    status: 200,
    description: 'Danh sách đơn hàng',
    schema: {
      example: {
        orders: [
          {
            id: 1,
            orderSn: '260125VDQ22TK6',
            status: 'COMPLETED',
            itemPrice: 155000,
            actualAmount: 260400,
            estimatedCommission: 5000,
            createdAt: '2025-01-26T10:00:00Z',
          },
        ],
        total: 1,
        page: 1,
        limit: 10,
      },
    },
  })
  async getMyOrders(
    @Request() req,
    @Param('region') region: string,
    @Query('status') status?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const user = req.user;
    const userRefCode = user.refCode || `U${user.userId}`;

    return this.shopeeService.getOrdersByRefCode(region, userRefCode, {
      status,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      page: page ? +page : undefined,
      limit: limit ? +limit : undefined,
    });
  }

  @Get('my-commission/:region')
  @ApiOperation({
    summary: 'Xem thống kê commission của tôi',
    description: 'Lấy tổng commission từ đơn hàng Shopee affiliate của user',
  })
  @ApiParam({ name: 'region', description: 'Region code (vn, th, id, etc.)' })
  @ApiQuery({
    name: 'startDate',
    required: false,
    description: 'Start date (YYYY-MM-DD)',
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    description: 'End date (YYYY-MM-DD)',
  })
  @ApiResponse({
    status: 200,
    description: 'Thống kê commission',
    schema: {
      example: {
        totalOrders: 50,
        totalAmount: 5000000,
        totalCommission: 250000,
        pendingCommission: 100000,
        completedCommission: 150000,
        period: {
          startDate: '2025-01-01',
          endDate: '2025-01-31',
        },
      },
    },
  })
  async getMyCommission(
    @Request() req,
    @Param('region') region: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const user = req.user;
    const userRefCode = user.refCode || `U${user.userId}`;

    return this.shopeeService.getCommissionStatsByRefCode(region, userRefCode, {
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
    });
  }

  @Get('my-order/:region/:orderSn')
  @ApiOperation({
    summary: 'Xem chi tiết đơn hàng',
    description:
      'Lấy chi tiết một đơn hàng cụ thể. Chỉ hiển thị nếu đơn hàng thuộc về user.',
  })
  @ApiParam({ name: 'region', description: 'Region code' })
  @ApiParam({ name: 'orderSn', description: 'Order serial number' })
  @ApiResponse({ status: 200, description: 'Chi tiết đơn hàng' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy đơn hàng' })
  async getMyOrderDetail(
    @Request() req,
    @Param('region') region: string,
    @Param('orderSn') orderSn: string,
  ) {
    const user = req.user;
    const userRefCode = user.refCode || `U${user.userId}`;

    // Get order and verify it belongs to this user
    const result = await this.shopeeService.getOrderDetail(region, orderSn);

    if (!result.success || !result.data) {
      return {
        success: false,
        message: 'Không tìm thấy đơn hàng',
      };
    }

    const { subId2: orderSubId2 } = this.shopeeOrderSyncService.parseShopeeSubIds(
      result.data.utm_content,
    );

    if (orderSubId2 !== userRefCode) {
      return {
        success: false,
        message: 'Đơn hàng không thuộc về bạn',
      };
    }

    return {
      success: true,
      order: result.data,
    };
  }
}
