import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import { ChatbotService } from '@modules/chatbot/chatbot.service';
import { ChatbotRepository } from '@modules/chatbot/chatbot.repository';
import { UsersRepository } from '@modules/users/users.repository';
import { ShopeeService } from '@modules/shopee/shopee.service';
import { UrlShortenerService } from '@modules/url-shortener/url-shortener.service';
import { TelegramBotRepository } from './telegram-bot.repository';
import { TelegramOpsService } from './telegram-ops.service';
import { TelegramWebhookDto } from './dto';
import { generateBase62 } from '@common/utils/base62.util';

/**
 * Telegram Bot Service
 * Handles Telegram webhook events and responses
 */
@Injectable()
export class TelegramBotService {
  private readonly logger = new Logger(TelegramBotService.name);
  private readonly botToken: string;
  private readonly apiUrl: string;
  private readonly linkCodeExpiry: number; // minutes
  private readonly linkCodeLength: number;

  constructor(
    private readonly chatbotService: ChatbotService,
    private readonly chatbotRepository: ChatbotRepository,
    private readonly usersRepository: UsersRepository,
    private readonly shopeeService: ShopeeService,
    private readonly urlShortenerService: UrlShortenerService,
    private readonly telegramRepository: TelegramBotRepository,
    private readonly configService: ConfigService,
    private readonly telegramOpsService: TelegramOpsService,
  ) {
    this.botToken = this.configService.get<string>('TELEGRAM_BOT_TOKEN');
    this.apiUrl = `https://api.telegram.org/bot${this.botToken}`;
    this.linkCodeExpiry = this.configService.get<number>(
      'TELEGRAM_LINK_CODE_EXPIRY_MINUTES',
      15,
    );
    this.linkCodeLength = this.configService.get<number>(
      'TELEGRAM_LINK_CODE_LENGTH',
      6,
    );
  }

  /**
   * Process incoming webhook update
   */
  async processWebhook(update: TelegramWebhookDto): Promise<void> {
    try {
      const handledByOps = await this.telegramOpsService.handleUpdate(update);
      if (handledByOps) return;

      if (update.message) {
        await this.handleMessage(update.message);
      } else if (update.callback_query) {
        await this.handleCallbackQuery(update.callback_query);
      }
    } catch (error) {
      this.logger.error('Error processing webhook:', error);
    }
  }

  /**
   * Handle incoming message
   */
  private async handleMessage(message: any): Promise<void> {
    const chatId = message.chat.id;
    const chatType = message.chat.type;
    const telegramUserId = message.from.id.toString();
    const text = message.text?.trim();
    const messageId = message.message_id;

    // Only allow private chats, ignore groups/channels
    if (chatType !== 'private') {
      // Optionally notify user in group (once)
      if (
        text &&
        (text.startsWith('/start') ||
          text.includes('shopee.vn') ||
          text.includes('shp.ee'))
      ) {
        await this.sendTextMessage(
          chatId,
          '🤖 Bot chỉ hoạt động trong tin nhắn riêng.\n\n👉 Nhắn trực tiếp cho @VunVenBot để sử dụng!',
        );
      }
      return;
    }

    // Handle /start command
    if (text === '/start') {
      await this.sendWelcome(chatId, telegramUserId);
      return;
    }

    // Check if user is logged in
    const isLoggedIn = await this.chatbotService.isLoggedIn(
      'telegram',
      telegramUserId,
    );

    // Process commands
    await this.processCommand(
      chatId,
      telegramUserId,
      text,
      isLoggedIn,
      messageId,
    );
  }

  /**
   * Handle callback query (inline button press)
   */
  private async handleCallbackQuery(callbackQuery: any): Promise<void> {
    const chatId = callbackQuery.message.chat.id;
    const telegramUserId = callbackQuery.from.id.toString();
    const data = callbackQuery.data;

    // Answer callback to remove loading state
    await this.answerCallbackQuery(callbackQuery.id);

    const isLoggedIn = await this.chatbotService.isLoggedIn(
      'telegram',
      telegramUserId,
    );

    // Process callback data
    await this.processCallback(chatId, telegramUserId, data, isLoggedIn);
  }

  /**
   * Process text command
   */
  private async processCommand(
    chatId: number,
    telegramUserId: string,
    text: string,
    isLoggedIn: boolean,
    messageId?: number,
  ): Promise<void> {
    const lowerText = text?.toLowerCase() || '';

    // Commands
    if (lowerText === '/menu' || lowerText === 'menu') {
      await this.sendMenu(chatId, isLoggedIn);
      return;
    }

    if (
      lowerText === '/login' ||
      lowerText === '1' ||
      lowerText.includes('đăng nhập')
    ) {
      if (isLoggedIn) {
        await this.sendTextMessage(chatId, '✅ Bạn đã đăng nhập rồi!');
        await this.sendMenu(chatId, true);
      } else {
        await this.sendLinkButton(chatId, telegramUserId);
      }
      return;
    }

    if (
      lowerText === '/shop' ||
      lowerText === '2' ||
      lowerText.includes('mua sắm')
    ) {
      if (!isLoggedIn) {
        await this.sendLoginRequired(chatId, telegramUserId);
      } else {
        await this.sendMerchantList(chatId);
      }
      return;
    }

    if (
      lowerText === '/balance' ||
      lowerText === '3' ||
      lowerText.includes('tích hạt gạo') ||
      lowerText.includes('số dư')
    ) {
      if (!isLoggedIn) {
        await this.sendLoginRequired(chatId, telegramUserId);
      } else {
        await this.sendBalance(chatId, telegramUserId);
      }
      return;
    }

    if (
      lowerText === '/help' ||
      lowerText === '4' ||
      lowerText.includes('hướng dẫn')
    ) {
      await this.sendHelp(chatId);
      return;
    }

    if (lowerText === '/support' || lowerText.includes('hỗ trợ')) {
      await this.sendSupport(chatId);
      return;
    }

    if (lowerText === '/logout' || lowerText.includes('đăng xuất')) {
      if (isLoggedIn) {
        await this.chatbotRepository.deleteByPlatformUserId(
          'telegram',
          telegramUserId,
        );
        await this.sendTextMessage(chatId, '👋 Bạn đã đăng xuất. Hẹn gặp lại!');
      } else {
        await this.sendTextMessage(chatId, '⚠️ Bạn chưa đăng nhập.');
      }
      return;
    }

    // Check if message contains a product link (Shopee, Lazada, TikTok)
    const linkResult = this.extractProductLink(text);
    if (linkResult) {
      if (!isLoggedIn) {
        await this.sendLoginRequired(chatId, telegramUserId);
        await this.sendTextMessage(
          chatId,
          '💡 Đăng nhập để tôi tạo link nhận hạt gạo cho bạn nhé!',
        );
      } else {
        await this.convertAndSendLink(
          chatId,
          telegramUserId,
          linkResult.url,
          linkResult.platform,
          messageId,
        );
      }
      return;
    }

    // Unknown command - show menu
    await this.sendTextMessage(chatId, '🤔 Tôi không hiểu. Chọn một tùy chọn:');
    await this.sendMenu(chatId, isLoggedIn);
  }

