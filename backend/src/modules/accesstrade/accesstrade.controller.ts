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
  Req,
  Logger,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiQuery,
  ApiBody,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';
import { AccessTradeService } from './accesstrade.service';
import { CreateAccessTradeConfigDto } from './dto/create-accesstrade-config.dto';
import { UpdateAccessTradeConfigDto } from './dto/update-accesstrade-config.dto';
import { CreateAccessTradeCampaignLinkDto } from './dto/create-accesstrade-campaign-link.dto';
import { UpdateAccessTradeCampaignLinkDto } from './dto/update-accesstrade-campaign-link.dto';
import { ApiResponseDto } from '@common/dto';

@ApiTags('AccessTrade Affiliate')
@ApiBearerAuth()
@Controller('admin/accesstrade')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin')
export class AccessTradeController {
  constructor(private readonly accessTradeService: AccessTradeService) {}

  // ===== Config CRUD =====
  @Post('config')
  @ApiOperation({ summary: 'Create AccessTrade config for a region' })
  async createConfig(@Body() dto: CreateAccessTradeConfigDto) {
    return this.accessTradeService.create(dto);
  }

  @Get('configs')
  @ApiOperation({ summary: 'Get all AccessTrade configs' })
  async getAllConfigs() {
    return this.accessTradeService.findAll();
  }

  @Get('config/:id')
  @ApiOperation({ summary: 'Get AccessTrade config by ID' })
  async getConfig(@Param('id', ParseIntPipe) id: number) {
    return this.accessTradeService.findOne(id);
  }

  @Get('config/region/:region')
  @ApiOperation({ summary: 'Get AccessTrade config by region' })
  async getConfigByRegion(@Param('region') region: string) {
    return this.accessTradeService.findByRegion(region);
  }

  @Put('config/:id')
  @ApiOperation({ summary: 'Update AccessTrade config' })
  async updateConfig(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAccessTradeConfigDto,
  ) {
    return this.accessTradeService.update(id, dto);
  }

  @Delete('config/:id')
  @ApiOperation({ summary: 'Delete AccessTrade config' })
  async deleteConfig(@Param('id', ParseIntPipe) id: number) {
    await this.accessTradeService.remove(id);
    return { success: true, message: 'Config deleted' };
  }

  // ===== Campaign Link Catalog =====
  @Get('campaign-links')
  @ApiOperation({ summary: 'Admin: List all AccessTrade campaign links' })
  async getCampaignLinks() {
    const campaignLinks = await this.accessTradeService.getCampaignLinksAdmin();
    return ApiResponseDto.success(campaignLinks);
  }

  @Post('campaign-links')
  @ApiOperation({ summary: 'Admin: Create AccessTrade campaign link' })
  async createCampaignLink(@Body() dto: CreateAccessTradeCampaignLinkDto) {
    const campaignLink = await this.accessTradeService.createCampaignLink(dto);
    return ApiResponseDto.success(campaignLink, 'Campaign link created');
  }

  @Put('campaign-links/:id')
  @ApiOperation({ summary: 'Admin: Update AccessTrade campaign link' })
  async updateCampaignLink(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAccessTradeCampaignLinkDto,
  ) {
    const campaignLink = await this.accessTradeService.updateCampaignLink(
      id,
      dto,
    );
    return ApiResponseDto.success(campaignLink, 'Campaign link updated');
  }

  @Delete('campaign-links/:id')
  @ApiOperation({ summary: 'Admin: Delete AccessTrade campaign link' })
  async deleteCampaignLink(@Param('id', ParseIntPipe) id: number) {
    await this.accessTradeService.removeCampaignLink(id);
    return ApiResponseDto.success(null, 'Campaign link deleted');
  }

  // ===== API Integration =====
  @Post('config/:id/verify')
  @ApiOperation({ summary: 'Verify AccessTrade API credentials' })
  async verifyCredentials(@Param('id', ParseIntPipe) id: number) {
    return this.accessTradeService.verifyCredentials(id);
  }

  @Post('config/:region/sync')
  @ApiOperation({ summary: 'Sync conversions from AccessTrade' })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  async syncConversions(
    @Param('region') region: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const start = startDate
      ? new Date(startDate)
      : new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();
    return this.accessTradeService.syncConversions(region, start, end);
  }

