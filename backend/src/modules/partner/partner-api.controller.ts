import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  Req,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiHeader } from '@nestjs/swagger';
import { PartnerApiKeyGuard } from './guards';
import { ConvertLinkDto, BatchConvertDto } from './dto';
import { CacheService } from '@common/services/cache.service';
import { PARTNER_TIERS, PartnerTier } from './constants/tier-limits.constant';
import { ApiResponseDto } from '@common/dto/api-response.dto';

/**
 * Partner API Controller
 * External API for partners using their API key (no JWT auth).
 * Authenticated via x-partner-key header.
 */
@ApiTags('Partner API (External)')
@ApiHeader({
  name: 'x-partner-key',
  description: 'Partner API key',
  required: true,
})
@UseGuards(PartnerApiKeyGuard)
@Controller('partner')
export class PartnerApiController {
  private readonly logger = new Logger(PartnerApiController.name);

  constructor(private readonly cacheService: CacheService) {}

  /**
   * Convert a single product URL to an affiliate link
   * POST /api/v1/partner/convert
   */
  @Post('convert')
  @ApiOperation({ summary: 'Chuyển đổi link sản phẩm thành link affiliate' })
  async convertLink(@Req() req: any, @Body() dto: ConvertLinkDto) {
    const partner = req.partnerProfile;
    const subId = this.buildSubId(partner.nickname, dto);
    const result = this.buildAffiliateLink(partner, dto.url, subId);
    return ApiResponseDto.success(result);
  }

  /**
   * Convert multiple URLs to affiliate links (batch)
   * POST /api/v1/partner/convert/batch
   */
  @Post('convert/batch')
  @ApiOperation({ summary: 'Chuyển đổi hàng loạt link sản phẩm' })
  async batchConvert(@Req() req: any, @Body() dto: BatchConvertDto) {
    const partner = req.partnerProfile;

    // Build sub ID from batch-level subIds
    const subIdParts = [partner.nickname];
    if (dto.subId1) subIdParts.push(dto.subId1);
    if (dto.subId2) subIdParts.push(dto.subId2);
    if (dto.subId3) subIdParts.push(dto.subId3);
    const subId = subIdParts.join('-');

    const results = dto.urls.map((url) => {
      try {
        return this.buildAffiliateLink(partner, url, subId);
      } catch (err) {
        return {
          originalUrl: url,
          affiliateUrl: null,
          platform: null,
          error: err.message,
        };
      }
    });

    return ApiResponseDto.success(results);
  }

  /**
   * Get current month usage and tier limits
   * GET /api/v1/partner/usage
   */
  @Get('usage')
  @ApiOperation({ summary: 'Xem lượt sử dụng API tháng hiện tại' })
  async getUsage(@Req() req: any) {
    const partner = req.partnerProfile;
    const tier = partner.tier as PartnerTier;
    const tierConfig = PARTNER_TIERS[tier] || PARTNER_TIERS.free;

    const now = new Date();
    const yearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const quotaKey = `partner:quota:${partner.partnerId}:${yearMonth}`;

    const usedRaw = await this.cacheService.get(quotaKey);
    const used = usedRaw ? parseInt(String(usedRaw), 10) : 0;

    return ApiResponseDto.success({
      partnerId: partner.partnerId,
      tier: partner.tier,
      month: yearMonth,
      used,
      limit: tierConfig.maxApiReqs,
      remaining:
        tierConfig.maxApiReqs === -1
          ? -1
          : Math.max(0, tierConfig.maxApiReqs - used),
      rateLimitPerSecond: tierConfig.rateLimitPerSecond,
    });
  }

  // ─── Private Helpers ────────────────────────────────────────

  /**
   * Build sub_id string from nickname + optional sub IDs
   * Format: nickname-subId1-subId2-subId3-subId4-subId5
   */
  private buildSubId(nickname: string, dto: ConvertLinkDto): string {
    const parts = [nickname];
    if (dto.subId1) parts.push(dto.subId1);
    if (dto.subId2) parts.push(dto.subId2);
    if (dto.subId3) parts.push(dto.subId3);
    if (dto.subId4) parts.push(dto.subId4);
    if (dto.subId5) parts.push(dto.subId5);
    return parts.join('-');
  }

  /**
   * Detect platform from URL
   */
  private detectPlatform(url: string): string {
    const lowerUrl = url.toLowerCase();
    if (lowerUrl.includes('shopee.vn')) return 'shopee';
    if (lowerUrl.includes('lazada.vn')) return 'lazada';
    if (lowerUrl.includes('tiktok.com')) return 'tiktok';
    throw new BadRequestException(
      'Không nhận diện được nền tảng. Hỗ trợ: shopee.vn, lazada.vn, tiktok.com',
    );
  }

  /**
   * Build affiliate link based on platform and partner config
   */
  private buildAffiliateLink(
    partner: any,
    url: string,
    subId: string,
  ): {
    originalUrl: string;
    affiliateUrl: string;
    platform: string;
    subId: string;
  } {
    const platform = this.detectPlatform(url);
    let affiliateUrl: string;

    switch (platform) {
      case 'shopee': {
        if (!partner.shopeeAffiliateId) {
          throw new BadRequestException(
            'Bạn chưa cấu hình Shopee Affiliate ID trong hồ sơ đối tác. Vào Cài đặt > Affiliate IDs để thêm.',
          );
        }
        affiliateUrl = `https://s.shopee.vn/an_redir?origin_link=${encodeURIComponent(url)}&affiliate_id=${partner.shopeeAffiliateId}&sub_id=${encodeURIComponent(subId)}`;
        break;
      }
      case 'lazada': {
        if (!partner.lazadaAffiliateId) {
          throw new BadRequestException(
            'Bạn chưa cấu hình Lazada Affiliate ID trong hồ sơ đối tác. Vào Cài đặt > Affiliate IDs để thêm.',
          );
        }
        affiliateUrl = `https://c.lazada.vn/t/c.${partner.lazadaAffiliateId}?url=${encodeURIComponent(url)}&sub_id=${encodeURIComponent(subId)}`;
        break;
      }
      case 'tiktok': {
        if (!partner.tiktokAffiliateId) {
          throw new BadRequestException(
            'Bạn chưa cấu hình TikTok Affiliate ID trong hồ sơ đối tác. Vào Cài đặt > Affiliate IDs để thêm.',
          );
        }
        affiliateUrl = `https://www.tiktok.com/share/item?url=${encodeURIComponent(url)}&affiliate_id=${partner.tiktokAffiliateId}&sub_id=${encodeURIComponent(subId)}`;
        break;
      }
      default:
        throw new BadRequestException('Nền tảng không được hỗ trợ');
    }

    return { originalUrl: url, affiliateUrl, platform, subId };
  }
}
