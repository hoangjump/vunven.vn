import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  UseGuards,
  Logger,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiHeader,
  ApiQuery,
} from '@nestjs/swagger';
import { UrlShortenerService } from './url-shortener.service';
import { ApiKeyGuard } from './guards/api-key.guard';
import {
  BatchShortenDto,
  BatchShortenResponseDto,
  BatchLinkResult,
  PublicShortenDto,
} from './dto/batch-shorten.dto';
import { ConfigService } from '@nestjs/config';

/**
 * Public URL Shortener API Controller
 * For external integrations with API key authentication
 */
@ApiTags('Public URL Shortener')
@Controller('public/shorten')
@UseGuards(ApiKeyGuard)
@ApiHeader({
  name: 'X-API-Key',
  description: 'API Key for authentication',
  required: true,
})
export class PublicUrlShortenerController {
  private readonly logger = new Logger(PublicUrlShortenerController.name);
  private readonly baseUrl: string;
  private readonly shortUrlBase: string;

  constructor(
    private readonly urlShortenerService: UrlShortenerService,
    private readonly configService: ConfigService,
  ) {
    this.baseUrl = this.configService.get<string>(
      'APP_URL',
      'https://api.vunven.vn',
    );
    // SHORT_URL_BASE should not include /s/ path - we add it
    this.shortUrlBase = this.configService.get<string>(
      'SHORT_URL_BASE',
      'https://vunven.vn/s',
    );
  }

  /**
   * Shorten a single URL
   */
  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Shorten a single URL' })
  @ApiResponse({
    status: 200,
    description: 'URL shortened successfully',
    schema: {
      example: {
        success: true,
        data: {
          shortCode: 'abc123',
          shortLink: 'https://tv.vn/s/abc123',
          longLink: 'https://shopee.vn/product/123',
          createdAt: '2026-02-04T10:00:00.000Z',
        },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Invalid or missing API key' })
  async shortenSingle(@Body() dto: PublicShortenDto) {
    try {
      this.logger.log(`Single shorten request: ${dto.url.substring(0, 50)}...`);

      // Use system user ID (1) for public API created links
      const result = await this.urlShortenerService.create(1, {
        originalUrl: dto.url,
        customCode: dto.code,
        title: dto.title || 'Public API Link',
      });

      return {
        success: true,
        data: {
          shortCode: result.shortCode,
          shortLink: `${this.shortUrlBase}/${result.shortCode}`,
          longLink: result.originalUrl,
          createdAt: result.createdAt,
        },
      };
    } catch (error) {
      this.logger.error(`Single shorten failed: ${error.message}`);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Batch shorten multiple URLs (Shopee-like format)
   */
  @Post('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Batch shorten multiple URLs (max 100)' })
  @ApiResponse({
    status: 200,
    description: 'Batch shorten completed',
    type: BatchShortenResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Invalid or missing API key' })
  async batchShorten(
    @Body() dto: BatchShortenDto,
  ): Promise<{ success: boolean; data: BatchShortenResponseDto }> {
    this.logger.log(
      `Batch shorten request: ${dto.linkParams.length} links, caller: ${dto.sourceCaller || 'unknown'}`,
    );

    const results: BatchLinkResult[] = [];
    let successCount = 0;
    let failCount = 0;

    // Process links in parallel with concurrency limit
    const concurrencyLimit = 10;
    const chunks = this.chunkArray(dto.linkParams, concurrencyLimit);

    for (const chunk of chunks) {
      const chunkResults = await Promise.all(
        chunk.map(async (linkParam) => {
          try {
            // Use system user ID (1) for public API created links
            const result = await this.urlShortenerService.create(1, {
              originalUrl: linkParam.originalLink,
              customCode: linkParam.customCode,
              title:
                linkParam.title || `Batch Link - ${dto.sourceCaller || 'API'}`,
            });

            successCount++;
            return {
              shortLink: `${this.shortUrlBase}/${result.shortCode}`,
              shortCode: result.shortCode,
              longLink: linkParam.originalLink,
            };
          } catch (error) {
            failCount++;
            this.logger.warn(
              `Failed to shorten: ${linkParam.originalLink} - ${error.message}`,
            );
            return {
              shortLink: '',
              shortCode: '',
              longLink: linkParam.originalLink,
              failCode: 'SHORTEN_FAILED',
              failMessage: error.message,
            };
          }
        }),
      );

      results.push(...chunkResults);
    }

    this.logger.log(
      `Batch shorten completed: ${successCount} success, ${failCount} failed`,
    );

    return {
      success: true,
      data: {
        batchCustomLink: results,
        successCount,
        failCount,
      },
    };
  }

  /**
   * Get shortened URL info by code
   */
  @Get()
  @ApiOperation({ summary: 'Get shortened URL info' })
  @ApiQuery({
    name: 'code',
    description: 'Short code to lookup',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'URL info retrieved',
    schema: {
      example: {
        success: true,
        data: {
          shortCode: 'abc123',
          shortLink: 'https://vunven.vn/s/abc123',
          longLink: 'https://shopee.vn/product/123',
          clicks: 42,
          createdAt: '2026-02-04T10:00:00.000Z',
        },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'URL not found' })
  async getUrlInfo(@Query('code') code: string) {
    try {
      const url = await this.urlShortenerService.findByShortCode(code);

      return {
        success: true,
        data: {
          shortCode: url.shortCode,
          shortLink: `${this.shortUrlBase}/${url.shortCode}`,
          longLink: url.originalUrl,
          clicks: url.clickCount || 0,
          createdAt: url.createdAt,
          lastClickedAt: url.lastClickedAt || null,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * List recent shortened URLs (for debugging/monitoring)
   */
  @Get('list')
  @ApiOperation({ summary: 'List recent shortened URLs' })
  @ApiQuery({ name: 'limit', description: 'Max results', required: false })
  @ApiResponse({ status: 200, description: 'URLs listed' })
  async listUrls(@Query('limit') limit?: string) {
    const parsedLimit = Math.min(parseInt(limit || '20', 10), 100);

    try {
      // Get URLs created by system user (1)
      const result = await this.urlShortenerService.getUserUrls(
        1,
        1,
        parsedLimit,
      );

      return {
        success: true,
        data: result.urls.map((url) => ({
          shortCode: url.shortCode,
          shortLink: `${this.shortUrlBase}/${url.shortCode}`,
          longLink: url.originalUrl,
          clicks: url.clickCount || 0,
          createdAt: url.createdAt,
        })),
        total: result.total,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Helper: Split array into chunks
   */
  private chunkArray<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }
}