  @Get('config/:region/merchants')
  @ApiOperation({ summary: 'Fetch merchants from AccessTrade' })
  async getMerchants(@Param('region') region: string) {
    return this.accessTradeService.fetchMerchants(region);
  }

  @Get('config/:region/product-detail')
  @ApiOperation({ summary: 'Fetch product detail from AccessTrade' })
  @ApiQuery({ name: 'merchant', required: true })
  @ApiQuery({ name: 'productId', required: true })
  @ApiQuery({ name: 'transactionId', required: true })
  async getProductDetail(
    @Param('region') region: string,
    @Query('merchant') merchant: string,
    @Query('productId') productId: string,
    @Query('transactionId') transactionId: string,
  ) {
    return this.accessTradeService.fetchProductDetail(
      region,
      merchant,
      productId,
      transactionId,
    );
  }

  @Post('config/:region/order-products/sync')
  @ApiOperation({ summary: 'Import product lines for an AccessTrade order' })
  async syncOrderProducts(
    @Param('region') region: string,
    @Body() body: { orderId: string; merchant: string },
  ) {
    return this.accessTradeService.syncOrderProducts(
      region,
      body.orderId,
      body.merchant,
    );
  }

  // ===== Statistics =====
  @Get('stats/:region')
  @ApiOperation({ summary: 'Get conversion statistics for a region' })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  async getStats(
    @Param('region') region: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    return this.accessTradeService.getStats(region, start, end);
  }

  // ===== Conversions =====
  @Get('conversions/:region')
  @ApiOperation({ summary: 'Get conversions list' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  async getConversions(
    @Param('region') region: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.accessTradeService.getConversions(region, {
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 20,
      status,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
    });
  }
}

// ===== Public TikTok Shop Controller =====
@ApiTags('TikTok Shop Affiliate')
@ApiBearerAuth()
@Controller('tiktokshop')
@UseGuards(JwtAuthGuard)
export class TikTokShopController {
  constructor(private readonly accessTradeService: AccessTradeService) {}

  @Post('generate-link')
  @ApiOperation({ summary: 'Generate TikTok Shop affiliate link' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['productUrl'],
      properties: {
        productUrl: {
          type: 'string',
          description: 'TikTok/TikTok Shop product URL',
        },
        utmSource: { type: 'string', description: 'UTM source tracking' },
        utmMedium: { type: 'string', description: 'UTM medium tracking' },
        utmCampaign: { type: 'string', description: 'UTM campaign tracking' },
        utmContent: { type: 'string', description: 'UTM content tracking' },
      },
    },
  })
  async generateTikTokLink(
    @Req() req: any,
    @Body()
    body: {
      productUrl: string;
      utmSource?: string;
      utmMedium?: string;
      utmCampaign?: string;
      utmContent?: string;
    },
  ) {
    // QUAN TRỌNG: utm_medium phải là referralCode để sync orders đúng user
    const userRefCode = req.user?.referralCode || 'anonymous';

    // Validate URL
    if (!body.productUrl) {
      return {
        success: false,
        message: 'Vui lòng nhập link sản phẩm TikTok Shop',
      };
    }

    // Check if it's a TikTok URL
    if (!this.accessTradeService.isTikTokUrl(body.productUrl)) {
      return {
        success: false,
        message:
          'Link không phải từ TikTok/TikTok Shop. Vui lòng nhập link hợp lệ.',
      };
    }

    return this.accessTradeService.createTikTokShopLink(
      body.productUrl,
      userRefCode,
      {
        utmSource: body.utmSource || 'vunven',
        utmMedium: body.utmMedium || userRefCode, // Dùng referralCode làm utm_medium
        utmCampaign: body.utmCampaign,
        utmContent: body.utmContent,
      },
    );
  }

  @Get('products/search')
  @ApiOperation({ summary: 'Search TikTok Shop products via AccessTrade v2' })
  @ApiQuery({ name: 'keyword', required: false })
  @ApiQuery({ name: 'sortField', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'pageToken', required: false })
  @ApiQuery({ name: 'productIds', required: false })
  async searchProducts(
    @Query('keyword') keyword?: string,
    @Query('sortField') sortField?: string,
    @Query('limit') limit?: string,
    @Query('pageToken') pageToken?: string,
    @Query('productIds') productIds?: string,
  ) {
    return this.accessTradeService.searchTikTokShopProducts({
      keyword,
      sortField,
      limit: limit ? parseInt(limit) : undefined,
      pageToken,
      productIds: productIds
        ? productIds.split(',').map((id) => id.trim()).filter(Boolean)
        : undefined,
    });
  }

  @Get('check-url')
  @ApiOperation({ summary: 'Check if URL is TikTok/TikTok Shop' })
  @ApiQuery({ name: 'url', required: true })
  async checkUrl(@Query('url') url: string) {
    return {
      isTikTok: this.accessTradeService.isTikTokUrl(url),
      url,
    };
  }
}

// ===== Public Lazada Controller =====
@ApiTags('Lazada Affiliate')
@ApiBearerAuth()
@Controller('lazada')
@UseGuards(JwtAuthGuard)
export class LazadaController {
  constructor(private readonly accessTradeService: AccessTradeService) {}

