import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { WithdrawalService } from './withdrawal.service';
import { WithdrawalRequest } from './entities/withdrawal-request.entity';
import { CreateWithdrawalDto, QueryWithdrawalDto } from './dto';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { CurrentUser } from '@modules/auth/decorators/current-user.decorator';
import { User } from '@modules/users/entities/user.entity';
import { ApiResponseDto, PaginatedResponseDto } from '@common/dto';
import { WithdrawalMethod } from '@common/interfaces';
import { Idempotent } from '@common/interceptors';
import { Request } from 'express';

/**
 * Withdrawal Controller
 * Handles withdrawal requests
 */
@ApiTags('withdrawal')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('withdrawal')
export class WithdrawalController {
  constructor(private readonly withdrawalService: WithdrawalService) {}

  /**
   * Create withdrawal request
   */
  @Post('request')
  @Idempotent(86400) // 24h — prevent duplicate withdrawals
  @ApiOperation({ summary: 'Create withdrawal request (requires OTP)' })
  @ApiResponse({ status: 201, description: 'Withdrawal request created' })
  @ApiResponse({ status: 400, description: 'Invalid request or OTP' })
  async createRequest(
    @Req() req: Request,
    @CurrentUser() user: User,
    @Body() createDto: CreateWithdrawalDto,
  ): Promise<ApiResponseDto<WithdrawalRequest>> {
    const requestIdHeader = req.headers['x-request-id'];
    const idempotencyKeyHeader = req.headers['idempotency-key'];
    const withdrawal = await this.withdrawalService.createRequest(
      user.userId,
      createDto,
      {
        requestId:
          typeof requestIdHeader === 'string' ? requestIdHeader : undefined,
        idempotencyKey:
          typeof idempotencyKeyHeader === 'string'
            ? idempotencyKeyHeader
            : undefined,
      },
    );
    return ApiResponseDto.success(withdrawal, 'Withdrawal request created');
  }

  /**
   * Request OTP for withdrawal verification
   */
  @Post('request-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Request OTP code for withdrawal (sent via Telegram)',
  })
  @ApiResponse({ status: 200, description: 'OTP sent via Telegram' })
  @ApiResponse({ status: 400, description: 'Cannot send OTP' })
  async requestOtp(
    @CurrentUser() user: User,
  ): Promise<ApiResponseDto<{ sent: boolean; message: string }>> {
    const result = await this.withdrawalService.requestOtp(user.userId);
    return ApiResponseDto.success(result, result.message);
  }

  /**
   * Get withdrawal history
   */
  @Get('history')
  @ApiOperation({ summary: 'Get withdrawal history' })
  @ApiResponse({ status: 200, description: 'Withdrawal history' })
  async getHistory(
    @CurrentUser() user: User,
    @Query() query: QueryWithdrawalDto,
  ): Promise<ApiResponseDto<PaginatedResponseDto<WithdrawalRequest>>> {
    const result = await this.withdrawalService.getUserWithdrawals(
      user.userId,
      query,
    );
    return ApiResponseDto.success(result);
  }

  /**
   * Get available withdrawal methods
   */
  @Get('methods')
  @ApiOperation({ summary: 'Get available withdrawal methods' })
  @ApiResponse({ status: 200, description: 'Available methods' })
  async getMethods(): Promise<
    ApiResponseDto<{ method: WithdrawalMethod; name: string }[]>
  > {
    const methods = this.withdrawalService.getAvailableMethods();
    return ApiResponseDto.success(methods);
  }

  /**
   * Verify OTP code (without consuming it)
   */
  @Post('verify-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify OTP code for withdrawal' })
  @ApiResponse({ status: 200, description: 'OTP valid' })
  @ApiResponse({ status: 400, description: 'Invalid OTP' })
  async verifyOtp(
    @CurrentUser() user: User,
    @Body() body: { otp: string; withdrawalId?: number },
  ): Promise<ApiResponseDto<{ valid: boolean }>> {
    const result = await this.withdrawalService.verifyOtp(
      user.userId,
      body.otp,
    );
    return ApiResponseDto.success(result, 'Mã OTP hợp lệ');
  }

  /**
   * Get user's withdrawal limits based on rank
   */
  @Get('my-limits')
  @ApiOperation({ summary: 'Get current user withdrawal limits' })
  @ApiResponse({ status: 200, description: 'Withdrawal limits' })
  async getMyLimits(
    @CurrentUser() user: User,
  ): Promise<ApiResponseDto<Record<string, unknown>>> {
    const limits = await this.withdrawalService.getMyLimits(user.userId);
    return ApiResponseDto.success(limits);
  }
}
