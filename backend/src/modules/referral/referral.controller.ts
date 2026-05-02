import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { ReferralService } from './referral.service';
import { ReferralTierService } from './referral-tier.service';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';
import { CurrentUser } from '@modules/auth/decorators/current-user.decorator';
import { User } from '@modules/users/entities/user.entity';
import { ApiResponseDto } from '@common/dto';
import {
  CreateReferralTierDto,
  UpdateReferralTierDto,
} from './dto/referral-tier.dto';

/**
 * Referral Controller
 * Handles referral system endpoints
 */
@ApiTags('referral')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('referral')
export class ReferralController {
  constructor(
    private readonly referralService: ReferralService,
    private readonly tierService: ReferralTierService,
  ) {}

  /**
   * Get referral statistics
   */
  @Get('stats')
  @ApiOperation({ summary: 'Get referral statistics' })
  @ApiResponse({ status: 200, description: 'Referral stats' })
  async getStats(@CurrentUser() user: User): Promise<
    ApiResponseDto<{
      totalReferrals: number;
      totalEarnings: number;
      pendingEarnings: number;
      referralCode: string;
    }>
  > {
    const stats = await this.referralService.getUserReferralStats(user.userId);
    return ApiResponseDto.success(stats);
  }

  /**
   * Get referral earnings history
   */
  @Get('earnings')
  @ApiOperation({ summary: 'Get referral earnings' })
  @ApiResponse({ status: 200, description: 'Referral earnings' })
  async getEarnings(
    @CurrentUser() user: User,
  ): Promise<ApiResponseDto<unknown>> {
    const result = await this.referralService.getUserEarnings(user.userId);
    return ApiResponseDto.success(result);
  }

  // ══════════════════════════════════════════════════════════
  // TIER ENDPOINTS (User)
  // ══════════════════════════════════════════════════════════

  /**
   * Get all referral tiers (public listing)
   */
  @Get('tiers')
  @ApiOperation({ summary: 'Get referral tiers' })
  async getTiers(): Promise<ApiResponseDto<unknown>> {
    const tiers = await this.tierService.getActiveTiers();
    return ApiResponseDto.success(tiers);
  }

  /**
   * Get my current tier info + progress
   */
  @Get('my-tier')
  @ApiOperation({ summary: 'Get my referral tier' })
  async getMyTier(@CurrentUser() user: User): Promise<ApiResponseDto<unknown>> {
    const stats = await this.referralService.getUserReferralStats(user.userId);
    await this.tierService.evaluateUserTier(
      user.userId,
      stats.totalReferrals,
      stats.totalEarnings,
    );
    const tierInfo = await this.tierService.getUserTier(user.userId);
    return ApiResponseDto.success({
      ...tierInfo,
      totalReferrals: stats.totalReferrals,
      pendingEarnings: stats.pendingEarnings,
    });
  }

  /**
   * Get my tier history
   */
  @Get('tier-history')
  @ApiOperation({ summary: 'Get referral tier history' })
  async getTierHistory(
    @CurrentUser() user: User,
  ): Promise<ApiResponseDto<unknown>> {
    const history = await this.tierService.getUserTierHistory(user.userId);
    return ApiResponseDto.success(history);
  }

  // ══════════════════════════════════════════════════════════
  // ADMIN TIER MANAGEMENT
  // ══════════════════════════════════════════════════════════

  /**
   * GET /referral/admin/tiers — All tiers (including inactive)
   */
  @Get('admin/tiers')
  @UseGuards(RolesGuard)
  @Roles('super_admin')
  @ApiOperation({ summary: 'Admin: Get all tiers' })
  async getAdminTiers(): Promise<ApiResponseDto<unknown>> {
    const tiers = await this.tierService.getAllTiers();
    return ApiResponseDto.success(tiers);
  }

  /**
   * POST /referral/admin/tiers — Create tier
   */
  @Post('admin/tiers')
  @UseGuards(RolesGuard)
  @Roles('super_admin')
  @ApiOperation({ summary: 'Admin: Create tier' })
  async createTier(
    @Body() dto: CreateReferralTierDto,
  ): Promise<ApiResponseDto<unknown>> {
    const tier = await this.tierService.createTier(dto);
    return ApiResponseDto.success(tier, 'Đã tạo tier');
  }

  /**
   * PUT /referral/admin/tiers/:id — Update tier
   */
  @Put('admin/tiers/:id')
  @UseGuards(RolesGuard)
  @Roles('super_admin')
  @ApiOperation({ summary: 'Admin: Update tier' })
  async updateTier(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateReferralTierDto,
  ): Promise<ApiResponseDto<unknown>> {
    const tier = await this.tierService.updateTier(id, dto);
    return ApiResponseDto.success(tier, 'Đã cập nhật tier');
  }

  /**
   * DELETE /referral/admin/tiers/:id — Delete tier
   */
  @Delete('admin/tiers/:id')
  @UseGuards(RolesGuard)
  @Roles('super_admin')
  @ApiOperation({ summary: 'Admin: Delete tier' })
  async deleteTier(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ApiResponseDto<unknown>> {
    await this.tierService.deleteTier(id);
    return ApiResponseDto.success(null, 'Đã xoá tier');
  }
}
