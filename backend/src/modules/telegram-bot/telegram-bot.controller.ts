import {
  Controller,
  Post,
  Body,
  Get,
  Patch,
  Delete,
  UseGuards,
  Logger,
  UnauthorizedException,
  Headers,
  Param,
  NotFoundException,
  BadRequestException,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiParam,
  ApiResponse,
  ApiBody,
} from '@nestjs/swagger';
import { TelegramBotService } from './telegram-bot.service';
import { TelegramOpsService } from './telegram-ops.service';
import { UpdateWithdrawalOtpSettingsDto, VerifyTelegramCodeDto } from './dto';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';
import { CurrentUser } from '@modules/auth/decorators/current-user.decorator';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '@modules/users/users.service';

/**
 * Telegram Bot Controller
 * Handles Telegram webhook and user operations
 */
@ApiTags('Telegram Bot')
@Controller('telegram-bot')
export class TelegramBotController {
  private readonly logger = new Logger(TelegramBotController.name);

  constructor(
    private readonly telegramBotService: TelegramBotService,
    private readonly telegramOpsService: TelegramOpsService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
  ) {}

  /**
   * Receive Telegram webhook updates
   * POST /api/telegram-bot/webhook
   */
  @Post('webhook')
  @ApiOperation({ summary: 'Receive Telegram webhook updates' })
  async handleWebhook(
    @Body() update: any,
    @Headers('x-telegram-bot-api-secret-token') secretToken?: string,
  ): Promise<{ ok: boolean }> {
    const expectedSecret = this.configService.get<string>(
      'TELEGRAM_WEBHOOK_SECRET',
    );
    if (expectedSecret && secretToken !== expectedSecret) {
      throw new UnauthorizedException('Invalid Telegram webhook secret');
    }

    this.logger.debug(`Telegram webhook received: ${JSON.stringify(update)}`);

    // Process webhook asynchronously
    this.telegramBotService.processWebhook(update).catch((error) => {
      this.logger.error('Error processing Telegram webhook:', error);
    });

    // Always return OK to Telegram quickly
    return { ok: true };
  }

  @Get('ops/staff-links')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List Telegram Ops staff links' })
  async listOpsStaffLinks() {
    const links = await this.telegramOpsService.listStaffLinks();
    return { success: true, data: links };
  }

  @Post('ops/staff-links')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create or update Telegram Ops staff link' })
  async createOpsStaffLink(@CurrentUser() user: any, @Body() dto: any) {
    const link = await this.telegramOpsService.createStaffLink({
      telegramUserId: String(dto.telegramUserId || '').trim(),
      telegramUsername: dto.telegramUsername?.trim(),
      staffUserId: Number(dto.staffUserId),
      createdByAdminId: user.userId,
    });
    return { success: true, data: link };
  }

