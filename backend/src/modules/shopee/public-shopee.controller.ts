import {
  Controller,
  Post,
  Body,
  UseGuards,
  Logger,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { ShopeeService } from './shopee.service';
import { ApiKeyGuard } from '@modules/url-shortener/guards/api-key.guard';
import { UrlShortenerService } from '@modules/url-shortener/url-shortener.service';
import { ConfigService } from '@nestjs/config';
import { IsString, IsOptional, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO for Facebook link generation
 */
export class FacebookLinkDto {
  @ApiProperty({
    description: 'Link Shopee gốc',
    example: 'https://shopee.vn/product/123456/789',
  })
  @IsString()
  @Matches(/shopee/)
  originalLink: string;

  @ApiProperty({
    description: 'Region code',
    example: 'vn',
    required: false,
  })
  @IsOptional()
  @IsString()
  region?: string;

  @ApiProperty({
    description: 'Custom subId1 (platform name)',
    example: 'VunVenFacebook',
    required: false,
  })
  @IsOptional()
  @IsString()
  subId1?: string;
}

/**
 * Public Facebook Link Generator Controller
 * Generates Shopee affiliate links with ONLY subId1 (no user tracking)
 * Used for sharing on Facebook pages/groups
 */
@ApiTags('Public Shopee Links')
@Controller('public/shopee')
@UseGuards(ApiKeyGuard)
@ApiHeader({
  name: 'X-API-Key',
  description: 'API Key for authentication',
  required: true,
})
export class PublicShopeeController {
  private readonly logger = new Logger(PublicShopeeController.name);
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
   * Generate Shopee affiliate link for Facebook (no user tracking)
   * Only uses subId1, no subId2
   */
  @Post('facebook-link')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Tạo link Shopee cho Facebook',
    description:
      'Tạo affiliate link chỉ với subId1 (không tracking user). Dùng cho chia sẻ trên Facebook.',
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
          originalLink: 'https://shopee.vn/product/...',
        },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Invalid or missing API key' })
  async generateFacebookLink(@Body() dto: FacebookLinkDto) {
    try {
      const region = dto.region || 'vn';
      const subId1 = dto.subId1 || 'VunVenFacebook';

      this.logger.log(
        `Facebook link request: ${dto.originalLink.substring(0, 50)}...`,
      );

      // Generate affiliate link with ONLY subId1 (no subId2)
      const result = await this.shopeeService.generateAffiliateLinkForFacebook(
        region,
        dto.originalLink,
        subId1,
      );

      if (!result.success) {
        return {
          success: false,
          error: result.message,
        };
      }

      // Shorten the affiliate link using URL shortener
      const shortened = await this.urlShortenerService.create(1, {
        originalUrl: result.shortLink,
        title: `Facebook Shopee Link`,
      });

      const shortUrl = `${this.shortUrlBase}/${shortened.shortCode}`;

      return {
        success: true,
        data: {
          shortLink: shortUrl,
          affiliateLink: result.shortLink,
          originalLink: dto.originalLink,
        },
      };
    } catch (error) {
      this.logger.error(`Facebook link generation failed: ${error.message}`);
      return {
        success: false,
        error: error.message,
      };
    }
  }
}
