import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { OrderClaim, OrderClaimStatus } from './entities';
import { CoinsService } from '../coins/coins.service';
import { CoinTransactionType } from '../coins/entities';
import { ShopeeService } from '../shopee/shopee.service';
import { AccessTradeService } from '../accesstrade/accesstrade.service';
import { NotificationsService } from '../notifications/notifications.service';
import { shouldRunSchedulers } from '@common/utils/runtime-flags';
import { BrandContextService } from '@common/brand';

/** Tỷ lệ chia cho user từ commission (10%) */
const CLAIM_CASHBACK_PERCENT = 10;

/** coinRate: 10 VNĐ = 1 hạt gạo */
const COIN_RATE = 10;

/** Số đơn tối đa user nhập 1 ngày */
const MAX_CLAIMS_PER_DAY = 20;

/** SubId được chấp nhận cho order claims — Shopee */
const ALLOWED_SUB_IDS_SHOPEE = [
  'FB0000',
  'FBGr',
  'VunVenDeals-FB0000',
  'VunVenFacebook',
];

/** SubId được chấp nhận cho order claims — AccessTrade (Lazada/TikTok) */
const ALLOWED_SUB_IDS_AT = ['vunven', 'VunVen', 'vunven', 'VunVen'];

/** Platform display names */
const PLATFORM_NAMES: Record<string, string> = {
  shopee: 'Shopee',
  lazada: 'Lazada',
  tiktok: 'TikTok',
};

@Injectable()
export class OrderClaimsService {
  private readonly logger = new Logger(OrderClaimsService.name);

  constructor(
    @InjectRepository(OrderClaim)
    private readonly claimRepo: Repository<OrderClaim>,
    private readonly coinsService: CoinsService,
    private readonly shopeeService: ShopeeService,
    private readonly accessTradeService: AccessTradeService,
    private readonly notificationsService: NotificationsService,
    private readonly brandContext: BrandContextService,
  ) {}

  // ═══════════════════════════════════════════════
  // User submit order claim
  // ═══════════════════════════════════════════════

  async submitClaim(
    userId: number,
    orderSn: string,
    source = 'facebook',
    platform = 'shopee',
  ): Promise<{
    success: boolean;
    claim?: OrderClaim;
    message: string;
  }> {
    userId = Number(userId);
    orderSn = orderSn.trim().toUpperCase();

    // Check duplicate
    const existing = await this.claimRepo.findOne({
      where: { orderSn, platform, brand: this.brandContext.brandId },
    });
    if (existing) {
      if (existing.userId === userId) {
        return { success: false, message: 'Bạn đã nhập đơn này rồi.' };
      }
      return {
        success: false,
        message: 'Đơn hàng này đã được người khác nhập.',
      };
    }

    // Check daily limit
    const today = new Date().toISOString().split('T')[0];
    const todayCount = await this.claimRepo
      .createQueryBuilder('c')
      .where('c.user_id = :userId', { userId })
      .andWhere('c.brand = :brand', { brand: this.brandContext.brandId })
      .andWhere('DATE(c.created_at) = :today', { today })
      .getCount();

    if (todayCount >= MAX_CLAIMS_PER_DAY) {
      return {
        success: false,
        message: `Bạn đã nhập tối đa ${MAX_CLAIMS_PER_DAY} đơn hôm nay. Quay lại ngày mai nhé!`,
      };
    }

    const platformName = PLATFORM_NAMES[platform] || platform;

    // Save claim
    const claim = this.claimRepo.create({
      userId,
      brand: this.brandContext.brandId,
      sourceApp: this.brandContext.sourceApp,
      orderSn,
      source,
      platform,
      status: OrderClaimStatus.PENDING,
    });
    await this.claimRepo.save(claim);

    this.logger.log(
      `Order claim submitted: userId=${userId}, orderSn=${orderSn}, platform=${platform}`,
    );

    // Gửi thông báo
    const notifMsg = `📦 *Đơn hàng ${platformName} ${orderSn}*\nĐã nhập thành công! Hệ thống sẽ xác minh trong 24-48h.\n\n_Nếu đơn hợp lệ, ${this.brandContext.pointUnit} sẽ tự động cộng vào tài khoản._`;
    this.notificationsService
      .sendPushNotification(userId, notifMsg, 'Markdown')
      .catch((err) => {
        this.logger.warn(`Failed to send claim notification: ${err.message}`);
      });

    return {
      success: true,
      claim,
      message: `Nhập đơn ${platformName} thành công! Hệ thống sẽ xác minh trong 24-48h.`,
    };
  }

  // ═══════════════════════════════════════════════
  // Get user's claims
  // ═══════════════════════════════════════════════

