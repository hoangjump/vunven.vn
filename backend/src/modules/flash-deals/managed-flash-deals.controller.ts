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
import { ManagedFlashDealsService } from './managed-flash-deals.service';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';
import { CurrentUser } from '@modules/auth/decorators/current-user.decorator';
import { User } from '@modules/users/entities/user.entity';
import {
  ApiResponseDto,
  PaginatedResponseDto,
  PaginationDto,
} from '@common/dto';
import { ManagedFlashDeal } from './entities/managed-flash-deal.entity';
import {
  CreateManagedFlashDealDto,
  UpdateManagedFlashDealDto,
} from './dto/managed-flash-deal.dto';

/**
 * Managed Flash Deals Controller
 * Admin endpoints for managing custom flash deals
 * Public endpoints for users to view active deals
 */
@ApiTags('Managed Flash Deals')
@Controller('managed-deals')
export class ManagedFlashDealsController {
  constructor(private readonly managedDealsService: ManagedFlashDealsService) {}

  // ===== PUBLIC ENDPOINTS =====

  /**
   * Get active deals (public)
   * GET /api/v1/managed-deals/active
   */
  @Get('active')
  @ApiOperation({ summary: 'Lấy danh sách deal đang diễn ra' })
  @ApiQuery({ name: 'dealType', required: false })
  @ApiResponse({ status: 200, description: 'Active deals' })
  async getActiveDeals(
    @Query() pagination: PaginationDto,
    @Query('dealType') dealType?: string,
  ): Promise<ApiResponseDto<PaginatedResponseDto<ManagedFlashDeal>>> {
    const result = await this.managedDealsService.getActiveDeals(
      pagination.page,
      pagination.limit,
      dealType,
    );
    return ApiResponseDto.success(result);
  }

  /**
   * Get upcoming deals (public)
   * GET /api/v1/managed-deals/upcoming
   */
  @Get('upcoming')
  @ApiOperation({ summary: 'Lấy danh sách deal sắp diễn ra' })
  @ApiResponse({ status: 200, description: 'Upcoming deals' })
  async getUpcomingDeals(
    @Query() pagination: PaginationDto,
  ): Promise<ApiResponseDto<PaginatedResponseDto<ManagedFlashDeal>>> {
    const result = await this.managedDealsService.getUpcomingDeals(
      pagination.page,
      pagination.limit,
    );
    return ApiResponseDto.success(result);
  }

  /**
   * Get featured deals (public)
   * GET /api/v1/managed-deals/featured
   */
  @Get('featured')
  @ApiOperation({ summary: 'Lấy danh sách deal nổi bật' })
  @ApiResponse({ status: 200, description: 'Featured deals' })
  async getFeaturedDeals(): Promise<ApiResponseDto<ManagedFlashDeal[]>> {
    const deals = await this.managedDealsService.getFeaturedDeals();
    return ApiResponseDto.success(deals);
  }

  // ===== ADMIN ENDPOINTS =====

  /**
   * Get all deals (admin)
   * GET /api/v1/managed-deals/admin/all
   */
  @Get('admin/all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'support')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin] Tất cả deals' })
  @ApiResponse({ status: 200, description: 'All deals' })
  async getAllDeals(@Query() pagination: PaginationDto) {
    const result = await this.managedDealsService.getAll(
      pagination.page,
      pagination.limit,
    );
    return { success: true, data: result.data, meta: result.meta };
  }

  /**
   * Get deal stats (admin)
   * GET /api/v1/managed-deals/admin/stats
   */
  @Get('admin/stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'support')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin] Thống kê deals' })
  @ApiResponse({ status: 200, description: 'Deal stats' })
  async getStats(): Promise<ApiResponseDto<Record<string, number>>> {
    const stats = await this.managedDealsService.getStats();
    return ApiResponseDto.success(stats);
  }

  /**
   * Get single deal (public) — MUST be after /admin/* routes
   * GET /api/v1/managed-deals/:id
   */
  @Get(':id')
  @ApiOperation({ summary: 'Xem chi tiết deal' })
  @ApiResponse({ status: 200, description: 'Deal detail' })
  async getById(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ApiResponseDto<ManagedFlashDeal>> {
    const deal = await this.managedDealsService.getById(id);
    return ApiResponseDto.success(deal);
  }

  /**
   * Create a deal (admin)
   * POST /api/v1/managed-deals
   */
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin] Tạo flash deal mới' })
  @ApiResponse({ status: 201, description: 'Created' })
  async create(
    @CurrentUser() user: User,
    @Body() dto: CreateManagedFlashDealDto,
  ): Promise<ApiResponseDto<ManagedFlashDeal>> {
    const deal = await this.managedDealsService.create(dto, user.userId);
    return ApiResponseDto.success(deal, 'Đã tạo flash deal');
  }

  /**
   * Update a deal (admin)
   * PUT /api/v1/managed-deals/:id
   */
  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin] Cập nhật deal' })
  @ApiResponse({ status: 200, description: 'Updated' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateManagedFlashDealDto,
  ): Promise<ApiResponseDto<ManagedFlashDeal>> {
    const deal = await this.managedDealsService.update(id, dto);
    return ApiResponseDto.success(deal, 'Đã cập nhật deal');
  }

  /**
   * Toggle active (admin)
   * PUT /api/v1/managed-deals/:id/toggle
   */
  @Put(':id/toggle')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin] Bật/tắt deal' })
  @ApiResponse({ status: 200, description: 'Toggled' })
  async toggleActive(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ApiResponseDto<ManagedFlashDeal>> {
    const deal = await this.managedDealsService.toggleActive(id);
    return ApiResponseDto.success(
      deal,
      deal.isActive ? 'Đã bật deal' : 'Đã tắt deal',
    );
  }

  /**
   * Delete a deal (admin)
   * DELETE /api/v1/managed-deals/:id
   */
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin] Xóa deal' })
  @ApiResponse({ status: 200, description: 'Deleted' })
  async delete(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ApiResponseDto<null>> {
    await this.managedDealsService.delete(id);
    return ApiResponseDto.success(null, 'Đã xóa deal');
  }
}
