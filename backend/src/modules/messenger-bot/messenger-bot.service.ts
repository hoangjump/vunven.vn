import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import { ChatbotService } from '@modules/chatbot/chatbot.service';
import { ChatbotRepository } from '@modules/chatbot/chatbot.repository';
import { FacebookAuthService } from '@modules/facebook-auth/facebook-auth.service';
import { UsersService } from '@modules/users/users.service';
import { ShopeeService } from '@modules/shopee/shopee.service';
import { UrlShortenerService } from '@modules/url-shortener/url-shortener.service';
import { MessagingEvent } from './dto';
import { MessengerBotRepository } from './messenger-bot.repository';
import { MessengerLinkToken } from './entities/messenger-link-token.entity';

/**
 * Messenger Bot Service
 * Handles Facebook Messenger webhook events and responses
 */
@Injectable()
export class MessengerBotService implements OnModuleInit {
  private readonly logger = new Logger(MessengerBotService.name);
  private readonly graphApiUrl = 'https://graph.facebook.com/v18.0';
  private readonly pageAccessToken: string;
  private readonly appSecret: string;

  constructor(
    private readonly chatbotService: ChatbotService,
    private readonly chatbotRepository: ChatbotRepository,
    private readonly messengerBotRepository: MessengerBotRepository,
    private readonly facebookAuthService: FacebookAuthService,
    private readonly usersService: UsersService,
    private readonly shopeeService: ShopeeService,
    private readonly urlShortenerService: UrlShortenerService,
    private readonly configService: ConfigService,
  ) {
    this.pageAccessToken = this.configService.get<string>(
      'FACEBOOK_PAGE_ACCESS_TOKEN',
    );
    this.appSecret = this.configService.get<string>('FACEBOOK_APP_SECRET');
  }

  /**
   * Initialize module - setup Get Started button and persistent menu
   */
  async onModuleInit(): Promise<void> {
    await this.setupGetStartedButton();
    await this.setupPersistentMenu();
  }

