import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Req,
  Logger,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { PartnerGuard } from './guards';
import { PartnerService } from './partner.service';
import { PartnerSubscriptionService } from './partner-subscription.service';
import { PartnerLandingService } from './partner-landing.service';
import { PartnerAnalyticsService } from './partner-analytics.service';
import {
  CreatePartnerDto,
  UpdatePartnerDto,
  SubscribeDto,
  CreateLandingPageDto,
  UpdateLandingPageDto,
  CreateCreativeDto,
} from './dto';
import { ApiResponseDto } from '@common/dto/api-response.dto';
import { PARTNER_TIERS } from './constants/tier-limits.constant';

/**
 * Partner Controller
 * Handles partner profile, API key, subscription, pages, creatives, and analytics
 */
@ApiTags('partner')
@ApiBearerAuth()
@Controller('partner')
export class PartnerController {
  private readonly logger = new Logger(PartnerController.name);

  constructor(
    private readonly partnerService: PartnerService,
    private readonly subscriptionService: PartnerSubscriptionService,
    private readonly landingService: PartnerLandingService,
    private readonly analyticsService: PartnerAnalyticsService,
  ) {}

  // ─── Registration ───────────────────────────────────────────

  /**
   * Register as a new partner
   * POST /partner/register
   */
  @Post('register')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Đăng ký tài khoản đối tác' })
  async register(@Req() req: any, @Body() dto: CreatePartnerDto) {
    const userId = req.user.userId;
    const profile = await this.partnerService.register(userId, dto);
    return ApiResponseDto.success(profile);
  }

  // ─── Profile ────────────────────────────────────────────────

  /**
   * Get partner profile
   * GET /partner/profile
   */
  @Get('profile')
  @UseGuards(JwtAuthGuard, PartnerGuard)
  @ApiOperation({ summary: 'Lấy thông tin hồ sơ đối tác' })
  async getProfile(@Req() req: any) {
    const tierConfig =
      PARTNER_TIERS[req.partnerProfile.tier as keyof typeof PARTNER_TIERS] ||
      PARTNER_TIERS.free;
    return ApiResponseDto.success({
      ...req.partnerProfile,
      pagesLimit: tierConfig.maxPages === -1 ? 999 : tierConfig.maxPages,
      apiReqsLimit: tierConfig.maxApiReqs === -1 ? -1 : tierConfig.maxApiReqs,
      maxIcons: tierConfig.maxIcons === -1 ? 999 : tierConfig.maxIcons,
      canBrand: tierConfig.branding === 'full',
      canSeo: tierConfig.seo,
      canExport: tierConfig.export,
    });
  }

  /**
   * Update partner profile
   * PUT /partner/profile
   */
  @Put('profile')
  @UseGuards(JwtAuthGuard, PartnerGuard)
  @ApiOperation({ summary: 'Cập nhật hồ sơ đối tác' })
  async updateProfile(@Req() req: any, @Body() dto: UpdatePartnerDto) {
    const updated = await this.partnerService.updateProfile(
      req.partnerProfile.partnerId,
      dto,
    );
    return ApiResponseDto.success(updated);
  }

  // ─── API Key Management ─────────────────────────────────────

  /**
   * Generate a new API key
   * POST /partner/api-key/generate
   */
  @Post('api-key/generate')
  @UseGuards(JwtAuthGuard, PartnerGuard)
  @ApiOperation({ summary: 'Tạo API key mới' })
  async generateApiKey(@Req() req: any) {
    const result = await this.partnerService.generateApiKey(
      req.partnerProfile.partnerId,
    );
    return ApiResponseDto.success(
      result,
      'Lưu lại key này, nó sẽ không được hiển thị lại',
    );
  }

  /**
   * Rotate API key (old key valid for 24h)
   * POST /partner/api-key/rotate
   */
  @Post('api-key/rotate')
  @UseGuards(JwtAuthGuard, PartnerGuard)
  @ApiOperation({ summary: 'Xoay API key (key cũ còn hiệu lực 24h)' })
  async rotateApiKey(@Req() req: any) {
    const result = await this.partnerService.rotateApiKey(
      req.partnerProfile.partnerId,
    );
    return ApiResponseDto.success(
      result,
      'Lưu lại key mới, key cũ còn hiệu lực 24 giờ',
    );
  }

