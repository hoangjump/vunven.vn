import { Controller, Post, Body, Get, Logger, UseGuards } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiSecurity,
} from '@nestjs/swagger';
import { ConverterBotService } from './converter-bot.service';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';
import { ApiKeyGuard } from '@modules/url-shortener/guards/api-key.guard';
import { ConvertContentDto } from './dto/convert-content.dto';

/**
 * Converter Bot Controller
 * Telegram Bot #3 — Staff Link Converter
 */
@ApiTags('Converter Bot')
@Controller('converter-bot')
export class ConverterBotController {
  private readonly logger = new Logger(ConverterBotController.name);

  constructor(private readonly converterBotService: ConverterBotService) {}

  /**
   * Receive Telegram webhook
   * POST /api/v1/converter-bot/webhook
   */
  @Post('webhook')
  @ApiOperation({ summary: 'Receive Converter Bot webhook updates' })
  async handleWebhook(@Body() update: unknown): Promise<{ ok: boolean }> {
    this.logger.debug('Converter Bot webhook received');
    this.converterBotService.processWebhook(update).catch((error) => {
      this.logger.error('Error processing Converter Bot webhook:', error);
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
  @ApiOperation({ summary: 'Get Converter Bot webhook info' })
  async getWebhookInfo(): Promise<{ success: boolean; data: unknown }> {
    const info = await this.converterBotService.getWebhookInfo();
    return { success: true, data: info };
  }

  /**
   * Set webhook URL (admin)
   */
  @Post('set-webhook')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Set Converter Bot webhook URL' })
  async setWebhook(
    @Body() body: { url: string },
  ): Promise<{ success: boolean; data: unknown }> {
    const result = await this.converterBotService.setWebhook(body.url);
    return { success: true, data: result };
  }

  /**
   * Delete webhook (admin)
   */
  @Post('delete-webhook')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete Converter Bot webhook' })
  async deleteWebhook(): Promise<{ success: boolean; data: unknown }> {
    const result = await this.converterBotService.deleteWebhook();
    return { success: true, data: result };
  }

  // ===== PUBLIC API: Convert content (for N8N / external) =====

  /**
   * Convert Shopee links in content to affiliate links
   * POST /api/v1/converter-bot/convert
   *
   * Auth: X-API-Key header (see PUBLIC_API_KEYS in .env)
   *
   * N8N usage:
   *   URL:    POST https://api.vunven.vn/api/v1/converter-bot/convert
   *   Header: X-API-Key: vunven-api-key-2026
   *   Body:   { "content": "text with shopee links", "userId": 2 }
   */
  @Post('convert')
  @UseGuards(ApiKeyGuard)
  @ApiSecurity('X-API-Key')
  @ApiOperation({
    summary:
      'Convert Shopee links in content to affiliate links (API Key auth)',
  })
  async convertContent(@Body() dto: ConvertContentDto): Promise<{
    success: boolean;
    data: {
      content: string;
      convertedCount: number;
      totalLinks: number;
      originalLinks: string[];
      convertedLinks: string[];
      rejected?: boolean;
      rejectedDomains?: string[];
    };
    message?: string;
  }> {
    this.logger.log(
      `API convert request: ${dto.content.length} chars, userId=${dto.userId || 2}`,
    );

    const result = await this.converterBotService.convertContent(
      dto.content,
      dto.userId || 2,
    );

    if (result.rejected) {
      return {
        success: false,
        data: result,
        message: `Từ chối: content chứa link từ domain không hỗ trợ (${result.rejectedDomains?.join(', ')}). Chỉ hỗ trợ Shopee, TikTok, Lazada.`,
      };
    }

    return { success: true, data: result };
  }
}
