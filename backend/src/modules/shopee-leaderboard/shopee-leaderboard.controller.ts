import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
  Logger,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ApiTokenGuard } from '@modules/auth/guards/api-token.guard';
import { ShopeeLeaderboardService } from './shopee-leaderboard.service';
import { SubmitLeaderboardDto } from './dto/submit-leaderboard.dto';
import { QueryLeaderboardDto } from './dto/query-leaderboard.dto';
import { ApiResponseDto } from '@common/dto/api-response.dto';

@ApiTags('shopee-leaderboard')
@ApiBearerAuth()
@Controller('shopee-leaderboard')
@UseGuards(ApiTokenGuard)
export class ShopeeLeaderboardController {
  private readonly logger = new Logger(ShopeeLeaderboardController.name);

  constructor(private readonly service: ShopeeLeaderboardService) {}

  @Post('submit')
  @ApiOperation({ summary: 'Submit leaderboard data from extension' })
  async submit(@Body() dto: SubmitLeaderboardDto, @Req() req: any) {
    const userId = req.user.userId;
    this.logger.log(
      `Leaderboard submit: ${dto.leaderboardType}/${dto.timeWindow}, ${dto.offers.length} offers, by user ${userId}`,
    );
    const result = await this.service.saveSnapshot(dto, userId);
    return ApiResponseDto.success(
      result,
      `Saved ${result.totalProducts} products`,
    );
  }

  @Get('latest')
  @ApiOperation({ summary: 'Get latest snapshot with products' })
  async getLatest(@Query() query: QueryLeaderboardDto) {
    const result = await this.service.getLatestSnapshot(
      query.type,
      query.timeWindow,
    );
    return ApiResponseDto.success(result);
  }

  @Get('history')
  @ApiOperation({ summary: 'Get snapshot history' })
  async getHistory(@Query('limit') limit?: number) {
    const result = await this.service.getHistory(limit || 20);
    return ApiResponseDto.success(result);
  }

  @Get('top-products')
  @ApiOperation({ summary: 'Top products across snapshots' })
  async getTopProducts(
    @Query('by') by?: string,
    @Query('limit') limit?: number,
  ) {
    const result = await this.service.getTopProducts(by, limit);
    return ApiResponseDto.success(result);
  }

  @Get('top-shops')
  @ApiOperation({ summary: 'Top shops across snapshots' })
  async getTopShops(@Query('limit') limit?: number) {
    const result = await this.service.getTopShops(limit);
    return ApiResponseDto.success(result);
  }

  @Get('new-arrivals')
  @ApiOperation({ summary: 'Products new to leaderboard' })
  async getNewArrivals(@Query('hours') hours?: number) {
    const result = await this.service.getNewArrivals(hours || 24);
    return ApiResponseDto.success(result);
  }

  @Get('product/:itemId/history')
  @ApiOperation({ summary: 'Product tracking history' })
  async getProductHistory(@Param('itemId') itemId: string) {
    const result = await this.service.getProductHistory(itemId);
    return ApiResponseDto.success(result);
  }

  @Get('products')
  @ApiOperation({ summary: 'Query products with filters' })
  async queryProducts(@Query() query: Record<string, unknown>) {
    const result = await this.service.queryProducts({
      snapshotId: query.snapshotId as string,
      shopId: query.shopId as string,
      minPrice: query.minPrice ? Number(query.minPrice) : undefined,
      maxPrice: query.maxPrice ? Number(query.maxPrice) : undefined,
      minSold: query.minSold ? Number(query.minSold) : undefined,
      minCommission: query.minCommission
        ? Number(query.minCommission)
        : undefined,
      location: query.location as string,
      isOfficial:
        query.isOfficial === 'true'
          ? true
          : query.isOfficial === 'false'
            ? false
            : undefined,
      sortBy: query.sortBy as string,
      sortOrder: (query.sortOrder as 'ASC' | 'DESC') || 'ASC',
      limit: query.limit ? Number(query.limit) : 50,
      page: query.page ? Number(query.page) : 1,
    });
    return ApiResponseDto.success(result);
  }
}