  /**
   * Process callback button data
   */
  private async processCallback(
    chatId: number,
    telegramUserId: string,
    data: string,
    isLoggedIn: boolean,
  ): Promise<void> {
    switch (data) {
      case 'menu':
        await this.sendMenu(chatId, isLoggedIn);
        break;
      case 'login':
        if (isLoggedIn) {
          await this.sendTextMessage(chatId, '✅ Bạn đã đăng nhập rồi!');
          await this.sendAccountInfo(chatId, telegramUserId);
        } else {
          await this.sendLinkButton(chatId, telegramUserId);
        }
        break;
      case 'account':
        if (!isLoggedIn) {
          await this.sendLoginRequired(chatId, telegramUserId);
        } else {
          await this.sendAccountInfo(chatId, telegramUserId);
        }
        break;
      case 'unlink':
        if (!isLoggedIn) {
          await this.sendTextMessage(chatId, '⚠️ Bạn chưa liên kết tài khoản.');
        } else {
          await this.unlinkAccount(chatId, telegramUserId);
        }
        break;
      case 'shop':
        if (!isLoggedIn) {
          await this.sendLoginRequired(chatId, telegramUserId);
        } else {
          await this.sendShoppingGuide(chatId);
        }
        break;
      case 'balance':
        if (!isLoggedIn) {
          await this.sendLoginRequired(chatId, telegramUserId);
        } else {
          await this.sendBalance(chatId, telegramUserId);
        }
        break;
      case 'referral':
        if (!isLoggedIn) {
          await this.sendLoginRequired(chatId, telegramUserId);
        } else {
          await this.sendReferralInfo(chatId, telegramUserId);
        }
        break;
      case 'help':
        await this.sendHelp(chatId);
        break;
      case 'support':
        await this.sendSupport(chatId);
        break;
      default:
        await this.sendMenu(chatId, isLoggedIn);
    }
  }

  /**
   * Send welcome message
   */
  async sendWelcome(chatId: number, telegramUserId: string): Promise<void> {
    const isLoggedIn = await this.chatbotService.isLoggedIn(
      'telegram',
      telegramUserId,
    );

    await this.sendTextMessage(
      chatId,
      `🎉 Chào mừng bạn đến với VunVen Bot!

VunVen giúp bạn nhận hạt gạo khi mua sắm online tại Shopee, Lazada, TikTok Shop.

${isLoggedIn ? '✅ Bạn đã đăng nhập.' : '👇 Chọn chức năng bên dưới:'}`,
    );

    await this.sendMenu(chatId, isLoggedIn);
  }

  /**
   * Send menu with inline keyboard
   */
  async sendMenu(chatId: number, isLoggedIn: boolean): Promise<void> {
    const menuText = this.chatbotService.generateMenuText(isLoggedIn);

    const keyboard = isLoggedIn
      ? {
          inline_keyboard: [
            [{ text: '🛒 Mua sắm nhận hạt gạo', callback_data: 'shop' }],
            [{ text: '💰 Tích hạt gạo của tôi', callback_data: 'balance' }],
            [{ text: '🎁 Nhận tích hạt gạo', callback_data: 'referral' }],
            [{ text: '📞 Hỗ trợ', callback_data: 'support' }],
            [{ text: '👤 Thông tin tài khoản', callback_data: 'account' }],
            [{ text: '🔓 Hủy liên kết', callback_data: 'unlink' }],
          ],
        }
      : {
          inline_keyboard: [
            [{ text: '🛒 Mua sắm nhận hạt gạo', callback_data: 'shop' }],
            [{ text: '💰 Tích hạt gạo của tôi', callback_data: 'balance' }],
            [{ text: '🎁 Nhận tích hạt gạo', callback_data: 'referral' }],
            [{ text: '📞 Hỗ trợ', callback_data: 'support' }],
            [{ text: '🔐 Đăng nhập/Đăng ký', callback_data: 'login' }],
          ],
        };

    await this.sendMessageWithKeyboard(chatId, menuText, keyboard);
  }

  /**
   * Send login code
   */
  async sendLoginCode(chatId: number, telegramUserId: string): Promise<void> {
    // Generate new code
    const code = generateBase62(this.linkCodeLength).toUpperCase();
    const expiresAt = new Date(Date.now() + this.linkCodeExpiry * 60 * 1000);

    // Delete old codes for this user
    await this.telegramRepository.deleteByTelegramUserId(telegramUserId);

    // Create new code with chatId for notification later
    await this.telegramRepository.createLinkCode(
      telegramUserId,
      code,
      expiresAt,
      chatId,
    );

    const frontendUrl =
      this.configService.get<string>('FRONTEND_URL') || 'https://vunven.vn';

    await this.sendTextMessage(
      chatId,
      `🔐 Mã liên kết Telegram của bạn:

📋 <code>${code}</code>

📱 Hướng dẫn:
1. Đăng nhập vào ${frontendUrl}
2. Vào Cài đặt → Liên kết Telegram
3. Nhập mã trên

⏰ Mã có hiệu lực trong ${this.linkCodeExpiry} phút.
⚠️ Mỗi mã chỉ dùng được 1 lần.`,
      { parse_mode: 'HTML' },
    );
  }

  /**
   * Generate a secure link token for account linking (like Messenger flow)
   * @param telegramUserId Telegram User ID
   * @param chatId Chat ID for notification
   * @returns The generated token and link URL
   */
  async generateLinkToken(
    telegramUserId: string,
    chatId: number,
  ): Promise<{ token: string; linkUrl: string }> {
    // Delete any existing tokens for this user
    await this.telegramRepository.deleteByTelegramUserId(telegramUserId);

    // Generate secure random token
    const token = randomBytes(32).toString('hex');

    // Set expiration (15 minutes from now)
    const expiresAt = new Date(Date.now() + this.linkCodeExpiry * 60 * 1000);

    // Save to database
    await this.telegramRepository.createLinkToken(
      telegramUserId,
      token,
      expiresAt,
      chatId,
    );

    // Generate link URL
    const frontendUrl =
      this.configService.get<string>('FRONTEND_URL') || 'https://vunven.vn';
    const linkUrl = `${frontendUrl}/connect/telegram?token=${token}`;

    this.logger.log(`Generated link token for Telegram user ${telegramUserId}`);

    return { token, linkUrl };
  }

