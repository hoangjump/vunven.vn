import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  UseGuards,
  Request,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ApiTokenGuard } from '@modules/auth/guards/api-token.guard';
import { Public } from '@modules/auth/decorators/public.decorator';
import { ShopeeService } from '@modules/shopee/shopee.service';
import { AccessTradeService } from '@modules/accesstrade/accesstrade.service';
import { UsersService } from '@modules/users/users.service';
import { NotificationsService } from '@modules/notifications/notifications.service';
import { User } from '@modules/users/entities/user.entity';
import {
  GenerateLinkDto,
  GenerateLinksBatchDto,
} from './dto/generate-link.dto';

/**
 * Shortcut API Controller
 *
 * Endpoints cho iPhone Shortcuts và các ứng dụng bên ngoài.
 * Sử dụng API Token thay vì JWT để xác thực.
 *
 * Header authentication:
 * - X-API-Token: <your_api_token>
 * - Hoặc: Authorization: Bearer <your_api_token>
 */
@ApiTags('Shortcut API')
@ApiHeader({
  name: 'X-API-Token',
  description: 'API Token for authentication',
  required: true,
})
@Controller('shortcut')
@UseGuards(ApiTokenGuard)
export class ShortcutController {
  private readonly logger = new Logger(ShortcutController.name);

