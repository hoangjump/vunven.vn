import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserNotification } from './entities/notification.entity';
import { ChatbotSession } from '@modules/chatbot/entities/chatbot-session.entity';
import { NotificationType } from '@common/interfaces';
import { PaginatedResponseDto } from '@common/dto';
import { NotificationPreferencesService } from './notification-preferences.service';
import { BrandContextService } from '@common/brand';

/**
 * Notifications Service
 * Business logic for user notifications
 * Supports in-app, Telegram, and Messenger push notifications
 * Respects user notification preferences per type/channel
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly telegramBotToken: string;
  private readonly messengerPageToken: string;

  constructor(
    @InjectRepository(UserNotification)
    private readonly notificationRepository: Repository<UserNotification>,
    @InjectRepository(ChatbotSession)
    private readonly chatbotSessionRepository: Repository<ChatbotSession>,
    private readonly configService: ConfigService,
    private readonly preferencesService: NotificationPreferencesService,
    private readonly brandContext: BrandContextService,
  ) {
    this.telegramBotToken = this.configService.get<string>(
      'TELEGRAM_BOT_TOKEN',
      '',
    );
    this.messengerPageToken = this.configService.get<string>(
      'MESSENGER_PAGE_ACCESS_TOKEN',
      '',
    );
  }

  /**
   * Create notification (respects in-app preference)
   */
  async create(
    userId: number,
    title: string,
    message: string,
    type: NotificationType = NotificationType.SYSTEM,
    linkUrl?: string,
  ): Promise<UserNotification | null> {
    // Check if user wants in-app notifications for this type
    const channels = await this.preferencesService.getChannelsForType(
      userId,
      type,
    );
    if (!channels.inApp) {
      this.logger.debug(
        `In-app notification skipped for user ${userId} (type: ${type})`,
      );
      return null;
    }

    const notification = this.notificationRepository.create({
      userId,
      brand: this.brandContext.brandId,
      sourceApp: this.brandContext.sourceApp,
      title,
      message,
      type,
      linkUrl: linkUrl || null,
    });
    return this.notificationRepository.save(notification);
  }

  /**
   * Get user notifications
   */
  async getUserNotifications(
    userId: number,
    page: number,
    limit: number,
  ): Promise<PaginatedResponseDto<UserNotification>> {
    const [notifications, total] =
      await this.notificationRepository.findAndCount({
        where: { userId, brand: this.brandContext.brandId },
        skip: (page - 1) * limit,
        take: limit,
        order: { createdAt: 'DESC' },
      });

    return PaginatedResponseDto.create(notifications, total, page, limit);
  }

  /**
   * Get unread count
   */
  async getUnreadCount(userId: number): Promise<number> {
    return this.notificationRepository.count({
      where: { userId, isRead: false, brand: this.brandContext.brandId },
    });
  }

  /**
   * Mark as read
   */
  async markAsRead(notificationId: number, userId: number): Promise<void> {
    await this.notificationRepository.update(
      { notificationId, userId, brand: this.brandContext.brandId },
      { isRead: true },
    );
  }

  /**
   * Mark all as read
   */
  async markAllAsRead(userId: number): Promise<void> {
    await this.notificationRepository.update(
      { userId, isRead: false, brand: this.brandContext.brandId },
      { isRead: true },
    );
  }

  /**
   * Send cashback notification
   */
  async sendCashbackNotification(
    userId: number,
    amount: number,
    status: string,
  ): Promise<void> {
    const title =
      status === 'approved'
        ? 'Cashback Approved!'
        : `Cashback ${status.charAt(0).toUpperCase() + status.slice(1)}`;
    const message =
      status === 'approved'
        ? `Your cashback of ${amount.toLocaleString()} VND has been approved and added to your balance!`
        : `Your cashback of ${amount.toLocaleString()} VND is now ${status}.`;

    await this.create(userId, title, message, NotificationType.CASHBACK);
  }

  /**
   * Send withdrawal notification
   */
  async sendWithdrawalNotification(
    userId: number,
    amount: number,
    status: string,
  ): Promise<void> {
    const title = `Withdrawal ${status.charAt(0).toUpperCase() + status.slice(1)}`;
    const message = `Your withdrawal request of ${amount.toLocaleString()} VND is now ${status}.`;

    await this.create(userId, title, message, NotificationType.WITHDRAWAL);
  }

  // ===== PUSH NOTIFICATIONS (Telegram & Messenger) =====

  /**
   * Send push notification to user via Telegram and Messenger
   * Respects user channel preferences
   * @param userId - User ID
   * @param message - Message to send
   * @param parseMode - Optional parse mode for Telegram ('Markdown' | 'HTML')
   * @param type - Notification type for preference checking
   */
  async sendPushNotification(
    userId: number,
    message: string,
    parseMode?: 'Markdown' | 'HTML',
    type?: NotificationType,
  ): Promise<{ telegram: boolean; messenger: boolean }> {
    // Check user preferences for this type
    let telegramAllowed = true;
    let messengerAllowed = true;

    if (type) {
      const channels = await this.preferencesService.getChannelsForType(
        userId,
        type,
      );
      telegramAllowed = channels.telegram;
      messengerAllowed = channels.messenger;
    }

    const sessions = await this.chatbotSessionRepository.find({
      where: { userId, isActive: true },
    });

    let telegramSent = false;
    let messengerSent = false;

    for (const session of sessions) {
      if (session.platform === 'telegram' && telegramAllowed) {
        telegramSent = await this.sendTelegramMessage(
          parseInt(session.platformUserId, 10),
          message,
          parseMode,
        );
      } else if (session.platform === 'messenger' && messengerAllowed) {
        messengerSent = await this.sendMessengerMessage(
          session.platformUserId,
          message,
        );
      }
    }

    if (!telegramAllowed) {
      this.logger.debug(
        `Telegram notification skipped for user ${userId} (type: ${type})`,
      );
    }
    if (!messengerAllowed) {
      this.logger.debug(
        `Messenger notification skipped for user ${userId} (type: ${type})`,
      );
    }

    return { telegram: telegramSent, messenger: messengerSent };
  }

  /**
   * Send message via Telegram Bot API
   */
  private async sendTelegramMessage(
    chatId: number,
    text: string,
    parseMode?: 'Markdown' | 'HTML',
  ): Promise<boolean> {
    if (!this.telegramBotToken || !chatId) return false;

    try {
      const url = `https://api.telegram.org/bot${this.telegramBotToken}/sendMessage`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: parseMode,
        }),
      });

      const data = await response.json();
      if (!data.ok) {
        this.logger.warn(`Telegram send failed: ${data.description}`);
        return false;
      }
      return true;
    } catch (error) {
      this.logger.error(`Telegram send error: ${error.message}`);
      return false;
    }
  }

  /**
   * Send message via Messenger Send API
   */
  private async sendMessengerMessage(
    recipientId: string,
    text: string,
  ): Promise<boolean> {
    if (!this.messengerPageToken || !recipientId) return false;

    try {
      const url = `https://graph.facebook.com/v18.0/me/messages?access_token=${this.messengerPageToken}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipient: { id: recipientId },
          message: { text },
        }),
      });

      const data = await response.json();
      if (data.error) {
        this.logger.warn(`Messenger send failed: ${data.error.message}`);
        return false;
      }
      return true;
    } catch (error) {
      this.logger.error(`Messenger send error: ${error.message}`);
      return false;
    }
  }

  /**
   * Send order sync notification to users
   * Called after order sync completes
   * @param ordersByUser - Map of userId to array of new orders
   */
  async sendOrderSyncNotifications(
    ordersByUser: Map<
      number,
      {
        orderSn: string;
        itemName: string;
        cashbackAmount: number;
        shopeeStatus: string;
      }[]
    >,
    coinRate: number = 10,
  ): Promise<void> {
    const now = new Date();
    const dateStr = now.toLocaleDateString('vi-VN');

    for (const [userId, orders] of ordersByUser.entries()) {
      if (orders.length === 0) continue;

      const totalCashback = orders.reduce(
        (sum, o) => sum + (Number(o.cashbackAmount) || 0),
        0,
      );
      const totalCoins = Math.floor(totalCashback / coinRate);
      const pendingOrders = orders.filter(
        (o) => o.shopeeStatus === 'pending',
      ).length;
      const completedOrders = orders.filter(
        (o) => o.shopeeStatus === 'completed',
      ).length;

      // Count unique orderSns to detect đơn gộp (multi-item orders)
      const uniqueOrderSns = new Set(orders.map((o) => o.orderSn));
      const totalUniqueOrders = uniqueOrderSns.size;
      const hasGroupedOrders = orders.length > totalUniqueOrders; // items > orders = có đơn gộp

      // Build notification message
      const message = this.buildOrderNotificationMessage(
        orders.length,
        totalUniqueOrders,
        totalCoins,
        pendingOrders,
        completedOrders,
        hasGroupedOrders,
        dateStr,
      );

      // Title: distinguish đơn lẻ vs đơn gộp
      const title = hasGroupedOrders
        ? `🎉 ${totalUniqueOrders} đơn hàng (${orders.length} sản phẩm)!`
        : `🎉 Bạn có ${orders.length} đơn hàng mới!`;

      // Save to database
      await this.create(
        userId,
        title,
        message,
        NotificationType.CASHBACK,
        '/dashboard/orders',
      );

      // Send push notification
      try {
        await this.sendPushNotification(
          userId,
          message,
          'Markdown',
          NotificationType.CASHBACK,
        );
        this.logger.log(
          `Order notification sent to user ${userId}: ${orders.length} items in ${totalUniqueOrders} orders`,
        );
      } catch (error) {
        this.logger.warn(
          `Failed to send push notification to user ${userId}: ${error.message}`,
        );
      }
    }
  }

  /**
   * Build order notification message
   */
  private buildOrderNotificationMessage(
    totalItems: number,
    totalUniqueOrders: number,
    totalCoins: number,
    pendingOrders: number,
    completedOrders: number,
    hasGroupedOrders: boolean,
    dateStr: string,
  ): string {
    const coinsStr = totalCoins.toLocaleString('vi-VN');

    // Order count line — phân biệt đơn lẻ vs đơn gộp
    let orderCountLine: string;
    if (hasGroupedOrders) {
      orderCountLine = `📦 ${totalUniqueOrders} đơn gộp (${totalItems} sản phẩm)`;
    } else {
      orderCountLine = `📦 Tổng: ${totalItems} đơn`;
    }

    let statusInfo = '';
    if (pendingOrders > 0) {
      statusInfo += `⏳ Đang xử lý: ${pendingOrders} đơn\n`;
    }
    if (completedOrders > 0) {
      statusInfo += `✅ Hoàn thành: ${completedOrders} đơn\n`;
    }

    const pointUnit = this.brandContext.pointUnit;
    const ordersUrl =
      this.brandContext.brandId === 'vunven'
        ? 'vunven.vn/dashboard/orders'
        : 'vunven.vn/dashboard/orders';

    return (
      `🛒 *Cập nhật đơn hàng ${dateStr}*\n\n` +
      `${orderCountLine}\n` +
      `💰 ${pointUnit[0].toUpperCase()}${pointUnit.slice(1)} dự kiến: *${coinsStr}* ${pointUnit}\n\n` +
      (statusInfo ? `${statusInfo}\n` : '') +
      `💡 *Khi nào nhận ${pointUnit}?*\n` +
      `• Đơn *hoàn thành* (giao + hết hạn đổi trả) → ${pointUnit} được cộng vào tài khoản\n` +
      `• Thường mất 7-45 ngày tùy merchant\n\n` +
      `👉 Xem chi tiết tại ${ordersUrl}`
    );
  }

  // ===== COIN BALANCE NOTIFICATION =====

  /**
   * Send coin credit notification to user
   * Format: TK [userid] | GD [+ bao nhiêu] hạt gạo | Ngày Giờ | SD: [tổng hạt gạo] hạt gạo | ND: [Nội dung]
   * @param userId - User ID
   * @param coinsAdded - Amount of coins added
   * @param newBalance - New total balance
   * @param orderSns - Array of order SNs that were approved
   */
  async sendCoinCreditNotification(
    userId: number,
    coinsAdded: number,
    newBalance: number,
    orderSns: string[],
  ): Promise<void> {
    const now = new Date();
    const dateTimeStr = now.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    // Build message in requested format
    const orderList =
      orderSns.length > 3
        ? `${orderSns.slice(0, 3).join(', ')}... (+${orderSns.length - 3} đơn)`
        : orderSns.join(', ');

    const message =
      `💰 *Thông báo biến động số hạt gạo*\n\n` +
      `TK: ${userId} | GD: *+${coinsAdded.toLocaleString('vi-VN')}* hạt gạo | ${dateTimeStr}\n` +
      `SD: *${newBalance.toLocaleString('vi-VN')}* hạt gạo\n\n` +
      `ND: Duyệt đơn hàng hoàn thành\n` +
      `📦 Mã đơn: ${orderList}`;

    const title = `+${coinsAdded.toLocaleString('vi-VN')} hạt gạo từ ${orderSns.length} đơn hàng`;

    // Save to database
    await this.create(
      userId,
      title,
      message,
      NotificationType.CASHBACK,
      '/dashboard/coins',
    );

    // Send push notification
    try {
      await this.sendPushNotification(
        userId,
        message,
        'Markdown',
        NotificationType.CASHBACK,
      );
      this.logger.log(
        `Coin credit notification sent to user ${userId}: +${coinsAdded} hạt gạo`,
      );
    } catch (error) {
      this.logger.warn(
        `Failed to send coin notification to user ${userId}: ${error.message}`,
      );
    }
  }

  /**
   * Send batch coin credit notifications
   * Groups all approved orders by user and sends one notification per user
   * @param creditsByUser - Map of userId to { coinsAdded, newBalance, orderSns }
   */
  async sendBatchCoinCreditNotifications(
    creditsByUser: Map<
      number,
      { coinsAdded: number; newBalance: number; orderSns: string[] }
    >,
  ): Promise<void> {
    for (const [userId, data] of creditsByUser.entries()) {
      try {
        await this.sendCoinCreditNotification(
          userId,
          data.coinsAdded,
          data.newBalance,
          data.orderSns,
        );
      } catch (error) {
        this.logger.warn(
          `Failed to send coin notification to user ${userId}: ${error.message}`,
        );
      }
    }
  }
}
