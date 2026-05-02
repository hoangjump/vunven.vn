import { Controller, Post, Body, Get, Logger, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PriceBotService } from './price-bot.service';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';

/**
 * Price Bot Controller
 * Telegram Bot #4 — Price History Bot
 * Separate webhook from main bot
 */
@ApiTags('Price Bot')
@Controller('price-bot')
export class PriceBotController {
  private readonly logger = new Logger(PriceBotController.name);

  constructor(private readonly priceBotService: PriceBotService) {}

  /**
   * Receive Telegram webhook for Price Bot
   * POST /api/v1/price-bot/webhook
   */
  @Post('webhook')
  @ApiOperation({ summary: 'Receive Price Bot webhook updates' })
  async handleWebhook(@Body() update: any): Promise<{ ok: boolean }> {
    this.logger.debug(`Price Bot webhook received`);

    // Process async — return OK immediately
    this.priceBotService.processWebhook(update).catch((error) => {
      this.logger.error('Error processing Price Bot webhook:', error);
    });

    return { ok: true };
  }

  /**
   * Get webhook info (admin)
   * GET /api/v1/price-bot/webhook-info
   */
  @Get('webhook-info')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Price Bot webhook info' })
  async getWebhookInfo(): Promise<{ success: boolean; data: unknown }> {
    const info = await this.priceBotService.getWebhookInfo();
    return { success: true, data: info };
  }

  /**
   * Set webhook URL (admin)
   * POST /api/v1/price-bot/set-webhook
   */
  @Post('set-webhook')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Set Price Bot webhook URL' })
  async setWebhook(
    @Body() body: { url: string },
  ): Promise<{ success: boolean; data: unknown }> {
    const result = await this.priceBotService.setWebhook(body.url);
    return { success: true, data: result };
  }

  /**
   * Delete webhook (admin)
   * POST /api/v1/price-bot/delete-webhook
   */
  @Post('delete-webhook')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete Price Bot webhook' })
  async deleteWebhook(): Promise<{ success: boolean; data: unknown }> {
    const result = await this.priceBotService.deleteWebhook();
    return { success: true, data: result };
  }
}
