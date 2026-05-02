import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '@modules/users/entities/user.entity';
import {
  StaffPermission,
  STAFF_MODULES,
} from '@modules/users/entities/staff-permission.entity';
import { ShopeeService } from '@modules/shopee/shopee.service';
import { AccessTradeService } from '@modules/accesstrade/accesstrade.service';
import { UrlShortenerService } from '@modules/url-shortener/url-shortener.service';

/**
 * Converter Bot Service
 * Telegram Bot #3 — Staff Link Converter
 * Token: CONVERTER_BOT_TOKEN
 *
 * Flow:
 * 1. Bot added to group → auto-capture group ID
 * 2. Admin (/grant) → ask email → validate → create permission
 * 3. Staff (/register email) → validate permission → link telegram_id
 * 4. Staff sends Shopee link → convert to affiliate link
 */
@Injectable()
export class ConverterBotService {
  private readonly logger = new Logger(ConverterBotService.name);
  private readonly botToken: string;
  private readonly apiUrl: string;
  private readonly adminTelegramId = '8057263706';
  private readonly allowedGroupId = -1003552260388;

  // In-memory state for /grant flow: chatId → { step, adminTgId }
  private grantState = new Map<
    number,
    { step: 'waiting_email'; adminTgId: string }
  >();

  // Dedup: processed message IDs (prevent Telegram webhook retry double-processing)
  private processedMessages = new Set<number>();
  private readonly DEDUP_MAX = 500;

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(StaffPermission)
    private readonly permissionRepository: Repository<StaffPermission>,
    private readonly shopeeService: ShopeeService,
    private readonly accessTradeService: AccessTradeService,
    private readonly urlShortenerService: UrlShortenerService,
  ) {
    this.botToken = this.configService.get<string>('CONVERTER_BOT_TOKEN', '');
    this.apiUrl = `https://api.telegram.org/bot${this.botToken}`;
    if (!this.botToken) {
      this.logger.warn('CONVERTER_BOT_TOKEN not configured');
    }
  }

  // ===== WEBHOOK PROCESSING =====

  async processWebhook(update: unknown): Promise<void> {
    const data = update as Record<string, unknown>;

    // Bot added/removed from group
    if (data.my_chat_member) {
      await this.handleMyChatMember(
        data.my_chat_member as Record<string, unknown>,
      );
      return;
    }

    // Regular message
    if (data.message) {
      await this.handleMessage(data.message as Record<string, unknown>);
      return;
    }

    this.logger.debug(`Unhandled update keys: ${Object.keys(data)}`);
  }

  // ===== MY_CHAT_MEMBER — Auto-detect when added to group =====

  private async handleMyChatMember(
    event: Record<string, unknown>,
  ): Promise<void> {
    const chat = event.chat as Record<string, unknown>;
    const newMember = event.new_chat_member as Record<string, unknown>;
    const status = newMember?.status as string;
    const chatId = chat?.id as number;
    const chatTitle = chat?.title as string;
    const chatType = chat?.type as string;

    if (status === 'member' || status === 'administrator') {
      this.logger.log(
        `✅ Bot added to group: "${chatTitle}" (ID: ${chatId}, type: ${chatType})`,
      );

      await this.sendText(
        chatId,
        `🤖 *Bot Chuyển Đổi Link* đã được thêm vào nhóm!\n\n` +
          `📌 *Group ID:* \`${chatId}\`\n` +
          `📌 *Group:* ${chatTitle}\n\n` +
          `👨‍💼 *Admin* dùng /grant để cấp quyền cho nhân viên\n` +
          `👤 *Nhân viên* dùng /register email để liên kết tài khoản\n\n` +
          `Sau khi liên kết, gửi link Shopee để tự động chuyển đổi! 🎯`,
        { parse_mode: 'Markdown' },
      );
    } else if (status === 'left' || status === 'kicked') {
      this.logger.log(
        `❌ Bot removed from group: "${chatTitle}" (ID: ${chatId})`,
      );
    }
  }

  // ===== MESSAGE HANDLER =====

  private async handleMessage(message: Record<string, unknown>): Promise<void> {
    const chat = message.chat as Record<string, unknown>;
    const from = message.from as Record<string, unknown>;
    const chatId = chat?.id as number;
    const chatType = chat?.type as string;
    const telegramUserId = String(from?.id || '');
    const messageId = (message.message_id as number) || 0;
    const text = (message.text as string)?.trim() || '';
    const firstName = (from?.first_name as string) || '';
    const username = (from?.username as string) || '';

    // Dedup — skip if already processed (Telegram webhook retry)
    if (messageId && this.processedMessages.has(messageId)) {
      this.logger.debug(`Skipping duplicate message ${messageId}`);
      return;
    }
    if (messageId) {
      this.processedMessages.add(messageId);
      // Keep set small
      if (this.processedMessages.size > this.DEDUP_MAX) {
        const iter = this.processedMessages.values();
        for (let i = 0; i < 100; i++) iter.next();
        // Actually just clear old half
        const arr = [...this.processedMessages];
        this.processedMessages = new Set(arr.slice(arr.length - 200));
      }
    }

    this.logger.debug(
      `Message: chatId=${chatId}, type=${chatType}, from=${telegramUserId}, text="${text.substring(0, 80)}"`,
    );

    // Group restriction — only allow in specific group (and private for /start)
    if (chatType !== 'private' && chatId !== this.allowedGroupId) {
      this.logger.warn(
        `Unauthorized group: ${chatId} ("${(chat?.title as string) || ''}") — ignoring`,
      );
      await this.sendText(
        chatId,
        '⛔ Bot chỉ hoạt động trong nhóm được chỉ định.\n\nLiên hệ admin để biết thêm.',
      );
      // Leave unauthorized group
      try {
        await this.callApi('leaveChat', { chat_id: chatId });
      } catch {}
      return;
    }

    // Handle /start (works in private and group)
    if (text === '/start' || text.startsWith('/start ')) {
      await this.handleStart(chatId, chatType);
      return;
    }

    // Handle /help
    if (text === '/help') {
      await this.handleHelp(chatId);
      return;
    }

    // Handle /grant (admin only)
    if (text === '/grant' || text.startsWith('/grant ')) {
      await this.handleGrant(chatId, telegramUserId, text, firstName);
      return;
    }

    // Handle /register (staff self-link)
    if (text.startsWith('/register')) {
      await this.handleRegister(chatId, telegramUserId, text, firstName);
      return;
    }

    // Handle /revoke (admin only)
    if (text.startsWith('/revoke')) {
      await this.handleRevoke(chatId, telegramUserId, text);
      return;
    }

    // Handle /a — convert inline and reply monospace
    // Matches: /a <content>, /a@bot <content>, or just /a (shows help)
    if (/^\/a(?:@\w+)?(?:\s|$)/.test(text)) {
      await this.handleACommand(
        chatId,
        telegramUserId,
        text,
        messageId,
        firstName,
        username,
      );
      return;
    }

    // Handle /status — check own link status
    if (text === '/status') {
      await this.handleStatus(chatId, telegramUserId);
      return;
    }

    // Check if admin is in /grant flow (waiting for email)
    if (
      this.grantState.has(chatId) &&
      telegramUserId === this.adminTelegramId
    ) {
      await this.handleGrantEmail(chatId, text);
      return;
    }

    // Check for Shopee links → convert
    const shopeeUrl = this.extractShopeeLink(text);
    if (shopeeUrl) {
      await this.handleShopeeLink(
        chatId,
        telegramUserId,
        shopeeUrl,
        firstName,
        username,
      );
      return;
    }

    // Check for TikTok/Lazada links → convert via AccessTrade
    const tiktokOrLazadaUrl = this.extractTikTokOrLazadaLink(text);
    if (tiktokOrLazadaUrl) {
      await this.handleAccessTradeLink(
        chatId,
        telegramUserId,
        tiktokOrLazadaUrl,
        firstName,
        username,
      );
      return;
    }
  }

  // ===== /start =====

  private async handleStart(chatId: number, chatType: string): Promise<void> {
    const isGroup = chatType !== 'private';
    const text = isGroup
      ? `🤖 *Bot Chuyển Đổi Link VunVen*\n\n` +
        `Chuyển đổi link Shopee → link nhận hạt gạo tự động.\n\n` +
        `📋 *Lệnh:*\n` +
        `/a — Chuyển đổi + reply monospace\n` +
        `/grant — Cấp quyền (admin)\n` +
        `/register email — Liên kết tài khoản\n` +
        `/revoke email — Thu hồi quyền (admin)\n` +
        `/status — Kiểm tra trạng thái\n` +
        `/help — Hướng dẫn\n\n` +
        `Gửi link Shopee để chuyển đổi! 🎯`
      : `🤖 *Bot Chuyển Đổi Link VunVen*\n\n` +
        `Bot này hoạt động trong *nhóm Telegram*.\n` +
        `Hãy thêm bot vào nhóm của bạn để sử dụng.`;
    await this.sendText(chatId, text, { parse_mode: 'Markdown' });
  }

  // ===== /help =====

  private async handleHelp(chatId: number): Promise<void> {
    await this.sendText(
      chatId,
      `📖 *Hướng dẫn sử dụng Bot Chuyển Đổi*\n\n` +
        `*Bước 1:* Admin cấp quyền bằng /grant\n` +
        `*Bước 2:* Nhân viên liên kết bằng /register email\n` +
        `*Bước 3:* Gửi link Shopee trong nhóm → bot tự động chuyển đổi\n\n` +
        `📋 *Các lệnh:*\n` +
        `• /a <nội dung> — Chuyển đổi link + reply monospace\n` +
        `• /grant — Cấp quyền cho nhân viên (chỉ admin)\n` +
        `• /register email@ví.dụ — Liên kết tài khoản VunVen\n` +
        `• /revoke email@ví.dụ — Thu hồi quyền (chỉ admin)\n` +
        `• /status — Kiểm tra trạng thái liên kết\n` +
        `• /help — Xem hướng dẫn này\n\n` +
        `🔗 Link hỗ trợ: shopee.vn, s.shopee.vn, shp.ee`,
      { parse_mode: 'Markdown' },
    );
  }

  // ===== /grant — Admin cấp quyền =====

  private async handleGrant(
    chatId: number,
    telegramUserId: string,
    text: string,
    firstName: string,
  ): Promise<void> {
    // Only admin
    if (telegramUserId !== this.adminTelegramId) {
      await this.sendText(
        chatId,
        '⛔ Chỉ admin mới có quyền sử dụng lệnh này.',
      );
      return;
    }

    // Check if email provided inline: /grant email@example.com
    const parts = text.split(/\s+/);
    if (parts.length >= 2) {
      const email = parts[1].toLowerCase().trim();
      await this.grantPermissionByEmail(chatId, email);
      return;
    }

    // No email → enter waiting state
    this.grantState.set(chatId, {
      step: 'waiting_email',
      adminTgId: telegramUserId,
    });
    await this.sendText(
      chatId,
      `📧 *Cấp quyền nhân viên*\n\nNhập email VunVen của nhân viên cần cấp quyền:`,
      { parse_mode: 'Markdown' },
    );

    // Auto-cancel after 60s
    setTimeout(() => {
      if (this.grantState.has(chatId)) {
        this.grantState.delete(chatId);
        this.sendText(
          chatId,
          '⏰ Hết thời gian. Dùng /grant để thử lại.',
        ).catch(() => {});
      }
    }, 60_000);
  }

  private async handleGrantEmail(chatId: number, email: string): Promise<void> {
    this.grantState.delete(chatId);
    await this.grantPermissionByEmail(chatId, email.toLowerCase().trim());
  }

  private async grantPermissionByEmail(
    chatId: number,
    email: string,
  ): Promise<void> {
    // Validate email format
    if (!email.includes('@') || email.length < 5) {
      await this.sendText(
        chatId,
        '❌ Email không hợp lệ. Dùng /grant email@ví.dụ',
      );
      return;
    }

    // Find user by email
    const user = await this.userRepository.findOne({ where: { email } });
    if (!user) {
      await this.sendText(
        chatId,
        `❌ Không tìm thấy tài khoản với email: ${email}\n\nEmail phải đã đăng ký trên vunven.vn`,
      );
      return;
    }

    // Check if already has bot_converter permission
    const existingPerm = await this.permissionRepository.findOne({
      where: { userId: user.userId, module: STAFF_MODULES.BOT_CONVERTER },
    });
    if (existingPerm && existingPerm.canRead) {
      await this.sendText(
        chatId,
        `⚠️ *${user.fullName}* (${email}) đã có quyền sử dụng bot.`,
        { parse_mode: 'Markdown' },
      );
      return;
    }

    // Ensure user is at least staff
    if (user.role === 'user') {
      await this.userRepository.update(user.userId, { role: 'staff' });
      this.logger.log(
        `Promoted user ${user.userId} (${email}) to staff for bot_converter`,
      );
    }

    // Create or update permission
    if (existingPerm) {
      await this.permissionRepository.update(existingPerm.permissionId, {
        canRead: true,
        canCreate: true,
        canUpdate: true,
        canDelete: false,
      });
    } else {
      const perm = this.permissionRepository.create({
        userId: user.userId,
        module: STAFF_MODULES.BOT_CONVERTER,
        canRead: true,
        canCreate: true,
        canUpdate: true,
        canDelete: false,
      });
      await this.permissionRepository.save(perm);
    }

    this.logger.log(
      `✅ Granted bot_converter to user ${user.userId} (${email})`,
    );
    await this.sendText(
      chatId,
      `✅ *Đã cấp quyền thành công!*\n\n` +
        `👤 *${user.fullName}*\n` +
        `📧 ${email}\n\n` +
        `Nhân viên cần gửi /register ${email} để liên kết Telegram.`,
      { parse_mode: 'Markdown' },
    );
  }

  // ===== /register — Staff tự liên kết =====

  private async handleRegister(
    chatId: number,
    telegramUserId: string,
    text: string,
    firstName: string,
  ): Promise<void> {
    const parts = text.split(/\s+/);
    if (parts.length < 2) {
      await this.sendText(
        chatId,
        '📧 Dùng: /register email@ví.dụ\n\nVí dụ: /register name@gmail.com',
      );
      return;
    }

    const email = parts[1].toLowerCase().trim();

    // Find user by email
    const user = await this.userRepository.findOne({ where: { email } });
    if (!user) {
      await this.sendText(chatId, `❌ Không tìm thấy tài khoản: ${email}`);
      return;
    }

    // Check if has bot_converter permission
    const perm = await this.permissionRepository.findOne({
      where: { userId: user.userId, module: STAFF_MODULES.BOT_CONVERTER },
    });
    if (!perm || !perm.canRead) {
      await this.sendText(
        chatId,
        `⛔ Tài khoản *${email}* chưa được cấp quyền.\nLiên hệ admin để được cấp quyền.`,
        { parse_mode: 'Markdown' },
      );
      return;
    }

    // Check if this telegram ID is already linked to another user
    const existingLink = await this.userRepository.findOne({
      where: { telegramId: telegramUserId },
    });
    if (existingLink && existingLink.userId !== user.userId) {
      await this.sendText(
        chatId,
        `⚠️ Telegram của bạn đã liên kết với tài khoản khác (${existingLink.email}). Liên hệ admin.`,
      );
      return;
    }

    // Check if this email is already linked to another telegram account
    if (user.telegramId && user.telegramId !== telegramUserId) {
      await this.sendText(
        chatId,
        `⚠️ Email ${email} đã liên kết Telegram khác. Liên hệ admin.`,
      );
      return;
    }

    // Link
    await this.userRepository.update(user.userId, {
      telegramId: telegramUserId,
    });
    this.logger.log(
      `✅ Linked telegram ${telegramUserId} → user ${user.userId} (${email})`,
    );

    await this.sendText(
      chatId,
      `✅ *Liên kết thành công!*\n\n` +
        `👤 *${user.fullName}*\n` +
        `📧 ${email}\n\n` +
        `Bây giờ bạn có thể gửi link Shopee để chuyển đổi tự động! 🎯`,
      { parse_mode: 'Markdown' },
    );
  }

  // ===== /revoke — Admin thu hồi quyền =====

  private async handleRevoke(
    chatId: number,
    telegramUserId: string,
    text: string,
  ): Promise<void> {
    if (telegramUserId !== this.adminTelegramId) {
      await this.sendText(
        chatId,
        '⛔ Chỉ admin mới có quyền sử dụng lệnh này.',
      );
      return;
    }

    const parts = text.split(/\s+/);
    if (parts.length < 2) {
      await this.sendText(chatId, '📧 Dùng: /revoke email@ví.dụ');
      return;
    }

    const email = parts[1].toLowerCase().trim();
    const user = await this.userRepository.findOne({ where: { email } });
    if (!user) {
      await this.sendText(chatId, `❌ Không tìm thấy tài khoản: ${email}`);
      return;
    }

    // Remove permission
    await this.permissionRepository.delete({
      userId: user.userId,
      module: STAFF_MODULES.BOT_CONVERTER,
    });
    // Unlink telegram
    if (user.telegramId) {
      await this.userRepository.update(user.userId, {
        telegramId: null as unknown as string,
      });
    }

    this.logger.log(
      `❌ Revoked bot_converter from user ${user.userId} (${email})`,
    );
    await this.sendText(
      chatId,
      `✅ Đã thu hồi quyền của *${user.fullName}* (${email})`,
      { parse_mode: 'Markdown' },
    );
  }

  // ===== /status — Kiểm tra trạng thái =====

  private async handleStatus(
    chatId: number,
    telegramUserId: string,
  ): Promise<void> {
    const user = await this.userRepository.findOne({
      where: { telegramId: telegramUserId },
    });
    if (!user) {
      await this.sendText(
        chatId,
        '🔗 Bạn chưa liên kết tài khoản.\nDùng /register email@ví.dụ để liên kết.',
      );
      return;
    }

    const perm = await this.permissionRepository.findOne({
      where: { userId: user.userId, module: STAFF_MODULES.BOT_CONVERTER },
    });

    if (!perm || !perm.canRead) {
      await this.sendText(
        chatId,
        `📧 Liên kết: ${user.email}\n⛔ Chưa có quyền sử dụng bot. Liên hệ admin.`,
      );
      return;
    }

    await this.sendText(
      chatId,
      `✅ *Trạng thái: Hoạt động*\n\n` +
        `👤 *${user.fullName}*\n` +
        `📧 ${user.email}\n` +
        `🔗 Telegram đã liên kết\n` +
        `🤖 Quyền chuyển đổi: ✅\n\n` +
        `Gửi link Shopee để chuyển đổi!`,
      { parse_mode: 'Markdown' },
    );
  }

  // ===== /a — Convert inline & reply monospace =====

  private async handleACommand(
    chatId: number,
    telegramUserId: string,
    text: string,
    messageId: number,
    firstName: string,
    username: string,
  ): Promise<void> {
    // Content = everything after "/a" (or "/a@botname") + first whitespace
    const content = text.replace(/^\/a(?:@\w+)?\s*/, '').trim();

    if (!content) {
      await this.sendText(
        chatId,
        '📝 Cách dùng: /a <nội dung có link Shopee>\n\nVí dụ:\n/a ‼️Deal hot https://s.shopee.vn/abc',
        { reply_to_message_id: messageId },
      );
      return;
    }

    // Find user (admin auto-linked, no /register needed)
    const user = await this.findUserOrAdmin(telegramUserId);
    if (!user) {
      await this.sendText(
        chatId,
        '🔗 Liên kết tài khoản trước: /register email@ví.dụ',
        {
          reply_to_message_id: messageId,
        },
      );
      return;
    }

    // Check permission (admin bypasses)
    if (!this.isAdmin(telegramUserId)) {
      const perm = await this.permissionRepository.findOne({
        where: { userId: user.userId, module: STAFF_MODULES.BOT_CONVERTER },
      });
      if (!perm || !perm.canRead) {
        await this.sendText(chatId, '⛔ Chưa được cấp quyền. Liên hệ admin.', {
          reply_to_message_id: messageId,
        });
        return;
      }
    }

    // Find all Shopee links
    const shopeeRegex =
      /https?:\/\/(?:s\.shopee\.vn|shopee\.vn|vn\.xiapibuy\.com|shp\.ee)[^\s)>\]\u200B-\u200D\u2060\uFEFF]*/gi;
    const matches = [...content.matchAll(shopeeRegex)];

    if (matches.length === 0) {
      await this.sendText(
        chatId,
        '❌ Không tìm thấy link Shopee trong nội dung.',
        {
          reply_to_message_id: messageId,
        },
      );
      return;
    }

    const loadingId = await this.sendText(chatId, '⏳ Đang chuyển đổi...');

    try {
      let convertedContent = content;
      const staffUid = `UID${user.userId}`;

      for (const match of matches) {
        const originalUrl = match[0];
        try {
          const result = await this.shopeeService.generateAffiliateLink(
            'vn',
            originalUrl,
            staffUid,
            'VunVen',
          );
          if (result?.shortLink || result?.longLink) {
            let finalUrl = result.shortLink || result.longLink;
            try {
              const shortened = await this.urlShortenerService.create(
                user.userId,
                {
                  originalUrl: finalUrl,
                  title: 'converter_bot',
                } as any,
              );
              if (shortened?.shortCode) {
                const frontendUrl =
                  this.configService.get<string>('FRONTEND_URL') ||
                  'https://vunven.vn';
                finalUrl = `${frontendUrl}/s/${shortened.shortCode}`;
              }
            } catch {}
            convertedContent = convertedContent.replace(originalUrl, finalUrl);
          }
        } catch (err) {
          this.logger.error(`/a convert error for ${originalUrl}:`, err);
        }
      }

      await this.deleteMessage(chatId, loadingId);

      // Send plain text (reply to original, no link preview)
      await this.sendText(chatId, convertedContent, {
        reply_to_message_id: messageId,
        link_preview_options: { is_disabled: true },
      });

      this.logger.log(
        `/a converted ${matches.length} link(s) for ${user.email}`,
      );
    } catch (error) {
      this.logger.error('/a conversion error:', error);
      await this.deleteMessage(chatId, loadingId);
      await this.sendText(chatId, '❌ Lỗi khi chuyển đổi. Thử lại.');
    }
  }

  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  // ===== PUBLIC API: Convert content (for N8N / HTTP API) =====

  /**
   * Convert all Shopee/TikTok/Lazada links in content to affiliate links.
   * Used by HTTP API endpoint (POST /converter-bot/convert).
   *
   * RULE: If content contains ANY link from unsupported domains → reject entirely.
   *       Only process if ALL links belong to Shopee/TikTok/Lazada.
   *
   * @param content - Text content containing links
   * @param userId - User ID for KPI tracking (default: 2 = admin)
   * @returns { content, convertedCount, originalLinks, convertedLinks }
   */
  async convertContent(
    content: string,
    userId: number = 2,
  ): Promise<{
    content: string;
    convertedCount: number;
    totalLinks: number;
    originalLinks: string[];
    convertedLinks: string[];
    rejected?: boolean;
    rejectedDomains?: string[];
  }> {
    // Step 1: Find ALL URLs in content (any domain)
    const allUrlRegex = /https?:\/\/[^\s)>\]\u200B-\u200D\u2060\uFEFF]+/gi;
    const allUrls = [...content.matchAll(allUrlRegex)].map((m) => m[0]);

    if (allUrls.length === 0) {
      return {
        content,
        convertedCount: 0,
        totalLinks: 0,
        originalLinks: [],
        convertedLinks: [],
      };
    }

    // Step 2: Check if ALL URLs are from supported domains
    const supportedDomainRegex =
      /^https?:\/\/(?:s\.shopee\.vn|shopee\.vn|vn\.xiapibuy\.com|shp\.ee|shope\.ee|(?:(?:vt|shop|www)?\.?tiktok\.com)|(?:www\.)?lazada\.vn|(?:www\.)?lazada\.com|(?:www\.)?lazada\.co\.th|(?:www\.)?lazada\.sg|s\.lazada\.vn|lzd\.co)/i;

    const unsupportedUrls = allUrls.filter(
      (url) => !supportedDomainRegex.test(url),
    );

    if (unsupportedUrls.length > 0) {
      // Extract domain names for logging
      const unsupportedDomains = unsupportedUrls.map((url) => {
        try {
          return new URL(url).hostname;
        } catch {
          return url.substring(0, 50);
        }
      });
      const uniqueDomains = [...new Set(unsupportedDomains)];

      this.logger.warn(
        `API convert REJECTED: content has unsupported domains: [${uniqueDomains.join(', ')}]`,
      );

      return {
        content,
        convertedCount: 0,
        totalLinks: allUrls.length,
        originalLinks: allUrls,
        convertedLinks: [],
        rejected: true,
        rejectedDomains: uniqueDomains,
      };
    }

    // Step 3: All URLs are supported → convert them
    const supportedLinksRegex =
      /https?:\/\/(?:s\.shopee\.vn|shopee\.vn|vn\.xiapibuy\.com|shp\.ee|shope\.ee|(?:(?:vt|shop|www)?\.?tiktok\.com)|(?:www\.)?lazada\.vn|(?:www\.)?lazada\.com|(?:www\.)?lazada\.co\.th|(?:www\.)?lazada\.sg|s\.lazada\.vn|lzd\.co)[^\s)>\]\u200B-\u200D\u2060\uFEFF]*/gi;
    const matches = [...content.matchAll(supportedLinksRegex)];

    let convertedContent = content;
    const subId2 = 'FB000';
    const originalLinks: string[] = [];
    const convertedLinks: string[] = [];
    let convertedCount = 0;

    for (const match of matches) {
      const originalUrl = match[0];
      originalLinks.push(originalUrl);
      try {
        const result = await this.convertSingleLink(
          originalUrl,
          subId2,
          userId,
          'converter_api',
        );
        const finalUrl = result?.shortUrl || result?.affiliateUrl || null;
        if (finalUrl && finalUrl !== originalUrl) {
          convertedContent = convertedContent.replace(originalUrl, finalUrl);
          convertedLinks.push(finalUrl);
          convertedCount++;
        } else {
          convertedLinks.push(originalUrl);
        }
      } catch (err) {
        this.logger.error(`API convert error for ${originalUrl}:`, err);
        convertedLinks.push(originalUrl);
      }
    }

    this.logger.log(
      `API converted ${convertedCount}/${matches.length} link(s) for userId=${userId}`,
    );

    return {
      content: convertedContent,
      convertedCount,
      totalLinks: matches.length,
      originalLinks,
      convertedLinks,
    };
  }

  /**
   * Find user by telegramId, or fallback to admin account (userId=2) for super_admin.
   * Returns null only if not linked AND not admin.
   */
  private async findUserOrAdmin(telegramUserId: string): Promise<User | null> {
    // Try linked user first
    const user = await this.userRepository.findOne({
      where: { telegramId: telegramUserId },
    });
    if (user) return user;

    // Admin bypass — no need to /register
    if (telegramUserId === this.adminTelegramId) {
      const admin = await this.userRepository.findOne({
        where: { userId: 2 } as any,
      });
      if (admin) {
        // Auto-link admin's telegram for future lookups
        await this.userRepository.update(admin.userId, {
          telegramId: telegramUserId,
        });
        this.logger.log(
          `Auto-linked admin telegram ${telegramUserId} → user ${admin.userId}`,
        );
        return admin;
      }
    }

    return null;
  }

  private isAdmin(telegramUserId: string): boolean {
    return telegramUserId === this.adminTelegramId;
  }

  // ===== SHOPEE LINK CONVERSION =====

  private async handleShopeeLink(
    chatId: number,
    telegramUserId: string,
    shopeeUrl: string,
    firstName: string,
    username: string,
  ): Promise<void> {
    // Find user (admin auto-linked, no /register needed)
    const user = await this.findUserOrAdmin(telegramUserId);
    if (!user) {
      await this.sendText(
        chatId,
        `🔗 Bạn cần liên kết tài khoản trước.\n\nDùng: /register email@ví.dụ`,
      );
      return;
    }

    // Check permission (admin bypasses)
    if (!this.isAdmin(telegramUserId)) {
      const perm = await this.permissionRepository.findOne({
        where: { userId: user.userId, module: STAFF_MODULES.BOT_CONVERTER },
      });
      if (!perm || !perm.canRead) {
        await this.sendText(
          chatId,
          '⛔ Bạn chưa được cấp quyền chuyển đổi. Liên hệ admin.',
        );
        return;
      }
    }

    // Send loading
    const loadingId = await this.sendText(chatId, '⏳ Đang chuyển đổi...');

    try {
      const staffUid = `UID${user.userId}`;
      const result = await this.convertSingleLink(
        shopeeUrl,
        staffUid,
        user.userId,
        'converter_bot',
      );

      await this.deleteMessage(chatId, loadingId);

      if (!result) {
        await this.sendText(
          chatId,
          '❌ Không thể tạo affiliate link cho URL này.',
        );
        return;
      }

      // Reply with both affiliate link and vunven short link
      const displayName = username ? `@${username}` : firstName;
      const finalDisplay = result.shortUrl || result.affiliateUrl;
      let messageText = `🔗 *Link đã chuyển đổi*\n\n`;
      if (result.shortUrl) {
        messageText += `📎 Vun Vén: ${result.shortUrl}\n`;
        messageText += `🛒 Affiliate: ${result.affiliateUrl}\n`;
      } else {
        messageText += `${result.affiliateUrl}\n`;
      }
      messageText += `\n👤 ${displayName} · ${user.fullName}`;

      await this.sendText(chatId, messageText, {
        parse_mode: 'Markdown',
        link_preview_options: { is_disabled: true },
      });

      this.logger.log(
        `Converted link for ${user.email}: ${shopeeUrl} → ${finalDisplay}`,
      );
    } catch (error) {
      this.logger.error(`Error converting link for ${user.email}:`, error);
      await this.deleteMessage(chatId, loadingId);
      await this.sendText(
        chatId,
        '❌ Lỗi khi chuyển đổi link. Vui lòng thử lại.',
      );
    }
  }

  // ===== SHOPEE LINK EXTRACTION =====

  private extractShopeeLink(text: string): string | null {
    if (!text) return null;
    const cleanText = text.replace(/[\u200B-\u200D\u2060\uFEFF]/g, '').trim();
    const patterns = [
      /(https?:\/\/(?:s\.shopee\.vn|shopee\.vn|vn\.xiapibuy\.com)[^\s)>\]]+)/i,
      /(https?:\/\/(?:shp\.ee)[^\s)>\]]+)/i,
    ];
    for (const regex of patterns) {
      const match = cleanText.match(regex);
      if (match)
        return match[1].replace(/[\u200B-\u200D\u2060\uFEFF]/g, '').trim();
    }
    return null;
  }

  // ===== TIKTOK / LAZADA LINK EXTRACTION =====

  private extractTikTokOrLazadaLink(text: string): string | null {
    if (!text) return null;
    const cleanText = text.replace(/[\u200B-\u200D\u2060\uFEFF]/g, '').trim();
    const patterns = [
      // TikTok Shop / TikTok
      /(https?:\/\/(?:(?:vt|shop|www)?\.?tiktok\.com)[^\s)>\]]+)/i,
      // Lazada
      /(https?:\/\/(?:(?:www\.)?lazada\.(?:vn|com|co\.th|sg))[^\s)>\]]+)/i,
    ];
    for (const regex of patterns) {
      const match = cleanText.match(regex);
      if (match)
        return match[1].replace(/[\u200B-\u200D\u2060\uFEFF]/g, '').trim();
    }
    return null;
  }

  // ===== SHARED: Convert a single link (Shopee / TikTok / Lazada) =====

  private async convertSingleLink(
    originalUrl: string,
    subId: string,
    userId: number,
    title: string,
  ): Promise<{ affiliateUrl: string; shortUrl: string | null } | null> {
    let affiliateUrl: string | null = null;

    // Determine link type and convert
    if (this.accessTradeService.isTikTokUrl(originalUrl)) {
      const result = await this.accessTradeService.createTikTokShopLink(
        originalUrl,
        subId,
        { utmSource: 'vunven', utmMedium: subId },
      );
      if (result.success && result.data) {
        affiliateUrl = result.data.shortUrl || result.data.affiliateUrl;
      }
    } else if (this.accessTradeService.isLazadaUrl(originalUrl)) {
      const result = await this.accessTradeService.createLazadaLink(
        originalUrl,
        subId,
        { utmSource: 'vunven', utmMedium: subId },
      );
      if (result.success && result.data) {
        affiliateUrl = result.data.shortUrl || result.data.affiliateUrl;
      }
    } else {
      // Shopee
      const result = await this.shopeeService.generateAffiliateLink(
        'vn',
        originalUrl,
        subId,
        'VunVen',
      );
      if (result?.shortLink || result?.longLink) {
        affiliateUrl = result.shortLink || result.longLink;
      }
    }

    if (!affiliateUrl) return null;

    // Shorten via URL shortener
    let shortUrl: string | null = null;
    try {
      const shortened = await this.urlShortenerService.create(userId, {
        originalUrl: affiliateUrl,
        title,
      } as any);
      if (shortened?.shortCode) {
        const frontendUrl =
          this.configService.get<string>('FRONTEND_URL') || 'https://vunven.vn';
        shortUrl = `${frontendUrl}/s/${shortened.shortCode}`;
      }
    } catch {}

    return { affiliateUrl, shortUrl };
  }

  // ===== ACCESSTRADE LINK CONVERSION (TikTok / Lazada single link in chat) =====

  private async handleAccessTradeLink(
    chatId: number,
    telegramUserId: string,
    url: string,
    firstName: string,
    username: string,
  ): Promise<void> {
    const user = await this.findUserOrAdmin(telegramUserId);
    if (!user) {
      await this.sendText(
        chatId,
        '🔗 Bạn cần liên kết tài khoản trước.\n\nDùng: /register email@ví.dụ',
      );
      return;
    }

    if (!this.isAdmin(telegramUserId)) {
      const perm = await this.permissionRepository.findOne({
        where: { userId: user.userId, module: STAFF_MODULES.BOT_CONVERTER },
      });
      if (!perm || !perm.canRead) {
        await this.sendText(
          chatId,
          '⛔ Bạn chưa được cấp quyền chuyển đổi. Liên hệ admin.',
        );
        return;
      }
    }

    const platform = this.accessTradeService.isTikTokUrl(url)
      ? 'TikTok'
      : 'Lazada';
    const loadingId = await this.sendText(
      chatId,
      `⏳ Đang chuyển đổi link ${platform}...`,
    );

    try {
      const staffUid = `UID${user.userId}`;
      const result = await this.convertSingleLink(
        url,
        staffUid,
        user.userId,
        'converter_bot',
      );

      await this.deleteMessage(chatId, loadingId);

      if (!result) {
        await this.sendText(
          chatId,
          `❌ Không thể tạo affiliate link ${platform} cho URL này.`,
        );
        return;
      }

      const displayName = username ? `@${username}` : firstName;
      const finalDisplay = result.shortUrl || result.affiliateUrl;
      let messageText = `🔗 *Link ${platform} đã chuyển đổi*\n\n`;
      if (result.shortUrl) {
        messageText += `📎 Vun Vén: ${result.shortUrl}\n`;
        messageText += `🛒 Affiliate: ${result.affiliateUrl}\n`;
      } else {
        messageText += `${result.affiliateUrl}\n`;
      }
      messageText += `\n👤 ${displayName} · ${user.fullName}`;

      await this.sendText(chatId, messageText, {
        parse_mode: 'Markdown',
        link_preview_options: { is_disabled: true },
      });

      this.logger.log(
        `Converted ${platform} link for ${user.email}: ${url} → ${finalDisplay}`,
      );
    } catch (error) {
      this.logger.error(
        `Error converting ${platform} link for ${user.email}:`,
        error,
      );
      await this.deleteMessage(chatId, loadingId);
      await this.sendText(
        chatId,
        `❌ Lỗi khi chuyển đổi link ${platform}. Vui lòng thử lại.`,
      );
    }
  }

  // ===== TELEGRAM API HELPERS =====

  async sendText(
    chatId: number,
    text: string,
    options?: Record<string, unknown>,
  ): Promise<number> {
    const result = await this.callApi('sendMessage', {
      chat_id: chatId,
      text,
      ...options,
    });
    const res = result?.result as Record<string, unknown> | undefined;
    return (res?.message_id as number) || 0;
  }

  private async deleteMessage(
    chatId: number,
    messageId: number,
  ): Promise<void> {
    if (!messageId) return;
    try {
      await this.callApi('deleteMessage', {
        chat_id: chatId,
        message_id: messageId,
      });
    } catch {
      // Ignore
    }
  }

  private async callApi(
    method: string,
    params: Record<string, unknown>,
    retries = 3,
  ): Promise<Record<string, unknown> | null> {
    if (!this.botToken) {
      this.logger.warn('CONVERTER_BOT_TOKEN not configured');
      return null;
    }

    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10_000);

        const response = await fetch(`${this.apiUrl}/${method}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
          signal: controller.signal,
        });

        clearTimeout(timeout);
        const data = await response.json();

        if (!data.ok && data.error_code === 429) {
          const retryAfter = data.parameters?.retry_after || 5;
          this.logger.warn(`Rate limited, retry after ${retryAfter}s`);
          await new Promise((r) => setTimeout(r, retryAfter * 1000));
          continue;
        }

        return data as Record<string, unknown>;
      } catch (error) {
        if (attempt === retries) {
          this.logger.error(
            `API ${method} failed after ${retries} attempts:`,
            error,
          );
        }
        await new Promise((r) => setTimeout(r, 1000 * attempt));
      }
    }
    return null;
  }

  // ===== WEBHOOK MANAGEMENT =====

  async getWebhookInfo(): Promise<unknown> {
    const result = await this.callApi('getWebhookInfo', {});
    return result?.result || null;
  }

  async setWebhook(url: string): Promise<unknown> {
    const result = await this.callApi('setWebhook', {
      url,
      allowed_updates: ['message', 'my_chat_member'],
    });
    return result;
  }

  async deleteWebhook(): Promise<unknown> {
    const result = await this.callApi('deleteWebhook', {});
    return result;
  }
}
