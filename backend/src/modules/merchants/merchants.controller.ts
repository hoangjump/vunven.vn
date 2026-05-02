import { Controller, Get, Param, Query, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { MerchantsService } from './merchants.service';
import { Merchant } from './entities/merchant.entity';
import { QueryMerchantsDto } from './dto/query-merchants.dto';
import { ApiResponseDto, PaginatedResponseDto } from '@common/dto';
import { Public } from '@modules/auth/decorators/public.decorator';
import { CashbackService } from '@modules/cashback/cashback.service';

/**
 * Merchants Controller
 * Handles merchant-related endpoints
 */
@ApiTags('merchants')
@Controller('merchants')
export class MerchantsController {
  constructor(
    private readonly merchantsService: MerchantsService,
    private readonly cashbackService: CashbackService,
  ) {}

  /**
   * Get all merchants
   */
  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all merchants with pagination' })
  @ApiResponse({ status: 200, description: 'List of merchants' })
  async findAll(
    @Query() query: QueryMerchantsDto,
  ): Promise<ApiResponseDto<PaginatedResponseDto<Merchant>>> {
    const result = await this.merchantsService.findAll({
      page: query.page,
      limit: query.limit,
      categoryId: query.categoryId,
      search: query.search,
    });
    return ApiResponseDto.success(result);
  }

  /**
   * Get featured merchants
   */
  @Get('featured')
  @Public()
  @ApiOperation({ summary: 'Get featured merchants' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'List of featured merchants' })
  async findFeatured(
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
  ): Promise<ApiResponseDto<Merchant[]>> {
    const merchants = await this.merchantsService.findFeatured(limit || 10);
    return ApiResponseDto.success(merchants);
  }

  /**
   * Get popular merchants
   */
  @Get('popular')
  @Public()
  @ApiOperation({ summary: 'Get popular merchants' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'List of popular merchants' })
  async findPopular(
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
  ): Promise<ApiResponseDto<Merchant[]>> {
    const merchants = await this.merchantsService.findPopular(limit || 10);
    return ApiResponseDto.success(merchants);
  }

  /**
   * Search merchants
   */
  @Get('search')
  @Public()
  @ApiOperation({ summary: 'Search merchants' })
  @ApiQuery({ name: 'q', required: true, description: 'Search query' })
  @ApiResponse({ status: 200, description: 'Search results' })
  async search(
    @Query('q') query: string,
    @Query('page', new ParseIntPipe({ optional: true })) page?: number,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
  ): Promise<ApiResponseDto<PaginatedResponseDto<Merchant>>> {
    const result = await this.merchantsService.search(
      query,
      page || 1,
      limit || 10,
    );
    return ApiResponseDto.success(result);
  }

  /**
   * Get merchant by ID
   */
  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get merchant by ID' })
  @ApiResponse({ status: 200, description: 'Merchant details' })
  @ApiResponse({ status: 404, description: 'Merchant not found' })
  async findOne(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ApiResponseDto<Merchant>> {
    const merchant = await this.merchantsService.findById(id);
    return ApiResponseDto.success(merchant);
  }

  /**
   * Get offers for a specific merchant
   */
  @Get(':id/offers')
  @Public()
  @ApiOperation({ summary: 'Get offers for a specific merchant' })
  @ApiResponse({ status: 200, description: 'List of offers for the merchant' })
  async getMerchantOffers(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ApiResponseDto<any[]>> {
    const offers = await this.cashbackService.getOffersByMerchant(id);
    return ApiResponseDto.success(offers);
  }
}