  /**
   * Setup Get Started button (required before persistent menu)
   */
  async setupGetStartedButton(): Promise<void> {
    if (!this.pageAccessToken) {
      return;
    }

    try {
      const payload = {
        get_started: {
          payload: 'GET_STARTED',
        },
      };

      const response = await fetch(
        `${this.graphApiUrl}/me/messenger_profile?access_token=${this.pageAccessToken}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      );

      const data = await response.json();

      if (data.result === 'success') {
        this.logger.log('✅ Get Started button setup successfully');
      } else {
        this.logger.error(
          `Failed to setup Get Started button: ${JSON.stringify(data)}`,
        );
      }
    } catch (error) {
      this.logger.error(
        `Error setting up Get Started button: ${error.message}`,
      );
    }
  }

  /**
   * Setup Messenger Persistent Menu
   */
  async setupPersistentMenu(): Promise<void> {
    if (!this.pageAccessToken) {
      this.logger.warn(
        'FACEBOOK_PAGE_ACCESS_TOKEN not configured, skipping persistent menu setup',
      );
      return;
    }

    try {
      const menuPayload = {
        persistent_menu: [
          {
            locale: 'default',
            composer_input_disabled: false,
            call_to_actions: [
              {
                type: 'postback',
                title: '🛒 Mua sắm nhận hạt gạo',
                payload: 'SHOP',
              },
              {
                type: 'postback',
                title: '💰 Tích hạt gạo của tôi',
                payload: 'BALANCE',
              },
              {
                type: 'postback',
                title: '🎁 Nhận tích hạt gạo',
                payload: 'REFERRAL',
              },
              {
                type: 'postback',
                title: '📞 Hỗ trợ',
                payload: 'SUPPORT',
              },
              {
                type: 'postback',
                title: '� Tài khoản',
                payload: 'LOGIN',
              },
            ],
          },
        ],
      };

      const response = await fetch(
        `${this.graphApiUrl}/me/messenger_profile?access_token=${this.pageAccessToken}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(menuPayload),
        },
      );

      const data = await response.json();

      if (data.result === 'success') {
        this.logger.log('✅ Persistent menu setup successfully');
      } else {
        this.logger.error(
          `Failed to setup persistent menu: ${JSON.stringify(data)}`,
        );
      }
    } catch (error) {
      this.logger.error(`Error setting up persistent menu: ${error.message}`);
    }
  }

  /**
   * Process incoming webhook event
   */
  async processWebhook(event: MessagingEvent): Promise<void> {
    const senderPsid = event.sender.id;
    this.logger.log(
      `Processing webhook for sender: ${senderPsid}, type: ${event.message ? 'message' : event.postback ? 'postback' : 'other'}`,
    );

    try {
      if (event.message) {
        await this.handleMessage(senderPsid, event.message);
      } else if (event.postback) {
        await this.handlePostback(senderPsid, event.postback);
      } else if (event.account_linking) {
        await this.handleAccountLinking(senderPsid, event.account_linking);
      }
      this.logger.log(`Webhook processed successfully for ${senderPsid}`);
    } catch (error) {
      this.logger.error(
        `Error processing webhook for ${senderPsid}: ${error.message}`,
        error.stack,
      );
      await this.sendTextMessage(
        senderPsid,
        '❌ Đã xảy ra lỗi. Vui lòng thử lại sau.',
      ).catch(() => {});
    }
  }

  /**
   * Handle incoming text message
   */
  private async handleMessage(senderPsid: string, message: any): Promise<void> {
    const text = message.text?.trim();
    const textLower = text?.toLowerCase();

    // Handle quick reply
    if (message.quick_reply?.payload) {
      await this.handleQuickReply(senderPsid, message.quick_reply.payload);
      return;
    }

    // Check if user is logged in
    let isLoggedIn = await this.chatbotService.isLoggedIn(
      'messenger',
      senderPsid,
    );

    // If not logged in, try to auto-link via Facebook ID
    if (!isLoggedIn) {
      isLoggedIn = await this.tryAutoLinkByFacebookId(senderPsid);
    }

    // Check if message contains a product link (Shopee, Lazada, TikTok)
    if (text) {
      const linkResult = this.extractProductLink(text);
      if (linkResult) {
        if (!isLoggedIn) {
          await this.sendLoginRequired(senderPsid);
          await this.sendTextMessage(
            senderPsid,
            '💡 Đăng nhập để tôi tạo link nhận hạt gạo cho bạn nhé!',
          );
        } else {
          await this.convertAndSendLink(
            senderPsid,
            linkResult.url,
            linkResult.platform,
          );
        }
        return;
      }
    }

    // Process text commands
    if (textLower) {
      await this.processCommand(senderPsid, textLower, isLoggedIn);
    } else {
      // Send menu
      await this.sendMenu(senderPsid, isLoggedIn);
    }
  }

  /**
   * Try to auto-link user by checking if their Facebook ID exists in users table
   * This works when user has logged in via Facebook on web/app before
   */
  private async tryAutoLinkByFacebookId(senderPsid: string): Promise<boolean> {
    try {
      // Get Facebook user profile from PSID
      const profile = await this.getFacebookUserProfile(senderPsid);
      if (!profile?.id) return false;

      // Check if this Facebook ID exists in users table
      const user = await this.usersService.findByFacebookId(profile.id);
      if (!user) return false;

      // User found! Auto-link this Messenger PSID to the user
      const existingSession = await this.chatbotRepository.findByPlatformUserId(
        'messenger',
        senderPsid,
      );

      if (existingSession) {
        await this.chatbotRepository.update(existingSession.id, {
          userId: user.userId,
          isActive: true,
        });
      } else {
        await this.chatbotRepository.create({
          platform: 'messenger',
          platformUserId: senderPsid,
          userId: user.userId,
          isActive: true,
        });
      }

      this.logger.log(
        `Auto-linked Messenger PSID ${senderPsid} to user ${user.userId} via Facebook ID`,
      );

      // Send welcome back message
      await this.sendTextMessage(
        senderPsid,
        `✅ Chào mừng ${user.fullName}! Tài khoản Vun Vén của bạn đã được liên kết tự động.`,
      );

      return true;
    } catch (error) {
      this.logger.error('Auto-link by Facebook ID failed:', error);
      return false;
    }
  }

  /**
   * Get Facebook user profile from PSID
   */
  private async getFacebookUserProfile(
    psid: string,
  ): Promise<{ id: string; name?: string } | null> {
    if (!this.pageAccessToken) return null;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5s timeout

      const response = await fetch(
        `${this.graphApiUrl}/${psid}?fields=id,name&access_token=${this.pageAccessToken}`,
        { signal: controller.signal },
      );

      clearTimeout(timeoutId);

      if (!response.ok) return null;

      return await response.json();
    } catch (error) {
      this.logger.warn(
        `Failed to get Facebook user profile for ${psid}: ${error.message}`,
      );
      return null;
    }
  }

  /**
   * Handle postback button click
   */
  private async handlePostback(
    senderPsid: string,
    postback: any,
  ): Promise<void> {
    const payload = postback.payload;
    await this.handleQuickReply(senderPsid, payload);
  }

  /**
   * Handle quick reply selection
   */
  private async handleQuickReply(
    senderPsid: string,
    payload: string,
  ): Promise<void> {
    const isLoggedIn = await this.chatbotService.isLoggedIn(
      'messenger',
      senderPsid,
    );

    switch (payload) {
      case 'GET_STARTED':
      case 'MENU':
        await this.sendMenu(senderPsid, isLoggedIn);
        break;

      case 'LOGIN':
        if (isLoggedIn) {
          // Already logged in - show account info
          await this.sendAccountInfo(senderPsid);
        } else {
          await this.sendLoginButton(senderPsid);
        }
        break;

      case 'SHOP':
        if (!isLoggedIn) {
          await this.sendLoginRequired(senderPsid);
        } else {
          await this.sendMerchantList(senderPsid);
        }
        break;

      case 'BALANCE':
        if (!isLoggedIn) {
          await this.sendLoginRequired(senderPsid);
        } else {
          await this.sendBalance(senderPsid);
        }
        break;

      case 'HELP':
        await this.sendHelp(senderPsid);
        break;

      case 'SUPPORT':
        await this.sendSupport(senderPsid);
        break;

      case 'REFERRAL':
        if (!isLoggedIn) {
          await this.sendLoginRequired(senderPsid);
        } else {
          await this.sendReferralInfo(senderPsid);
        }
        break;

      case 'UNLINK':
        if (isLoggedIn) {
          await this.unlinkAccount(senderPsid);
        } else {
          await this.sendTextMessage(senderPsid, '⚠️ Bạn chưa đăng nhập.');
          await this.sendMenu(senderPsid, false);
        }
        break;

      default:
        await this.sendMenu(senderPsid, isLoggedIn);
    }
  }

  /**
   * Handle Facebook Account Linking callback
   */
  private async handleAccountLinking(
    senderPsid: string,
    accountLinking: any,
  ): Promise<void> {
    if (accountLinking.status === 'linked') {
      const authCode = accountLinking.authorization_code;

      // Find Facebook auth by auth code (you'd need to implement this)
      // For now, we'll assume the auth code contains the Facebook ID
      const fbAuth = await this.facebookAuthService.findByFacebookId(authCode);

      if (fbAuth) {
        // Create chatbot session
        await this.chatbotRepository.create({
          platform: 'messenger',
          platformUserId: senderPsid,
          userId: fbAuth.userId,
          isActive: true,
        });

        await this.sendTextMessage(
          senderPsid,
          '✅ Đăng nhập thành công! Bạn có thể sử dụng đầy đủ tính năng của Vun Vén.',
        );
        await this.sendMenu(senderPsid, true);
      }
    } else if (accountLinking.status === 'unlinked') {
      await this.chatbotRepository.deleteByPlatformUserId(
        'messenger',
        senderPsid,
      );
      await this.sendTextMessage(
        senderPsid,
        '👋 Bạn đã đăng xuất. Hẹn gặp lại!',
      );
    }
  }

  /**
   * Process text command
   */
  private async processCommand(
    senderPsid: string,
    text: string,
    isLoggedIn: boolean,
  ): Promise<void> {
    // Number commands
    if (text === '1' || text.includes('đăng nhập') || text.includes('login')) {
      if (isLoggedIn) {
        await this.sendMenu(senderPsid, true);
      } else {
        await this.sendLoginButton(senderPsid);
      }
      return;
    }

    if (text === '2' || text.includes('mua sắm') || text.includes('shop')) {
      if (!isLoggedIn) {
        await this.sendLoginRequired(senderPsid);
      } else {
        await this.sendMerchantList(senderPsid);
      }
      return;
    }

    if (
      text === '3' ||
      text.includes('tích hạt gạo') ||
      text.includes('balance') ||
      text.includes('số dư')
    ) {
      if (!isLoggedIn) {
        await this.sendLoginRequired(senderPsid);
      } else {
        await this.sendBalance(senderPsid);
      }
      return;
    }

    if (text === '4' || text.includes('hướng dẫn') || text.includes('help')) {
      await this.sendHelp(senderPsid);
      return;
    }

    if (
      text.includes('hỗ trợ') ||
      text.includes('support') ||
      text.includes('liên hệ')
    ) {
      await this.sendSupport(senderPsid);
      return;
    }

    if (text === 'menu' || text.includes('trở về')) {
      await this.sendMenu(senderPsid, isLoggedIn);
      return;
    }

    // Unknown command - show menu
    await this.sendTextMessage(
      senderPsid,
      '🤔 Tôi không hiểu. Hãy chọn một trong các tùy chọn bên dưới:',
    );
    await this.sendMenu(senderPsid, isLoggedIn);
  }

  /**
   * Send menu with quick replies
   */
  async sendMenu(senderPsid: string, isLoggedIn: boolean): Promise<void> {
    const menuText = this.chatbotService.generateMenuText(isLoggedIn);

    const quickReplies = isLoggedIn
      ? [
          { content_type: 'text', title: '🛒 Mua sắm', payload: 'SHOP' },
          { content_type: 'text', title: '💰 Tích điểm', payload: 'BALANCE' },
          { content_type: 'text', title: '📚 Hướng dẫn', payload: 'HELP' },
          { content_type: 'text', title: '🔓 Hủy liên kết', payload: 'UNLINK' },
        ]
      : [
          {
            content_type: 'text',
            title: '🔐 Đăng nhập/Đăng ký',
            payload: 'LOGIN',
          },
          { content_type: 'text', title: '📞 Hỗ trợ', payload: 'SUPPORT' },
        ];

    await this.sendQuickReply(senderPsid, menuText, quickReplies);
  }

  /**
   * Send login button - uses secure link token flow
   */
  async sendLoginButton(senderPsid: string): Promise<void> {
    // Use the new secure link flow
    await this.sendLinkButton(senderPsid);
  }

  /**
   * Send login required message
   */
  async sendLoginRequired(senderPsid: string): Promise<void> {
    await this.sendTextMessage(
      senderPsid,
      '⚠️ Bạn cần đăng nhập để sử dụng tính năng này.',
    );
    await this.sendLoginButton(senderPsid);
  }

  /**
   * Unlink Messenger account
   */
  async unlinkAccount(senderPsid: string): Promise<void> {
    try {
      await this.chatbotRepository.deleteByPlatformUserId(
        'messenger',
        senderPsid,
      );
      await this.sendTextMessage(
        senderPsid,
        `🔓 Đã hủy liên kết thành công!

Tài khoản Messenger của bạn đã được hủy liên kết khỏi Vun Vén.

💡 Bạn có thể liên kết lại bất cứ lúc nào bằng cách nhấn "👤 Tài khoản" ở menu bên dưới.`,
      );
      // Send menu for non-logged in user
      await this.sendMenu(senderPsid, false);
    } catch (error) {
      this.logger.error('Error unlinking Messenger account:', error);
      await this.sendTextMessage(
        senderPsid,
        '❌ Có lỗi xảy ra. Vui lòng thử lại sau.',
      );
    }
  }

  /**
   * Send merchant list
   */
  async sendMerchantList(senderPsid: string): Promise<void> {
    const merchants = await this.chatbotService.getTopMerchants(10);
    const message = this.chatbotService.generateMerchantListMessage(merchants);

    // Send as generic template for better UX
    if (merchants.length > 0) {
      const elements = merchants.slice(0, 10).map((merchant) => ({
        title: merchant.name,
        subtitle: `💰 Hạt gạo thưởng: ${merchant.cashbackRate}%`,
        image_url: merchant.logoUrl || 'https://vunven.vn/default-merchant.png',
        default_action: {
          type: 'web_url',
          url: merchant.affiliateUrl || 'https://vunven.vn',
          webview_height_ratio: 'full',
        },
        buttons: [
          {
            type: 'web_url',
            url: merchant.affiliateUrl || 'https://vunven.vn',
            title: 'Mua sắm ngay',
          },
        ],
      }));

      await this.sendGenericTemplate(senderPsid, elements);
    } else {
      await this.sendTextMessage(senderPsid, message);
    }
  }

  /**
   * Send user balance
   */
  async sendBalance(senderPsid: string): Promise<void> {
    const session = await this.chatbotRepository.findByPlatformUserId(
      'messenger',
      senderPsid,
    );

    if (!session) {
      await this.sendLoginRequired(senderPsid);
      return;
    }

    const { balance, pendingBalance } =
      await this.chatbotService.getUserBalance(session.userId);
    const message = this.chatbotService.generateBalanceMessage(
      balance,
      pendingBalance,
    );

    await this.sendTextMessage(senderPsid, message);
    await this.sendQuickReply(senderPsid, 'Bạn muốn làm gì tiếp theo?', [
      { content_type: 'text', title: '🛒 Mua sắm', payload: 'SHOP' },
      { content_type: 'text', title: '📱 Menu', payload: 'MENU' },
    ]);
  }

  /**
   * Send help message
   */
  async sendHelp(senderPsid: string): Promise<void> {
    const message = this.chatbotService.generateHelpMessage();
    await this.sendTextMessage(senderPsid, message);
  }

  /**
   * Send support info
   */
  async sendSupport(senderPsid: string): Promise<void> {
    await this.sendTextMessage(
      senderPsid,
      `📞 Liên hệ hỗ trợ VunVen:

� Chat hỗ trợ: https://t.me/vunven_group
📧 Email: vanhoang.forwork@gmail.com
🛟 Fanpage: https://www.facebook.com/vunven.vn/

⏰ Thời gian hỗ trợ: 8:00 - 22:00 (T2-CN)`,
    );
  }

  /**
   * Send referral info
   */
  async sendReferralInfo(senderPsid: string): Promise<void> {
    const session = await this.chatbotRepository.findByPlatformUserId(
      'messenger',
      senderPsid,
    );
    if (!session?.userId) {
      await this.sendLoginRequired(senderPsid);
      return;
    }

    const user = await this.usersService.findById(session.userId);
    if (!user) {
      await this.sendLoginRequired(senderPsid);
      return;
    }

    const referralCode = (user as any).referralCode || `U${session.userId}`;
    const referralLink = `https://vunven.vn/ref/${referralCode}`;

    await this.sendTextMessage(
      senderPsid,
      `🎁 Mã giới thiệu của bạn:

📋 Mã code: ${referralCode}
🔗 Link giới thiệu:
${referralLink}

💰 Khi bạn bè đăng ký qua link của bạn:
• Bạn nhận thưởng khi họ có đơn đầu tiên
• Bạn bè được ưu đãi đặc biệt

📢 Chia sẻ link ngay để nhận thưởng!`,
    );
  }

  /**
   * Send account info for logged in users
   */
  async sendAccountInfo(senderPsid: string): Promise<void> {
    const session = await this.chatbotRepository.findByPlatformUserId(
      'messenger',
      senderPsid,
    );
    if (!session?.userId) {
      await this.sendLoginButton(senderPsid);
      return;
    }

    const user = await this.usersService.findById(session.userId);
    if (!user) {
      await this.sendLoginButton(senderPsid);
      return;
    }

    const userName = (user as any).fullName || 'Bạn';
    const maskedEmail = (user as any).email
      ? this.maskEmail((user as any).email)
      : '';
    const referralCode = (user as any).referralCode || `U${session.userId}`;
    const { balance, pendingBalance } =
      await this.chatbotService.getUserBalance(session.userId);

    await this.sendTextMessage(
      senderPsid,
      `✅ Bạn đã đăng nhập rồi!

👤 Thông tin tài khoản
📧 Email: ${maskedEmail}
👤 Tên: ${userName}
📋 Mã giới thiệu: ${referralCode}

💰 Số dư:
├ Khả dụng: ${balance.toLocaleString('vi-VN')}đ
└ Tổng đã nhận: ${pendingBalance.toLocaleString('vi-VN')}đ`,
    );

    // Send menu with unlink option
    await this.sendMenu(senderPsid, true);
  }

  /**
   * Send text message via Send API
   */
  async sendTextMessage(recipientId: string, text: string): Promise<void> {
    const messageData = {
      recipient: { id: recipientId },
      message: { text },
    };

    await this.callSendApi(messageData);
  }

  /**
   * Send quick reply message
   */
  async sendQuickReply(
    recipientId: string,
    text: string,
    quickReplies: any[],
  ): Promise<void> {
    const messageData = {
      recipient: { id: recipientId },
      message: {
        text,
        quick_replies: quickReplies,
      },
    };

    await this.callSendApi(messageData);
  }

  /**
   * Send generic template (carousel)
   */
  async sendGenericTemplate(
    recipientId: string,
    elements: any[],
  ): Promise<void> {
    const messageData = {
      recipient: { id: recipientId },
      message: {
        attachment: {
          type: 'template',
          payload: {
            template_type: 'generic',
            elements,
          },
        },
      },
    };

    await this.callSendApi(messageData);
  }

  /**
   * Call Facebook Send API
   */
  private async callSendApi(messageData: any): Promise<void> {
    if (!this.pageAccessToken) {
      this.logger.error(
        'FACEBOOK_PAGE_ACCESS_TOKEN not configured - cannot send message',
      );
      return;
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

      this.logger.debug(`Sending message to ${messageData.recipient?.id}`);

      const response = await fetch(
        `${this.graphApiUrl}/me/messages?access_token=${this.pageAccessToken}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(messageData),
          signal: controller.signal,
        },
      );

      clearTimeout(timeoutId);

      if (!response.ok) {
        const error = await response.json();
        this.logger.error(
          `Send API error for ${messageData.recipient?.id}:`,
          error,
        );
      } else {
        this.logger.debug(
          `Message sent successfully to ${messageData.recipient?.id}`,
        );
      }
    } catch (error) {
      this.logger.error(
        `Send API request failed for ${messageData.recipient?.id}: ${error.message}`,
      );
    }
  }

  /**
   * Generate a secure link token for account linking
   * @param psid Messenger Page-scoped User ID
   * @returns The generated token and link URL
   */
  async generateLinkToken(
    psid: string,
  ): Promise<{ token: string; linkUrl: string }> {
    // Delete any existing tokens for this PSID
    await this.messengerBotRepository.deleteByPsid(psid);

    // Generate secure random token
    const token = randomBytes(32).toString('hex');

    // Set expiration (15 minutes from now)
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    // Save to database
    await this.messengerBotRepository.createLinkToken(psid, token, expiresAt);

    // Generate link URL
    const frontendUrl =
      this.configService.get<string>('FRONTEND_URL') || 'https://vunven.vn';
    const linkUrl = `${frontendUrl}/connect/messenger?token=${token}`;

    this.logger.log(`Generated link token for PSID ${psid}`);

    return { token, linkUrl };
  }

  /**
   * Verify link token and return link info
   * @param token The token to verify
   * @returns Token info if valid, null otherwise
   */
  async verifyLinkToken(
    token: string,
  ): Promise<{ psid: string; expiresAt: Date } | null> {
    const linkToken = await this.messengerBotRepository.findValidToken(token);

    if (!linkToken) {
      this.logger.warn(
        `Invalid or expired link token: ${token.substring(0, 10)}...`,
      );
      return null;
    }

    return {
      psid: linkToken.psid,
      expiresAt: linkToken.expiresAt,
    };
  }

  /**
   * Complete account linking - link Messenger PSID to user account
   * @param token The link token
   * @param userId The user ID to link to
   * @returns Success status
   */
  async completeLinking(token: string, userId: number): Promise<boolean> {
    const linkToken = await this.messengerBotRepository.findValidToken(token);

    if (!linkToken) {
      this.logger.warn(
        `Cannot complete linking - invalid token: ${token.substring(0, 10)}...`,
      );
      return false;
    }

    try {
      // Mark token as used
      await this.messengerBotRepository.markAsUsed(linkToken.id, userId);

      // Create or update chatbot session
      const existingSession = await this.chatbotRepository.findByPlatformUserId(
        'messenger',
        linkToken.psid,
      );

      if (existingSession) {
        await this.chatbotRepository.update(existingSession.id, {
          userId,
          isActive: true,
        });
      } else {
        await this.chatbotRepository.create({
          platform: 'messenger',
          platformUserId: linkToken.psid,
          userId,
          isActive: true,
        });
      }

      // Get user info to send personalized message
      const user = await this.usersService.findById(userId);
      const userName = user?.fullName || 'bạn';
      const maskedEmail = user?.email ? this.maskEmail(user.email) : '';
      const { balance, pendingBalance } =
        await this.chatbotService.getUserBalance(userId);

      // Send success message to Messenger
      await this.sendTextMessage(
        linkToken.psid,
        `✅ Liên kết thành công!\n\n👤 Tài khoản: ${userName}${maskedEmail ? `\n📧 Email: ${maskedEmail}` : ''}\n\n💰 Số dư khả dụng: ${balance.toLocaleString('vi-VN')}đ\n⏳ Đang chờ: ${pendingBalance.toLocaleString('vi-VN')}đ\n\n🎉 Giờ bạn có thể sử dụng đầy đủ tính năng!\nGửi link Shopee để nhận hạt gạo nhé! 🛒`,
      );

      // Send menu
      await this.sendMenu(linkToken.psid, true);

      this.logger.log(
        `Successfully linked PSID ${linkToken.psid} to user ${userId}`,
      );

      return true;
    } catch (error) {
      this.logger.error(
        `Error completing linking: ${error.message}`,
        error.stack,
      );
      return false;
    }
  }

  /**
   * Send link button with secure token URL
   */
  async sendLinkButton(senderPsid: string): Promise<void> {
    const { linkUrl } = await this.generateLinkToken(senderPsid);

    const messageData = {
      recipient: { id: senderPsid },
      message: {
        attachment: {
          type: 'template',
          payload: {
            template_type: 'button',
            text: '🔐 Để sử dụng đầy đủ tính năng VunVen, vui lòng đăng nhập hoặc đăng ký tài khoản.\n\n✨ Đã có tài khoản → Đăng nhập\n✨ Chưa có → Đăng ký miễn phí\n\n⏰ Link có hiệu lực trong 15 phút',
            buttons: [
              {
                type: 'web_url',
                url: linkUrl,
                title: '🔐 Đăng nhập/Đăng ký',
                webview_height_ratio: 'full',
                messenger_extensions: false,
              },
            ],
          },
        },
      },
    };

    await this.callSendApi(messageData);
  }

  /**
   * Extract product link from text message
   * Supports: Shopee, Lazada, TikTok Shop
   */
  private extractProductLink(
    text: string,
  ): { url: string; platform: 'shopee' | 'lazada' | 'tiktok' } | null {
    if (!text) return null;

    // Clean zero-width characters
    const cleanText = text.replace(/[\u200B-\u200D\uFEFF\u2060]/g, '');

    const patterns = [
      // Shopee patterns
      {
        regex:
          /(https?:\/\/(?:s\.shopee\.vn|shopee\.vn|vn\.xiapibuy\.com)[^\s]+)/i,
        platform: 'shopee' as const,
      },
      { regex: /(https?:\/\/(?:shp\.ee)[^\s]+)/i, platform: 'shopee' as const },
      // Lazada patterns
      {
        regex: /(https?:\/\/(?:s\.lazada\.vn|lazada\.vn)[^\s]+)/i,
        platform: 'lazada' as const,
      },
      // TikTok Shop patterns
      {
        regex: /(https?:\/\/(?:vn\.tiktok\.com|tiktok\.com)[^\s]+)/i,
        platform: 'tiktok' as const,
      },
    ];

    for (const { regex, platform } of patterns) {
      const match = cleanText.match(regex);
      if (match) {
        return { url: match[1], platform };
      }
    }

    return null;
  }

  /**
   * Convert product link to affiliate link and send to user
   */
  private async convertAndSendLink(
    senderPsid: string,
    originalUrl: string,
    platform: 'shopee' | 'lazada' | 'tiktok',
  ): Promise<void> {
    try {
      // Clean URL
      const cleanUrl = originalUrl
        .replace(/[\u200B-\u200D\uFEFF\u2060]/g, '')
        .trim();

      // Get user info from chatbot session
      const session = await this.chatbotRepository.findByPlatformUserId(
        'messenger',
        senderPsid,
      );
      if (!session || !session.userId) {
        await this.sendTextMessage(
          senderPsid,
          '❌ Không tìm thấy thông tin tài khoản. Vui lòng đăng nhập lại.',
        );
        return;
      }

      const user = await this.usersService.findById(session.userId);
      if (!user) {
        await this.sendTextMessage(
          senderPsid,
          '❌ Không tìm thấy tài khoản. Vui lòng đăng nhập lại.',
        );
        return;
      }

      // Send "đang xử lý" message
      await this.sendTextMessage(
        senderPsid,
        '⏳ Đang tạo link nhận hạt gạo và phân tích giá...',
      );

      // Currently only support Shopee
      if (platform !== 'shopee') {
        await this.sendTextMessage(
          senderPsid,
          `⚠️ Hiện tại bot chỉ hỗ trợ convert link Shopee.\n\n📱 Để convert link ${platform === 'lazada' ? 'Lazada' : 'TikTok Shop'}, vui lòng truy cập:\n👉 https://vunven.vn/generate-link`,
        );
        return;
      }

      // Generate affiliate link AND fetch price history in parallel
      const userRefCode =
        (user as any).referralCode || `U${(user as any).userId}`;
      this.logger.log(
        `[Messenger] Converting link for user ${(user as any).userId} (${userRefCode}): ${cleanUrl}`,
      );

      const [affiliateResult, priceHistoryResult] = await Promise.all([
        this.shopeeService.generateAffiliateLink(
          'vn',
          cleanUrl,
          userRefCode,
          'VunVen',
        ),
        this.shopeeService.fetchPriceHistory(cleanUrl),
      ]);

      if (!affiliateResult.success || !affiliateResult.shortLink) {
        await this.sendTextMessage(
          senderPsid,
          `❌ Không thể tạo link nhận hạt gạo.\n\n📝 Lý do: ${affiliateResult.message}\n\n💡 Thử lại sau hoặc truy cập: https://vunven.vn/generate-link`,
        );
        return;
      }

      // Shorten the affiliate link
      let finalShortUrl = affiliateResult.shortLink;
      try {
        const shortenedUrl = await this.urlShortenerService.create(
          (user as any).userId,
          {
            originalUrl: affiliateResult.shortLink,
            title:
              priceHistoryResult?.product?.name?.substring(0, 100) ||
              'Shopee Product',
          },
        );
        const shortUrlBase =
          this.configService.get<string>('SHORT_URL_BASE') ||
          'https://vunven.vn/s';
        finalShortUrl = `${shortUrlBase}/${shortenedUrl.shortCode}`;
        this.logger.log(`[Messenger] Shortened URL: ${finalShortUrl}`);
      } catch (err) {
        this.logger.warn(`[Messenger] Could not shorten URL: ${err.message}`);
      }

      // Send with chart if price history available
      if (priceHistoryResult?.success && priceHistoryResult?.product) {
        await this.sendProductWithChart(
          senderPsid,
          priceHistoryResult.product,
          priceHistoryResult.history,
          finalShortUrl,
          userRefCode,
        );
      } else {
        // Fallback: Send affiliate link with button only
        const messageData = {
          recipient: { id: senderPsid },
          message: {
            attachment: {
              type: 'template',
              payload: {
                template_type: 'button',
                text: `🎉 Link nhận hạt gạo đã sẵn sàng!\n\n💰 Hạt gạo thưởng lên đến 10%\n📱 Bấm nút bên dưới để mua sắm`,
                buttons: [
                  {
                    type: 'web_url',
                    url: finalShortUrl,
                    title: '🎁 Link Hoàn Tiền',
                    webview_height_ratio: 'full',
                  },
                ],
              },
            },
          },
        };

        await this.callSendApi(messageData);
      }

      this.logger.log(`[Messenger] Sent affiliate link to ${senderPsid}`);
    } catch (error) {
      this.logger.error(
        `[Messenger] Error converting link: ${error.message}`,
        error.stack,
      );
      await this.sendTextMessage(
        senderPsid,
        '❌ Có lỗi xảy ra. Vui lòng thử lại sau.',
      );
    }
  }

  /**
   * Send product info with price history chart (similar to Telegram)
   */
  private async sendProductWithChart(
    senderPsid: string,
    product: any,
    history: any,
    shortUrl: string,
    refCode: string,
  ): Promise<void> {
    // Helper to parse price string
    const parsePrice = (priceStr: any): number => {
      if (typeof priceStr === 'number') return priceStr;
      if (typeof priceStr === 'string') {
        return parseInt(priceStr.replace(/[.,]/g, ''), 10) || 0;
      }
      return 0;
    };

    // Extract product info
    const name = product.name || 'Sản phẩm Shopee';
    const currentPrice = parsePrice(product.price);
    const originalPrice =
      parsePrice(product.original_price || product.price_before_discount) ||
      currentPrice;
    const discount =
      originalPrice > currentPrice
        ? Math.round((1 - currentPrice / originalPrice) * 100)
        : 0;
    const rating = parseFloat(
      product.rating_avg ||
        product.rating_star ||
        product.item_rating?.rating_star ||
        0,
    );
    const sold = product.sold || product.historical_sold || 0;
    const location = product.shop_location || 'Việt Nam';

    // Calculate price stats from history
    let lowestPrice = currentPrice;
    let highestPrice = currentPrice;
    let priceChange = 0;
    const prices: number[] = [];
    const dates: string[] = [];

    if (
      history?.prices &&
      Array.isArray(history.prices) &&
      history.prices.length > 0
    ) {
      // Extract raw prices and dates
      const rawPrices = history.prices.map((p: any) => {
        if (typeof p === 'number') return p;
        return p.price || p.value || 0;
      });

      let rawDates: string[] = [];
      if (history.ts && Array.isArray(history.ts)) {
        rawDates = history.ts.map((ts: number) => {
          const d = new Date(ts);
          if (!isNaN(d.getTime())) {
            return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
          }
          return '';
        });
      }

      // Filter out invalid prices (0 or null) and their corresponding dates
      for (let i = 0; i < rawPrices.length; i++) {
        if (rawPrices[i] > 0) {
          prices.push(rawPrices[i]);
          if (rawDates[i]) {
            dates.push(rawDates[i]);
          }
        }
      }

      // Calculate stats from valid prices only
      if (prices.length > 0) {
        lowestPrice = Math.min(...prices);
        highestPrice = Math.max(...prices);
        const firstPrice = prices[0];
        priceChange =
          firstPrice > 0
            ? Math.round(((currentPrice - firstPrice) / firstPrice) * 100)
            : 0;
      }
    }

    // Generate chart image URL
    const chartUrl = this.generateChartImageUrl({
      name,
      currentPrice,
      originalPrice,
      lowestPrice,
      highestPrice,
      discount,
      rating,
      sold: this.formatNumber(sold),
      location,
      prices,
      dates,
      shortUrl,
      refCode,
    });

    // Format prices
    const formatPrice = (p: number) => p.toLocaleString('vi-VN') + 'đ';

    // Price status
    const priceStatus =
      priceChange === 0
        ? '📊 Giá ổn định'
        : priceChange > 0
          ? `📈 Tăng ${priceChange}% so với trước`
          : `📉 Giảm ${Math.abs(priceChange)}% so với trước`;

    // Send chart image first
    if (chartUrl) {
      await this.sendImageMessage(senderPsid, chartUrl);
    }

    // Then send caption with button
    const caption = `🛒 ${name.substring(0, 100)}${name.length > 100 ? '...' : ''}\n\n💰 ${formatPrice(currentPrice)}${discount > 0 ? ` (-${discount}%)` : ''}\n${priceStatus}\n\n📊 Nguồn: vunven.vn`;

    const messageData = {
      recipient: { id: senderPsid },
      message: {
        attachment: {
          type: 'template',
          payload: {
            template_type: 'button',
            text: caption,
            buttons: [
              {
                type: 'web_url',
                url: shortUrl,
                title: '🎁 Link Hoàn Tiền',
                webview_height_ratio: 'full',
              },
            ],
          },
        },
      },
    };

    await this.callSendApi(messageData);
  }

  /**
   * Send image message
   */
  private async sendImageMessage(
    senderPsid: string,
    imageUrl: string,
  ): Promise<void> {
    const messageData = {
      recipient: { id: senderPsid },
      message: {
        attachment: {
          type: 'image',
          payload: {
            url: imageUrl,
            is_reusable: false,
          },
        },
      },
    };

    await this.callSendApi(messageData);
  }

  /**
   * Generate chart image URL
   */
  private generateChartImageUrl(data: {
    name: string;
    currentPrice: number;
    originalPrice: number;
    lowestPrice: number;
    highestPrice: number;
    discount: number;
    rating: number;
    sold: string;
    location: string;
    prices: number[];
    dates: string[];
    shortUrl: string;
    refCode: string;
  }): string | null {
    try {
      const baseUrl =
        this.configService.get<string>('FRONTEND_URL') || 'https://vunven.vn';
      const params = new URLSearchParams({
        name: data.name.substring(0, 100),
        currentPrice: data.currentPrice.toString(),
        originalPrice: data.originalPrice.toString(),
        lowestPrice: data.lowestPrice.toString(),
        highestPrice: data.highestPrice.toString(),
        discount: data.discount.toString(),
        rating: data.rating.toString(),
        sold: data.sold,
        location: data.location,
        prices: JSON.stringify(data.prices.slice(-60)),
        dates: JSON.stringify(data.dates.slice(-60)),
        shortUrl: data.shortUrl,
        refCode: data.refCode,
      });

      return `${baseUrl}/api/chart/price-history?${params.toString()}`;
    } catch (error) {
      this.logger.error(
        `[Messenger] Error generating chart URL: ${error.message}`,
      );
      return null;
    }
  }

  /**
   * Format number with K/M suffix
   */
  private formatNumber(num: number): string {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  }

  /**
   * Mask email for display
   */
  private maskEmail(email: string): string {
    if (!email) return '';
    const [local, domain] = email.split('@');
    if (!local || !domain) return email;
    if (local.length <= 2) return `${local[0]}***@${domain}`;
    return `${local[0]}***${local[local.length - 1]}@${domain}`;
  }

  /**
   * Verify webhook signature
   */
  verifySignature(payload: string, signature: string): boolean {
    if (!this.appSecret) return true; // Skip verification if not configured

    const crypto = require('crypto');
    const expectedSignature = crypto
      .createHmac('sha256', this.appSecret)
      .update(payload)
      .digest('hex');

    return signature === `sha256=${expectedSignature}`;
  }
}
