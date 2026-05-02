import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Body,
  Param,
  Query,
  Req,
  Res,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { Request, Response } from 'express';
import { UrlShortenerService } from './url-shortener.service';
import {
  CreateShortenedUrlDto,
  UrlAnalyticsDto,
  DetailedAnalyticsDto,
  TopUrlDto,
} from './dto';
import { ShortenedUrl } from './entities';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { ApiResponseDto } from '@common/dto';

/**
 * Base URL for short links - use env or default
 * Format: http://localhost:3000/s (short and clean)
 */
const SHORT_URL_BASE = process.env.SHORT_URL_BASE || 'http://localhost:3000/s';

/**
 * Transform ShortenedUrl entity to include shortUrl field
 */
function toShortUrlResponse(url: ShortenedUrl) {
  return {
    ...url,
    shortUrl: `${SHORT_URL_BASE}/${url.shortCode}`,
  };
}

/**
 * URL Shortener Controller
 * Handles HTTP requests for URL shortening and analytics
 */
@ApiTags('url-shortener')
@Controller('url-shortener')
export class UrlShortenerController {
  constructor(
    private readonly urlShortenerService: UrlShortenerService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Extract userId from JWT token in cookie or Authorization header
   */
  private extractUserId(req: Request): number | null {
    try {
      // Cookie name = tv_at (set by frontend on .vunven.vn domain)
      const tokenFromCookie = (req as any).cookies?.['tv_at'];
      const authHeader = req.headers['authorization'];
      const tokenFromHeader = authHeader?.startsWith('Bearer ')
        ? authHeader.substring(7)
        : null;
      const token = tokenFromCookie || tokenFromHeader;
      if (!token) return null;
      const decoded = this.jwtService.decode(token) as any;
      return decoded?.sub || decoded?.userId || null;
    } catch {
      return null;
    }
  }

  /**
   * Create a new shortened URL
   */
  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a shortened URL' })
  @ApiResponse({ status: 201, description: 'URL shortened successfully' })
  @ApiResponse({ status: 400, description: 'Invalid URL' })
  @ApiResponse({ status: 409, description: 'Custom code already exists' })
  async create(
    @Req() req: Request,
    @Body() dto: CreateShortenedUrlDto,
  ): Promise<ApiResponseDto<any>> {
    const userId = (req as any).user.userId;
    const result = await this.urlShortenerService.create(userId, dto);
    return ApiResponseDto.success(
      toShortUrlResponse(result),
      'URL shortened successfully',
    );
  }

  /**
   * Redirect to original URL (public endpoint)
   */
  @Get('r/:shortCode')
  @ApiOperation({ summary: 'Redirect to original URL' })
  @ApiResponse({ status: 302, description: 'Redirecting to original URL' })
  @ApiResponse({ status: 404, description: 'URL not found' })
  async redirect(
    @Param('shortCode') shortCode: string,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    // Get real IP from Cloudflare or X-Forwarded-For
    const cfConnectingIp = req.headers['cf-connecting-ip'] as string;
    const xForwardedFor = req.headers['x-forwarded-for']?.toString();
    const ipAddress =
      cfConnectingIp || xForwardedFor?.split(',')[0]?.trim() || req.ip || null;

    const userAgent = req.headers['user-agent'] || null;
    const referrer = req.headers['referer'] || req.headers['referrer'] || null;

    // Geo info from Cloudflare headers
    const countryCode = (req.headers['cf-ipcountry'] as string) || null;
    const city = (req.headers['cf-ipcity'] as string) || null;

    // Device fingerprint from custom header
    const deviceFingerprint =
      (req.headers['x-device-fingerprint'] as string) || null;
    const fingerprintConfidence = parseInt(
      (req.headers['x-fp-confidence'] as string) || '0',
      10,
    );

    // Extract userId from JWT if logged in
    const clickerUserId = this.extractUserId(req);

    const originalUrl = await this.urlShortenerService.handleClick(
      shortCode,
      ipAddress,
      userAgent,
      referrer as string | null,
      countryCode,
      city,
      deviceFingerprint,
      fingerprintConfidence,
      clickerUserId,
    );

    res.redirect(302, originalUrl);
  }

  /**
   * Get all URLs for current user
   */
  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all shortened URLs for current user' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'URLs retrieved successfully' })
  async getUserUrls(
    @Req() req: Request,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ): Promise<
    ApiResponseDto<{
      urls: ShortenedUrl[];
      total: number;
      page: number;
      totalPages: number;
    }>
  > {
    const userId = (req as any).user.userId;
    const result = await this.urlShortenerService.getUserUrls(
      userId,
      page,
      limit,
    );
    return ApiResponseDto.success(result);
  }

  /**
   * Get top URLs by clicks for current user
   */
  @Get('top')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get top 10 URLs by clicks' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Top URLs retrieved successfully' })
  async getTopUrls(
    @Req() req: Request,
    @Query('limit') limit: number = 10,
  ): Promise<ApiResponseDto<TopUrlDto[]>> {
    const userId = (req as any).user.userId;
    const result = await this.urlShortenerService.getTopUrls(userId, limit);
    return ApiResponseDto.success(result);
  }

  /**
   * Get analytics for a specific URL
   */
  @Get(':shortCode/analytics')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get basic analytics for a URL' })
  @ApiResponse({ status: 200, description: 'Analytics retrieved successfully' })
  @ApiResponse({ status: 404, description: 'URL not found' })
  async getAnalytics(
    @Req() req: Request,
    @Param('shortCode') shortCode: string,
  ): Promise<ApiResponseDto<UrlAnalyticsDto>> {
    const userId = (req as any).user.userId;
    const result = await this.urlShortenerService.getAnalytics(
      userId,
      shortCode,
    );
    return ApiResponseDto.success(result);
  }

  /**
   * Get detailed analytics for a specific URL
   */
  @Get(':shortCode/analytics/detailed')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get detailed analytics for a URL' })
  @ApiQuery({
    name: 'days',
    required: false,
    type: Number,
    description: 'Number of days (default: 30)',
  })
  @ApiResponse({
    status: 200,
    description: 'Detailed analytics retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'URL not found' })
  async getDetailedAnalytics(
    @Req() req: Request,
    @Param('shortCode') shortCode: string,
    @Query('days') days: number = 30,
  ): Promise<ApiResponseDto<DetailedAnalyticsDto>> {
    const userId = (req as any).user.userId;
    const result = await this.urlShortenerService.getDetailedAnalytics(
      userId,
      shortCode,
      days,
    );
    return ApiResponseDto.success(result);
  }

  /**
   * Update a shortened URL
   */
  @Put(':shortCode')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a shortened URL' })
  @ApiResponse({ status: 200, description: 'URL updated successfully' })
  @ApiResponse({ status: 404, description: 'URL not found' })
  async update(
    @Req() req: Request,
    @Param('shortCode') shortCode: string,
    @Body() data: { title?: string; isActive?: boolean },
  ): Promise<ApiResponseDto<ShortenedUrl>> {
    const userId = (req as any).user.userId;
    const result = await this.urlShortenerService.update(
      userId,
      shortCode,
      data,
    );
    return ApiResponseDto.success(result, 'URL updated successfully');
  }

  /**
   * Delete a shortened URL
   */
  @Delete(':shortCode')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a shortened URL' })
  @ApiResponse({ status: 200, description: 'URL deleted successfully' })
  @ApiResponse({ status: 404, description: 'URL not found' })
  async delete(
    @Req() req: Request,
    @Param('shortCode') shortCode: string,
  ): Promise<ApiResponseDto<null>> {
    const userId = (req as any).user.userId;
    await this.urlShortenerService.delete(userId, shortCode);
    return ApiResponseDto.success(null, 'URL deleted successfully');
  }
}