  async getUserClaims(
    userId: number,
    page = 1,
    limit = 20,
  ): Promise<{
    claims: OrderClaim[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    userId = Number(userId);
    const [claims, total] = await this.claimRepo.findAndCount({
      where: { userId, brand: this.brandContext.brandId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      claims,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  // ═══════════════════════════════════════════════
  // Cron: Verify pending claims every 6h
  // ═══════════════════════════════════════════════

  @Cron('15 8,20 * * *') // 2 lần/ngày: 08:15 và 20:15 (khoảng 24-48h cho mỗi đơn)
  async handleAutoVerify() {
    if (!shouldRunSchedulers()) {
      return;
    }

    this.logger.log('⏰ [Cron] Bắt đầu verify order claims...');
    try {
      const result = await this.processVerifications();
      this.logger.log(
        `✅ [Cron] Verify claims xong: approved=${result.approved}, rejected=${result.rejected}, pending=${result.pending}`,
      );
    } catch (error) {
      this.logger.error(`❌ [Cron] Lỗi verify claims: ${error.message}`);
    }
  }

  async processVerifications(): Promise<{
    processed: number;
    approved: number;
    rejected: number;
    pending: number;
    details: Array<{
      orderSn: string;
      userId: number;
      platform: string;
      status: string;
      reason?: string;
    }>;
  }> {
    const pendingClaims = await this.claimRepo.find({
      where: { status: OrderClaimStatus.PENDING },
      order: { createdAt: 'ASC' },
    });

    let approved = 0;
    let rejected = 0;
    let pending = 0;
    const details: Array<{
      orderSn: string;
      userId: number;
      platform: string;
      status: string;
      reason?: string;
    }> = [];

    for (const claim of pendingClaims) {
      const ageHours =
        (Date.now() - claim.createdAt.getTime()) / (1000 * 60 * 60);

      // Chờ ít nhất 1h cho platform ghi nhận
      if (ageHours < 1) {
        pending++;
        details.push({
          orderSn: claim.orderSn,
          userId: claim.userId,
          platform: claim.platform,
          status: 'too_early',
        });
        continue;
      }

      try {
        const result = await this.brandContext.runForBrand(
          claim.brand,
          claim.sourceApp,
          async () =>
            claim.platform === 'shopee'
              ? this.verifyClaimWithShopee(claim)
              : this.verifyClaimWithAccessTrade(claim),
        );

        if (result.approved) {
          approved++;
          details.push({
            orderSn: claim.orderSn,
            userId: claim.userId,
            platform: claim.platform,
            status: 'approved',
          });
        } else if (result.rejected) {
          rejected++;
          details.push({
            orderSn: claim.orderSn,
            userId: claim.userId,
            platform: claim.platform,
            status: 'rejected',
            reason: result.reason,
          });
        } else {
          pending++;
          details.push({
            orderSn: claim.orderSn,
            userId: claim.userId,
            platform: claim.platform,
            status: 'pending',
          });
        }
      } catch (error) {
        this.logger.error(
          `Error verifying claim ${claim.orderSn} (${claim.platform}): ${error.message}`,
        );
        pending++;
        details.push({
          orderSn: claim.orderSn,
          userId: claim.userId,
          platform: claim.platform,
          status: 'error',
          reason: error.message,
        });
      }

      // Rate limit: 500ms between API calls
      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    return {
      processed: pendingClaims.length,
      approved,
      rejected,
      pending,
      details,
    };
  }

  // ═══════════════════════════════════════════════
  // Verify single claim with Shopee API
  // ═══════════════════════════════════════════════

  private async verifyClaimWithShopee(claim: OrderClaim): Promise<{
    approved: boolean;
    rejected: boolean;
    reason?: string;
  }> {
    const ageHours =
      (Date.now() - claim.createdAt.getTime()) / (1000 * 60 * 60);

    // Query Shopee order by order_sn
    const orderResult = await this.shopeeService.getOrderDetail(
      'vn',
      claim.orderSn,
    );

    if (!orderResult.success || !orderResult.data) {
      // Shopee chưa có data → chờ thêm hoặc reject sau 72h
      if (ageHours > 72) {
        claim.status = OrderClaimStatus.REJECTED;
        claim.failReason = 'Không tìm thấy đơn hàng trên Shopee sau 72h';
        claim.verifiedAt = new Date();
        await this.claimRepo.save(claim);

        this.notificationsService
          .sendPushNotification(
            claim.userId,
            `❌ *Đơn ${claim.orderSn}* không tìm thấy trên hệ thống Shopee.\nVui lòng kiểm tra lại mã đơn hàng.`,
            'Markdown',
          )
          .catch(() => {});

        return {
          approved: false,
          rejected: true,
          reason: 'Không tìm thấy đơn sau 72h',
        };
      }
      return {
        approved: false,
        rejected: false,
        reason: 'Chờ Shopee cập nhật',
      };
    }

    const order = orderResult.data;
    claim.platformData = order;

    // Check sub_id: phải thuộc link Facebook group
    const subId = order.sub_id || '';
    const isValidSubId = ALLOWED_SUB_IDS_SHOPEE.some((allowed) =>
      subId.includes(allowed),
    ) || (claim.brand === 'vunven' && subId.toLowerCase().includes('vunven'));

    if (!isValidSubId) {
      claim.status = OrderClaimStatus.REJECTED;
      claim.failReason = `SubId không khớp: ${subId}. Đơn này không qua link ${this.brandContext.displayName}.`;
      claim.verifiedAt = new Date();
      await this.claimRepo.save(claim);

      this.notificationsService
        .sendPushNotification(
          claim.userId,
          `❌ *Đơn ${claim.orderSn}* không qua link ${this.brandContext.displayName}.\nChỉ đơn mua qua link ${this.brandContext.displayName} mới được ghi nhận ${this.brandContext.pointUnit}.`,
          'Markdown',
        )
        .catch(() => {});

      return {
        approved: false,
        rejected: true,
        reason: `SubId không khớp: ${subId}`,
      };
    }

    // Check order status — chỉ duyệt khi completed
    const shopeeStatus = String(order.order_status || order.status || '');
    const isCompleted = ['3', 'completed', 'Completed'].includes(shopeeStatus);
    const isCancelled = ['4', '5', 'cancelled', 'Cancelled'].includes(
      shopeeStatus,
    );

    if (isCancelled) {
      claim.status = OrderClaimStatus.REJECTED;
      claim.failReason = 'Đơn hàng đã bị huỷ';
      claim.verifiedAt = new Date();
      await this.claimRepo.save(claim);

      this.notificationsService
        .sendPushNotification(
          claim.userId,
          `❌ *Đơn ${claim.orderSn}* đã bị huỷ nên không được hạt gạo thưởng.`,
          'Markdown',
        )
        .catch(() => {});

      return { approved: false, rejected: true, reason: 'Đơn đã huỷ' };
    }

    if (!isCompleted) {
      // Chờ đơn complete, reject sau 30 ngày
      if (ageHours > 720) {
        // 30 ngày
        claim.status = OrderClaimStatus.REJECTED;
        claim.failReason = 'Đơn chưa hoàn thành sau 30 ngày';
        claim.verifiedAt = new Date();
        await this.claimRepo.save(claim);
        return {
          approved: false,
          rejected: true,
          reason: 'Đơn chưa hoàn thành sau 30 ngày',
        };
      }
      await this.claimRepo.save(claim); // save platformData
      return {
        approved: false,
        rejected: false,
        reason: `Đơn chưa hoàn thành (status: ${shopeeStatus})`,
      };
    }

    // ✅ Order completed + subId hợp lệ → approve
    return this.approveClaim(claim, {
      commission: Number(order.estimated_commission || order.commission || 0),
      orderAmount: Number(order.item_price || order.order_amount || 0),
    });
  }

  // ═══════════════════════════════════════════════
  // Verify single claim with AccessTrade (Lazada/TikTok)
  // ═══════════════════════════════════════════════

  private async verifyClaimWithAccessTrade(claim: OrderClaim): Promise<{
    approved: boolean;
    rejected: boolean;
    reason?: string;
  }> {
    const ageHours =
      (Date.now() - claim.createdAt.getTime()) / (1000 * 60 * 60);
    const platformName = PLATFORM_NAMES[claim.platform] || claim.platform;

    // Tìm conversion trong DB AccessTrade theo transactionId (= orderSn trên sàn)
    const conversion =
      await this.accessTradeService.findConversionByTransactionId(
        claim.orderSn,
      );

    if (!conversion) {
      if (ageHours > 72) {
        claim.status = OrderClaimStatus.REJECTED;
        claim.failReason = `Không tìm thấy đơn hàng trên ${platformName} sau 72h`;
        claim.verifiedAt = new Date();
        await this.claimRepo.save(claim);

        this.notificationsService
          .sendPushNotification(
            claim.userId,
            `❌ *Đơn ${platformName} ${claim.orderSn}* không tìm thấy trên hệ thống.\nVui lòng kiểm tra lại mã đơn hàng.`,
            'Markdown',
          )
          .catch(() => {});

        return {
          approved: false,
          rejected: true,
          reason: `Không tìm thấy đơn trên ${platformName} sau 72h`,
        };
      }
      return {
        approved: false,
        rejected: false,
        reason: `Chờ ${platformName} cập nhật`,
      };
    }

    claim.platformData = conversion as unknown as Record<string, unknown>;

    // Check subId: phải chứa brand tracking source
    const subId1 = conversion.subId1 || '';
    const isValidSubId = ALLOWED_SUB_IDS_AT.some((allowed) =>
      subId1.toLowerCase().includes(allowed.toLowerCase()),
    );

    if (!isValidSubId) {
      claim.status = OrderClaimStatus.REJECTED;
      claim.failReason = `SubId không khớp: ${subId1}. Đơn này không qua link ${this.brandContext.displayName}.`;
      claim.verifiedAt = new Date();
      await this.claimRepo.save(claim);

      this.notificationsService
        .sendPushNotification(
          claim.userId,
          `❌ *Đơn ${platformName} ${claim.orderSn}* không qua link ${this.brandContext.displayName}.\nChỉ đơn mua qua link ${this.brandContext.displayName} mới được ghi nhận ${this.brandContext.pointUnit}.`,
          'Markdown',
        )
        .catch(() => {});

      return {
        approved: false,
        rejected: true,
        reason: `SubId không khớp: ${subId1}`,
      };
    }

    // Check conversion status
    const atStatus = (conversion.status || '').toLowerCase();

    if (atStatus === 'rejected') {
      claim.status = OrderClaimStatus.REJECTED;
      claim.failReason = 'Đơn hàng bị từ chối bởi sàn';
      claim.verifiedAt = new Date();
      await this.claimRepo.save(claim);

      this.notificationsService
        .sendPushNotification(
          claim.userId,
          `❌ *Đơn ${platformName} ${claim.orderSn}* bị từ chối bởi sàn.`,
          'Markdown',
        )
        .catch(() => {});

      return { approved: false, rejected: true, reason: 'Đơn bị sàn từ chối' };
    }

    if (atStatus !== 'approved') {
      // Chờ approved, reject sau 45 ngày (AT duyệt lâu hơn Shopee)
      if (ageHours > 1080) {
        // 45 ngày
        claim.status = OrderClaimStatus.REJECTED;
        claim.failReason = `Đơn chưa được duyệt trên ${platformName} sau 45 ngày`;
        claim.verifiedAt = new Date();
        await this.claimRepo.save(claim);
        return {
          approved: false,
          rejected: true,
          reason: `Đơn chưa được duyệt sau 45 ngày`,
        };
      }
      await this.claimRepo.save(claim); // save platformData
      return {
        approved: false,
        rejected: false,
        reason: `Đơn chưa được duyệt (status: ${atStatus})`,
      };
    }

    // ✅ Conversion approved + subId hợp lệ → approve
    return this.approveClaim(claim, {
      commission: Number(conversion.commission || 0),
      orderAmount: Number(conversion.saleAmount || 0),
    });
  }

  // ═══════════════════════════════════════════════
  // Approve claim — shared logic (Shopee & AT)
  // ═══════════════════════════════════════════════

  private async approveClaim(
    claim: OrderClaim,
    data: { commission: number; orderAmount: number },
  ): Promise<{ approved: boolean; rejected: boolean }> {
    const platformName = PLATFORM_NAMES[claim.platform] || claim.platform;
    const cashbackAmount = Math.floor(
      (data.commission * CLAIM_CASHBACK_PERCENT) / 100,
    );
    const xuEarned = Math.max(1, Math.floor(cashbackAmount / COIN_RATE));

    claim.status = OrderClaimStatus.APPROVED;
    claim.orderAmount = data.orderAmount;
    claim.cashbackAmount = cashbackAmount;
    claim.xuEarned = xuEarned;
    claim.verifiedAt = new Date();
    await this.claimRepo.save(claim);

    // Cộng hạt gạo
    if (xuEarned > 0) {
      await this.coinsService.addCoins(claim.userId, {
        coins: xuEarned,
        type: CoinTransactionType.BONUS,
        referenceType: 'order_claim',
        referenceId: `claim_${claim.orderSn}`.substring(0, 100),
        description: `Ưu đãi đơn ${platformName} ${claim.orderSn}: +${xuEarned} ${this.brandContext.pointUnit}`,
      });
    }

    // Thông báo
    const formattedAmount = data.orderAmount.toLocaleString('vi-VN');
    this.notificationsService
      .sendPushNotification(
        claim.userId,
        `🎉 *Đơn ${platformName} ${claim.orderSn} được duyệt!*\nGiá trị: ${formattedAmount}đ\nThưởng: +${xuEarned} ${this.brandContext.pointUnit}\n\n_${this.brandContext.pointUnit} đã cộng vào tài khoản!_`,
        'Markdown',
      )
      .catch(() => {});

    this.logger.log(
      `Claim approved: userId=${claim.userId}, orderSn=${claim.orderSn}, platform=${claim.platform}, hạt gạo=${xuEarned}`,
    );
    return { approved: true, rejected: false };
  }
}