  @Post('generate-link')
  @ApiOperation({ summary: 'Generate Lazada affiliate link' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['productUrl'],
      properties: {
        productUrl: { type: 'string', description: 'Lazada product URL' },
        utmSource: { type: 'string', description: 'UTM source tracking' },
        utmMedium: { type: 'string', description: 'UTM medium tracking' },
        utmCampaign: { type: 'string', description: 'UTM campaign tracking' },
        utmContent: { type: 'string', description: 'UTM content tracking' },
      },
    },
  })
  async generateLazadaLink(
    @Req() req: any,
    @Body()
    body: {
      productUrl: string;
      utmSource?: string;
      utmMedium?: string;
      utmCampaign?: string;
      utmContent?: string;
    },
  ) {
    // QUAN TRỌNG: utm_medium phải là referralCode để sync orders đúng user
    const userRefCode = req.user?.referralCode || 'anonymous';

    if (!body.productUrl) {
      return {
        success: false,
        message: 'Vui lòng nhập link sản phẩm Lazada',
      };
    }

    if (!this.accessTradeService.isLazadaUrl(body.productUrl)) {
      return {
        success: false,
        message: 'Link không phải từ Lazada. Vui lòng nhập link hợp lệ.',
      };
    }

    return this.accessTradeService.createLazadaLink(
      body.productUrl,
      userRefCode,
      {
        utmSource: body.utmSource || 'vunven',
        utmMedium: body.utmMedium || userRefCode, // Dùng referralCode làm utm_medium
        utmCampaign: body.utmCampaign,
        utmContent: body.utmContent,
      },
    );
  }

  @Get('check-url')
  @ApiOperation({ summary: 'Check if URL is Lazada' })
  @ApiQuery({ name: 'url', required: true })
  async checkUrl(@Query('url') url: string) {
    return {
      isLazada: this.accessTradeService.isLazadaUrl(url),
      url,
    };
  }
}

// ===== Public / User Campaign Links =====
@ApiTags('AccessTrade Campaign Links')
@Controller('accesstrade/campaign-links')
export class AccessTradeCampaignLinksController {
  constructor(private readonly accessTradeService: AccessTradeService) {}

  @Get()
  @ApiOperation({
    summary: 'List active AccessTrade campaign links for a surface',
  })
  @ApiQuery({
    name: 'surface',
    required: false,
    enum: ['web_homepage', 'ios_dashboard', 'ios_page'],
  })
  async listCampaignLinks(
    @Query('surface') surface?: 'web_homepage' | 'ios_dashboard' | 'ios_page',
  ) {
    const campaignLinks =
      await this.accessTradeService.listCampaignLinks(surface);
    return ApiResponseDto.success(campaignLinks);
  }

  @Post('generate')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Generate AccessTrade campaign short link' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['slug'],
      properties: {
        slug: { type: 'string', description: 'Campaign slug' },
      },
    },
  })
  async generateCampaignLink(@Req() req: any, @Body() body: { slug: string }) {
    if (!body.slug) {
      return {
        success: false,
        slug: '',
        message: 'Vui lòng chọn campaign',
      };
    }

    const userRefCode = req.user?.referralCode || null;
    return this.accessTradeService.generateCampaignLink(body.slug, userRefCode);
  }
}