  /**
   * Revoke API key
   * DELETE /partner/api-key
   */
  @Delete('api-key')
  @UseGuards(JwtAuthGuard, PartnerGuard)
  @ApiOperation({ summary: 'Thu hồi API key' })
  async revokeApiKey(@Req() req: any) {
    await this.partnerService.revokeApiKey(req.partnerProfile.partnerId);
    return ApiResponseDto.success(null, 'API key đã được thu hồi');
  }

  // ─── Subscription ──────────────────────────────────────────

  /**
   * Subscribe to a tier
   * POST /partner/subscribe
   */
  @Post('subscribe')
  @UseGuards(JwtAuthGuard, PartnerGuard)
  @ApiOperation({ summary: 'Đăng ký gói dịch vụ' })
  async subscribe(@Req() req: any, @Body() dto: SubscribeDto) {
    const result = await this.subscriptionService.subscribe(
      req.partnerProfile.partnerId,
      dto.tier,
      dto.returnUrl,
      dto.cancelUrl,
      dto.voucherCode,
    );
    return ApiResponseDto.success(result);
  }

  /**
   * Validate a voucher code
   * POST /partner/voucher/validate
   */
  @Post('voucher/validate')
  @UseGuards(JwtAuthGuard, PartnerGuard)
  @ApiOperation({ summary: 'Kiểm tra mã giảm giá' })
  async validateVoucher(
    @Req() req: any,
    @Body() body: { code: string; tier: string },
  ) {
    const result = await this.subscriptionService.validateVoucher(
      body.code,
      body.tier,
      req.partnerProfile.partnerId,
    );
    return ApiResponseDto.success({
      valid: true,
      discountType: result.voucher.discountType,
      discountValue: Number(result.voucher.discountValue),
      discount: result.discount,
      finalPrice: result.finalPrice,
      description: result.voucher.description,
    });
  }

  /**
   * Get current subscription
   * GET /partner/subscription
   */
  @Get('subscription')
  @UseGuards(JwtAuthGuard, PartnerGuard)
  @ApiOperation({ summary: 'Lấy thông tin gói đăng ký hiện tại' })
  async getSubscription(@Req() req: any) {
    const result = await this.subscriptionService.getSubscription(
      req.partnerProfile.partnerId,
    );
    return ApiResponseDto.success(result);
  }

  /**
   * Cancel auto-renewal
   * POST /partner/subscription/cancel
   */
  @Post('subscription/cancel')
  @UseGuards(JwtAuthGuard, PartnerGuard)
  @ApiOperation({ summary: 'Hủy tự động gia hạn' })
  async cancelAutoRenew(@Req() req: any) {
    await this.subscriptionService.cancelAutoRenew(
      req.partnerProfile.partnerId,
    );
    return ApiResponseDto.success(null, 'Đã hủy tự động gia hạn');
  }

  /**
   * Update subscription settings (auto-renew toggle)
   * PUT /partner/subscription
   */
  @Put('subscription')
  @UseGuards(JwtAuthGuard, PartnerGuard)
  @ApiOperation({ summary: 'Cập nhật cài đặt gói đăng ký' })
  async updateSubscription(
    @Req() req: any,
    @Body() body: { autoRenew: boolean },
  ) {
    if (body.autoRenew === false) {
      await this.subscriptionService.cancelAutoRenew(
        req.partnerProfile.partnerId,
      );
    } else {
      // Re-enable auto-renew
      await this.subscriptionService.enableAutoRenew(
        req.partnerProfile.partnerId,
      );
    }
    return ApiResponseDto.success(
      null,
      body.autoRenew ? 'Đã bật tự động gia hạn' : 'Đã tắt tự động gia hạn',
    );
  }

  // ─── Landing Pages ─────────────────────────────────────────