  /**
   * Send link button with secure token URL (like Messenger flow)
   */
  async sendLinkButton(chatId: number, telegramUserId: string): Promise<void> {
    const { linkUrl } = await this.generateLinkToken(telegramUserId, chatId);
    const appBridgeUrl = `${linkUrl}&openApp=1`;

    await this.sendTextMessage(
      chatId,
      `🔐 Để sử dụng đầy đủ tính năng VunVen, vui lòng đăng nhập hoặc đăng ký tài khoản.

✨ Nếu đã có tài khoản → Đăng nhập
✨ Chưa có tài khoản → Đăng ký miễn phí

⏰ Link có hiệu lực trong ${this.linkCodeExpiry} phút.`,
      {
        reply_markup: {
          inline_keyboard: [
            [
              { text: '📱 Mở app VunVen', url: appBridgeUrl },
              { text: '🌐 Mở bằng web', url: linkUrl },
            ],
          ],
        },
      },
    );
  }

  /**
   * Verify link token and return link info
   * @param token The token to verify
   * @returns Token info if valid, null otherwise
   */
  async verifyLinkToken(token: string): Promise<{
    telegramUserId: string;
    chatId: number;
    expiresAt: Date;
  } | null> {
    const linkToken = await this.telegramRepository.findValidToken(token);

    if (!linkToken) {
      this.logger.warn(
        `Invalid or expired link token: ${token.substring(0, 10)}...`,
      );
      return null;
    }

    return {
      telegramUserId: linkToken.telegramUserId,
      chatId: linkToken.chatId,
      expiresAt: linkToken.expiresAt,
    };
  }

  /**
   * Complete account linking - link Telegram user to user account
   * @param token The link token
   * @param userId The user ID to link to
   * @returns Success status
   */
  async completeLinking(token: string, userId: number): Promise<boolean> {
    const linkToken = await this.telegramRepository.findValidToken(token);

    if (!linkToken) {
      this.logger.warn(
        `Invalid link token for completing link: ${token.substring(0, 10)}...`,
      );
      return false;
    }

    // Mark token as used
    await this.telegramRepository.markAsUsed(linkToken.id);

    // Deactivate any existing Telegram session for this user (prevent multiple active links)
    const oldSession = await this.chatbotRepository.findByUserIdAndPlatform(
      userId,
      'telegram',
    );
    if (oldSession && oldSession.platformUserId !== linkToken.telegramUserId) {
      await this.chatbotRepository.update(oldSession.id, { isActive: false });
    }

    // Check if session already exists for this Telegram account
    const existingSession = await this.chatbotRepository.findByPlatformUserId(
      'telegram',
      linkToken.telegramUserId,
    );

    if (existingSession) {
      // Update existing session
      await this.chatbotRepository.update(existingSession.id, {
        userId,
        isActive: true,
      });
    } else {
      // Create new session
      await this.chatbotRepository.create({
        platform: 'telegram',
        platformUserId: linkToken.telegramUserId,
        userId,
        isActive: true,
      });
    }

    // Send success notification to Telegram
    if (linkToken.chatId) {
      const userInfo = await this.getUserInfo(userId);
      const displayName = userInfo?.fullName || userInfo?.email || 'Bạn';
      const maskedEmail = userInfo?.email ? this.maskEmail(userInfo.email) : '';
      const { balance, pendingBalance } =
        await this.chatbotService.getUserBalance(userId);
      const formatXu = (amount: number) =>
        `${amount.toLocaleString('vi-VN')} hạt gạo`;

      await this.sendTextMessage(
        linkToken.chatId,
        `✅ <b>Liên kết thành công!</b>

👤 Tài khoản: ${displayName}${maskedEmail ? `\n📧 Email: ${maskedEmail}` : ''}

💰 Số dư khả dụng: ${formatXu(balance)}
⏳ Đang chờ: ${formatXu(pendingBalance)}

🎉 Giờ bạn có thể sử dụng đầy đủ tính năng!
Gửi link Shopee để nhận hạt gạo nhé! 🛒`,
        {
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [
              [
                { text: '🏪 Mua sắm', callback_data: 'shop' },
                { text: '💰 Số dư', callback_data: 'balance' },
              ],
              [{ text: '📱 Menu', callback_data: 'menu' }],
            ],
          },
        },
      );
    }

    this.logger.log(
      `Successfully linked Telegram user ${linkToken.telegramUserId} to user ${userId}`,
    );

