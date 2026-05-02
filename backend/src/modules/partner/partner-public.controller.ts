import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Req,
  Res,
  Logger,
  NotFoundException,
  BadRequestException,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Response } from 'express';
import { PartnerLandingService } from './partner-landing.service';
import { GsheetsService } from '@modules/gsheets/gsheets.service';
import { ApiResponseDto } from '@common/dto/api-response.dto';
import { PARTNER_TIERS } from './constants/tier-limits.constant';

/**
 * Partner Public Controller
 * Public endpoints for partner landing pages and redirects (no auth required).
 * URL structure: tool.vunven.vn/{slug} — slug is globally unique.
 */
@ApiTags('Partner Public')
@Controller('public/tool')
export class PartnerPublicController {
  private readonly logger = new Logger(PartnerPublicController.name);

  constructor(
    private readonly landingService: PartnerLandingService,
    private readonly gsheetsService: GsheetsService,
  ) {}

  /**
   * Redirect to affiliate link and track click
   * GET /public/tool/go/:pageId
   * NOTE: Must be declared BEFORE :slug to avoid "go" being matched as a slug
   */
  @Get('go/:pageId')
  @ApiOperation({ summary: 'Redirect sang link affiliate và ghi nhận click' })
  async redirectAndTrack(
    @Param('pageId', ParseIntPipe) pageId: number,
    @Res() res: Response,
  ) {
    const page = await this.landingService.trackClickAndGetPage(pageId);

    this.logger.log(`Click tracked: pageId=${String(pageId)}`);

    // Redirect to the page's first link or fanpage
    const redirectUrl =
      page.partner?.fanpageUrl || `https://tool.vunven.vn/${page.slug}`;
    return res.redirect(302, redirectUrl);
  }

  /**
   * Submit data to partner's Google Sheet (resolves secret from DB)
   * POST /public/tool/sheet/:slug/submit
   */
  @Post('sheet/:slug/submit')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary: 'Ghi dữ liệu vào Google Sheet của partner (public, secret từ DB)',
  })
  async sheetSubmit(
    @Param('slug') slug: string,
    @Body() body: { fields: Record<string, unknown>; sheetName?: string },
  ) {
    const { scriptUrl, scriptSecret } = await this.resolveSheetConfig(slug);
    const result = await this.gsheetsService.submitPublic(
      scriptUrl,
      scriptSecret,
      body.fields,
      body.sheetName,
    );
    return ApiResponseDto.success(result, 'Ghi dữ liệu thành công');
  }

  /**
   * Read data from partner's Google Sheet (resolves secret from DB)
   * GET /public/tool/sheet/:slug/data
   */
  @Get('sheet/:slug/data')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Đọc dữ liệu từ Google Sheet của partner (public)' })
  async sheetData(@Param('slug') slug: string) {
    const { scriptUrl, scriptSecret } = await this.resolveSheetConfig(slug);
    const result = await this.gsheetsService.getDataPublic(
      scriptUrl,
      scriptSecret,
      undefined,
      50,
    );
    return ApiResponseDto.success({
      ...result,
      meta: {
        total: result.total,
        cachedAt: result.cachedAt,
        stale: result.stale || false,
      },
    });
  }

  /**
   * Track page view from client-side (gets real visitor IP)
   * POST /public/tool/view/:slug
   */
  @Post('view/:slug')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Ghi nhận lượt xem trang (client-side)' })
  async trackView(@Param('slug') slug: string, @Req() req: any) {
    const clientIp =
      req.headers['cf-connecting-ip'] ||
      req.headers['x-forwarded-for'] ||
      req.ip ||
      '';
    await this.landingService.getPublicPageBySlug(slug, clientIp);
    return ApiResponseDto.success(null, 'OK');
  }

  /**
   * Resolve scriptUrl + scriptSecret from page's contentJson
   */
  private async resolveSheetConfig(
    slug: string,
  ): Promise<{ scriptUrl: string; scriptSecret: string }> {
    const result = await this.landingService.getPublicPageBySlug(slug);
    const content = (result.page.contentJson || {}) as Record<string, unknown>;
    const scriptUrl = content.scriptUrl as string;
    const scriptSecret = content.scriptSecret as string;
    if (!scriptUrl)
      throw new BadRequestException('Trang chưa cấu hình Google Sheet');
    if (!scriptSecret)
      throw new BadRequestException('Trang chưa cấu hình Script Secret');
    return { scriptUrl, scriptSecret };
  }

  /**
   * Get a published landing page by globally unique slug
   * GET /public/tool/:slug
   */
  @Get(':slug')
  @ApiOperation({ summary: 'Lấy landing page theo slug (globally unique)' })
  async getPublicPage(@Param('slug') slug: string, @Req() req: any) {
    const clientIp =
      req.ip ||
      req.headers['x-forwarded-for'] ||
      req.headers['cf-connecting-ip'] ||
      '';
    const result = await this.landingService.getPublicPageBySlug(
      slug,
      clientIp,
    );
    const pageContent = (result.page.contentJson || {}) as Record<
      string,
      unknown
    >;

    const mode = (pageContent.mode as string) || 'beacon';

    // Tier-based feature gating
    const tierConfig =
      PARTNER_TIERS[result.partner.tier as keyof typeof PARTNER_TIERS] ||
      PARTNER_TIERS.free;
    const canBrand = tierConfig.branding === 'full';
    const canSeo = tierConfig.seo;

    // Per-page settings override global partner settings
    return ApiResponseDto.success({
      partner: {
        nickname: result.partner.nickname,
        displayName: result.partner.displayName,
        description: result.partner.description,
        tier: result.partner.tier,
        fanpageUrl: result.partner.fanpageUrl,
        shopeeAffiliateId: result.partner.shopeeAffiliateId || null,
      },
      page: {
        pageId: result.page.pageId,
        slug: result.page.slug,
        title: result.page.title,
        mode,
        sections: (pageContent.sections as unknown[]) || [],
        facebook: (pageContent.facebook as Record<string, unknown>) || null,
        subIds: {
          subId1: (pageContent.subId1 as string) || null,
          subId2: (pageContent.subId2 as string) || null,
          subId3: (pageContent.subId3 as string) || null,
          subId4: (pageContent.subId4 as string) || null,
          subId5: (pageContent.subId5 as string) || null,
        },
        scriptUrl: (pageContent.scriptUrl as string) || null,
        viewCount: result.page.viewCount,
        clickCount: result.page.clickCount,
      },
      settings: {
        logoUrl: canBrand
          ? (pageContent.logoUrl as string) || result.partner.logoUrl || null
          : null,
        faviconUrl: canBrand
          ? (pageContent.faviconUrl as string) ||
            result.partner.faviconUrl ||
            null
          : null,
        themeConfig: pageContent.primaryColor
          ? {
              primaryColor: pageContent.primaryColor,
              fontFamily: pageContent.fontFamily,
            }
          : result.partner.themeConfig || null,
        seoTitle: canSeo
          ? result.page.seoTitle || result.partner.seoTitle || null
          : null,
        seoDescription: canSeo
          ? result.page.seoDescription || result.partner.seoDescription || null
          : null,
        ogImage: canSeo
          ? result.page.ogImage || result.partner.ogImageUrl || null
          : null,
        floatingIcons: canBrand
          ? (pageContent.floatingIcons as unknown[]) ||
            result.partner.floatingIcons ||
            []
          : [],
        showPlatformBranding: !canBrand, // Free tier: always show "Powered by VunVen"
      },
    });
  }
}
