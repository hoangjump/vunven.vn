import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { ProductPriceHistoryService } from './product-price-history.service';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { ApiResponseDto, PaginatedResponseDto } from '@common/dto';
import { ProductPriceHistory } from './entities/product-price-history.entity';
import { TrendingProductsDto } from './dto/price-history.dto';

/**
 * Product Price History Controller
 * Public endpoints for viewing cached price data
 */
@ApiTags('Price History')
@Controller('price-history')
export class ProductPriceHistoryController {
  constructor(
    private readonly priceHistoryService: ProductPriceHistoryService,
  ) {}

  /**
   * Get trending products (most looked up in last 7 days)
   * GET /api/v1/price-history/trending
   */
  @Get('trending')
  @ApiOperation({ summary: 'Get trending products by lookup count' })
  @ApiResponse({ status: 200, description: 'Trending products' })
  async getTrending(
    @Query() dto: TrendingProductsDto,
  ): Promise<ApiResponseDto<PaginatedResponseDto<ProductPriceHistory>>> {
    const result = await this.priceHistoryService.getTrending(
      dto.page || 1,
      dto.limit || 20,
    );
    return ApiResponseDto.success(result);
  }

  /**
   * Get recently checked products
   * GET /api/v1/price-history/recent
   */
  @Get('recent')
  @ApiOperation({ summary: 'Get recently checked products' })
  @ApiResponse({ status: 200, description: 'Recent products' })
  async getRecent(
    @Query() dto: TrendingProductsDto,
  ): Promise<ApiResponseDto<PaginatedResponseDto<ProductPriceHistory>>> {
    const result = await this.priceHistoryService.getRecent(
      dto.page || 1,
      dto.limit || 20,
    );
    return ApiResponseDto.success(result);
  }

  /**
   * Get total tracked products
   * GET /api/v1/price-history/stats
   */
  @Get('stats')
  @ApiOperation({ summary: 'Get price tracking stats' })
  @ApiResponse({ status: 200, description: 'Stats' })
  async getStats(): Promise<ApiResponseDto<{ totalTracked: number }>> {
    const totalTracked = await this.priceHistoryService.getTrackedCount();
    return ApiResponseDto.success({ totalTracked });
  }
}
