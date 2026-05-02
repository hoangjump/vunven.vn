import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ShopeeService } from '@modules/shopee/shopee.service';
import { UrlShortenerService } from '@modules/url-shortener/url-shortener.service';
import { ProductPriceHistoryService } from './product-price-history.service';

/**
 * Price Bot Service
 * Telegram bot #4 — receives Shopee links, returns price history chart + affiliate "Mua Ngay" button
 * Token: PRICE_BOT_TOKEN (separate bot identity)
 * SubId1: VunVen, SubId2: FB0000
 * ONLY operates in allowed group chat. Private messages get friendly redirect.
 */
@Injectable()
export class PriceBotService {
  private readonly logger = new Logger(PriceBotService.name);
  private readonly botToken: string;
  private readonly apiUrl: string;
  private readonly allowedGroupId: number = -1002864710293;
  private readonly groupLink: string = 'https://t.me/vunven_group';

  constructor(
    private readonly shopeeService: ShopeeService,
    private readonly urlShortenerService: UrlShortenerService,
    private readonly configService: ConfigService,
    private readonly priceHistoryService: ProductPriceHistoryService,
  ) {
    this.botToken = this.configService.get<string>('PRICE_BOT_TOKEN', '');
    this.apiUrl = `https://api.telegram.org/bot${this.botToken}`;
  }

  // ===== WEBHOOK HANDLER =====

  async processWebhook(update: Record<string, unknown>): Promise<void> {
    try {
      const updateKeys = Object.keys(update).filter((k) => k !== 'update_id');
      this.logger.debug(`Update keys: [${updateKeys.join(', ')}]`);

      const msg = (update as any).message;
      const myChatMember = (update as any).my_chat_member;

      // Handle bot being added to a group
      if (myChatMember) {
        await this.handleMyChatMember(myChatMember);
        return;
      }

      if (msg) {
        await this.handleMessage(msg);
      } else {
        this.logger.debug('No message or my_chat_member in update');
      }
    } catch (error) {
      this.logger.error('Error processing price bot webhook:', error);
    }
  }

  /**
   * Handle bot being added/removed from groups
   * If added to unauthorized group → warn and leave
   */
  private async handleMyChatMember(update: any): Promise<void> {
    const chatId: number = update.chat.id;
    const chatType: string = update.chat.type;
    const newStatus: string = update.new_chat_member?.status;

    // Only care about being added to a group/supergroup
    if (!['group', 'supergroup'].includes(chatType)) return;
    if (!['member', 'administrator'].includes(newStatus)) return;

    // Check if it's the allowed group
    if (chatId === this.allowedGroupId) {
      this.logger.log(`Price Bot added to allowed group ${chatId}`);
      return;
    }

    // Unauthorized group — warn and leave
    this.logger.warn(
      `Price Bot added to unauthorized group ${chatId} — leaving...`,
    );
    await this.sendTextMessage(
      chatId,
      `⚠️ Phát hiện nhóm trái phép — Hãy truy cập nhóm của VunVen tại ${this.groupLink} để sử dụng bot!`,
    );
    await this.leaveChat(chatId);
  }

