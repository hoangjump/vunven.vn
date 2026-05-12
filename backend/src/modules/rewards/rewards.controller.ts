import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
} from '@nestjs/common';
import { RewardsService } from './rewards.service';
import {
  CreateRewardDto,
  UpdateRewardDto,
  RedeemRewardDto,
  RewardQueryDto,
  RedemptionQueryDto,
} from './dto/rewards.dto';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';

/**
 * Rewards Controller
 * API endpoints for reward/voucher redemption system
 */
@Controller('rewards')
@UseGuards(JwtAuthGuard)
export class RewardsController {
  constructor(private readonly rewardsService: RewardsService) {}

  /**
   * GET /rewards
   * Get available rewards for users
   */
  @Get()
  async getAvailableRewards(@Query() query: RewardQueryDto) {
    return this.rewardsService.getAvailableRewards(query);
  }

  /**
   * GET /rewards/all
   * Get all rewards including inactive (admin only)
   */
  @Get('all')
  @UseGuards(RolesGuard)
  @Roles('super_admin')
  async getAllRewards(@Query() query: RewardQueryDto) {
    return this.rewardsService.getAllRewards(query);
  }

  /**
   * GET /rewards/redemptions/me
   * Get current user's redemption history
   */
  @Get('redemptions/me')
  async getMyRedemptions(@Request() req, @Query() query: RedemptionQueryDto) {
    return this.rewardsService.getUserRedemptions(req.user.id, query);
  }

  /**
   * GET /rewards/stats
   * Get reward system stats (admin only)
   */
  @Get('stats')
  @UseGuards(RolesGuard)
  @Roles('super_admin')
  async getStats() {
    return this.rewardsService.getStats();
  }

  /**
   * GET /rewards/:id
   * Get reward details
   */
  @Get(':id')
  async getRewardById(@Param('id', ParseIntPipe) id: number) {
    return this.rewardsService.getRewardById(id);
  }

  /**
   * POST /rewards
   * Create new reward (admin only)
   */
  @Post()
  @UseGuards(RolesGuard)
  @Roles('super_admin')
  async createReward(@Body() dto: CreateRewardDto) {
    return this.rewardsService.createReward(dto);
  }

  /**
   * PUT /rewards/:id
   * Update reward (admin only)
   */
  @Put(':id')
  @UseGuards(RolesGuard)
  @Roles('super_admin')
  async updateReward(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRewardDto,
  ) {
    return this.rewardsService.updateReward(id, dto);
  }

  /**
   * POST /rewards/redeem
   * Redeem a reward using coins
   */
  @Post('redeem')
  @HttpCode(HttpStatus.OK)
  async redeemReward(@Request() req, @Body() dto: RedeemRewardDto) {
    return this.rewardsService.redeemReward(req.user.id, dto);
  }

}
