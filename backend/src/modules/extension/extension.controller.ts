import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
  Request,
  Req,
  Headers,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiHeader,
  ApiQuery,
} from '@nestjs/swagger';
import { ApiTokenGuard } from '@modules/auth/guards/api-token.guard';
import { Public } from '@modules/auth/decorators/public.decorator';
import { ExtensionService } from './extension.service';
import {
  GetPriceHistoryDto,
  CreateAffiliateLinkDto,
  SetPriceAlertDto,
} from './dto/extension.dto';

/**
 * Extension API Controller
 *
 * Endpoints cho Chrome Extension.
 * Sử dụng API Token từ trang Settings của user để xác thực.
 *
 * Header authentication:
 * - X-API-Token: <your_api_token>
 *
 * Cách lấy API Token:
 * 1. Đăng nhập VunVen
 * 2. Vào Settings → API Token
 * 3. Generate token mới
 * 4. Copy token vào Extension settings
 */
@ApiTags('Chrome Extension API')
@ApiHeader({
  name: 'X-API-Token',
  description: 'API Token from user Settings page',
  required: true,
})
@Controller('extension')
@UseGuards(ApiTokenGuard)
export class ExtensionController {
  constructor(private readonly extensionService: ExtensionService) {}

  /**
   * Lấy thông tin user hiện tại
   * Extension dùng để hiển thị thông tin và tạo link
   */
  @Get('me')
  @ApiOperation({
    summary: 'Lấy thông tin user',
    description:
      'Trả về thông tin user bao gồm referralCode để tạo affiliate link',
  })
  @ApiResponse({
    status: 200,
    description: 'User info',
    schema: {
      example: {
        success: true,
        data: {
          userId: 1,
          email: 'user@example.com',
          displayName: 'User',
          referralCode: 'ABC123',
          totalCashback: 500000,
          availableBalance: 100000,
        },
      },
    },
  })
  async getMe(@Request() req) {
    const user = req.user;
    return {
      success: true,
      data: this.extensionService.getUserInfo(user),
    };
  }

  /**
   * Lấy lịch sử giá sản phẩm (public - không cần auth)
   */
  @Public()
  @Get('price-history')
  @ApiOperation({
    summary: 'Lấy lịch sử giá 30 ngày',
    description: 'Trả về lịch sử giá và thống kê để vẽ biểu đồ',
  })
  @ApiQuery({ name: 'productId', required: true, description: 'ID sản phẩm' })
  @ApiQuery({ name: 'shopId', required: false, description: 'ID shop' })
  @ApiQuery({
    name: 'platform',
    required: false,
    description: 'Platform (default: shopee)',
  })
  @ApiResponse({
    status: 200,
    description: 'Price history',
    schema: {
      example: {
        success: true,
        data: {
          productId: '123456',
          platform: 'shopee',
          history: [
            { date: '2024-01-01', price: 500000 },
            { date: '2024-01-02', price: 480000 },
          ],
          stats: {
            minPrice: 450000,
            maxPrice: 550000,
            avgPrice: 500000,
            currentPrice: 480000,
            priceDropPercent: 12,
            isGoodDeal: true,
          },
        },
      },
    },
  })
  async getPriceHistory(
    @Req() req,
    @Headers('x-api-token') apiToken: string,
    @Headers('x-extension-client') extensionClient: string,
    @Headers('cf-connecting-ip') cfConnectingIp: string,
    @Headers('x-forwarded-for') forwardedFor: string,
    @Query('productId') productId: string,
    @Query('shopId') shopId?: string,
    @Query('platform') platform?: string,
  ) {
    // If no API token
    if (!apiToken) {
      // Only allow anonymous access from extension (with rate limit)
      if (extensionClient !== 'vunven') {
        throw new UnauthorizedException(
          'Vui lòng đăng nhập để sử dụng tính năng này.',
        );
      }

      // Extension request - check rate limit (10 per IP per day)
      const ip =
        cfConnectingIp ||
        forwardedFor?.split(',')[0]?.trim() ||
        req.ip ||
        'unknown';
      const canAccess = await this.extensionService.checkRateLimit(ip);
      if (!canAccess) {
        throw new UnauthorizedException(
          'Bạn đã hết 10 lượt xem miễn phí hôm nay. Vui lòng đăng nhập để xem không giới hạn.',
        );
      }
    }

    const data = await this.extensionService.getPriceHistory({
      productId,
      shopId,
      platform: platform || 'shopee',
    });
    return {
      success: true,
      data,
    };
  }

  /**
   * Tạo affiliate link
   */
  @Post('create-link')
  @ApiOperation({
    summary: 'Tạo affiliate link',
    description: 'Tạo link nhận hạt gạo từ URL sản phẩm. Auto-detect platform.',
  })
  @ApiResponse({
    status: 200,
    description: 'Affiliate link created',
    schema: {
      example: {
        success: true,
        data: {
          platform: 'shopee',
          originalUrl: 'https://shopee.vn/product-i.123.456',
          affiliateUrl: 'https://s.shopee.vn/abc123',
          shortLink: 'https://s.shopee.vn/abc123',
        },
      },
    },
  })
  async createAffiliateLink(
    @Request() req,
    @Body() dto: CreateAffiliateLinkDto,
  ) {
    const user = req.user;
    const data = await this.extensionService.createAffiliateLink(dto, user);
    return {
      success: true,
      data,
    };
  }

  /**
   * Đặt thông báo khi giá giảm
   */
  @Post('price-alert')
  @ApiOperation({
    summary: 'Đặt thông báo giá',
    description: 'Nhận thông báo khi giá giảm xuống mức mong muốn',
  })
  @ApiResponse({
    status: 200,
    description: 'Price alert set',
    schema: {
      example: {
        success: true,
        message: 'Đã đặt thông báo giá thành công',
      },
    },
  })
  async setPriceAlert(@Request() req, @Body() dto: SetPriceAlertDto) {
    const user = req.user;
    const result = await this.extensionService.setPriceAlert(dto, user);
    return result;
  }

  /**
   * Kiểm tra kết nối Extension
   */
  @Get('ping')
  @ApiOperation({ summary: 'Health check' })
  @ApiResponse({ status: 200, description: 'Extension API is working' })
  async ping(@Request() req) {
    return {
      success: true,
      message: 'VunVen Extension API is working',
      user: req.user?.displayName || req.user?.email,
      timestamp: new Date().toISOString(),
    };
  }
}
