import {
  Controller,
  Get,
  Post,
  Put,
  Param,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';
import { CurrentUser } from '@modules/auth/decorators/current-user.decorator';
import { ShareDealsService } from './share-deals.service';
import { ShareDealsRepository } from './share-deals.repository';
import { AdminConversionDto } from './dto/conversion.dto';

// DTO for cron settings
interface CronSettingsDto {
  enabled: boolean;
  day: number; // 1-28
  hour: number; // 0-23
  minute: number; // 0-59
}

interface JwtPayload {
  sub: number;
  email: string;
  role: string;
}

/**
 * Admin Share Deals Controller
 * Admin APIs for reviewing and managing share deal conversions
 */
@ApiTags('admin/share-deals')
@Controller('admin/share-deals')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin', 'staff')
@ApiBearerAuth()
export class ShareDealsAdminController {
  constructor(
    private readonly shareDealsService: ShareDealsService,
    private readonly repository: ShareDealsRepository,
  ) {}

  /**
   * Get flagged conversions for review
   */
  @Get('flagged')
  @ApiOperation({
    summary: 'Get flagged conversions',
    description: 'List conversions that need manual review',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Flagged conversions list' })
  async getFlaggedConversions(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<{ items: AdminConversionDto[]; total: number }> {
    const pageNum = parseInt(page || '1', 10) || 1;
    const limitNum = parseInt(limit || '50', 10) || 50;
    const offset = (pageNum - 1) * limitNum;
    const conversions = await this.repository.findFlaggedConversions(
      limitNum,
      offset,
    );

    const items: AdminConversionDto[] = conversions.map((c) => ({
      id: c.id,
      shareDealId: c.shareDealId,
      shareCode: c.shareDeal?.shareCode || '',
      orderId: c.orderId || undefined,
      orderSn: c.orderSn || undefined,
      itemName: c.itemName || undefined,
      itemPrice: c.itemPrice || undefined,
      actualAmount: c.actualAmount || undefined,
      quantity: c.quantity,
      buyerCashbackVnd: c.buyerCashbackVnd || undefined,
      sharerBonusVnd: c.sharerBonusVnd || undefined,
      sharerBonusXu: c.sharerBonusXu || undefined,
      fraudScore: c.fraudScore,
      fraudFlags: c.fraudFlags || undefined,
      status: c.status,
      statusReason: c.statusReason || undefined,
      orderTime: c.orderTime || undefined,
      createdAt: c.createdAt,
      sharer: {
        userId: c.shareDeal?.sharerUserId || 0,
        name: c.shareDeal?.sharer?.fullName || 'Unknown',
        email: c.shareDeal?.sharer?.email || '',
        refCode: c.shareDeal?.sharer?.referralCode || '',
      },
      buyer: c.buyerUserId
        ? {
            userId: c.buyerUserId,
            name: c.buyer?.fullName || 'Unknown',
            email: c.buyer?.email || '',
          }
        : undefined,
      fraudDetails: {
        sharerIp: c.shareDeal?.sharerIp || 'unknown',
        sharerCountry: c.shareDeal?.sharerCountry || 'unknown',
        sharerCity: c.shareDeal?.sharerCity || 'unknown',
        clickIp: c.clickIp || 'unknown',
        clickCountry: c.clickCountry || 'unknown',
        clickCity: c.clickCity || 'unknown',
        timeDiffSeconds:
          c.clickTime && c.shareDeal?.createdAt
            ? Math.floor(
                (c.clickTime.getTime() - c.shareDeal.createdAt.getTime()) /
                  1000,
              )
            : 0,
        isSameIp: c.shareDeal?.sharerIp === c.clickIp,
        isSameSubnet: false, // Would need to calculate
        isSameCity: c.shareDeal?.sharerCity === c.clickCity,
      },
      reviewedBy: c.reviewedBy || undefined,
      reviewedAt: c.reviewedAt || undefined,
    }));

    return { items, total: items.length };
  }

  /**
   * Approve a conversion
   */
  @Post(':id/approve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Approve a conversion',
    description: 'Manually approve a flagged or pending conversion',
  })
  @ApiParam({ name: 'id', description: 'Conversion ID' })
  @ApiResponse({ status: 200, description: 'Conversion approved' })
  async approveConversion(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
  ): Promise<{ success: boolean; message: string }> {
    await this.shareDealsService.approveConversion(id, user.sub);
    return { success: true, message: 'Conversion approved successfully' };
  }

  /**
   * Reject a conversion
   */
  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reject a conversion',
    description: 'Reject a conversion with a reason',
  })
  @ApiParam({ name: 'id', description: 'Conversion ID' })
  @ApiResponse({ status: 200, description: 'Conversion rejected' })
  async rejectConversion(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
    @Body() body: { reason: string },
  ): Promise<{ success: boolean; message: string }> {
    await this.shareDealsService.rejectConversion(id, user.sub, body.reason);
    return { success: true, message: 'Conversion rejected successfully' };
  }

  /**
   * Get all conversions (with filters)
   */
  @Get('conversions')
  @ApiOperation({
    summary: 'Get all conversions',
    description: 'List all share deal conversions with optional filters',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['pending', 'approved', 'rejected', 'flagged'],
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Conversions list' })
  async getAllConversions(
    @Query('status') status?: 'pending' | 'approved' | 'rejected' | 'flagged',
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<{ items: any[]; total: number }> {
    const pageNum = parseInt(page || '1', 10) || 1;
    const limitNum = parseInt(limit || '50', 10) || 50;
    // Implementation would query conversions with filters
    // For now, return empty
    return { items: [], total: 0 };
  }

  /**
   * Get share deal stats (admin view)
   */
  @Get('stats')
  @ApiOperation({
    summary: 'Get overall share deal stats',
    description: 'View platform-wide share deal statistics',
  })
  @ApiResponse({ status: 200, description: 'Admin stats' })
  async getAdminStats(): Promise<{
    totalShareDeals: number;
    totalConversions: number;
    pendingReviews: number;
    totalBonusPaidVnd: number;
    totalBonusPaidXu: number;
  }> {
    // Implementation would aggregate stats
    return {
      totalShareDeals: 0,
      totalConversions: 0,
      pendingReviews: 0,
      totalBonusPaidVnd: 0,
      totalBonusPaidXu: 0,
    };
  }

  /**
   * Recalculate leaderboard
   */
  @Post('recalculate-leaderboard')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Recalculate leaderboard',
    description: 'Manually trigger leaderboard recalculation',
  })
  @ApiQuery({
    name: 'month',
    required: false,
    description: 'Month in YYYY-MM format',
  })
  @ApiResponse({ status: 200, description: 'Leaderboard recalculated' })
  async recalculateLeaderboard(
    @Query('month') month?: string,
  ): Promise<{ success: boolean; message: string }> {
    await this.shareDealsService.recalculateLeaderboard(month);
    return { success: true, message: 'Leaderboard recalculated successfully' };
  }

  /**
   * Distribute monthly leaderboard rewards
   */
  @Post('distribute-rewards')
  @HttpCode(HttpStatus.OK)
  @Roles('super_admin') // Only admin can distribute rewards
  @ApiOperation({
    summary: 'Distribute monthly leaderboard rewards',
    description:
      'Manually trigger reward distribution for a specific month. Normally runs automatically on the 4th of each month.',
  })
  @ApiQuery({
    name: 'month',
    required: true,
    description: 'Month in YYYY-MM format (e.g., 2026-01)',
  })
  @ApiResponse({ status: 200, description: 'Rewards distributed' })
  async distributeRewards(@Query('month') month: string): Promise<{
    success: boolean;
    periodMonth: string;
    totalDistributed: number;
    totalXu: number;
    details: { userId: number; rank: number; xu: number }[];
  }> {
    if (!month || !/^\d{4}-\d{2}$/.test(month)) {
      return {
        success: false,
        periodMonth: month,
        totalDistributed: 0,
        totalXu: 0,
        details: [],
      };
    }

    const result =
      await this.shareDealsService.distributeLeaderboardRewards(month);
    return {
      success: true,
      ...result,
    };
  }

  // ============================================
  // Cron Settings Management
  // ============================================

  /**
   * Get current cron settings for leaderboard rewards
   */
  @Get('cron-settings')
  @Roles('super_admin')
  @ApiOperation({
    summary: 'Get leaderboard rewards cron settings',
    description:
      'View current schedule and status of the monthly rewards cron job',
  })
  @ApiResponse({ status: 200, description: 'Cron settings' })
  async getCronSettings(): Promise<{
    enabled: boolean;
    day: number;
    hour: number;
    minute: number;
    cronExpression: string;
    lastRun: string | null;
    nextRun: string | null;
  }> {
    return this.shareDealsService.getCronSettings();
  }

  /**
   * Update cron settings for leaderboard rewards
   */
  @Put('cron-settings')
  @Roles('super_admin')
  @ApiOperation({
    summary: 'Update leaderboard rewards cron settings',
    description:
      'Enable/disable and set schedule for monthly rewards distribution',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        enabled: {
          type: 'boolean',
          description: 'Enable or disable the cron job',
        },
        day: {
          type: 'number',
          minimum: 1,
          maximum: 28,
          description: 'Day of month (1-28)',
        },
        hour: {
          type: 'number',
          minimum: 0,
          maximum: 23,
          description: 'Hour (0-23)',
        },
        minute: {
          type: 'number',
          minimum: 0,
          maximum: 59,
          description: 'Minute (0-59)',
        },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Settings updated' })
  async updateCronSettings(
    @Body() settings: Partial<CronSettingsDto>,
  ): Promise<{
    success: boolean;
    message: string;
    settings: {
      enabled: boolean;
      day: number;
      hour: number;
      minute: number;
      cronExpression: string;
    };
  }> {
    const updated = await this.shareDealsService.updateCronSettings(settings);
    return {
      success: true,
      message: 'Cron settings updated successfully',
      settings: updated,
    };
  }

  /**
   * Manually trigger the cron job (for testing)
   */
  @Post('trigger-cron')
  @HttpCode(HttpStatus.OK)
  @Roles('super_admin')
  @ApiOperation({
    summary: 'Manually trigger leaderboard rewards cron',
    description:
      'Run the monthly rewards distribution immediately (for last month)',
  })
  @ApiResponse({ status: 200, description: 'Cron triggered' })
  async triggerCron(): Promise<{
    success: boolean;
    message: string;
    result?: {
      periodMonth: string;
      totalDistributed: number;
      totalXu: number;
    };
  }> {
    try {
      await this.shareDealsService.distributeMonthlyRewards();
      return {
        success: true,
        message: 'Monthly rewards cron executed successfully',
      };
    } catch (error) {
      return {
        success: false,
        message: `Cron execution failed: ${error.message}`,
      };
    }
  }

  // ============================================
  // Feature Settings (On/Off Toggle)
  // ============================================

  /**
   * Get current feature settings
   */
  @Get('feature-settings')
  @Roles('super_admin')
  @ApiOperation({
    summary: 'Get Share Deal feature settings',
    description: 'View current status of Share Deal feature (enabled/disabled)',
  })
  @ApiResponse({ status: 200, description: 'Feature settings' })
  async getFeatureSettings(): Promise<{
    enabled: boolean;
    bonusRate: number;
    ttlDays: number;
  }> {
    return this.shareDealsService.getFeatureSettings();
  }

  /**
   * Update feature settings
   */
  @Put('feature-settings')
  @Roles('super_admin')
  @ApiOperation({
    summary: 'Update Share Deal feature settings',
    description:
      'Enable/disable Share Deal conversion processing during order sync',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        enabled: {
          type: 'boolean',
          description: 'Enable or disable Share Deal feature globally',
        },
        bonusRate: {
          type: 'number',
          description: 'Bonus rate percentage (default: 10)',
        },
        ttlDays: {
          type: 'number',
          description: 'Share deal TTL in days (default: 14)',
        },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Settings updated' })
  async updateFeatureSettings(
    @Body()
    settings: Partial<{ enabled: boolean; bonusRate: number; ttlDays: number }>,
  ): Promise<{
    success: boolean;
    message: string;
    settings: { enabled: boolean; bonusRate: number; ttlDays: number };
  }> {
    await this.shareDealsService.updateFeatureSettings(settings);
    const updated = await this.shareDealsService.getFeatureSettings();
    return {
      success: true,
      message: settings.enabled
        ? 'Share Deal feature ENABLED - conversions will be processed during order sync'
        : 'Share Deal feature DISABLED - order sync will skip share deal conversions',
      settings: updated,
    };
  }
}