  private async handleMessage(message: any): Promise<void> {
    const chatId: number = message.chat.id;
    const chatType: string = message.chat.type;
    const text: string = message.text?.trim() || '';
    const messageId: number = message.message_id;
    const firstName: string = message.from?.first_name || 'bạn';

    this.logger.debug(
      `Message: chatId=${chatId}, type=${chatType}, text="${text.substring(0, 80)}"`,
    );

    // ===== PRIVATE CHAT — friendly redirect =====
    if (chatType === 'private') {
      await this.sendTextMessage(
        chatId,
        `Xin chào ${firstName} 🌸\n\n` +
          `Cảm ơn bạn đã quan tâm đến Bot Lịch Sử Giá của VunVen! ❤️\n\n` +
          `Bot hiện chỉ hoạt động trong nhóm chính thức của VunVen. ` +
          `Bạn vui lòng tham gia nhóm để sử dụng đầy đủ tính năng nhé:\n\n` +
          `👉 ${this.groupLink}\n\n` +
          `Tại đó bạn chỉ cần gửi lệnh:\n` +
          `/c <link Shopee>\n\n` +
          `Bot sẽ trả về:\n` +
          `📈 Biểu đồ lịch sử giá\n` +
          `💰 Giá thấp nhất / cao nhất\n` +
          `🎁 Link nhận hạt gạo qua VunVen\n\n` +
          `Hẹn gặp bạn trong nhóm! 🙏`,
      );
      return;
    }

    // ===== GROUP/SUPERGROUP — check authorization =====
    if (['group', 'supergroup'].includes(chatType)) {
      if (chatId !== this.allowedGroupId) {
        // Unauthorized group — warn only on Shopee links or commands (don't spam every message)
        if (text.startsWith('/') || this.extractShopeeLink(text)) {
          await this.sendTextMessage(
            chatId,
            `⚠️ Phát hiện nhóm trái phép — Hãy truy cập nhóm của VunVen tại ${this.groupLink} để sử dụng bot!`,
          );
        }
        return;
      }

      // ===== Allowed group — process =====

      const botUsername = this.configService.get<string>(
        'PRICE_BOT_USERNAME',
        '',
      );
      const cmdText = this.stripBotMention(text, botUsername);

      // /start
      if (cmdText === '/start') {
        this.logger.debug('Handling /start command');
        await this.sendTextMessage(
          chatId,
          `📊 *Bot Lịch Sử Giá — VunVen*\n\n` +
            `Dùng lệnh /c + link Shopee để xem biểu đồ giá & nhận link nhận hạt gạo!\n\n` +
            `Ví dụ: /c https://shopee.vn/product-i.123.456\n\n` +
            `✅ Hỗ trợ: shopee.vn, s.shopee.vn, shp.ee`,
          { parse_mode: 'Markdown' },
        );
        return;
      }

      // /help
      if (cmdText === '/help') {
        this.logger.debug('Handling /help command');
        await this.sendTextMessage(
          chatId,
          `🔍 *Hướng dẫn sử dụng*\n\n` +
            `1️⃣ Copy link sản phẩm từ Shopee\n` +
            `2️⃣ Gửi: /c <link>\n` +
            `3️⃣ Bot trả về biểu đồ giá + link nhận hạt gạo\n\n` +
            `Ví dụ: /c https://shopee.vn/abc-i.123.456\n\n` +
            `📌 _Dữ liệu giá chỉ mang tính tham khảo_`,
          { parse_mode: 'Markdown' },
        );
        return;
      }

      // /c [link] — main command
      if (cmdText.startsWith('/c ') || cmdText === '/c') {
        const linkPart = cmdText.substring(3).trim();
        this.logger.debug(
          `/c command — linkPart: "${linkPart.substring(0, 80)}"`,
        );
        const shopeeUrl = this.extractShopeeLink(linkPart);
        this.logger.debug(
          `/c command — extracted shopeeUrl: ${shopeeUrl ? shopeeUrl.substring(0, 80) : 'null'}`,
        );
        if (shopeeUrl) {
          await this.handleShopeeLink(chatId, shopeeUrl, messageId);
        } else {
          await this.sendTextMessage(
            chatId,
            '⚠️ Vui lòng gửi kèm link Shopee\n\nVí dụ: /c https://shopee.vn/product-abc-i.123.456',
          );
        }
        return;
      }

      // Plain Shopee link (works when privacy mode is disabled)
      const shopeeUrl = this.extractShopeeLink(text);
      if (shopeeUrl) {
        await this.handleShopeeLink(chatId, shopeeUrl, messageId);
        return;
      }

      // Ignore non-link, non-command messages in group
      return;
    }
  }

  // ===== SHOPEE LINK PROCESSING =====

