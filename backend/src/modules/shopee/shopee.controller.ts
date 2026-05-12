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
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';
import { ShopeeService } from './shopee.service';
import { CreateShopeeConfigDto } from './dto/create-shopee-config.dto';
import { UpdateShopeeConfigDto } from './dto/update-shopee-config.dto';

@ApiTags('Shopee Reports / Order Sync')
@ApiBearerAuth()
@Controller('admin/shopee')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin')
export class ShopeeController {
  constructor(private readonly shopeeService: ShopeeService) {}

  // ===== Report/Order Sync Config CRUD =====
  @Post('config')
  @ApiOperation({ summary: 'Create Shopee report sync config for a region' })
  async createConfig(@Body() dto: CreateShopeeConfigDto) {
    return this.shopeeService.create(dto);
  }

  @Get('configs')
  @ApiOperation({ summary: 'Get all Shopee report sync configs' })
  async getAllConfigs() {
    return this.shopeeService.findAll();
  }

  @Get('config/:id')
  @ApiOperation({ summary: 'Get Shopee config by ID' })
  async getConfig(@Param('id', ParseIntPipe) id: number) {
    return this.shopeeService.findOne(id);
  }

  @Get('config/region/:region')
  @ApiOperation({ summary: 'Get Shopee config by region' })
  async getConfigByRegion(@Param('region') region: string) {
    return this.shopeeService.findByRegion(region);
  }

  @Put('config/:id')
  @ApiOperation({ summary: 'Update Shopee report sync config' })
  async updateConfig(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateShopeeConfigDto,
  ) {
    return this.shopeeService.update(id, dto);
  }

  @Delete('config/:id')
  @ApiOperation({ summary: 'Delete Shopee config' })
  async deleteConfig(@Param('id', ParseIntPipe) id: number) {
    await this.shopeeService.remove(id);
    return { success: true, message: 'Config deleted' };
  }

  // ===== API Integration =====
  @Post('config/:id/verify')
  @ApiOperation({ summary: 'Verify Shopee API credentials' })
  async verifyCredentials(@Param('id', ParseIntPipe) id: number) {
    return this.shopeeService.verifyCredentials(id);
  }

  @Post('config/:region/sync')
  @ApiOperation({ summary: 'Sync orders from Shopee' })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  async syncOrders(
    @Param('region') region: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const start = startDate
      ? new Date(startDate)
      : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();
    return this.shopeeService.syncOrders(region, start, end);
  }

  @Get('config/:region/commission-rates')
  @ApiOperation({ summary: 'Fetch commission rates from Shopee' })
  async getCommissionRates(@Param('region') region: string) {
    return this.shopeeService.fetchCommissionRates(region);
  }

  // ===== Statistics =====
  @Get('stats/:region')
  @ApiOperation({ summary: 'Get order statistics for a region' })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  async getStats(
    @Param('region') region: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const start = startDate
      ? new Date(startDate)
      : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();
    return this.shopeeService.getOrderStats(region, start, end);
  }

  // ===== Orders =====
  @Get('orders')
  @ApiOperation({ summary: 'Get orders for a user' })
  @ApiQuery({ name: 'userId', required: true })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  async getOrdersByUser(
    @Query('userId', ParseIntPipe) userId: number,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return this.shopeeService.findOrdersByUser(userId, +page, +limit);
  }

  // ===== Affiliate Orders (Cookie-based) =====

  @Get('affiliate/orders/:region')
  @ApiOperation({
    summary: 'Fetch orders from Shopee Affiliate Dashboard (live API call)',
  })
  @ApiQuery({
    name: 'subId',
    required: false,
    description: 'User ref code to filter',
  })
  @ApiQuery({
    name: 'orderSn',
    required: false,
    description: 'Specific order SN',
  })
  @ApiQuery({ name: 'pageNum', required: false })
  @ApiQuery({ name: 'pageSize', required: false })
  async fetchAffiliateOrders(
    @Param('region') region: string,
    @Query('subId') subId?: string,
    @Query('orderSn') orderSn?: string,
    @Query('pageNum') pageNum?: number,
    @Query('pageSize') pageSize?: number,
  ) {
    return this.shopeeService.fetchAffiliateOrders(region, {
      subId,
      orderSn,
      pageNum: pageNum ? +pageNum : undefined,
      pageSize: pageSize ? +pageSize : undefined,
    });
  }

  @Post('affiliate/sync/:region')
  @ApiOperation({ summary: 'Sync orders for a specific user (by ref code)' })
  async syncAffiliateOrdersByUser(
    @Param('region') region: string,
    @Body() body: { userRefCode: string; userId: number },
  ) {
    return this.shopeeService.syncOrdersByUser(
      region,
      body.userRefCode,
      body.userId,
    );
  }

