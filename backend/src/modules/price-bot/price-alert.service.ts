import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PriceAlert } from './entities/price-alert.entity';
import { ProductPriceHistoryService } from './product-price-history.service';
import { NotificationsService } from '@modules/notifications/notifications.service';
import { NotificationType } from '@common/interfaces';
import { PaginatedResponseDto } from '@common/dto';
import {
  CreatePriceAlertDto,
  UpdatePriceAlertDto,
} from './dto/price-alert.dto';

/**
 * Price Alerts Service
 * - Users create alerts with target price
 * - Check method compares current prices against targets
 * - Sends notification when triggered
 */
@Injectable()
export class PriceAlertService {
  private readonly logger = new Logger(PriceAlertService.name);

  /** Max active alerts per user */
  private readonly MAX_ALERTS_PER_USER = 20;

  constructor(
    @InjectRepository(PriceAlert)
    private readonly alertRepo: Repository<PriceAlert>,
    private readonly priceHistoryService: ProductPriceHistoryService,
    private readonly notificationsService: NotificationsService,
  ) {}

  /**
   * Create a price alert
   */
  async create(userId: number, dto: CreatePriceAlertDto): Promise<PriceAlert> {
    // Check limit
    const activeCount = await this.alertRepo.count({
      where: { userId, isActive: true },
    });
    if (activeCount >= this.MAX_ALERTS_PER_USER) {
      throw new BadRequestException(
        `Bạn đã đạt giới hạn ${this.MAX_ALERTS_PER_USER} cảnh báo giá. Vui lòng xóa bớt trước khi tạo mới.`,
      );
    }

    // Check duplicate
    const existing = await this.alertRepo.findOne({
      where: { userId, productUrl: dto.productUrl, isActive: true },
    });
    if (existing) {
      throw new BadRequestException(
        'Bạn đã có cảnh báo cho sản phẩm này. Vui lòng cập nhật giá mục tiêu thay vì tạo mới.',
      );
    }

    // Try to link to existing price history record
    let priceHistoryId: number | null = null;
    const cached = await this.priceHistoryService.getCachedByUrl(
      dto.productUrl,
    );
    if (cached) {
      priceHistoryId = cached.id;
    }

    const alert = this.alertRepo.create({
      userId,
      productUrl: dto.productUrl,
      productName: dto.productName || cached?.productName || null,
      productImage: dto.productImage || cached?.productImage || null,
      currentPriceAtCreation:
        dto.currentPrice || Number(cached?.currentPrice) || 0,
      targetPrice: dto.targetPrice,
      platform: dto.platform || 'shopee',
      productPriceHistoryId: priceHistoryId,
      isActive: true,
      isTriggered: false,
    });

    return this.alertRepo.save(alert);
  }

  /**
   * Get user's price alerts
   */
  async getUserAlerts(
    userId: number,
    page: number = 1,
    limit: number = 20,
    activeOnly: boolean = false,
  ): Promise<PaginatedResponseDto<PriceAlert>> {
    const where: Record<string, unknown> = { userId };
    if (activeOnly) {
      where.isActive = true;
    }

    const [items, total] = await this.alertRepo.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return PaginatedResponseDto.create(items, total, page, limit);
  }

  /**
   * Update a price alert
   */
  async update(
    userId: number,
    alertId: number,
    dto: UpdatePriceAlertDto,
  ): Promise<PriceAlert> {
    const alert = await this.alertRepo.findOne({
      where: { id: alertId, userId },
    });
    if (!alert) {
      throw new NotFoundException('Không tìm thấy cảnh báo giá');
    }

    if (dto.targetPrice !== undefined) {
      alert.targetPrice = dto.targetPrice;
      // Re-activate if updating target on a triggered alert
      if (alert.isTriggered) {
        alert.isTriggered = false;
        alert.triggeredPrice = null;
        alert.triggeredAt = null;
        alert.notificationSent = false;
        alert.isActive = true;
      }
    }
    if (dto.isActive !== undefined) {
      alert.isActive = dto.isActive;
    }

    return this.alertRepo.save(alert);
  }

