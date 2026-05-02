import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  Res,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { Request, Response } from 'express';
import { TrackingService } from './tracking.service';
import { TrackClickDto, TrackingResponseDto } from './dto';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { CurrentUser } from '@modules/auth/decorators/current-user.decorator';
import { User } from '@modules/users/entities/user.entity';
import {
  ApiResponseDto,
  PaginatedResponseDto,
  PaginationDto,
} from '@common/dto';
import { Public } from '@modules/auth/decorators/public.decorator';

/**
 * Tracking Controller
 * Handles click tracking endpoints
 */
@ApiTags('tracking')
@Controller('tracking')
export class TrackingController {
  constructor(private readonly trackingService: TrackingService) {}

  /**
   * Track a click on an offer
   */
  @Post('click')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Track a click on an offer' })
  @ApiResponse({ status: 201, description: 'Click tracked' })
  @ApiResponse({ status: 404, description: 'Offer not found' })
  async trackClick(
    @CurrentUser() user: User,
    @Body() trackClickDto: TrackClickDto,
    @Req() req: Request,
  ): Promise<ApiResponseDto<TrackingResponseDto>> {
    // Auto-detect IP and user agent if not provided
    const dto: TrackClickDto = {
      ...trackClickDto,
      ipAddress: trackClickDto.ipAddress || this.getClientIp(req),
      userAgent: trackClickDto.userAgent || req.headers['user-agent'],
    };

    const result = await this.trackingService.trackClick(user.userId, dto);
    return ApiResponseDto.success(result, 'Click tracked successfully');
  }

  /**
   * Redirect user to merchant (public endpoint)
   */
  @Get('redirect/:token')
  @Public()
  @ApiOperation({ summary: 'Redirect to merchant' })
  @ApiResponse({ status: 302, description: 'Redirect to merchant' })
  @ApiResponse({ status: 404, description: 'Invalid or expired tracking' })
  async redirect(
    @Param('token') token: string,
    @Res() res: Response,
  ): Promise<void> {
    const tracking = await this.trackingService.findValidByToken(token);

    if (!tracking) {
      res.status(404).json({
        success: false,
        message: 'Invalid or expired tracking link',
      });
      return;
    }

    const redirectUrl = tracking.offer.merchant.websiteUrl;
    res.redirect(302, redirectUrl);
  }

  /**
   * Get user's click history
   */
  @Get('history')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user click history' })
  @ApiResponse({ status: 200, description: 'Click history' })
  async getHistory(
    @CurrentUser() user: User,
    @Query() pagination: PaginationDto,
  ): Promise<ApiResponseDto<PaginatedResponseDto<unknown>>> {
    const { clicks, total } = await this.trackingService.getUserClicks(
      user.userId,
      pagination.page,
      pagination.limit,
    );

    const result = PaginatedResponseDto.create(
      clicks,
      total,
      pagination.page,
      pagination.limit,
    );

    return ApiResponseDto.success(result);
  }

  /**
   * Get client IP address (Cloudflare Tunnel)
   */
  private getClientIp(req: Request): string {
    // Cloudflare sets cf-connecting-ip to the real client IP
    const cfIp = req.headers['cf-connecting-ip'];
    if (cfIp) return Array.isArray(cfIp) ? cfIp[0] : cfIp;

    const forwarded = req.headers['x-forwarded-for'];
    if (forwarded) {
      const ips = Array.isArray(forwarded) ? forwarded[0] : forwarded;
      return ips.split(',')[0].trim();
    }
    return req.ip || req.socket.remoteAddress || '';
  }
}