  @Post('affiliate/sync-all/:region')
  @ApiOperation({
    summary: 'Full sync ALL VunVen orders (auto-detect users by sub_id2)',
    description:
      'Fetch ALL orders có sub_id1=VunVen, tự detect user từ sub_id2 (referralCode). Dùng khi cần sync lại toàn bộ. Regular sync đã dùng smart approach tự động.',
  })
  @ApiQuery({
    name: 'platformName',
    required: false,
    description: 'Platform sub_id1 filter (default: VunVen)',
  })
  @ApiQuery({
    name: 'maxPages',
    required: false,
    description: 'Max pages to fetch (default: 100, mỗi page 50 orders)',
  })
  async syncAllAffiliateOrders(
    @Param('region') region: string,
    @Query('platformName') platformName?: string,
    @Query('maxPages') maxPages?: number,
  ) {
    return this.shopeeService.syncAllOrders(
      region,
      platformName || 'VunVen',
      maxPages ? +maxPages : 100,
    );
  }

  @Get('affiliate/order-detail/:region/:orderSn')
  @ApiOperation({ summary: 'Get order detail from Shopee API' })
  async getAffiliateOrderDetail(
    @Param('region') region: string,
    @Param('orderSn') orderSn: string,
  ) {
    return this.shopeeService.getOrderDetail(region, orderSn);
  }

  @Get('affiliate/db-orders/:region')
  @ApiOperation({
    summary: 'Get synced orders from database (Admin: all VunVen orders)',
  })
  @ApiQuery({ name: 'userId', required: false })
  @ApiQuery({
    name: 'subId1',
    required: false,
    description: 'Platform name (VunVen)',
  })
  @ApiQuery({ name: 'subId2', required: false, description: 'User ref code' })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  async getDbOrders(
    @Param('region') region: string,
    @Query('userId') userId?: number,
    @Query('subId1') subId1?: string,
    @Query('subId2') subId2?: string,
    @Query('status') status?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.shopeeService.getOrders(region, {
      userId: userId ? +userId : undefined,
      subId1: subId1 || 'VunVen', // Default filter by VunVen platform
      subId2,
      status,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      page: page ? +page : undefined,
      limit: limit ? +limit : undefined,
    });
  }

  @Get('affiliate/commission-stats/:region')
  @ApiOperation({
    summary: 'Get commission statistics (Admin: all VunVen orders)',
  })
  @ApiQuery({ name: 'userId', required: false })
  @ApiQuery({ name: 'subId1', required: false, description: 'Platform name' })
  @ApiQuery({ name: 'subId2', required: false, description: 'User ref code' })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  async getCommissionStats(
    @Param('region') region: string,
    @Query('userId') userId?: number,
    @Query('subId1') subId1?: string,
    @Query('subId2') subId2?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.shopeeService.getCommissionStats(region, {
      userId: userId ? +userId : undefined,
      subId1: subId1 || 'VunVen', // Default filter by VunVen platform
      subId2,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
    });
  }

  // ===== TEST / SIMULATION ENDPOINTS =====

  @Post('test/simulate-sync')
  @ApiOperation({
    summary: '[TEST] Giả lập Shopee API trả dữ liệu và chạy sync flow',
  })
  async simulateSync(
    @Body()
    body: {
      region?: string;
      scenario?: 'mixed' | 'all_completed' | 'all_pending';
      userIds?: number[];
    },
  ) {
    return this.shopeeService.simulateShopeeSync(
      body.region || 'vn',
      body.scenario || 'mixed',
      body.userIds,
    );
  }

  @Post('test/simulate-complete')
  @ApiOperation({
    summary: '[TEST] Chuyển pending orders → completed + cộng hạt gạo',
  })
  async simulateComplete(
    @Body()
    body: {
      region?: string;
      userIds?: number[];
      limit?: number;
      skipNotifications?: boolean;
    },
  ) {
    return this.shopeeService.simulateCompleteOrders(
      body.region || 'vn',
      body.userIds,
      body.limit || 5,
      body.skipNotifications || false,
    );
  }

  @Post('test/inject-real-data')
  @ApiOperation({
    summary: '[TEST] Inject dữ liệu thật từ Shopee API cho một user',
  })
  async injectRealData(
    @Body()
    body: {
      shopeeData: any[];
      targetUserId: number;
      region?: string;
      skipNotifications?: boolean;
    },
  ) {
    if (
      !body.shopeeData ||
      !Array.isArray(body.shopeeData) ||
      body.shopeeData.length === 0
    ) {
      return {
        success: false,
        message: 'shopeeData phải là array các checkout objects từ Shopee API',
      };
    }
    if (!body.targetUserId) {
      return { success: false, message: 'targetUserId là bắt buộc' };
    }
    return this.shopeeService.injectRealShopeeData(
      body.shopeeData,
      body.targetUserId,
      body.region || 'vn',
      body.skipNotifications || false,
    );
  }

  @Post('test/send-inject-summary')
  @ApiOperation({
    summary: '[TEST] Gửi 1 thông báo tổng hợp sau khi inject + simulate xong',
  })
  async sendInjectSummary(@Body() body: { userId: number }) {
    if (!body.userId) {
      return { success: false, message: 'userId là bắt buộc' };
    }
    return this.shopeeService.sendInjectSummaryNotification(body.userId);
  }
}
