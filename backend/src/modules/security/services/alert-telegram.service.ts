import { Injectable, Logger } from '@nestjs/common';
import { SecurityService } from '../security.service';
import { SecurityEvent } from '../entities/security-event.entity';

/**
 * AlertTelegramService - Send security alerts via Telegram
 * Priority channel for critical/high severity events
 */
@Injectable()
export class AlertTelegramService {
  private readonly logger = new Logger(AlertTelegramService.name);

  // Admin Telegram IDs to receive alerts (should be from env or DB)
  private readonly adminTelegramIds: number[] = [];

  constructor(private readonly securityService: SecurityService) {
    // Load admin Telegram IDs from env
    const ids = process.env.ADMIN_TELEGRAM_IDS;
    const chatId = process.env.ADMIN_TELEGRAM_CHAT_ID;

    if (ids) {
      this.adminTelegramIds = ids
        .split(',')
        .map((id) => parseInt(id.trim(), 10));
    } else if (chatId) {
      this.adminTelegramIds = [parseInt(chatId, 10)];
    }
  }

  /**
   * Send security alert via Telegram
   */
  async sendSecurityAlert(event: SecurityEvent): Promise<void> {
    // Only send for critical and high severity
    if (event.severity !== 'critical' && event.severity !== 'high') {
      return;
    }

    // Skip if no Telegram IDs configured
    if (this.adminTelegramIds.length === 0) {
      this.logger.warn('No admin Telegram IDs configured');
      return;
    }

    const message = this.formatAlertMessage(event);

    for (const telegramId of this.adminTelegramIds) {
      try {
        await this.sendTelegramMessage(telegramId, message);
        this.logger.log(`Security alert sent to Telegram user ${telegramId}`);
      } catch (error) {
        this.logger.error(
          `Failed to send Telegram alert to ${telegramId}: ${error.message}`,
        );
      }
    }
  }

  /**
   * Format alert message for Telegram
   */
  private formatAlertMessage(event: SecurityEvent): string {
    const emoji = this.getSeverityEmoji(event.severity);
    const title =
      emoji + ' ' + event.severity.toUpperCase() + ' SECURITY ALERT';

    let message = `*${title}*\n\n`;
    message += `📅 *Time:* ${new Date(event.createdAt).toLocaleString('vi-VN')}\n`;
    message += `⚠️ *Event:* ${event.eventType.replace(/_/g, ' ').toUpperCase()}\n`;

    if (event.ipAddress) {
      message += `🌐 *IP:* \`${event.ipAddress}\`\n`;
    }

    if (event.userId) {
      message += `👤 *User ID:* ${event.userId}\n`;
    }

    if (event.actionTaken) {
      message += `🔧 *Action:* ${event.actionTaken}\n`;
    }

    message += `\n🔗 [View in Dashboard](https://admin.vunven.vn/dashboard/security)`;

    return message;
  }

  /**
   * Get emoji for severity level
   */
  private getSeverityEmoji(severity: string): string {
    const emojis: Record<string, string> = {
      low: 'ℹ️',
      medium: '⚠️',
      high: '🚨',
      critical: '🔴',
    };
    return emojis[severity] || '⚠️';
  }

  /**
   * Send message via Telegram Bot
   * This uses the existing TelegramBotService
   */
  private async sendTelegramMessage(
    telegramId: number,
    message: string,
  ): Promise<void> {
    // Import TelegramBotService dynamically to avoid circular dependency
    const { TelegramBotService } =
      await import('@modules/telegram-bot/telegram-bot.service');

    // Note: This is a simplified implementation
    // In production, you would inject TelegramBotService and use it directly
    // For now, we'll use a simple HTTP request to Telegram Bot API

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    if (!botToken) {
      throw new Error('TELEGRAM_BOT_TOKEN not configured');
    }

    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chat_id: telegramId,
        text: message,
        parse_mode: 'Markdown',
        disable_web_page_preview: true,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Telegram API error: ${error}`);
    }
  }

  /**
   * Batch send medium priority alerts (grouped every 5 minutes)
   */
  async sendBatchAlerts(events: SecurityEvent[]): Promise<void> {
    if (events.length === 0) return;

    const mediumEvents = events.filter((e) => e.severity === 'medium');
    if (mediumEvents.length === 0) return;

    const message = this.formatBatchAlertMessage(mediumEvents);

    for (const telegramId of this.adminTelegramIds) {
      try {
        await this.sendTelegramMessage(telegramId, message);
        this.logger.log(`Batch alert sent to Telegram user ${telegramId}`);
      } catch (error) {
        this.logger.error(
          `Failed to send batch alert to ${telegramId}: ${error.message}`,
        );
      }
    }
  }

  /**
   * Format batch alert message
   */
  private formatBatchAlertMessage(events: SecurityEvent[]): string {
    let message = '⚠️ *SECURITY ALERT SUMMARY*\n\n';
    message += `📅 *Time:* ${new Date().toLocaleString('vi-VN')}\n`;
    message += `📊 *Events:* ${events.length} new security events\n\n`;

    // Group by event type
    const grouped = events.reduce(
      (acc, event) => {
        const type = event.eventType;
        if (!acc[type]) {
          acc[type] = 0;
        }
        acc[type]++;
        return acc;
      },
      {} as Record<string, number>,
    );

    for (const [type, count] of Object.entries(grouped)) {
      message += `• ${type.replace(/_/g, ' ')}: ${count}\n`;
    }

    message += `\n🔗 [View in Dashboard](https://admin.vunven.vn/dashboard/security)`;

    return message;
  }
}
