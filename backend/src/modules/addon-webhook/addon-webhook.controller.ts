import {
  Controller,
  Post,
  Body,
  Req,
  HttpCode,
  HttpStatus,
  Logger,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { AddonWebhookService } from './addon-webhook.service';
import { AddonWebhookDto } from './dto/addon-webhook.dto';
import { ApiResponseDto } from '../../common/dto/api-response.dto';

@ApiTags('Webhooks')
@Controller('webhooks')
export class AddonWebhookController {
  private readonly logger = new Logger(AddonWebhookController.name);

  constructor(
    private readonly addonWebhookService: AddonWebhookService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Receive webhook from VunVen Addon (Telegram monitor)
   * Always returns 200 to prevent unnecessary retries
   */
  @Post('addon')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Addon webhook — receive Telegram monitor data' })
  async handleAddonWebhook(
    @Body() dto: AddonWebhookDto,
    @Req() req: Request,
  ): Promise<ApiResponseDto<{ processed: boolean; message: string }>> {
    // Verify secret
    const secret = req.headers['x-addon-secret']?.toString();
    const expectedSecret = this.configService.get<string>(
      'ADDON_WEBHOOK_SECRET',
      '',
    );

    if (!secret || secret !== expectedSecret) {
      this.logger.warn(`[Addon] Invalid secret from ${req.ip}`);
      return ApiResponseDto.success(
        { processed: false, message: 'Invalid secret' },
        'Webhook received',
      );
    }

    this.logger.log(
      `[Addon] Webhook received: type=${dto.type}, source=${dto.source}`,
    );

    try {
      const result = await this.addonWebhookService.processWebhook(dto);
      return ApiResponseDto.success(result, 'Webhook received');
    } catch (error) {
      this.logger.error(`[Addon] Processing error: ${error.message}`);
      return ApiResponseDto.success(
        { processed: false, message: 'Processing error' },
        'Webhook received',
      );
    }
  }

  /**
   * Admin: Get recent addon messages (JWT auth)
   */
  @Get('addon/messages')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiOperation({ summary: 'Admin — get recent addon messages' })
  async getMessages(
    @Query('limit') limit?: string,
    @Query('channel') channel?: string,
  ): Promise<ApiResponseDto<unknown>> {
    const messages = await this.addonWebhookService.getRecentMessages(
      Number(limit) || 50,
      channel,
    );
    return ApiResponseDto.success(messages);
  }
}
