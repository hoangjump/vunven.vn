import {
  Controller,
  Get,
  Query,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { ShopeeService } from './shopee.service';
import { UrlShortenerService } from '@modules/url-shortener/url-shortener.service';
import { ConfigService } from '@nestjs/config';

/**
 * Facebook Link Controller
 *
 * GET /facebook?url=...&subid1=...&subid2=...
 *
 * Public endpoint for Chrome Extension to generate affiliate links
 * No authentication required - used by guest users
 */
@ApiTags('Facebook Link (Public)')
@Controller('facebook')
export class FacebookRedirectController {
  private readonly logger = new Logger(FacebookRedirectController.name);
  private readonly shortUrlBase: string;

  constructor(
    private readonly shopeeService: ShopeeService,
    private readonly urlShortenerService: UrlShortenerService,
    private readonly configService: ConfigService,
  ) {
    this.shortUrlBase = this.configService.get<string>(
      'SHORT_URL_BASE',
      'https://vunven.vn/s',
    );
  }

  /**
   * Generate Shopee affiliate link for extension guest users
   * GET /facebook?url=<shopee_url>&subid1=<tracking_id>
   */
  @Get()
  @ApiOperation({
    summary: 'Tạo affiliate link cho Extension',
    description:
      'Public endpoint cho Chrome Extension tạo affiliate link. Không cần auth.',
  })
  @ApiQuery({ name: 'url', required: true, description: 'URL Shopee gốc' })
  @ApiQuery({
    name: 'subid1',
    required: false,
    description: 'SubId1 để tracking (default: ExtGuest)',
  })
  @ApiResponse({
    status: 200,
    description: 'Link created successfully',
    schema: {
      example: {
        success: true,
        data: {
          shortLink: 'https://vunven.vn/s/abc123',
          affiliateLink: 'https://s.shopee.vn/...',
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid URL' })
  async generateLink(
    @Query('url') url: string,
    @Query('subid1') subid1?: string,
    @Query('subid2') subid2?: string,
  ) {
    if (!url) {
      throw new BadRequestException('Missing url parameter');
    }

    // Validate Shopee URL
    const shopeeRegex =
      /^https?:\/\/(www\.)?(shopee|shp)\.(vn|co\.th|co\.id|com\.my|sg|ph|tw|com\.br)/;
    if (!shopeeRegex.test(url)) {
      throw new BadRequestException('Invalid Shopee URL');
    }

    try {
      const region = 'vn';
      const trackingId = subid1 || 'ExtGuest';
      const subTrackingId = subid2 || 'FB0000';

      this.logger.log(
        `Extension link request: ${url.substring(0, 50)}... subid1=${trackingId} subid2=${subTrackingId}`,
      );

      const result = await this.shopeeService.generateAffiliateLinkForFacebook(
        region,
        url,
        trackingId,
        subTrackingId,
      );

      if (!result.success) {
        // Fallback: return original URL with tracking param
        this.logger.warn(
          `Shopee API failed, using fallback: ${result.message}`,
        );
        const fallbackUrl = url.includes('?')
          ? `${url}&ref=${trackingId}`
          : `${url}?ref=${trackingId}`;

        return {
          success: true,
          data: {
            shortLink: fallbackUrl,
            affiliateLink: fallbackUrl,
            isFallback: true,
          },
        };
      }

      // Shorten the affiliate link
      const shortened = await this.urlShortenerService.create(1, {
        originalUrl: result.shortLink,
        title: `Extension Guest Link`,
      });

      const shortUrl = `${this.shortUrlBase}/${shortened.shortCode}`;

      return {
        success: true,
        data: {
          shortLink: shortUrl,
          affiliateLink: result.shortLink,
        },
      };
    } catch (error) {
      this.logger.error(`Extension link generation failed: ${error.message}`);

      // Fallback on error too
      const trackingId = subid1 || 'ExtGuest';
      const fallbackUrl = url.includes('?')
        ? `${url}&ref=${trackingId}`
        : `${url}?ref=${trackingId}`;

      return {
        success: true,
        data: {
          shortLink: fallbackUrl,
          affiliateLink: fallbackUrl,
          isFallback: true,
        },
      };
    }
  }
}