  /**
   * Delete a price alert
   */
  async delete(userId: number, alertId: number): Promise<void> {
    const result = await this.alertRepo.delete({ id: alertId, userId });
    if (result.affected === 0) {
      throw new NotFoundException('Không tìm thấy cảnh báo giá');
    }
  }

  /**
   * Check all active alerts against current prices
   * Called periodically (e.g., after price history sync)
   * Returns number of triggered alerts
   */
  async checkAlerts(): Promise<number> {
    const activeAlerts = await this.alertRepo.find({
      where: { isActive: true, isTriggered: false },
    });

    if (activeAlerts.length === 0) return 0;

    let triggered = 0;

    for (const alert of activeAlerts) {
      try {
        // Get latest price from cache
        let currentPrice: number | null = null;

        if (alert.productPriceHistoryId) {
          const priceRecord = await this.priceHistoryService.getById(
            alert.productPriceHistoryId,
          );
          if (priceRecord) {
            currentPrice = Number(priceRecord.currentPrice);
          }
        }

        if (currentPrice === null) {
          const cached = await this.priceHistoryService.getCachedByUrl(
            alert.productUrl,
          );
          if (cached) {
            currentPrice = Number(cached.currentPrice);
            // Link for future checks
            if (!alert.productPriceHistoryId) {
              alert.productPriceHistoryId = cached.id;
            }
          }
        }

        if (currentPrice === null || currentPrice <= 0) continue;

        // Check if target reached
        if (currentPrice <= Number(alert.targetPrice)) {
          alert.isTriggered = true;
          alert.triggeredPrice = currentPrice;
          alert.triggeredAt = new Date();
          alert.isActive = false;

          await this.alertRepo.save(alert);

          // Send notification
          await this.sendAlertNotification(alert, currentPrice);
          triggered++;
        }
      } catch (error) {
        this.logger.warn(`Failed to check alert ${alert.id}: ${error.message}`);
      }
    }

    if (triggered > 0) {
      this.logger.log(
        `Price alerts: ${triggered} triggered out of ${activeAlerts.length} active`,
      );
    }

    return triggered;
  }

  /**
   * Send notification when alert is triggered
   */
  private async sendAlertNotification(
    alert: PriceAlert,
    currentPrice: number,
  ): Promise<void> {
    const formatPrice = (p: number) => p.toLocaleString('vi-VN') + 'đ';
    const productName = alert.productName || 'Sản phẩm';
    const savedAmount = Number(alert.currentPriceAtCreation) - currentPrice;
    const savedPercent =
      alert.currentPriceAtCreation > 0
        ? Math.round((savedAmount / Number(alert.currentPriceAtCreation)) * 100)
        : 0;

    const title = `🔔 Giá giảm! ${productName.substring(0, 60)}`;
    const message =
      `🔔 *Cảnh báo giá đã kích hoạt!*\n\n` +
      `📦 *${productName.substring(0, 100)}*\n\n` +
      `💰 Giá hiện tại: *${formatPrice(currentPrice)}*\n` +
      `🎯 Giá mục tiêu: ${formatPrice(Number(alert.targetPrice))}\n` +
      `📉 Giảm ${savedPercent}% so với lúc đặt (${formatPrice(Number(alert.currentPriceAtCreation))})\n\n` +
      `👉 Mua ngay trước khi giá tăng lại!`;

    // In-app notification
    await this.notificationsService.create(
      alert.userId,
      title,
      message,
      NotificationType.PROMOTION,
      alert.productUrl,
    );

    // Push notification
    try {
      await this.notificationsService.sendPushNotification(
        alert.userId,
        message,
        'Markdown',
        NotificationType.PROMOTION,
      );
    } catch (error) {
      this.logger.warn(
        `Failed to send push for alert ${alert.id}: ${error.message}`,
      );
    }

    // Mark notification as sent
    alert.notificationSent = true;
    await this.alertRepo.save(alert);
  }

  /**
   * Get count of active alerts for a user
   */
  async getActiveCount(userId: number): Promise<number> {
    return this.alertRepo.count({ where: { userId, isActive: true } });
  }
}