  /**
   * Create a landing page
   * POST /partner/pages
   */
  @Post('pages')
  @UseGuards(JwtAuthGuard, PartnerGuard)
  @ApiOperation({ summary: 'Tạo landing page mới' })
  async createPage(@Req() req: any, @Body() dto: CreateLandingPageDto) {
    const page = await this.landingService.createPage(
      req.partnerProfile.partnerId,
      req.partnerProfile.tier,
      dto,
    );
    return ApiResponseDto.success(page);
  }

  /**
   * Get all landing pages
   * GET /partner/pages
   */
  @Get('pages')
  @UseGuards(JwtAuthGuard, PartnerGuard)
  @ApiOperation({ summary: 'Lấy danh sách landing pages' })
  async getPages(@Req() req: any) {
    const pages = await this.landingService.getPages(
      req.partnerProfile.partnerId,
    );
    return ApiResponseDto.success(pages);
  }

  /**
   * Update a landing page
   * PUT /partner/pages/:pageId
   */
  @Put('pages/:pageId')
  @UseGuards(JwtAuthGuard, PartnerGuard)
  @ApiOperation({ summary: 'Cập nhật landing page' })
  async updatePage(
    @Req() req: any,
    @Param('pageId', ParseIntPipe) pageId: number,
    @Body() dto: UpdateLandingPageDto,
  ) {
    const page = await this.landingService.updatePage(
      req.partnerProfile.partnerId,
      pageId,
      dto,
      req.partnerProfile.tier,
    );
    return ApiResponseDto.success(page);
  }

  /**
   * Delete a landing page
   * DELETE /partner/pages/:pageId
   */
  @Delete('pages/:pageId')
  @UseGuards(JwtAuthGuard, PartnerGuard)
  @ApiOperation({ summary: 'Xoá landing page' })
  async deletePage(
    @Req() req: any,
    @Param('pageId', ParseIntPipe) pageId: number,
  ) {
    await this.landingService.deletePage(req.partnerProfile.partnerId, pageId);
    return ApiResponseDto.success(null, 'Landing page đã được xoá');
  }

  // ─── Creatives ──────────────────────────────────────────────

  /**
   * Create a creative asset
   * POST /partner/creatives
   */
  @Post('creatives')
  @UseGuards(JwtAuthGuard, PartnerGuard)
  @ApiOperation({ summary: 'Tạo creative mới' })
  async createCreative(@Req() req: any, @Body() dto: CreateCreativeDto) {
    const creative = await this.landingService.createCreative(
      req.partnerProfile.partnerId,
      dto,
    );
    return ApiResponseDto.success(creative);
  }

  /**
   * Get all creatives
   * GET /partner/creatives
   */
  @Get('creatives')
  @UseGuards(JwtAuthGuard, PartnerGuard)
  @ApiOperation({ summary: 'Lấy danh sách creatives' })
  async getCreatives(@Req() req: any) {
    const creatives = await this.landingService.getCreatives(
      req.partnerProfile.partnerId,
    );
    return ApiResponseDto.success(creatives);
  }

  /**
   * Delete a creative asset
   * DELETE /partner/creatives/:creativeId
   */
  @Delete('creatives/:creativeId')
  @UseGuards(JwtAuthGuard, PartnerGuard)
  @ApiOperation({ summary: 'Xoá creative' })
  async deleteCreative(
    @Req() req: any,
    @Param('creativeId', ParseIntPipe) creativeId: number,
  ) {
    await this.landingService.deleteCreative(
      req.partnerProfile.partnerId,
      creativeId,
    );
    return ApiResponseDto.success(null, 'Creative đã được xoá');
  }

  // ─── Analytics ──────────────────────────────────────────────

  /**
   * Get usage analytics summary
   * GET /partner/analytics
   */
  @Get('analytics')
  @UseGuards(JwtAuthGuard, PartnerGuard)
  @ApiOperation({ summary: 'Lấy tổng quan analytics' })
  async getAnalytics(@Req() req: any) {
    const summary = await this.analyticsService.getUsageSummary(
      req.partnerProfile.partnerId,
    );
    return ApiResponseDto.success(summary);
  }
}
