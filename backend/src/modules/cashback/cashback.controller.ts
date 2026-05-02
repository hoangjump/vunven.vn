import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { CashbackService } from './cashback.service';
import { CashbackOffer, CashbackTransaction } from './entities';
import { WebhookOrderDto, QueryTransactionsDto } from './dto';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { CurrentUser } from '@modules/auth/decorators/current-user.decorator';
import { Public } from '@modules/auth/decorators/public.decorator';
import { User } from '@modules/users/entities/user.entity';
import {
  ApiResponseDto,
  PaginatedResponseDto,
  PaginationDto,
} from '@common/dto';

/**
 * Cashback Controller
 * Handles cashback offers and transactions
 */
@ApiTags('cashback')
@Controller('cashback')
export class CashbackController {
  constructor(private readonly cashbackService: CashbackService) {}

  /**
   * Get active offers
   */
  @Get('offers')
  @Public()
  @ApiOperation({ summary: 'Get active cashback offers' })
  @ApiResponse({ status: 200, description: 'List of active offers' })
  async getOffers(
    @Query() pagination: PaginationDto,
    @Query('merchantId') merchantIdStr?: string,
  ): Promise<ApiResponseDto<PaginatedResponseDto<CashbackOffer>>> {
    const merchantId = merchantIdStr ? parseInt(merchantIdStr, 10) : undefined;
    const result = await this.cashbackService.getActiveOffers(
      pagination.page,
      pagination.limit,
      merchantId,
    );
    return ApiResponseDto.success(result);
  }

  /**
   * Get offer by ID
   */
  @Get('offers/:id')
  @Public()
  @ApiOperation({ summary: 'Get offer details' })
  @ApiResponse({ status: 200, description: 'Offer details' })
  async getOffer(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ApiResponseDto<CashbackOffer | null>> {
    const offer = await this.cashbackService.findOfferById(id);
    return ApiResponseDto.success(offer);
  }

  /**
   * Merchant webhook for order confirmation
   */
  @Post('webhook')
  @Public()
  @ApiOperation({ summary: 'Merchant webhook for order confirmation' })
  @ApiResponse({ status: 201, description: 'Transaction created' })
  @ApiResponse({ status: 400, description: 'Invalid tracking token' })
  async webhook(
    @Body() webhookData: WebhookOrderDto,
  ): Promise<ApiResponseDto<CashbackTransaction>> {
    const transaction = await this.cashbackService.processWebhook(webhookData);
    return ApiResponseDto.success(transaction, 'Transaction recorded');
  }

  /**
   * Get user transactions
   */
  @Get('transactions')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user cashback transactions' })
  @ApiResponse({ status: 200, description: 'List of transactions' })
  async getTransactions(
    @CurrentUser() user: User,
    @Query() query: QueryTransactionsDto,
  ): Promise<ApiResponseDto<PaginatedResponseDto<CashbackTransaction>>> {
    const result = await this.cashbackService.getUserTransactions(
      user.userId,
      query,
    );
    return ApiResponseDto.success(result);
  }

  /**
   * Get user cashback summary
   */
  @Get('summary')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user cashback summary' })
  @ApiResponse({ status: 200, description: 'Cashback summary' })
  async getSummary(@CurrentUser() user: User): Promise<
    ApiResponseDto<{
      pending: number;
      confirmed: number;
      approved: number;
      total: number;
      balance: number;
    }>
  > {
    const summary = await this.cashbackService.getUserCashbackSummary(
      user.userId,
    );
    return ApiResponseDto.success(summary);
  }
}
