import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Req,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CollectionsService } from './collections.service';
import { CreateCollectionDto } from './dto/create-collection.dto';
import { UpdateCollectionDto } from './dto/update-collection.dto';
import { ShopeeService } from '../shopee/shopee.service';
import { UrlShortenerService } from '../url-shortener/url-shortener.service';
import { AccessTradeService } from '../accesstrade/accesstrade.service';

@Controller('collections')
export class CollectionsController {
  constructor(
    private readonly service: CollectionsService,
    @Inject(forwardRef(() => ShopeeService))
    private readonly shopeeService: ShopeeService,
    private readonly accessTradeService: AccessTradeService,
    private readonly urlShortenerService: UrlShortenerService,
  ) {}

  /* ===== Public (no auth) ===== */

  @Get('public/:slug')
  async getPublic(@Param('slug') slug: string) {
    const collection = await this.service.getPublicCollection(slug);
    return { success: true, data: collection };
  }

  /* ===== Auth required ===== */

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(@Req() req: any, @Body() dto: CreateCollectionDto) {
    const collection = await this.service.createCollection(
      req.user.userId,
      dto,
    );
    return { success: true, data: collection };
  }

  @Get('my')
  @UseGuards(JwtAuthGuard)
  async getMyCollections(@Req() req: any) {
    const collections = await this.service.getUserCollections(req.user.userId);
    return { success: true, data: collections };
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async getOne(@Req() req: any, @Param('id') id: string) {
    const collection = await this.service.getCollection(
      req.user.userId,
      Number(id),
    );
    return { success: true, data: collection };
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  async update(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: UpdateCollectionDto,
  ) {
    const collection = await this.service.updateCollection(
      req.user.userId,
      Number(id),
      dto,
    );
    return { success: true, data: collection };
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async delete(@Req() req: any, @Param('id') id: string) {
    await this.service.deleteCollection(req.user.userId, Number(id));
    return { success: true, message: 'Đã xóa bộ sưu tập' };
  }

  @Post(':id/items')
  @UseGuards(JwtAuthGuard)
  async addItem(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: { savedProductId: number; note?: string },
  ) {
    const userId = req.user.userId;
    const collectionId = Number(id);

    const item = await this.service.addItem(
      userId,
      collectionId,
      body.savedProductId,
      body.note,
    );

    // Generate affiliate link with subId3=COL{collectionId} — await so link is ready
    const linkResult = await this.generateItemLink(
      userId,
      collectionId,
      item.id,
      body.savedProductId,
    );

    // Reload item to return with link
    if (linkResult) {
      item.affiliateUrl = linkResult.affiliateUrl;
      item.shortUrl = linkResult.shortUrl;
    }

    return { success: true, data: item };
  }

  /**
   * Gen affiliate link for collection item with subId3=COL{id} tracking
   */
  private async generateItemLink(
    userId: number,
    collectionId: number,
    itemId: number,
    savedProductId: number,
  ): Promise<{ affiliateUrl: string; shortUrl: string } | null> {
    try {
      const savedProduct =
        await this.service.getSavedProductById(savedProductId);
      if (!savedProduct?.productUrl) return null;

      const colTag = `COL${collectionId}`;
      let affiliateUrl: string | null = null;

      if (savedProduct.platform === 'shopee') {
        // Shopee: subId3=COL{id}, user gets share-deal bonus
        const user = await this.service.getUserRefCode(userId);
        const userRefCode = user?.refCode || `U${userId}`;
        const result = await this.shopeeService.generateAffiliateLink(
          'vn',
          savedProduct.productUrl,
          userRefCode,
          'VunVen',
          colTag,
        );
        if (result.success && result.shortLink) affiliateUrl = result.shortLink;
      } else if (savedProduct.platform === 'tiktok') {
        // TikTok Shop: utm_medium=FB0000 (không match user nào, chỉ platform hưởng commission)
        const result = await this.accessTradeService.createTikTokShopLink(
          savedProduct.productUrl,
          'FB0000',
          { utmSource: 'vunven', utmMedium: 'FB0000', utmCampaign: colTag },
        );
        if (result.success && result.data?.affiliateUrl)
          affiliateUrl = result.data.affiliateUrl;
      } else if (savedProduct.platform === 'lazada') {
        // Lazada: utm_medium=FB0000 (không match user nào, chỉ platform hưởng commission)
        const result = await this.accessTradeService.createLazadaLink(
          savedProduct.productUrl,
          'FB0000',
          { utmSource: 'vunven', utmMedium: 'FB0000', utmCampaign: colTag },
        );
        if (result.success && result.data?.affiliateUrl)
          affiliateUrl = result.data.affiliateUrl;
      } else {
        return null;
      }

      if (!affiliateUrl) return null;

      // Shorten
      const shortened = await this.urlShortenerService.create(userId, {
        originalUrl: affiliateUrl,
        title: colTag,
      });
      const baseUrl = process.env.FRONTEND_URL || 'https://vunven.vn';
      const shortUrl = `${baseUrl}/s/${shortened.shortCode}`;

      // Update collection item
      await this.service.updateItemLink(itemId, affiliateUrl, shortUrl);
      return { affiliateUrl, shortUrl };
    } catch (err) {
      // Fallback — product still uses original link
      return null;
    }
  }

  @Delete(':id/items/:itemId')
  @UseGuards(JwtAuthGuard)
  async removeItem(
    @Req() req: any,
    @Param('id') id: string,
    @Param('itemId') itemId: string,
  ) {
    await this.service.removeItem(req.user.userId, Number(id), Number(itemId));
    return { success: true, message: 'Đã xóa khỏi bộ sưu tập' };
  }

  /**
   * Generate affiliate link for a product in a collection
   * Uses subId3=COL{collectionId} so order sync can detect collection referral
   */
  @Post(':id/generate-link')
  @UseGuards(JwtAuthGuard)
  async generateCollectionLink(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: { productUrl: string; platform?: string; region?: string },
  ) {
    const userId = req.user.userId;
    const collectionId = Number(id);

    // Verify collection belongs to user
    await this.service.getCollection(userId, collectionId);

    const colTag = `COL${collectionId}`;
    const platform = body.platform || 'shopee';
    let affiliateUrl: string | null = null;

    if (platform === 'shopee') {
      // Shopee: user gets share-deal bonus
      const userRefCode = req.user.refCode || `U${userId}`;
      const result = await this.shopeeService.generateAffiliateLink(
        body.region || 'vn',
        body.productUrl,
        userRefCode,
        'VunVen',
        colTag,
      );
      if (!result.success)
        return {
          success: false,
          message: result.message || 'Không thể tạo link',
        };
      affiliateUrl = result.shortLink;
    } else if (platform === 'tiktok') {
      // TikTok: FB0000 = không match user nào, chỉ platform hưởng commission
      const result = await this.accessTradeService.createTikTokShopLink(
        body.productUrl,
        'FB0000',
        { utmSource: 'vunven', utmMedium: 'FB0000', utmCampaign: colTag },
      );
      if (!result.success)
        return {
          success: false,
          message: result.message || 'Không thể tạo link TikTok',
        };
      affiliateUrl = result.data?.affiliateUrl || null;
    } else if (platform === 'lazada') {
      // Lazada: FB0000 = không match user nào, chỉ platform hưởng commission
      const result = await this.accessTradeService.createLazadaLink(
        body.productUrl,
        'FB0000',
        { utmSource: 'vunven', utmMedium: 'FB0000', utmCampaign: colTag },
      );
      if (!result.success)
        return {
          success: false,
          message: result.message || 'Không thể tạo link Lazada',
        };
      affiliateUrl = result.data?.affiliateUrl || null;
    } else {
      return {
        success: false,
        message: `Platform "${platform}" chưa được hỗ trợ`,
      };
    }

    if (!affiliateUrl) {
      return { success: false, message: 'Không thể tạo link affiliate' };
    }

    // Shorten for clean URL
    const shortenedUrl = await this.urlShortenerService.create(userId, {
      originalUrl: affiliateUrl,
      title: `Bộ sưu tập #${collectionId}`,
    });

    const baseUrl = process.env.FRONTEND_URL || 'https://vunven.vn';
    const shortUrl = `${baseUrl}/s/${shortenedUrl.shortCode}`;

    return {
      success: true,
      data: {
        shortLink: shortUrl,
        collectionId,
        platform,
        colTag,
      },
      message: 'Tạo link bộ sưu tập thành công!',
    };
  }
}