// ===== User-facing: Lịch sử đơn AT/TikTok/Lazada =====
@ApiTags('AccessTrade - User Orders')
@ApiBearerAuth()
@Controller('accesstrade')
@UseGuards(JwtAuthGuard)
export class UserAccessTradeController {
  constructor(private readonly accessTradeService: AccessTradeService) {}

  @Get('my-orders')
  @ApiOperation({ summary: "Get user's AT/TikTok/Lazada order history" })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['pending', 'approved', 'rejected'],
  })
  @ApiQuery({
    name: 'region',
    required: false,
    description: 'Filter by region (vn, tiktokshop, lazada...)',
  })
  async getMyOrders(
    @Req() req: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: string,
    @Query('region') region?: string,
  ) {
    const userId = req.user?.userId || req.user?.sub;
    return this.accessTradeService.getUserConversions(userId, {
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 20,
      status,
      region,
    });
  }

  @Get('my-summary')
  @ApiOperation({ summary: "Get user's AT conversion summary" })
  async getMySummary(@Req() req: any) {
    const userId = req.user?.userId || req.user?.sub;
    return this.accessTradeService.getUserConversionSummary(userId);
  }
}

// ===== Public Coupon Controller =====
@ApiTags('Coupons')
@Controller('coupons')
export class CouponController {
  private readonly logger = new Logger(CouponController.name);
  private readonly AT_API = 'https://api.accesstrade.vn/v1';
  private readonly AT_TOKEN = 'Token 6yzb71Vjay-TIcUJWajb-e_x2QU-kPdH';

  @Get()
  @ApiOperation({ summary: 'Get coupons from AccessTrade (public proxy)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'campaign', required: false, type: String })
  @ApiQuery({ name: 'short_time_left', required: false, type: Boolean })
  async getCoupons(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('campaign') campaign?: string,
    @Query('short_time_left') shortTimeLeft?: string,
  ) {
    try {
      const response = await fetch(
        `${this.AT_API}/offers_informations/coupon?${new URLSearchParams({
          page: page || '1',
          limit: limit || '20',
          campaign: campaign || '4751584435713464237',
          short_time_left: shortTimeLeft || 'false',
        }).toString()}`,
        {
          headers: {
            Authorization: this.AT_TOKEN,
            'Content-Type': 'application/json',
          },
        },
      );
      const data = await response.json();
      return data;
    } catch (error) {
      this.logger.error('Failed to fetch coupons from AccessTrade', error);
      return { count: 0, data: [] };
    }
  }
}

// ===== Public Coffee Brand Controller =====
@ApiTags('Coffee Brand Affiliate')
@ApiBearerAuth()
@Controller('coffee-link')
@UseGuards(JwtAuthGuard)
export class CoffeeBrandController {
  constructor(private readonly accessTradeService: AccessTradeService) {}

  @Post('generate')
  @ApiOperation({
    summary:
      'Generate Coffee Brand affiliate link (Highlands, The Coffee House)',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['brand'],
      properties: {
        brand: {
          type: 'string',
          enum: ['highlands', 'thecoffeehouse'],
          description: 'Coffee brand name',
        },
      },
    },
  })
  async generateCoffeeLink(
    @Req() req: any,
    @Body() body: { brand: 'highlands' | 'thecoffeehouse' },
  ) {
    const brandToSlug: Record<'highlands' | 'thecoffeehouse', string> = {
      highlands: 'highlands',
      thecoffeehouse: 'thecoffeehouse',
    };

    const slug = brandToSlug[body.brand];
    if (!slug) {
      return {
        success: false,
        message: 'Invalid brand',
        shortLink: '',
      };
    }

    const campaign = await this.accessTradeService.findCampaignLinkBySlug(slug);
    const fallback = campaign?.fallbackUrl || '';
    const result = await this.accessTradeService.generateCampaignLink(
      slug,
      req.user?.referralCode || null,
    );

    return {
      success: result.success,
      message: result.message,
      shortLink: result.shortLink || fallback,
      brand: body.brand,
      userRefCode: result.userRefCode,
    };
  }
}