    return true;
  }

  /**
   * Verify link code and create session
   */
  async verifyLinkCode(
    userId: number,
    code: string,
  ): Promise<{ success: boolean; message: string }> {
    const linkCode = await this.telegramRepository.findByCode(
      code.toUpperCase(),
    );

    if (!linkCode) {
      throw new BadRequestException('Mã không tồn tại');
    }

    if (linkCode.isUsed) {
      throw new BadRequestException('Mã đã được sử dụng');
    }

    if (new Date() > linkCode.expiresAt) {
      throw new BadRequestException('Mã đã hết hạn');
    }

    // Mark code as used
    await this.telegramRepository.markAsUsed(linkCode.id);

    // Deactivate any existing Telegram session for this user (prevent multiple active links)
    const oldSession = await this.chatbotRepository.findByUserIdAndPlatform(
      userId,
      'telegram',
    );
    if (oldSession && oldSession.platformUserId !== linkCode.telegramUserId) {
      await this.chatbotRepository.update(oldSession.id, { isActive: false });
    }

    // Check if session already exists for this Telegram account
    const existingSession = await this.chatbotRepository.findByPlatformUserId(
      'telegram',
      linkCode.telegramUserId,
    );

    if (existingSession) {
      // Update existing session
      await this.chatbotRepository.update(existingSession.id, {
        userId,
        isActive: true,
      });
    } else {
      // Create new session
      await this.chatbotRepository.create({
        platform: 'telegram',
        platformUserId: linkCode.telegramUserId,
        userId,
        isActive: true,
      });
    }

    // Get user info and balance to display
    const userInfo = await this.getUserInfo(userId);
    const displayName = userInfo?.fullName || userInfo?.email || 'Bạn';
    const maskedEmail = userInfo?.email ? this.maskEmail(userInfo.email) : '';
    const { balance, pendingBalance } =
      await this.chatbotService.getUserBalance(userId);

    // Send success notification with account info to Telegram if we have chatId
    if (linkCode.chatId) {
      const formatXu = (amount: number) =>
        `${amount.toLocaleString('vi-VN')} hạt gạo`;

      await this.sendTextMessage(
        linkCode.chatId,
        `✅ *Liên kết thành công!*

👤 *Tài khoản:* ${displayName}
📧 *Email:* ${maskedEmail}

💰 *Số dư khả dụng:* ${formatXu(balance)}
⏳ *Đang chờ duyệt:* ${formatXu(pendingBalance)}

🎉 Bạn có thể gửi link Shopee để nhận hạt gạo ngay!`,
        { parse_mode: 'Markdown' },
      );

      // Send menu with logged-in state (now shows "Thông tin tài khoản" and "Hủy liên kết")
      await this.sendMenu(linkCode.chatId, true);
    }

    return { success: true, message: 'Liên kết Telegram thành công!' };
  }

  /**
   * Send login required message
   */
  async sendLoginRequired(
    chatId: number,
    telegramUserId: string,
  ): Promise<void> {
    await this.sendTextMessage(
      chatId,
      '⚠️ Bạn cần đăng nhập để sử dụng tính năng này.',
    );
    await this.sendLinkButton(chatId, telegramUserId);
  }

  /**
   * Send shopping guide with link to website
   */
  async sendShoppingGuide(chatId: number): Promise<void> {
    const frontendUrl =
      this.configService.get<string>('FRONTEND_URL') || 'https://vunven.vn';

    await this.sendTextMessage(
      chatId,
      `🛒 Mua sắm nhận hạt gạo:

📱 Cách 1: Dùng website
1. Truy cập ${frontendUrl}
2. Copy link sản phẩm từ Shopee/Lazada/TikTok Shop
3. Dán vào ô tạo link nhận hạt gạo
4. Nhấn "Mở link" và mua hàng

📲 Cách 2: Gửi link cho bot
Gửi trực tiếp link sản phẩm cho tôi, tôi sẽ tạo link nhận hạt gạo cho bạn!

🎁 Hạt gạo thưởng lên đến 10% giá trị đơn hàng!`,
    );
  }

  /**
   * Send merchant list
   */
  async sendMerchantList(chatId: number): Promise<void> {
    const merchants = await this.chatbotService.getTopMerchants(10);
    const message = this.chatbotService.generateMerchantListMessage(merchants);
    await this.sendTextMessage(chatId, message);
  }

  /**
   * Send user balance
   */
  async sendBalance(chatId: number, telegramUserId: string): Promise<void> {
    const session = await this.chatbotRepository.findByPlatformUserId(
      'telegram',
      telegramUserId,
    );

    if (!session) {
      await this.sendLoginRequired(chatId, telegramUserId);
      return;
    }

    const { balance, pendingBalance, vndEquivalent } =
      await this.chatbotService.getUserBalance(session.userId);
    const message = this.chatbotService.generateBalanceMessage(
      balance,
      pendingBalance,
      vndEquivalent,
    );

    await this.sendTextMessage(chatId, message);
  }

  /**
   * Send referral info
   */
  async sendReferralInfo(
    chatId: number,
    telegramUserId: string,
  ): Promise<void> {
    const session = await this.chatbotRepository.findByPlatformUserId(
      'telegram',
      telegramUserId,
    );

    if (!session) {
      await this.sendLoginRequired(chatId, telegramUserId);
      return;
    }

    // Get user info with referral data
    const user = await this.chatbotService.getUserReferralInfo(session.userId);
    const message = this.chatbotService.generateReferralMessage(
      user.referralCode,
      user.referralCount,
      user.referralEarnings,
    );

    await this.sendTextMessage(chatId, message);
  }

  /**
   * Send help message
   */
  async sendHelp(chatId: number): Promise<void> {
    const message = this.chatbotService.generateHelpMessage();
    await this.sendTextMessage(chatId, message);
  }

  /**
   * Send support info
   */
  async sendSupport(chatId: number): Promise<void> {
    await this.sendTextMessage(
      chatId,
      `📞 Liên hệ hỗ trợ VunVen:

💬 Chat hỗ trợ: https://t.me/vunven_group
📧 Email: vanhoang.forwork@gmail.com
🛟 Fanpage: https://www.facebook.com/vunven.vn/

⏰ Thời gian hỗ trợ: 8:00 - 22:00 (T2-CN)`,
    );
  }

  /**
   * Send account info
   */
  async sendAccountInfo(chatId: number, telegramUserId: string): Promise<void> {
    const session = await this.chatbotRepository.findByPlatformUserId(
      'telegram',
      telegramUserId,
    );
    if (!session || !session.userId) {
      await this.sendTextMessage(
        chatId,
        '❌ Không tìm thấy thông tin tài khoản.',
      );
      return;
    }

    const user = await this.usersRepository.findById(session.userId);
    if (!user) {
      await this.sendTextMessage(chatId, '❌ Không tìm thấy tài khoản.');
      return;
    }

    const frontendUrl =
      this.configService.get<string>('FRONTEND_URL') || 'https://vunven.vn';
    const formatXu = (amount: number) => `${amount.toLocaleString('vi-VN')} hạt gạo`;

    // Get coin balance from chatbot service (now returns hạt gạo)
    const { balance, pendingBalance, vndEquivalent } =
      await this.chatbotService.getUserBalance(session.userId);

    await this.sendTextMessage(
      chatId,
      `👤 *Thông tin tài khoản*

📧 *Email:* ${user.email || 'Chưa cập nhật'}
👤 *Tên:* ${user.fullName || 'Chưa cập nhật'}
🏷️ *Mã giới thiệu:* \`${user.referralCode || 'N/A'}\`

💰 *Số dư (hạt gạo):*
├ Khả dụng: *${formatXu(balance)}*
├ Đang chờ: ${formatXu(pendingBalance)}
└ Quy đổi: ~${vndEquivalent.toLocaleString('vi-VN')}đ

🔗 *Liên kết:*
├ Telegram: ✅ Đã liên kết
└ Liên kết lúc: ${session.createdAt ? new Date(session.createdAt).toLocaleDateString('vi-VN') : 'N/A'}

📱 Quản lý tài khoản: ${frontendUrl}/profile`,
      { parse_mode: 'Markdown' },
    );
  }

  /**
   * Unlink Telegram account
   */
  async unlinkAccount(chatId: number, telegramUserId: string): Promise<void> {
    try {
      await this.chatbotRepository.deleteByPlatformUserId(
        'telegram',
        telegramUserId,
      );
      await this.sendTextMessage(
        chatId,
        `🔓 *Đã hủy liên kết thành công!*

Tài khoản Telegram của bạn đã được hủy liên kết khỏi VunVen.

💡 Bạn có thể liên kết lại bất cứ lúc nào bằng cách nhấn "🔐 Liên kết tài khoản".`,
        { parse_mode: 'Markdown' },
      );
      // Send menu for non-logged in user
      await this.sendMenu(chatId, false);
    } catch (error) {
      this.logger.error('Error unlinking account:', error);
      await this.sendTextMessage(
        chatId,
        '❌ Có lỗi xảy ra. Vui lòng thử lại sau.',
      );
    }
  }

  /**
   * Send text message and return message_id
   */
  async sendTextMessage(
    chatId: number,
    text: string,
    options?: any,
  ): Promise<number | null> {
    const result = await this.callApi('sendMessage', {
      chat_id: chatId,
      text,
      ...options,
    });
    return result?.result?.message_id || null;
  }

  /**
   * Delete a message
   */
  async deleteMessage(chatId: number, messageId: number): Promise<boolean> {
    try {
      await this.callApi('deleteMessage', {
        chat_id: chatId,
        message_id: messageId,
      });
      return true;
    } catch (error) {
      this.logger.warn(`Failed to delete message ${messageId}:`, error);
      return false;
    }
  }

  /**
   * Send message with inline keyboard
   */
  async sendMessageWithKeyboard(
    chatId: number,
    text: string,
    keyboard: any,
  ): Promise<void> {
    await this.callApi('sendMessage', {
      chat_id: chatId,
      text,
      reply_markup: keyboard,
    });
  }

  /**
   * Answer callback query
   */
  async answerCallbackQuery(
    callbackQueryId: string,
    text?: string,
  ): Promise<void> {
    await this.callApi('answerCallbackQuery', {
      callback_query_id: callbackQueryId,
      text,
    });
  }

  /**
   * Set webhook URL
   */
  async setWebhook(url: string): Promise<any> {
    const secretToken = this.configService.get<string>(
      'TELEGRAM_WEBHOOK_SECRET',
    );
    const payload: Record<string, string> = { url };

    if (secretToken) {
      payload.secret_token = secretToken;
    }

    return this.callApi('setWebhook', payload);
  }

  /**
   * Delete webhook
   */
  async deleteWebhook(): Promise<any> {
    return this.callApi('deleteWebhook', {});
  }

  /**
   * Get webhook info
   */
  async getWebhookInfo(): Promise<any> {
    return this.callApi('getWebhookInfo', {});
  }

  /**
   * Call Telegram Bot API with retry logic
   */
  private async callApi(
    method: string,
    params: any,
    retries = 3,
  ): Promise<any> {
    if (!this.botToken) {
      this.logger.warn('TELEGRAM_BOT_TOKEN not configured');
      return null;
    }

    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10000); // 10s timeout

        const response = await fetch(`${this.apiUrl}/${method}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
          signal: controller.signal,
        });

        clearTimeout(timeout);

        const data = await response.json();

        if (!data.ok) {
          this.logger.error(`Telegram API error: ${JSON.stringify(data)}`);
        }

        return data;
      } catch (error) {
        this.logger.warn(
          `Telegram API attempt ${attempt}/${retries} failed:`,
          error.message,
        );
        if (attempt === retries) {
          this.logger.error(
            `Telegram API request failed after ${retries} attempts`,
          );
          return null;
        }
        // Wait before retry (exponential backoff)
        await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
      }
    }
    return null;
  }

  /**
   * Cleanup expired codes (call periodically)
   */
  async cleanupExpiredCodes(): Promise<number> {
    return this.telegramRepository.cleanupExpiredCodes();
  }

  /**
   * Unlink Telegram from user account
   */
  async unlinkTelegram(userId: number): Promise<{
    success: boolean;
    message: string;
    data?: {
      linked: boolean;
      linkedEmail: string | null;
      linkedName: string | null;
      withdrawalOtpEnabled: boolean;
    };
  }> {
    try {
      // Find session linked to this user
      const session = await this.chatbotRepository.findByUserIdAndPlatform(
        userId,
        'telegram',
      );

      if (!session) {
        await this.usersRepository.update(userId, {
          telegramId: null,
          withdrawalOtpEnabled: false,
        });
        return {
          success: true,
          message: 'Tài khoản hiện không còn liên kết Telegram',
          data: await this.getTelegramStatus(userId),
        };
      }

      const chatId = session.platformUserId;

      // Deactivate session (keep userId for history, just mark inactive)
      await this.chatbotRepository.update(session.id, { isActive: false });
      await this.usersRepository.update(userId, {
        telegramId: null,
        withdrawalOtpEnabled: false,
      });

      // Notify user on Telegram if we have chatId
      if (chatId) {
        try {
          await this.sendTextMessage(
            parseInt(chatId),
            '⚠️ Tài khoản Telegram của bạn đã được hủy liên kết khỏi VunVen. Bạn có thể liên kết lại bất cứ lúc nào.',
          );
        } catch (e) {
          // Ignore if can't send message
        }
      }

      return {
        success: true,
        message: 'Đã hủy liên kết Telegram thành công',
        data: await this.getTelegramStatus(userId),
      };
    } catch (error) {
      this.logger.error('Error unlinking Telegram:', error);
      throw new BadRequestException('Không thể hủy liên kết Telegram');
    }
  }

  async updateWithdrawalOtpSettings(
    userId: number,
    enabled: boolean,
  ): Promise<{
    success: boolean;
    message: string;
    data: { enabled: boolean };
  }> {
    const session = await this.chatbotRepository.findByUserIdAndPlatform(
      userId,
      'telegram',
    );

    if (enabled && (!session || !session.isActive)) {
      throw new BadRequestException(
        'Bạn cần liên kết Telegram trước khi bật OTP đổi thưởng.',
      );
    }

    await this.usersRepository.update(userId, {
      withdrawalOtpEnabled: enabled,
    });

    return {
      success: true,
      message: enabled
        ? 'Đã bật OTP đổi thưởng thành công'
        : 'Đã tắt OTP đổi thưởng thành công',
      data: { enabled },
    };
  }

  /**
   * Get Telegram link status for user
   */
  async getTelegramStatus(userId: number): Promise<{
    linked: boolean;
    linkedEmail: string | null;
    linkedName: string | null;
    withdrawalOtpEnabled: boolean;
  }> {
    try {
      const user = await this.usersRepository.findById(userId);
      const session = await this.chatbotRepository.findByUserIdAndPlatform(
        userId,
        'telegram',
      );
      if (session && session.isActive && session.user) {
        return {
          linked: true,
          linkedEmail: session.user.email,
          linkedName: session.user.fullName,
          withdrawalOtpEnabled: Boolean(user?.withdrawalOtpEnabled),
        };
      }
      return {
        linked: false,
        linkedEmail: null,
        linkedName: null,
        withdrawalOtpEnabled: false,
      };
    } catch (error) {
      this.logger.error('Error getting Telegram status:', error);
      return {
        linked: false,
        linkedEmail: null,
        linkedName: null,
        withdrawalOtpEnabled: false,
      };
    }
  }

  /**
   * Get user info by ID
   */
  private async getUserInfo(
    userId: number,
  ): Promise<{ email: string; fullName: string } | null> {
    try {
      const user = await this.usersRepository.findById(userId);
      if (user) {
        return { email: user.email, fullName: user.fullName };
      }
      return null;
    } catch (error) {
      this.logger.error('Error getting user info:', error);
      return null;
    }
  }

  /**
   * Mask email for privacy (e.g., test@gmail.com -> t***@gmail.com)
   */
  private maskEmail(email: string): string {
    if (!email) return '';
    const [local, domain] = email.split('@');
    if (!local || !domain) return email;
    if (local.length <= 2) return `${local[0]}***@${domain}`;
    return `${local[0]}***${local[local.length - 1]}@${domain}`;
  }

  // ===== LINK CONVERSION FEATURE =====

  /**
   * Extract product link from message text
   * Supports: Shopee, Lazada, TikTok Shop
   */
  private extractProductLink(
    text: string,
  ): { url: string; platform: 'shopee' | 'lazada' | 'tiktok' } | null {
    if (!text) return null;

    // Clean text from invisible characters (zero-width spaces, etc.)
    const cleanText = text.replace(/[\u200B-\u200D\u2060\uFEFF]/g, '').trim();

    // Regex patterns for different platforms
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
        regex: /(https?:\/\/(?:www\.)?lazada\.vn[^\s]+)/i,
        platform: 'lazada' as const,
      },
      {
        regex: /(https?:\/\/(?:s\.lazada\.vn)[^\s]+)/i,
        platform: 'lazada' as const,
      },
      // TikTok Shop patterns
      {
        regex:
          /(https?:\/\/(?:vt\.tiktok\.com|www\.tiktok\.com\/.*shop)[^\s]+)/i,
        platform: 'tiktok' as const,
      },
    ];

    for (const { regex, platform } of patterns) {
      const match = cleanText.match(regex);
      if (match) {
        // Clean the extracted URL as well
        const cleanUrl = match[1]
          .replace(/[\u200B-\u200D\u2060\uFEFF]/g, '')
          .trim();
        return { url: cleanUrl, platform };
      }
    }

    return null;
  }

  /**
   * Convert link and send back to user with price history chart
   */
  private async convertAndSendLink(
    chatId: number,
    telegramUserId: string,
    originalUrl: string,
    platform: 'shopee' | 'lazada' | 'tiktok',
    userMessageId?: number,
  ): Promise<void> {
    let loadingMessageId: number | null = null;

    try {
      // Clean URL - remove zero-width characters from Telegram
      const cleanUrl = originalUrl
        .replace(/[\u200B-\u200D\uFEFF\u2060]/g, '')
        .trim();

      // Get user info from chatbot session
      const session = await this.chatbotRepository.findByPlatformUserId(
        'telegram',
        telegramUserId,
      );
      if (!session || !session.userId) {
        await this.sendTextMessage(
          chatId,
          '❌ Không tìm thấy thông tin tài khoản. Vui lòng đăng nhập lại.',
        );
        return;
      }

      const user = await this.usersRepository.findById(session.userId);
      if (!user) {
        await this.sendTextMessage(
          chatId,
          '❌ Không tìm thấy tài khoản. Vui lòng đăng nhập lại.',
        );
        return;
      }

      // Send "đang xử lý" message and save message_id
      loadingMessageId = await this.sendTextMessage(
        chatId,
        '⏳ Đang tạo link nhận hạt gạo và phân tích giá...',
      );

      // Currently only support Shopee
      if (platform !== 'shopee') {
        await this.sendTextMessage(
          chatId,
          `⚠️ Hiện tại bot chỉ hỗ trợ convert link Shopee.\n\n📱 Để convert link ${platform === 'lazada' ? 'Lazada' : 'TikTok Shop'}, vui lòng truy cập:\n👉 https://vunven.vn/generate-link`,
        );
        return;
      }

      // Generate affiliate link - SAME as web
      const userRefCode = user.referralCode || `U${user.userId}`;
      this.logger.log(
        `Converting link for user ${user.userId} (${userRefCode}): ${cleanUrl}`,
      );

      // Parallel: Generate affiliate link + Fetch price history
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
          chatId,
          `❌ Không thể tạo link nhận hạt gạo.\n\n📝 Lý do: ${affiliateResult.message}\n\n💡 Thử lại sau hoặc truy cập: https://vunven.vn/generate-link`,
        );
        return;
      }

      // Shorten the affiliate link using our URL shortener
      let finalShortUrl = affiliateResult.shortLink;
      try {
        const shortenedUrl = await this.urlShortenerService.create(
          user.userId,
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
        this.logger.log(`Shortened URL: ${finalShortUrl}`);
      } catch (err) {
        this.logger.warn(`Could not shorten URL: ${err.message}`);
      }

      // Delete user's link message and loading message before sending chart
      if (userMessageId) {
        await this.deleteMessage(chatId, userMessageId);
      }
      if (loadingMessageId) {
        await this.deleteMessage(chatId, loadingMessageId);
      }

      // Build and send response with price chart
      if (priceHistoryResult?.success && priceHistoryResult?.product) {
        await this.sendProductWithChart(
          chatId,
          priceHistoryResult.product,
          priceHistoryResult.history,
          finalShortUrl,
          userRefCode,
        );
      } else {
        // Fallback: send simple message without chart
        await this.sendTextMessage(
          chatId,
          `✅ *Link nhận hạt gạo đã sẵn sàng!*

🎁 *Link nhận hạt gạo:*
${finalShortUrl}

💰 Mua hàng qua link này để nhận hạt gạo!
📊 RefCode: \`${userRefCode}\`

⚠️ _Không dùng mã giảm giá ngoài app để đảm bảo nhận cashback._`,
          { parse_mode: 'Markdown' },
        );
        await this.sendTextMessage(chatId, finalShortUrl);
      }
    } catch (error) {
      this.logger.error('Error converting link:', error);
      await this.sendTextMessage(
        chatId,
        '❌ Có lỗi xảy ra khi tạo link. Vui lòng thử lại sau.',
      );
    }
  }

  /**
   * Send product info with price history chart
   */
  private async sendProductWithChart(
    chatId: number,
    product: any,
    history: any,
    shortUrl: string,
    refCode: string,
  ): Promise<void> {
    // Helper to parse price string like "266.000" to number 266000
    const parsePrice = (priceStr: any): number => {
      if (typeof priceStr === 'number') return priceStr;
      if (typeof priceStr === 'string') {
        // Remove dots and commas, parse as integer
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
    let prices: number[] = [];
    let dates: string[] = [];

    if (
      history?.prices &&
      Array.isArray(history.prices) &&
      history.prices.length > 0
    ) {
      // API returns prices as array of numbers directly, and ts as array of timestamps
      prices = history.prices.map((p: any) => {
        if (typeof p === 'number') return p;
        return p.price || p.value || 0;
      });

      // Extract dates from ts array (timestamps in milliseconds) or from prices array
      if (history.ts && Array.isArray(history.ts)) {
        dates = history.ts.map((ts: number) => {
          const d = new Date(ts);
          if (!isNaN(d.getTime())) {
            return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
          }
          return '';
        });
      } else {
        // Fallback: try to get dates from prices array if it's objects
        dates = history.prices.map((p: any) => {
          const dateStr = p?.date || p?.time || '';
          if (dateStr) {
            const d = new Date(dateStr);
            if (!isNaN(d.getTime())) {
              return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
            }
          }
          return '';
        });
      }

      lowestPrice = Math.min(...prices);
      highestPrice = Math.max(...prices);
      const firstPrice = prices[0];
      priceChange =
        firstPrice > 0
          ? Math.round(((currentPrice - firstPrice) / firstPrice) * 100)
          : 0;
    }

    // Generate chart URL using our custom API endpoint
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

    // Build caption with full product name and price change status
    const priceStatus =
      priceChange === 0
        ? '📊 Giá ổn định'
        : priceChange > 0
          ? `📈 Tăng ${priceChange}% so với trước`
          : `📉 Giảm ${Math.abs(priceChange)}% so với trước`;

    const caption = `🛒 *${this.escapeMarkdown(name)}*

${priceStatus}

_Nguồn: vunven.vn_`;

    // Inline keyboard with cashback link button
    const inlineKeyboard = [[{ text: '🎁 Link Hoàn Tiền', url: shortUrl }]];

    // Send photo with caption and button
    if (chartUrl) {
      await this.sendPhotoMessage(chatId, chartUrl, caption, inlineKeyboard);
    } else {
      // Fallback caption with full info
      const fullCaption = `📊 *Lịch sử giá sản phẩm*

*${this.escapeMarkdown(name.substring(0, 80))}${name.length > 80 ? '...' : ''}*

💰 *${formatPrice(currentPrice)}*  ${originalPrice > currentPrice ? `~${formatPrice(originalPrice)}~` : ''} ${discount > 0 ? `*-${discount}%*` : ''}

⭐ ${rating.toFixed(1)} (${this.formatNumber(sold)} đã bán) • 📍 ${location}

┌────────────────────────────────┐
│ HIỆN TẠI │ THẤP     │ CAO      │ BIẾN   │
│ ${formatPrice(currentPrice).padEnd(8)} │ ${formatPrice(lowestPrice).padEnd(8)} │ ${formatPrice(highestPrice).padEnd(8)} │ ${priceChange >= 0 ? '+' : ''}${priceChange}% │
└────────────────────────────────┘

🎁 *Link nhận hạt gạo:*
${shortUrl}

📊 *RefCode:* \`${refCode}\`

_Nguồn: vunven.vn • Chỉ mang tính tham khảo_`;
      await this.sendTextMessage(chatId, fullCaption, {
        parse_mode: 'Markdown',
      });
    }
  }

  /**
   * Generate chart image URL using our custom API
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
        prices: JSON.stringify(data.prices.slice(-60)), // Last 60 price points
        dates: JSON.stringify(data.dates.slice(-60)), // Last 60 date points
        shortUrl: data.shortUrl,
        refCode: data.refCode,
      });

      const chartUrl = `${baseUrl}/api/chart/price-history?${params.toString()}`;
      this.logger.log(`Generated chart URL: ${chartUrl.substring(0, 100)}...`);
      return chartUrl;
    } catch (error) {
      this.logger.error('Error generating chart URL:', error);
      return null;
    }
  }

  /**
   * Generate price history chart URL using QuickChart (fallback)
   */
  private generatePriceChartUrl(prices: any[]): string | null {
    if (!prices || prices.length < 2) return null;

    try {
      // Prepare data points (last 60 points for better chart)
      const dataPoints = prices.slice(-60).map((p: any) => ({
        date: p.date || p.time || new Date().toISOString(),
        price: p.price || p.value || p,
      }));

      // Format labels with shorter date
      const labels = dataPoints.map((d: any) => {
        const date = new Date(d.date);
        return `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}`;
      });

      const data = dataPoints.map((d: any) => d.price);

      // Calculate min/max for better Y axis - start from 0 like web
      const maxPrice = Math.max(...data);
      const yMax = Math.ceil(maxPrice / 50000) * 50000 + 50000;

      // QuickChart v2 configuration with proper gradient
      const chartConfig = {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: 'Giá (VNĐ)',
              data,
              fill: true,
              backgroundColor: 'rgba(251, 146, 60, 0.3)',
              borderColor: 'rgb(249, 115, 22)',
              borderWidth: 2,
              pointRadius: 0,
              tension: 0.4,
              cubicInterpolationMode: 'monotone',
            },
          ],
        },
        options: {
          plugins: {
            legend: {
              display: true,
              position: 'top',
              align: 'end',
              labels: {
                boxWidth: 15,
                boxHeight: 3,
                font: { size: 11 },
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: {
                maxRotation: 45,
                minRotation: 45,
                font: { size: 9 },
                color: '#666',
                maxTicksLimit: 10,
              },
            },
            y: {
              min: 0,
              max: yMax,
              grid: {
                color: 'rgba(0,0,0,0.08)',
              },
              ticks: {
                font: { size: 10 },
                color: '#666',
                stepSize: yMax / 4,
                callback: (value: number) => {
                  if (value >= 1000000)
                    return (value / 1000000).toFixed(0) + 'M';
                  return (value / 1000).toFixed(0) + 'k';
                },
              },
            },
          },
        },
      };

      // Generate QuickChart URL
      const chartJson = encodeURIComponent(JSON.stringify(chartConfig));
      return `https://quickchart.io/chart?c=${chartJson}&w=800&h=400&bkg=white`;
    } catch (error) {
      this.logger.error('Error generating chart URL:', error);
      return null;
    }
  }

  /**
   * Send photo message to Telegram with optional inline keyboard
   */
  private async sendPhotoMessage(
    chatId: number,
    photoUrl: string,
    caption: string,
    inlineKeyboard?: { text: string; url: string }[][],
  ): Promise<void> {
    try {
      const body: any = {
        chat_id: chatId,
        photo: photoUrl,
        caption: caption.substring(0, 1024), // Telegram caption limit
        parse_mode: 'Markdown',
      };

      if (inlineKeyboard) {
        body.reply_markup = {
          inline_keyboard: inlineKeyboard,
        };
      }

      await fetch(`${this.apiUrl}/sendPhoto`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    } catch (error) {
      this.logger.error('Error sending photo:', error);
      // Fallback to text message
      await this.sendTextMessage(chatId, caption, { parse_mode: 'Markdown' });
    }
  }

  /**
   * Helper: Escape markdown special characters
   */
  private escapeMarkdown(text: string): string {
    return text.replace(/[_*[\]()~`>#+=|{}.!-]/g, '\\$&');
  }

  /**
   * Helper: Format number (1000 -> 1k, 1000000 -> 1M)
   */
  private formatNumber(num: number): string {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'k';
    return num.toString();
  }

  /**
   * Helper: Pad price string for table alignment
   */
  private padPrice(price: string): string {
    return price.padEnd(10, ' ').substring(0, 10);
  }

  /**
   * Truncate URL for display
   */
  private truncateUrl(url: string, maxLength: number): string {
    if (url.length <= maxLength) return url;
    return url.substring(0, maxLength) + '...';
  }

  // ===== STAFF TEXT LINK CONVERTER =====

  /**
   * Extract ALL Shopee URLs from text (not just first match)
   */
  private extractAllShopeeLinks(text: string): string[] {
    if (!text) return [];
    const cleanText = text.replace(/[\u200B-\u200D\u2060\uFEFF]/g, '');
    const patterns = [
      /https?:\/\/(?:s\.shopee\.vn|shopee\.vn|vn\.xiapibuy\.com)[^\s)>\]]+/gi,
      /https?:\/\/shp\.ee[^\s)>\]]+/gi,
    ];
    const urls: string[] = [];
    for (const pattern of patterns) {
      let match: RegExpExecArray | null;
      while ((match = pattern.exec(cleanText)) !== null) {
        const url = match[0].replace(/[\u200B-\u200D\u2060\uFEFF]/g, '').trim();
        if (!urls.includes(url)) urls.push(url);
      }
    }
    return urls;
  }

  /**
   * Convert all Shopee links in text to affiliate short links
   * Used by staff/admin to quickly convert promo text
   */
  async convertTextLinks(
    userId: number,
    text: string,
    refCode?: string,
  ): Promise<{
    success: boolean;
    originalText: string;
    convertedText: string;
    linksConverted: number;
    details: { original: string; converted: string }[];
    message: string;
  }> {
    const shopeeLinks = this.extractAllShopeeLinks(text);

    if (shopeeLinks.length === 0) {
      return {
        success: false,
        originalText: text,
        convertedText: text,
        linksConverted: 0,
        details: [],
        message: 'Không tìm thấy link Shopee nào trong text.',
      };
    }

    this.logger.log(
      `[StaffConvert] User ${userId} converting ${shopeeLinks.length} Shopee links`,
    );

    // Use provided refCode or the user's own refCode
    let userRefCode = refCode;
    if (!userRefCode) {
      const user = await this.usersRepository.findById(userId);
      userRefCode = user?.referralCode || `U${userId}`;
    }

    // Batch generate affiliate links via Shopee API
    const batchResult = await this.shopeeService.generateAffiliateLinksBatch(
      'vn',
      shopeeLinks,
      userRefCode,
      'VunVen',
    );

    if (!batchResult.success || !batchResult.results?.length) {
      return {
        success: false,
        originalText: text,
        convertedText: text,
        linksConverted: 0,
        details: [],
        message: `Shopee API lỗi: ${batchResult.message}`,
      };
    }

    // Shorten each successful affiliate link
    const shortUrlBase =
      this.configService.get<string>('SHORT_URL_BASE') || 'https://vunven.vn/s';
    const linkMap: { original: string; converted: string }[] = [];

    for (const result of batchResult.results) {
      if (result.shortLink) {
        let finalUrl = result.shortLink;
        try {
          const shortened = await this.urlShortenerService.create(userId, {
            originalUrl: result.shortLink,
            title: `Staff convert: ${result.originalLink.substring(0, 80)}`,
          });
          finalUrl = `${shortUrlBase}/${shortened.shortCode}`;
        } catch (err) {
          this.logger.warn(`[StaffConvert] Could not shorten: ${err.message}`);
        }
        linkMap.push({ original: result.originalLink, converted: finalUrl });
      } else {
        this.logger.warn(
          `[StaffConvert] Failed to convert: ${result.originalLink} - ${result.error}`,
        );
      }
    }

    // Replace all links in text
    let convertedText = text;
    for (const { original, converted } of linkMap) {
      convertedText = convertedText.split(original).join(converted);
    }

    return {
      success: true,
      originalText: text,
      convertedText,
      linksConverted: linkMap.length,
      details: linkMap,
      message: `Đã chuyển đổi ${linkMap.length}/${shopeeLinks.length} links.`,
    };
  }
}
