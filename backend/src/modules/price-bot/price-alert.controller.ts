import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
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
  ApiQuery,
} from '@nestjs/swagger';
import { PriceAlertService } from './price-alert.service';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { CurrentUser } from '@modules/auth/decorators/current-user.decorator';
import { User } from '@modules/users/entities/user.entity';
import {
  ApiResponseDto,
  PaginatedResponseDto,
  PaginationDto,
} from '@common/dto';
import { PriceAlert } from './entities/price-alert.entity';
import {
  CreatePriceAlertDto,
  UpdatePriceAlertDto,
} from './dto/price-alert.dto';

/**
 * Price Alert Controller
 * User-facing endpoints for managing price alerts
 */
@ApiTags('Price Alerts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('price-alerts')
export class PriceAlertController {
  constructor(private readonly alertService: PriceAlertService) {}

  /**
   * Create a price alert
   * POST /api/v1/price-alerts
   */
  @Post()
  @ApiOperation({ summary: 'Tạo cảnh báo giá cho sản phẩm' })
  @ApiResponse({ status: 201, description: 'Alert created' })
  async create(
    @CurrentUser() user: User,
    @Body() dto: CreatePriceAlertDto,
  ): Promise<ApiResponseDto<PriceAlert>> {
    const alert = await this.alertService.create(user.userId, dto);
    return ApiResponseDto.success(alert, 'Đã tạo cảnh báo giá');
  }

  /**
   * Get my alerts
   * GET /api/v1/price-alerts
   */
  @Get()
  @ApiOperation({ summary: 'Xem danh sách cảnh báo giá của tôi' })
  @ApiQuery({ name: 'activeOnly', required: false, type: Boolean })
  @ApiResponse({ status: 200, description: 'User alerts' })
  async getMyAlerts(
    @CurrentUser() user: User,
    @Query() pagination: PaginationDto,
    @Query('activeOnly') activeOnly?: string,
  ): Promise<ApiResponseDto<PaginatedResponseDto<PriceAlert>>> {
    const result = await this.alertService.getUserAlerts(
      user.userId,
      pagination.page,
      pagination.limit,
      activeOnly === 'true',
    );
    return ApiResponseDto.success(result);
  }

  /**
   * Get active alert count
   * GET /api/v1/price-alerts/count
   */
  @Get('count')
  @ApiOperation({ summary: 'Số cảnh báo đang hoạt động' })
  @ApiResponse({ status: 200, description: 'Active count' })
  async getActiveCount(
    @CurrentUser() user: User,
  ): Promise<ApiResponseDto<{ activeCount: number; maxAlerts: number }>> {
    const activeCount = await this.alertService.getActiveCount(user.userId);
    return ApiResponseDto.success({ activeCount, maxAlerts: 20 });
  }

  /**
   * Update a price alert
   * PUT /api/v1/price-alerts/:id
   */
  @Put(':id')
  @ApiOperation({ summary: 'Cập nhật cảnh báo giá' })
  @ApiResponse({ status: 200, description: 'Updated' })
  async update(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePriceAlertDto,
  ): Promise<ApiResponseDto<PriceAlert>> {
    const alert = await this.alertService.update(user.userId, id, dto);
    return ApiResponseDto.success(alert, 'Đã cập nhật cảnh báo');
  }

  /**
   * Delete a price alert
   * DELETE /api/v1/price-alerts/:id
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Xóa cảnh báo giá' })
  @ApiResponse({ status: 200, description: 'Deleted' })
  async delete(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ApiResponseDto<null>> {
    await this.alertService.delete(user.userId, id);
    return ApiResponseDto.success(null, 'Đã xóa cảnh báo');
  }
}