  constructor(
    private readonly shopeeService: ShopeeService,
    private readonly accesstradeService: AccessTradeService,
    private readonly usersService: UsersService,
    private readonly notificationsService: NotificationsService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Generate affiliate link from Shopee URL
   */
  @Post('generate-link')
  @ApiOperation({
    summary: 'Tạo affiliate link từ URL Shopee',
    description:
      'Endpoint cho iPhone Shortcuts. Sử dụng API Token để xác thực.',
  })
  @ApiResponse({
    status: 200,
    description: 'Link affiliate đã được tạo',
    schema: {
      example: {
        success: true,
        shortLink: 'https://s.shopee.vn/abc123',
        longLink: 'https://shopee.vn/universal-link/...',
        originalUrl: 'https://shopee.vn/product-i.123.456',
      },
    },
  })
  @ApiResponse({ status: 401, description: 'API Token không hợp lệ' })
  @ApiResponse({ status: 400, description: 'URL không hợp lệ' })
  async generateLink(@Request() req, @Body() dto: GenerateLinkDto) {
    const user = req.user;
    const region = dto.region || 'vn';
    const userRefCode = user.refCode || `U${user.userId}`;

    const result = await this.shopeeService.generateAffiliateLink(
      region,
      dto.url,
      userRefCode,
      'VunVen',
      'VVWeb',
      this.getShopeeSubId4(req),
    );

    return {
      success: true,
      shortLink: result.shortLink,
      longLink: result.longLink,
      originalUrl: dto.url,
    };
  }

  /**
   * Generate multiple affiliate links
   */
  @Post('generate-links')
  @ApiOperation({
    summary: 'Tạo nhiều affiliate links cùng lúc',
    description: 'Gửi danh sách URLs, nhận về danh sách shortLinks.',
  })
  @ApiResponse({
    status: 200,
    description: 'Các links đã được xử lý',
    schema: {
      example: {
        success: true,
        results: [
          {
            originalUrl: 'https://shopee.vn/product/1',
            shortLink: 'https://s.shopee.vn/abc',
          },
          {
            originalUrl: 'https://shopee.vn/product/2',
            shortLink: 'https://s.shopee.vn/def',
          },
        ],
        total: 2,
      },
    },
  })
  async generateLinksBatch(@Request() req, @Body() dto: GenerateLinksBatchDto) {
    const user = req.user;
    const region = dto.region || 'vn';
    const userRefCode = user.refCode || `U${user.userId}`;

    const result = await this.shopeeService.generateAffiliateLinksBatch(
      region,
      dto.urls,
      userRefCode,
      'VunVen',
    );

    return {
      success: true,
      results: result.results,
      total: result.results.length,
    };
  }

  private getShopeeSubId4(req: { headers: Record<string, unknown>; ip?: string }): string {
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

  /**
   * Simple ping to check if token is valid
   */
  @Get('ping')
  @ApiOperation({
    summary: 'Kiểm tra API token có hợp lệ không',
    description: 'Dùng để test connection từ Shortcuts.',
  })
  @ApiResponse({
    status: 200,
    description: 'Token hợp lệ',
    schema: {
      example: {
        success: true,
        message: 'Token is valid',
        user: {
          id: 1,
          name: 'Nguyễn Văn A',
          refCode: 'ABC123',
        },
      },
    },
  })
  async ping(@Request() req) {
    const user = req.user;
    return {
      success: true,
      message: 'Token is valid',
      user: {
        id: user.userId,
        name: user.name,
        refCode: user.refCode || `U${user.userId}`,
      },
    };
  }

  /**
   * GET /api/v1/shortcut/hat-gao
   * Quick hạt gạo link — dùng cho iOS Shortcuts
   *
   * Flow:
   * 1. Nhận URL sản phẩm + token
   * 2. Auto-detect platform (Shopee/TikTok/Lazada)
   * 3. Tạo affiliate link có tracking
   * 4. Gửi thông báo Telegram + Messenger
   * 5. Trả về shortLink để redirect
   *
   * Nếu user chưa có token → tự tạo và trả về
   *
   * @query url - Product URL (bắt buộc)
   */
  @Public()
  @Get(['hat-gao', 'cashback'])
  @ApiOperation({
    summary: 'Quick hạt gạo link cho iOS Shortcuts',
    description:
      'Tạo affiliate link nhanh từ URL. Auto-detect platform. Gửi thông báo nếu đã liên kết bot.',
  })
  async quickHatGao(
    @Request() req,
    @Query('url') url: string,
    @Query('token') queryToken?: string,
  ) {
    if (!url) {
      throw new HttpException(
        { success: false, message: 'Thiếu tham số url' },
        HttpStatus.BAD_REQUEST,
      );
    }

    // ─── Auth: 3 nguồn ưu tiên ───
    // 1. ?token= query param (iOS Shortcut lần 2+)
    // 2. X-API-Token header
    // 3. JWT Bearer (web, lần đầu dùng → auto-gen token)
    let user: User | null = null;

    const apiToken = queryToken || req.headers['x-api-token'];
    if (apiToken) {
      user = await this.usersService.findByApiToken(apiToken);
    }

    // Fallback: JWT
    if (!user) {
      const authHeader = req.headers['authorization'];
      if (authHeader && authHeader.startsWith('Bearer ')) {
        try {
          const payload = this.jwtService.verify(authHeader.substring(7), {
            secret: this.configService.get<string>('JWT_SECRET'),
          });
          user = await this.usersService.findById(payload.sub);
        } catch {
          // JWT invalid — ignore
        }
      }
    }

    if (!user) {
      throw new HttpException(
        {
          success: false,
          message:
            'Cần đăng nhập hoặc truyền token. Dùng ?token=xxx hoặc đăng nhập VunVen.',
        },
        HttpStatus.UNAUTHORIZED,
      );
    }

    // Auto-gen API token nếu user chưa có (lần đầu dùng Shortcut)
    let newToken: string | null = null;
    if (!user.apiToken) {
      newToken = await this.usersService.generateApiToken(user.userId);
      this.logger.log(
        `[Cashback] Auto-generated token for user ${user.userId}`,
      );
    }

    const decoded = decodeURIComponent(url);
    const referralCode = user.referralCode || `U${user.userId}`;

    // Auto-detect platform
    let platform: 'shopee' | 'tiktokshop' | 'lazada' | 'unknown' = 'unknown';
    if (/shopee\.vn|shp\.ee/i.test(decoded)) platform = 'shopee';
    else if (/tiktok/i.test(decoded)) platform = 'tiktokshop';
    else if (/lazada\.vn/i.test(decoded)) platform = 'lazada';

    if (platform === 'unknown') {
      throw new HttpException(
        {
          success: false,
          message:
            'URL không được hỗ trợ. Chỉ hỗ trợ Shopee, TikTok Shop, Lazada.',
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    this.logger.log(
      `[Cashback Shortcut] User ${user.userId} (${user.fullName}) → ${platform}: ${decoded}`,
    );

    try {
      let shortLink = '';
      let longLink = '';

      switch (platform) {
        case 'shopee': {
          const result = await this.shopeeService.generateAffiliateLink(
            'vn',
            decoded,
            referralCode,
            'VunVen',
          );
          shortLink = result.shortLink || '';
          longLink = result.longLink || '';
          break;
        }
        case 'tiktokshop':
        case 'lazada': {
          const result = await this.accesstradeService.createPlatformLink(
            platform,
            decoded,
            referralCode,
            { utmSource: 'vunven', utmMedium: referralCode },
          );
          shortLink = result.data?.shortUrl || result.data?.affiliateUrl || '';
          break;
        }
      }

      const affiliateUrl = shortLink || longLink || decoded;

      // Gửi thông báo nếu user đã liên kết Telegram/Messenger
      const platformLabel =
        platform === 'shopee'
          ? 'Shopee'
          : platform === 'tiktokshop'
            ? 'TikTok Shop'
            : 'Lazada';
      const notifMessage = [
        `🔗 Link nhận hạt gạo đã tạo!`,
        ``,
        `📦 ${platformLabel}`,
        `🔗 ${shortLink || affiliateUrl}`,
        ``,
        `💡 Mở link trên để mua hàng và nhận hạt gạo hạt gạo.`,
      ].join('\n');

      // Fire-and-forget notification
      this.notificationsService
        .sendPushNotification(user.userId, notifMessage)
        .catch(() => {});

      return {
        success: true,
        platform,
        originalUrl: decoded,
        shortLink: shortLink || null,
        longLink: longLink || null,
        affiliateUrl,
        user: {
          id: user.userId,
          name: user.fullName,
        },
        // Chỉ trả newToken lần đầu (khi auto-gen), Shortcut lưu lại dùng lần sau
        ...(newToken ? { newToken } : {}),
      };
    } catch (error) {
      this.logger.error(`[Cashback Shortcut] Error: ${error.message}`);
      throw new HttpException(
        {
          success: false,
          message: 'Không thể tạo link nhận hạt gạo',
          error: error.message,
        },
        HttpStatus.BAD_GATEWAY,
      );
    }
  }
}
