import {
  Controller,
  Get,
  Post,
  Delete,
  Query,
  Body,
  Param,
  Req,
  Res,
  Headers,
  HttpStatus,
  Logger,
  RawBodyRequest,
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiExcludeEndpoint,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { Request, Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { MessengerBotService } from './messenger-bot.service';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { CurrentUser } from '@modules/auth/decorators/current-user.decorator';
import { UsersService } from '@modules/users/users.service';
import { ChatbotRepository } from '@modules/chatbot/chatbot.repository';

/**
 * Messenger Bot Controller
 * Handles Facebook Messenger webhook endpoints
 */
@ApiTags('messenger-bot')
@Controller('messenger-bot')
export class MessengerBotController {
  private readonly logger = new Logger(MessengerBotController.name);
  private readonly verifyToken: string;

  constructor(
    private readonly messengerBotService: MessengerBotService,
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
    private readonly chatbotRepository: ChatbotRepository,
  ) {
    this.verifyToken = this.configService.get<string>('MESSENGER_VERIFY_TOKEN');
  }

  /**
   * GET /messenger-bot/webhook
   * Webhook verification endpoint (required by Facebook)
   */
  @Get('webhook')
  @ApiOperation({ summary: 'Verify Messenger webhook' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Webhook verified' })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Verification failed',
  })
  verifyWebhook(@Query() query: any, @Res() res: Response) {
    const mode = query['hub.mode'];
    const token = query['hub.verify_token'];
    const challenge = query['hub.challenge'];

    this.logger.log(`Webhook verification: mode=${mode}, token=${token}`);

    // Check the mode and token
    if (mode === 'subscribe' && token === this.verifyToken) {
      this.logger.log('WEBHOOK_VERIFIED');
      res.status(200).send(challenge);
    } else {
      this.logger.warn('Webhook verification failed');
      res.sendStatus(403);
    }
  }

  /**
   * POST /messenger-bot/webhook
   * Receive webhook events from Facebook
   */
  @Post('webhook')
  @ApiExcludeEndpoint() // Hide from Swagger (webhook endpoint)
  async receiveWebhook(
    @Body() body: any, // Use any to accept all Facebook webhook formats
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ) {
    // Verify signature if configured
    const signature = req.headers['x-hub-signature-256'] as string;
    if (signature && req.rawBody) {
      const isValid = this.messengerBotService.verifySignature(
        req.rawBody.toString(),
        signature,
      );
      if (!isValid) {
        this.logger.warn('Invalid webhook signature');
        return res.sendStatus(403);
      }
    }

    // Check if this is a page subscription
    if (body.object === 'page') {
      // Iterate over each entry (there may be multiple if batched)
      for (const entry of body.entry || []) {
        // Get the webhook events
        const webhookEvents = entry.messaging || [];

        // Process each event
        for (const event of webhookEvents) {
          this.logger.log(`Received event from ${event.sender?.id}`);

          // Process asynchronously to respond quickly
          this.messengerBotService.processWebhook(event).catch((error) => {
            this.logger.error('Error processing webhook:', error);
          });
        }
      }

      // Return 200 OK immediately
      res.status(200).send('EVENT_RECEIVED');
    } else {
      // Return 404 if not a page subscription
      res.sendStatus(404);
    }
  }

  /**
   * POST /messenger-bot/send
   * Send message to a user (for testing/admin)
   */
  @Post('send')
  @ApiOperation({ summary: 'Send message to Messenger user (admin)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Message sent' })
  async sendMessage(@Body() body: { recipientId: string; message: string }) {
    await this.messengerBotService.sendTextMessage(
      body.recipientId,
      body.message,
    );
    return { success: true, message: 'Message sent' };
  }

  /**
   * GET /messenger-bot/link/:token
   * Verify link token and return info (public endpoint)
   */
  @Get('link/:token')
  @ApiOperation({ summary: 'Verify Messenger link token' })
  @ApiParam({ name: 'token', description: 'The link token from Messenger' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Token valid' })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Token invalid or expired',
  })
  async verifyLinkToken(
    @Param('token') token: string,
  ): Promise<{ valid: boolean; expiresAt?: Date }> {
    const tokenInfo = await this.messengerBotService.verifyLinkToken(token);

    if (!tokenInfo) {
      throw new NotFoundException('Token không hợp lệ hoặc đã hết hạn');
    }

    return {
      valid: true,
      expiresAt: tokenInfo.expiresAt,
    };
  }

  /**
   * POST /messenger-bot/link/:token
   * Complete account linking (requires authentication)
   */
  @Post('link/:token')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Complete Messenger account linking' })
  @ApiParam({ name: 'token', description: 'The link token from Messenger' })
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
        'Vui lòng đăng nhập để liên kết Messenger',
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

      this.logger.log(`Completing Messenger link for user ${user.userId}`);

      const success = await this.messengerBotService.completeLinking(
        token,
        user.userId,
      );

      if (!success) {
        throw new BadRequestException('Token không hợp lệ hoặc đã hết hạn');
      }

      return {
        success: true,
        message: 'Liên kết Messenger thành công!',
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
        'Vui lòng đăng nhập để liên kết Messenger',
      );
    }
  }

  /**
   * GET /messenger-bot/status
   * Check if Messenger is linked to user account
   */
  @Get('status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Check Messenger link status' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Link status returned' })
  async getMessengerStatus(
    @CurrentUser() user: any,
  ): Promise<{ linked: boolean; linkedEmail?: string; linkedName?: string }> {
    const session = await this.chatbotRepository.findByUserIdAndPlatform(
      user.userId,
      'messenger',
    );
    if (session && session.isActive && session.user) {
      return {
        linked: true,
        linkedEmail: session.user.email,
        linkedName: session.user.fullName,
      };
    }
    return { linked: false };
  }

  /**
   * DELETE /messenger-bot/unlink
   * Unlink Messenger account from user
   */
  @Delete('unlink')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Unlink Messenger account' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Account unlinked' })
  async unlinkMessenger(
    @CurrentUser() user: any,
  ): Promise<{ success: boolean; message: string }> {
    await this.chatbotRepository.deleteByUserIdAndPlatform(
      'messenger',
      user.userId,
    );
    return {
      success: true,
      message: 'Đã hủy liên kết Messenger',
    };
  }
}
