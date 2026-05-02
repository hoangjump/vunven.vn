import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Query,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
} from '@nestjs/common';
import { CoinsService } from './coins.service';
import {
  WithdrawCoinsDto,
  AddCoinsDto,
  DeductCoinsDto,
  ConvertCashbackDto,
  UpdateCoinConfigDto,
  CoinTransactionQueryDto,
} from './dto/coins.dto';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';
import { Idempotent } from '@common/interceptors';

/**
 * Coins Controller
 * API endpoints for coin (hạt gạo) system
 */
@Controller('coins')
@UseGuards(JwtAuthGuard)
export class CoinsController {
  constructor(private readonly coinsService: CoinsService) {}

  /**
   * GET /coins/config
   * Get current coin system configuration (admin only)
   * L3: Internal rates should not be exposed to regular users
   */
  @Get('config')
  @UseGuards(RolesGuard)
  @Roles('super_admin')
  async getConfig() {
    return this.coinsService.getConfig();
  }

  /**
   * PUT /coins/config
   * Update coin configuration (admin only)
   */
  @Put('config')
  @UseGuards(RolesGuard)
  @Roles('super_admin')
  async updateConfig(@Body() dto: UpdateCoinConfigDto) {
    return this.coinsService.updateConfig(dto);
  }

  /**
   * GET /coins/balance
   * Get current user's coin balance
   */
  @Get('balance')
  async getBalance(@Request() req) {
    return this.coinsService.getBalanceWithInfo(req.user.userId);
  }

  /**
   * GET /coins/calculate
   * Calculate how many coins from VND amount (preview)
   */
  @Get('calculate')
  async calculateCoins(@Query('vnd') vndAmount: number) {
    return this.coinsService.calculateCoinsFromVnd(Number(vndAmount));
  }

  /**
   * GET /coins/transactions
   * Get user's coin transaction history
   */
  @Get('transactions')
  async getTransactions(
    @Request() req,
    @Query() query: CoinTransactionQueryDto,
  ) {
    return this.coinsService.getTransactions(req.user.userId, query);
  }

  /**
   * POST /coins/convert
   * Convert confirmed cashback to coins (internal use)
   */
  @Post('convert')
  @Idempotent(3600) // 1h — prevent duplicate conversions
  @HttpCode(HttpStatus.OK)
  @UseGuards(RolesGuard)
  @Roles('super_admin', 'system')
  async convertCashback(
    @Query('userId', ParseIntPipe) userId: number,
    @Body() dto: ConvertCashbackDto,
  ) {
    return this.coinsService.convertCashbackToCoins(userId, dto);
  }

  /**
   * POST /coins/withdraw
   * Withdraw coins to money
   */
  @Post('withdraw')
  @Idempotent(3600)
  @HttpCode(HttpStatus.OK)
  async withdrawCoins(@Request() req, @Body() dto: WithdrawCoinsDto) {
    return this.coinsService.withdrawCoins(req.user.userId, dto);
  }

  /**
   * POST /coins/add
   * Add coins to user (admin only)
   */
  @Post('add')
  @Idempotent(3600)
  @HttpCode(HttpStatus.OK)
  @UseGuards(RolesGuard)
  @Roles('super_admin')
  async addCoins(
    @Query('userId', ParseIntPipe) userId: number,
    @Body() dto: AddCoinsDto,
  ) {
    return this.coinsService.addCoins(userId, dto);
  }

  /**
   * POST /coins/deduct
   * Deduct coins from user (admin only)
   */
  @Post('deduct')
  @Idempotent(3600)
  @HttpCode(HttpStatus.OK)
  @UseGuards(RolesGuard)
  @Roles('super_admin')
  async deductCoins(
    @Query('userId', ParseIntPipe) userId: number,
    @Body() dto: DeductCoinsDto,
  ) {
    return this.coinsService.deductCoins(userId, dto);
  }

  /**
   * GET /coins/stats
   * Get coin system statistics (admin only)
   */
  @Get('stats')
  @UseGuards(RolesGuard)
  @Roles('super_admin')
  async getStats() {
    return this.coinsService.getStats();
  }

  /**
   * POST /coins/migrate
   * Migrate user's old VND balance to coins (admin only)
   */
  @Post('migrate')
  @HttpCode(HttpStatus.OK)
  @UseGuards(RolesGuard)
  @Roles('super_admin')
  async migrateBalance(@Query('userId', ParseIntPipe) userId: number) {
    return this.coinsService.migrateBalance(userId);
  }

  /**
   * POST /coins/referral-bonus
   * Add referral bonus (internal use)
   */
  @Post('referral-bonus')
  @HttpCode(HttpStatus.OK)
  @UseGuards(RolesGuard)
  @Roles('super_admin', 'system')
  async addReferralBonus(
    @Query('referrerId', ParseIntPipe) referrerId: number,
    @Query('refereeId', ParseIntPipe) refereeId: number,
  ) {
    await this.coinsService.addReferralBonus(referrerId, refereeId);
    return { success: true };
  }
}