  private async handleShopeeLink(
    chatId: number,
    originalUrl: string,
    userMessageId: number,
  ): Promise<void> {
    let loadingMsgId: number | null = null;
    this.logger.log(`Processing Shopee link: ${originalUrl.substring(0, 80)}`);

    try {
      // Send loading message
      loadingMsgId = await this.sendTextMessage(
        chatId,
        '⏳ Đang phân tích giá và tạo link nhận hạt gạo...',
      );
      this.logger.debug(`Loading message sent, id=${loadingMsgId}`);

      // Clean URL
      const cleanUrl = originalUrl
        .replace(/[\u200B-\u200D\uFEFF\u2060]/g, '')
        .trim();

      // Parallel: affiliate link (subId1=VunVen, subId2=FB0000) + price history
      const [affiliateResult, priceHistoryResult] = await Promise.all([
        this.shopeeService.generateAffiliateLinkForFacebook(
          'vn',
          cleanUrl,
          'VunVen',
        ),
        this.shopeeService.fetchPriceHistory(cleanUrl),
      ]);

      // Generate affiliate short link
      let finalShortUrl = affiliateResult?.shortLink || '';
      if (affiliateResult?.success && affiliateResult.shortLink) {
        try {
          const shortUrlBase =
            this.configService.get<string>('SHORT_URL_BASE') ||
            'https://vunven.vn/s';
          // userId=1 = system/bot user for URL shortener
          const botUserId = this.configService.get<number>(
            'WEBHOOK_BOT_USER_ID',
            1,
          );
          const shortened = await this.urlShortenerService.create(botUserId, {
            originalUrl: affiliateResult.shortLink,
            title:
              priceHistoryResult?.product?.name?.substring(0, 100) ||
              'Shopee Product',
          });
          finalShortUrl = `${shortUrlBase}/${shortened.shortCode}`;
        } catch (err) {
          this.logger.warn(`Could not shorten URL: ${err.message}`);
        }
      }

      // Delete loading message
      if (loadingMsgId) {
        await this.deleteMessage(chatId, loadingMsgId);
      }

      // Build response
      if (priceHistoryResult?.success && priceHistoryResult?.product) {
        // Cache price history to database
        this.priceHistoryService
          .saveFromExternalData(cleanUrl, priceHistoryResult)
          .catch((err) => {
            this.logger.warn(`Failed to cache price history: ${err.message}`);
          });

        await this.sendProductWithChart(
          chatId,
          priceHistoryResult.product,
          priceHistoryResult.history,
          finalShortUrl,
        );
      } else if (finalShortUrl) {
        // No price history but have affiliate link
        await this.sendTextMessage(
          chatId,
          `⚠️ Không tìm được lịch sử giá cho sản phẩm này.\n\n🎁 Link nhận hạt gạo:\n${finalShortUrl}`,
        );
      } else {
        await this.sendTextMessage(
          chatId,
          `❌ Không thể xử lý link này.\n\n💡 Lý do: ${affiliateResult?.message || 'Lỗi không xác định'}\n\nThử paste lại link gốc từ Shopee nhé!`,
        );
      }
    } catch (error) {
      this.logger.error('Error handling Shopee link in price bot:', error);
      if (loadingMsgId) {
        await this.deleteMessage(chatId, loadingMsgId);
      }
      await this.sendTextMessage(
        chatId,
        '❌ Có lỗi xảy ra. Vui lòng thử lại sau.',
      );
    }
  }

  // ===== SEND PRODUCT WITH CHART =====

