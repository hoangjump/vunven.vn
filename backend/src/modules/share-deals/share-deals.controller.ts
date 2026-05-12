import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { CurrentUser } from '@modules/auth/decorators/current-user.decorator';
import { ShareDealsService, SharerRequestInfo } from './share-deals.service';
import { ShopeeService } from '@modules/shopee/shopee.service';
import {
  CreateShareDealDto,
  ShareDealResponseDto,
  ShareDealListItemDto,
  ShareDealStatsDto,
} from './dto/share-deal.dto';
import { EarningsHistoryDto } from './dto/conversion.dto';
import { LeaderboardResponseDto } from './dto/leaderboard.dto';

interface JwtPayload {
  sub: number;
  email: string;
  refCode: string;
}

/**
 * Share Deals Controller
 * User-facing APIs for Share Deal feature
 */
@ApiTags('share-deals')
@Controller('share-deals')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ShareDealsController {
  constructor(
    private readonly shareDealsService: ShareDealsService,
    private readonly shopeeService: ShopeeService,
  ) {}

  /**
   * Create a new share deal link
   */
  @Post('create')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a share deal link',
    description:
      'Generate a share link for a product. When someone buys through this link, you earn bonus hạt gạo.',
  })
  @ApiResponse({
    status: 201,
    description: 'Share deal created',
    type: ShareDealResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid product URL' })
  async createShareDeal(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateShareDealDto,
    @Req() req: Request,
  ): Promise<ShareDealResponseDto> {
    // Extract request info from Cloudflare headers
    const requestInfo = this.extractRequestInfo(req);

    // Create share deal with affiliate link generation
    return this.shareDealsService.createShareDeal(
      user.sub,
      dto,
      requestInfo,
      async (url: string, shareCode: string) => {
        const result = await this.shopeeService.generateAffiliateLink(
          'vn',
          url,
          user.refCode,
          'VV',
          'VVWeb',
          this.getShopeeSubId4(requestInfo),
          shareCode,
        );
        if (result.success) {
          return {
            shortLink: result.shortLink,
            longLink: result.longLink,
          };
        }
        return null;
      },
    );
  }

  /**
   * Get my share deals
   */
  @Get('my-links')
  @ApiOperation({
    summary: 'Get my share deal links',
    description: 'List all share links you have created',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'List of share deals' })
  async getMyShareDeals(
    @CurrentUser() user: JwtPayload,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ): Promise<{
    items: ShareDealListItemDto[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    return this.shareDealsService.getUserShareDeals(user.sub, page, limit);
  }

  /**
   * Get my earnings
   */
  @Get('my-earnings')
  @ApiOperation({
    summary: 'Get my share deal earnings',
    description: 'View your bonus earnings from share deals',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({
    status: 200,
    description: 'Earnings history',
    type: EarningsHistoryDto,
  })
  async getMyEarnings(
    @CurrentUser() user: JwtPayload,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 50,
  ): Promise<EarningsHistoryDto> {
    return this.shareDealsService.getUserEarnings(user.sub, page, limit);
  }

  /**
   * Get my stats
   */
  @Get('stats')
  @ApiOperation({
    summary: 'Get share deal statistics',
    description: 'View your share deal performance stats',
  })
  @ApiResponse({
    status: 200,
    description: 'User stats',
    type: ShareDealStatsDto,
  })
  async getMyStats(
    @CurrentUser() user: JwtPayload,
  ): Promise<ShareDealStatsDto> {
    return this.shareDealsService.getUserStats(user.sub);
  }

  /**
   * Get leaderboard
   */
  @Get('leaderboard')
  @ApiOperation({
    summary: 'Get share deal leaderboard',
    description: 'View monthly leaderboard rankings',
  })
  @ApiQuery({
    name: 'month',
    required: false,
    description: 'Month in YYYY-MM format',
  })
  @ApiResponse({
    status: 200,
    description: 'Leaderboard data',
    type: LeaderboardResponseDto,
  })
  async getLeaderboard(
    @CurrentUser() user: JwtPayload,
    @Query('month') month?: string,
  ): Promise<LeaderboardResponseDto> {
    return this.shareDealsService.getLeaderboard(user.sub, month);
  }

  private getShopeeSubId4(requestInfo: SharerRequestInfo): string {
    const ipv4 = requestInfo.ip
      ?.split(',')
      .map((value) => value.trim())
      .find((value) => /^\d{1,3}(\.\d{1,3}){3}$/.test(value));

    if (ipv4) {
      return ipv4.replace(/\./g, '');
    }

    return [requestInfo.country, requestInfo.city]
      .filter(Boolean)
      .join('')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 50);
  }

  /**
   * Extract request info from Cloudflare headers
   */
  private extractRequestInfo(req: Request): SharerRequestInfo {
    // Cloudflare headers
    const cfConnectingIp = req.headers['cf-connecting-ip'] as string;
    const cfIpCountry = req.headers['cf-ipcountry'] as string;
    const cfIpCity = req.headers['cf-ipcity'] as string;

    // Fallback to standard headers
    const xForwardedFor = req.headers['x-forwarded-for'] as string;
    const ip =
      cfConnectingIp || xForwardedFor?.split(',')[0]?.trim() || req.ip || null;

    return {
      ip,
      country: cfIpCountry || null,
      city: cfIpCity || null,
      userAgent: req.headers['user-agent'] || null,
    };
  }
}
