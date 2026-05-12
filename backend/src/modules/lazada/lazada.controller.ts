import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  UseGuards,
  Query,
  Param,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';
import { LazadaService } from './lazada.service';
import { CreateLazadaConfigDto, UpdateLazadaConfigDto } from './dto';
import { EcosystemAccessGuard } from '@modules/security/guards/ecosystem-access.guard';

@ApiTags('Lazada - Compatibility Admin')
@ApiBearerAuth()
@Controller('admin/lazada')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin')
export class LazadaAdminController {
  constructor(private readonly lazadaService: LazadaService) {}

  @Get('config')
  @ApiOperation({ summary: 'Get current Lazada compatibility config' })
  async getConfig() {
    const config = await this.lazadaService.getConfig();
    return {
      success: true,
      data: config
        ? {
            id: config.id,
            cookie: config.cookie,
            campaigns: config.campaigns,
            isActive: config.isActive,
            lastSyncedAt: config.lastSyncedAt,
            hasCookie: !!config.cookie,
            tokenPrefix: config.token?.substring(0, 8) || null,
          }
        : null,
    };
  }

  @Post('config')
  @ApiOperation({ summary: 'Create/update Lazada config' })
  async createConfig(@Body() dto: CreateLazadaConfigDto) {
    const config = await this.lazadaService.createConfig(dto);
    return {
      success: true,
      data: {
        id: config.id,
        campaigns: config.campaigns,
        isActive: config.isActive,
      },
      message: 'Lazada compatibility config created',
    };
  }

  @Put('config')
  @ApiOperation({ summary: 'Update Lazada config' })
  async updateConfig(@Body() dto: UpdateLazadaConfigDto) {
    const config = await this.lazadaService.updateConfig(dto);
    return {
      success: true,
      data: {
        id: config.id,
        campaigns: config.campaigns,
        isActive: config.isActive,
      },
      message: 'Lazada compatibility config updated',
    };
  }

  @Post('validate')
  @ApiOperation({ summary: 'Validate cookie is still alive' })
  async validate() {
    const result = await this.lazadaService.validateConfig();
    return { success: result.valid, message: result.message };
  }

  @Post('sync')
  @ApiOperation({ summary: 'Trigger Lazada compatibility sync (runs in background)' })
  async sync() {
    // Run in background — don't block the HTTP response
    this.lazadaService
      .syncAll()
      .then((result) => {
        this.lazadaService['logger'].log(
          `Manual sync done: ${result.total} products`,
        );
      })
      .catch((err) => {
        this.lazadaService['logger'].error(
          `Manual sync failed: ${err.message}`,
        );
      });

    return {
      success: true,
      message: 'Sync started in background. Check stats for progress.',
    };
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get Lazada stats' })
  async getStats() {
    const stats = await this.lazadaService.getStats();
    return { success: true, data: stats };
  }

  @Get('products')
  @ApiOperation({ summary: 'List Lazada products for admin' })
  async getProducts(
    @Query('campaign') campaign?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    const data = await this.lazadaService.getProducts({
      campaign,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
      search,
    });
    return { success: true, data };
  }

  @Get('campaigns')
  @ApiOperation({ summary: 'List Lazada campaigns for admin' })
  async getCampaigns() {
    const data = await this.lazadaService.getCampaigns();
    return { success: true, data };
  }
}

@ApiTags('Lazada - Public')
@Controller('lazada')
export class LazadaPublicController {
  constructor(private readonly lazadaService: LazadaService) {}

  @Get('products')
  @UseGuards(EcosystemAccessGuard)
  @ApiOperation({ summary: 'List products' })
  async getProducts(
    @Query('campaign') campaign?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('minCommission') minCommission?: string,
    @Query('minPrice') minPrice?: string,
    @Query('maxPrice') maxPrice?: string,
    @Query('search') search?: string,
  ) {
    const data = await this.lazadaService.getProducts({
      campaign,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
      minCommission: minCommission ? Number(minCommission) : undefined,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      search,
    });
    return { success: true, data };
  }

  @Get('products/:itemId')
  @UseGuards(EcosystemAccessGuard)
  @ApiOperation({ summary: 'Get product by item ID' })
  async getProduct(@Param('itemId') itemId: string) {
    const product = await this.lazadaService.getProductByItemId(itemId);
    return { success: true, data: product };
  }

  @Get('go/:itemId')
  @UseGuards(EcosystemAccessGuard)
  @ApiOperation({ summary: 'Convert + redirect to affiliate link' })
  async goToProduct(@Param('itemId') itemId: string, @Res() res: Response) {
    const product = await this.lazadaService.getProductByItemId(itemId);

    // If already has short link, redirect immediately
    if (product.affiliateLink?.includes('c.lazada.vn')) {
      return res.redirect(302, product.affiliateLink);
    }

    // Convert on-the-fly
    if (product.link) {
      const shortLink = await this.lazadaService.convertLinkPublic(
        product.link,
      );
      if (shortLink) {
        // Save for next time
        await this.lazadaService.updateAffiliateLink(product.id, shortLink);
        return res.redirect(302, shortLink);
      }
    }

    // Fallback to raw link
    return res.redirect(
      302,
      product.link || product.affiliateLink || 'https://lazada.vn',
    );
  }

  @Get('campaigns')
  @UseGuards(EcosystemAccessGuard)
  @ApiOperation({ summary: 'List campaigns with product counts' })
  async getCampaigns() {
    const campaigns = await this.lazadaService.getCampaigns();
    return { success: true, data: campaigns };
  }
}
