import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class ShopeeAlertService {
  private readonly logger = new Logger(ShopeeAlertService.name);
  private readonly adminTelegramBotToken: string;
  private readonly adminTelegramChatId: string;

  constructor(private configService: ConfigService) {
    this.adminTelegramBotToken = this.configService.get<string>(
      'ADMIN_TELEGRAM_BOT_TOKEN',
      '',
    );
    this.adminTelegramChatId = this.configService.get<string>(
      'ADMIN_TELEGRAM_CHAT_ID',
      '',
    );
  }

  async sendAdminAlert(
    title: string,
    message: string,
    region?: string,
  ): Promise<void> {
    if (!this.adminTelegramBotToken || !this.adminTelegramChatId) {
      this.logger.warn('Admin Telegram alert not configured');
      return;
    }

    try {
      const alertText =
        `🚨 *${title}*\n\n` +
        `📍 Region: ${region || 'N/A'}\n` +
        `⏰ Time: ${new Date().toLocaleString('vi-VN')}\n\n` +
        `📝 *Chi tiết:*\n${message}\n\n` +
        `🔧 Vui lòng kiểm tra và cập nhật cookies mới tại Admin Panel.`;

      const url = `https://api.telegram.org/bot${this.adminTelegramBotToken}/sendMessage`;

      await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: this.adminTelegramChatId,
          text: alertText,
          parse_mode: 'Markdown',
        }),
      });

      this.logger.log(`Admin alert sent: ${title}`);
    } catch (error) {
      this.logger.error(`Failed to send admin alert: ${error.message}`);
    }
  }
}