  private async sendProductWithChart(
    chatId: number,
    product: any,
    history: any,
    shortUrl: string,
  ): Promise<void> {
    const parsePrice = (priceStr: unknown): number => {
      if (typeof priceStr === 'number') return priceStr;
      if (typeof priceStr === 'string')
        return parseInt(priceStr.replace(/[.,]/g, ''), 10) || 0;
      return 0;
    };

    const name: string = product.name || 'Sản phẩm Shopee';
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
    const sold: number = product.sold || product.historical_sold || 0;
    const location: string = product.shop_location || 'Việt Nam';

    // Calculate stats from history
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
      prices = history.prices.map((p: unknown) =>
        typeof p === 'number' ? p : (p as any).price || (p as any).value || 0,
      );

      if (history.ts && Array.isArray(history.ts)) {
        dates = history.ts.map((ts: number) => {
          const d = new Date(ts);
          if (!isNaN(d.getTime())) {
            return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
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

    const formatPrice = (p: number) => p.toLocaleString('vi-VN') + 'đ';
    const formatNum = (n: number) =>
      n >= 1000000
        ? (n / 1000000).toFixed(1) + 'M'
        : n >= 1000
          ? (n / 1000).toFixed(1) + 'k'
          : n.toString();

    // Price status
    const priceStatus =
      priceChange === 0
        ? '📊 Giá ổn định'
        : priceChange > 0
          ? `📈 Tăng ${priceChange}% so với trước`
          : `📉 Giảm ${Math.abs(priceChange)}% so với trước`;

    // Generate chart URL
    const chartUrl = this.generateChartImageUrl({
      name,
      currentPrice,
      originalPrice,
      lowestPrice,
      highestPrice,
      discount,
      rating,
      sold: formatNum(sold),
      location,
      prices,
      dates,
      shortUrl,
    });

    // Caption — short, chart image already has full details (same pattern as Bot #2)
    const caption = `🛒 *${this.escapeMarkdown(name)}*\n\n${priceStatus}\n\n_Nguồn: vunven.vn_`;

    // Inline keyboard — "Mua Ngay" button
    const inlineKeyboard = shortUrl
      ? [[{ text: '🎁 Link Hoàn Tiền', url: shortUrl }]]
      : [];

    if (chartUrl) {
      this.logger.debug(
        `Chart URL (len=${chartUrl.length}): ${chartUrl.substring(0, 120)}...`,
      );
      await this.sendPhotoMessage(chatId, chartUrl, caption, inlineKeyboard);
    } else {
      // Fallback: text with full info
      const fallback =
        `📊 *Lịch sử giá*\n\n*${this.escapeMarkdown(name.substring(0, 80))}*\n\n` +
        `💰 *${formatPrice(currentPrice)}* ${discount > 0 ? `~${formatPrice(originalPrice)}~ *-${discount}%*` : ''}\n` +
        `⭐ ${rating.toFixed(1)} (${formatNum(sold)} đã bán) • 📍 ${location}\n\n` +
        `${priceStatus}\n📉 Thấp nhất: *${formatPrice(lowestPrice)}*\n📈 Cao nhất: *${formatPrice(highestPrice)}*` +
        (shortUrl ? `\n\n🎁 *Link nhận hạt gạo:*\n${shortUrl}` : '') +
        `\n\n_Nguồn: vunven.vn • Chỉ mang tính tham khảo_`;
      await this.sendTextMessage(chatId, fallback, { parse_mode: 'Markdown' });
    }
  }

  // ===== CHART URL GENERATION =====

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
        refCode: 'PriceBot',
      });
      return `${baseUrl}/api/chart/price-history?${params.toString()}`;
    } catch (error) {
      this.logger.error('Error generating chart URL:', error);
      return null;
    }
  }

  // ===== EXTRACT SHOPEE LINK =====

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

  // ===== TELEGRAM API HELPERS =====

  async sendTextMessage(
    chatId: number,
    text: string,
    options?: Record<string, unknown>,
  ): Promise<number | null> {
    const result = await this.callApi('sendMessage', {
      chat_id: chatId,
      text,
      ...options,
    });
    return result?.result?.message_id || null;
  }

