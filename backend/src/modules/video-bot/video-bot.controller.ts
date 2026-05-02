import { Controller, Post, Body, Get, Logger, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { VideoBotService } from './video-bot.service';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';

/**
 * Video Bot Controller
 * Telegram Bot #5 — Video Downloader (Shopee & TikTok)
 */
@ApiTags('Video Bot')
@Controller('video-bot')
export class VideoBotController {
  private readonly logger = new Logger(VideoBotController.name);

  constructor(private readonly videoBotService: VideoBotService) {}

  /**
   * Receive Telegram webhook
   * POST /api/v1/video-bot/webhook
   */
  @Post('webhook')
  @ApiOperation({ summary: 'Receive Video Bot webhook updates' })
  async handleWebhook(@Body() update: unknown): Promise<{ ok: boolean }> {
    this.logger.debug('Video Bot webhook received');
    this.videoBotService.processWebhook(update).catch((error) => {
      this.logger.error('Error processing Video Bot webhook:', error);
    });
    return { ok: true };
  }

  /**
   * Get webhook info (admin)
   */
  @Get('webhook-info')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Video Bot webhook info' })
  async getWebhookInfo(): Promise<{ success: boolean; data: unknown }> {
    const info = await this.videoBotService.getWebhookInfo();
    return { success: true, data: info };
  }

  /**
   * Set webhook URL (admin)
   */
  @Post('set-webhook')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Set Video Bot webhook URL' })
  async setWebhook(
    @Body() body: { url: string },
  ): Promise<{ success: boolean; data: unknown }> {
    const result = await this.videoBotService.setWebhook(body.url);
    return { success: true, data: result };
  }
}