  @Patch('ops/staff-links/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update Telegram Ops staff link' })
  async updateOpsStaffLink(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: any,
  ) {
    const link = await this.telegramOpsService.updateStaffLink(
      Number(id),
      {
        telegramUsername: dto.telegramUsername,
        staffUserId:
          dto.staffUserId !== undefined ? Number(dto.staffUserId) : undefined,
        isActive: dto.isActive,
      },
      user.userId,
    );
    return { success: true, data: link };
  }

  @Delete('ops/staff-links/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete Telegram Ops staff link' })
  async deleteOpsStaffLink(@CurrentUser() user: any, @Param('id') id: string) {
    return this.telegramOpsService.deleteStaffLink(Number(id), user.userId);
  }

  /**
   * Verify Telegram link code
   * POST /api/telegram-bot/verify-code
   */
  @Post('verify-code')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify Telegram link code and create session' })
  async verifyCode(
    @Headers('authorization') authHeader: string,
    @Body() dto: VerifyTelegramCodeDto,
  ): Promise<{ success: boolean; message: string }> {
    this.logger.log(`Verify code request with code: ${dto?.code}`);

    // Manually extract and verify JWT token as a workaround
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException(
        'Vui lòng đăng nhập để liên kết Telegram',
      );
    }

    const token = authHeader.replace('Bearer ', '');

    try {
      const payload = this.jwtService.verify(token, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });

      if (payload.type !== 'access') {
        throw new UnauthorizedException('Invalid token type');
      }

      const user = await this.usersService.findById(payload.sub);

      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      this.logger.log(
        `Verify code request from user ${user.userId}, code: ${dto?.code}`,
      );
      return this.telegramBotService.verifyLinkCode(user.userId, dto.code);
    } catch (error) {
      this.logger.error(`Token verification failed: ${error.message}`);
      throw new UnauthorizedException(
        'Vui lòng đăng nhập để liên kết Telegram',
      );
    }
  }

  /**
   * Unlink Telegram account
   * DELETE /api/telegram-bot/unlink
   */
  @Delete('unlink')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Unlink Telegram account from user' })
  async unlinkTelegram(@CurrentUser() user: any): Promise<{
    success: boolean;
    message: string;
    data?: {
      linked: boolean;
      linkedEmail: string | null;
      linkedName: string | null;
      withdrawalOtpEnabled: boolean;
    };
  }> {
    return this.telegramBotService.unlinkTelegram(user.userId);
  }

  /**
   * Update withdrawal OTP setting
   * PATCH /api/telegram-bot/otp-settings
   */
  @Patch('otp-settings')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Enable or disable withdrawal OTP requirement' })
  async updateWithdrawalOtpSettings(
    @CurrentUser() user: any,
    @Body() dto: UpdateWithdrawalOtpSettingsDto,
  ): Promise<{
    success: boolean;
    message: string;
    data: { enabled: boolean };
  }> {
    return this.telegramBotService.updateWithdrawalOtpSettings(
      user.userId,
      dto.enabled,
    );
  }

  /**
   * Get Telegram link status
   * GET /api/telegram-bot/status
   */
  @Get('status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Check if Telegram is linked to user account' })
  async getTelegramStatus(@CurrentUser() user: any): Promise<{
    linked: boolean;
    linkedEmail: string | null;
    linkedName: string | null;
    withdrawalOtpEnabled: boolean;
  }> {
    return this.telegramBotService.getTelegramStatus(user.userId);
  }

  /**
   * Get webhook info (for admin/debugging)
   * GET /api/telegram-bot/webhook-info
   */
  @Get('webhook-info')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current webhook info' })
  async getWebhookInfo(): Promise<any> {
    return this.telegramBotService.getWebhookInfo();
  }

  /**
   * Set webhook URL (for admin setup)
   * POST /api/telegram-bot/set-webhook
   */
  @Post('set-webhook')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Set Telegram webhook URL' })
  async setWebhook(@Body('url') url: string): Promise<any> {
    return this.telegramBotService.setWebhook(url);
  }

  /**
   * Delete webhook (for admin cleanup)
   * Post /api/telegram-bot/delete-webhook
   */
  @Post('delete-webhook')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete Telegram webhook' })
  async deleteWebhook(): Promise<any> {
    return this.telegramBotService.deleteWebhook();
  }

  /**
   * GET /telegram-bot/link/:token
   * Verify link token and return info (public endpoint)
   */
  @Get('link/:token')
  @ApiOperation({ summary: 'Verify Telegram link token' })
  @ApiParam({ name: 'token', description: 'The link token from Telegram' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Token valid' })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Token invalid or expired',
  })
  async verifyLinkToken(
    @Param('token') token: string,
  ): Promise<{ valid: boolean; expiresAt?: Date }> {
    const tokenInfo = await this.telegramBotService.verifyLinkToken(token);

    if (!tokenInfo) {
      throw new NotFoundException('Token không hợp lệ hoặc đã hết hạn');
    }

    return {
      valid: true,
      expiresAt: tokenInfo.expiresAt,
    };
  }

  /**
   * POST /telegram-bot/link/:token
   * Complete account linking (requires authentication)
   */
  @Post('link/:token')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Complete Telegram account linking' })
  @ApiParam({ name: 'token', description: 'The link token from Telegram' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Account linked successfully',
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Link failed' })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Not authenticated',
  })
  async completeLinking(
    @Param('token') token: string,
    @Headers('authorization') authHeader: string,
  ): Promise<{ success: boolean; message: string }> {
    // Manually verify JWT token
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException(
        'Vui lòng đăng nhập để liên kết Telegram',
      );
    }

    const jwtToken = authHeader.replace('Bearer ', '');

    try {
      const payload = this.jwtService.verify(jwtToken, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });

      if (payload.type !== 'access') {
        throw new UnauthorizedException('Invalid token type');
      }

      const user = await this.usersService.findById(payload.sub);

      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      this.logger.log(`Completing Telegram link for user ${user.userId}`);

      const success = await this.telegramBotService.completeLinking(
        token,
        user.userId,
      );

      if (!success) {
        throw new BadRequestException('Token không hợp lệ hoặc đã hết hạn');
      }

      return {
        success: true,
        message: 'Liên kết Telegram thành công!',
      };
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof UnauthorizedException
      ) {
        throw error;
      }
      this.logger.error(`Link token verification failed: ${error.message}`);
      throw new UnauthorizedException(
        'Vui lòng đăng nhập để liên kết Telegram',
      );
    }
  }

  // ===== STAFF LINK CONVERTER =====

  /**
   * Convert all Shopee links in text to affiliate short links
   * POST /api/telegram-bot/staff/convert-text
   * For staff/admin use — paste promo text, get back text with vunven.vn links
   */
  @Post('staff/convert-text')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'staff')
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Convert all Shopee links in text to affiliate short links (staff only)',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'Text containing Shopee links' },
        refCode: {
          type: 'string',
          description: 'Optional refCode (defaults to staff user refCode)',
        },
      },
      required: ['text'],
    },
  })
  async staffConvertText(
    @CurrentUser() user: any,
    @Body() body: { text: string; refCode?: string },
  ): Promise<any> {
    if (!body.text?.trim()) {
      throw new BadRequestException('Text không được để trống');
    }

    this.logger.log(
      `Staff ${user.userId} (${user.email}) converting text links`,
    );

    const result = await this.telegramBotService.convertTextLinks(
      user.userId,
      body.text,
      body.refCode,
    );

    return {
      success: result.success,
      data: {
        convertedText: result.convertedText,
        linksConverted: result.linksConverted,
        details: result.details,
      },
      message: result.message,
    };
  }
}