  private async deleteMessage(
    chatId: number,
    messageId: number,
  ): Promise<boolean> {
    try {
      await this.callApi('deleteMessage', {
        chat_id: chatId,
        message_id: messageId,
      });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Send photo message — same pattern as Bot #2 (direct fetch, Markdown v1, no abort)
   */
  private async sendPhotoMessage(
    chatId: number,
    photoUrl: string,
    caption: string,
    inlineKeyboard?: { text: string; url: string }[][],
  ): Promise<void> {
    try {
      const body: Record<string, unknown> = {
        chat_id: chatId,
        photo: photoUrl,
        caption: caption.substring(0, 1024),
        parse_mode: 'Markdown',
      };
      if (inlineKeyboard && inlineKeyboard.length > 0) {
        body.reply_markup = { inline_keyboard: inlineKeyboard };
      }

      // Direct fetch like Bot #2 — no abort controller, longer timeout for image generation
      const response = await fetch(`${this.apiUrl}/sendPhoto`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const result = await response.json();

      if (!result?.ok) {
        this.logger.warn(
          `sendPhoto failed [${result?.error_code}]: ${result?.description}`,
        );
        // Fallback to text
        const fallbackText =
          caption +
          (inlineKeyboard?.[0]?.[0]?.url
            ? `\n\n🎁 Link: ${inlineKeyboard[0][0].url}`
            : '');
        await this.sendTextMessage(chatId, fallbackText, {
          parse_mode: 'Markdown',
        });
      } else {
        this.logger.log('sendPhoto succeeded');
      }
    } catch (error) {
      this.logger.error('Error sending photo:', error);
      // Fallback to text
      const fallbackText =
        caption +
        (inlineKeyboard?.[0]?.[0]?.url
          ? `\n\n🎁 Link: ${inlineKeyboard[0][0].url}`
          : '');
      await this.sendTextMessage(chatId, fallbackText, {
        parse_mode: 'Markdown',
      });
    }
  }

  private async callApi(
    method: string,
    params: Record<string, unknown>,
    retries = 3,
  ): Promise<any> {
    if (!this.botToken) {
      this.logger.warn('PRICE_BOT_TOKEN not configured');
      return null;
    }

    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10000);

        const response = await fetch(`${this.apiUrl}/${method}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
          signal: controller.signal,
        });

        clearTimeout(timeout);
        const data = await response.json();

        if (!data.ok) {
          this.logger.error(
            `Price Bot Telegram API error [${method}]: ${JSON.stringify(data)}`,
          );
        }
        return data;
      } catch (error) {
        this.logger.warn(
          `Price Bot API attempt ${attempt}/${retries} failed: ${(error as Error).message}`,
        );
        if (attempt === retries) {
          this.logger.error(
            `Price Bot API request failed after ${retries} attempts`,
          );
          return null;
        }
        await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
      }
    }
    return null;
  }

  // ===== HELPERS =====

  /**
   * Strip @BotUsername from commands in group chats
   * e.g. '/c@MyBot https://...' → '/c https://...'
   */
  private stripBotMention(text: string, botUsername: string): string {
    if (!botUsername) return text;
    // Replace @BotUsername right after command, case-insensitive
    return text.replace(new RegExp(`@${botUsername}`, 'i'), '').trim();
  }

  private escapeMarkdown(text: string): string {
    return text.replace(/[_*[\]()~`>#+=|{}.!\\-]/g, '\\$&');
  }

  private async leaveChat(chatId: number): Promise<void> {
    try {
      await this.callApi('leaveChat', { chat_id: chatId });
      this.logger.log(`Price Bot left unauthorized chat ${chatId}`);
    } catch (error) {
      this.logger.warn(
        `Failed to leave chat ${chatId}: ${(error as Error).message}`,
      );
    }
  }

  // ===== WEBHOOK MANAGEMENT =====

  async setWebhook(url: string): Promise<unknown> {
    return this.callApi('setWebhook', { url });
  }

  async deleteWebhook(): Promise<unknown> {
    return this.callApi('deleteWebhook', {});
  }

  async getWebhookInfo(): Promise<unknown> {
    return this.callApi('getWebhookInfo', {});
  }
}
