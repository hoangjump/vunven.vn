import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { PartnerProfile } from './entities/partner-profile.entity';
import { PartnerSubscription } from './entities/partner-subscription.entity';
import {
  PartnerVoucher,
  PartnerVoucherUsage,
} from './entities/partner-voucher.entity';
import { PARTNER_TIERS } from './constants/tier-limits.constant';
import { PaymentService } from '@modules/payment/payment.service';

/**
 * Partner Subscription Service
 * Handles tier upgrades, payment integration, and subscription lifecycle
 */
@Injectable()
export class PartnerSubscriptionService {
  private readonly logger = new Logger(PartnerSubscriptionService.name);

  constructor(
    @InjectRepository(PartnerProfile)
    private readonly partnerProfileRepository: Repository<PartnerProfile>,
    @InjectRepository(PartnerSubscription)
    private readonly partnerSubscriptionRepository: Repository<PartnerSubscription>,
    @InjectRepository(PartnerVoucher)
    private readonly voucherRepository: Repository<PartnerVoucher>,
    @InjectRepository(PartnerVoucherUsage)
    private readonly voucherUsageRepository: Repository<PartnerVoucherUsage>,
    @Inject(forwardRef(() => PaymentService))
    private readonly paymentService: PaymentService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Create a subscription payment link
   */
  async subscribe(
    partnerId: number,
    tier: 'pro' | 'ultra',
    returnUrl?: string,
    cancelUrl?: string,
    voucherCode?: string,
  ): Promise<{
    orderCode: string;
    qrUrl: string;
    bankInfo: {
      bankName: string;
      bankCode: string;
      accountNumber: string;
      accountName: string;
    };
    transferContent: string;
    amount: number;
    originalAmount: number;
    discount: number;
    description: string;
  }> {
    const partner = await this.partnerProfileRepository.findOne({
      where: { partnerId },
    });
    if (!partner) {
      throw new NotFoundException(`Đối tác với ID ${partnerId} không tồn tại`);
    }

    const tierConfig = PARTNER_TIERS[tier];
    if (!tierConfig) {
      throw new BadRequestException(`Gói ${tier} không hợp lệ`);
    }

    // Apply voucher discount
    let finalAmount: number = tierConfig.price;
    let discount = 0;
    let voucher: PartnerVoucher | null = null;

    if (voucherCode) {
      const validation = await this.validateVoucher(
        voucherCode,
        tier,
        partnerId,
      );
      voucher = validation.voucher;
      discount = validation.discount;
      finalAmount = Math.max(0, tierConfig.price - discount);
    }

    const baseUrl = this.configService.get<string>(
      'FRONTEND_URL',
      'https://vunven.vn',
    );
    const finalReturnUrl =
      returnUrl || `${baseUrl}/partner/dashboard/subscription`;
    const finalCancelUrl =
      cancelUrl || `${baseUrl}/partner/dashboard/subscription`;

    // PayOS description max 25 chars
    const description = `Partner ${tierConfig.name}`;

    // If fully discounted (free), activate directly
    if (finalAmount <= 0) {
      await this.activate(partnerId, tier, 0, 0);
      if (voucher) {
        await this.recordVoucherUsage(voucher, partnerId, discount);
      }
      return {
        orderCode: '',
        qrUrl: '',
        bankInfo: {
          bankName: '',
          bankCode: '',
          accountNumber: '',
          accountName: '',
        },
        transferContent: '',
        amount: 0,
        originalAmount: tierConfig.price,
        discount,
        description: 'Kích hoạt thành công (miễn phí)',
      };
    }

    const result = await this.paymentService.createPaymentLink(partner.userId, {
      amount: finalAmount as number,
      description,
      returnUrl: finalReturnUrl,
      cancelUrl: finalCancelUrl,
      paymentType: 'PARTNER_SUB',
      referenceId: partnerId,
      referenceType: voucher ? `${tier}|voucher:${voucher.id}` : tier,
    });

    // Record voucher usage immediately (will be linked to subscription on activate)
    if (voucher) {
      await this.recordVoucherUsage(voucher, partnerId, discount);
    }

    this.logger.log(
      `Subscription payment created: partnerId=${partnerId}, tier=${tier}, amount=${finalAmount}${voucher ? `, voucher=${voucher.code}, discount=${discount}` : ''}, orderCode=${result.orderCode}`,
    );

    return {
      orderCode: result.orderCode,
      qrUrl: result.qrUrl,
      bankInfo: result.bankInfo,
      transferContent: result.transferContent,
      amount: result.amount,
      originalAmount: tierConfig.price,
      discount,
      description: result.description,
    };
  }

  /**
   * Validate a voucher code
   */
  async validateVoucher(
    code: string,
    tier: string,
    partnerId?: number,
  ): Promise<{
    voucher: PartnerVoucher;
    discount: number;
    finalPrice: number;
  }> {
    const voucher = await this.voucherRepository.findOne({
      where: { code: code.toUpperCase(), isActive: true },
    });

    if (!voucher) {
      throw new BadRequestException('Mã giảm giá không hợp lệ');
    }

    // Check expiry
    if (voucher.expiresAt && new Date() > new Date(voucher.expiresAt)) {
      throw new BadRequestException('Mã giảm giá đã hết hạn');
    }

    // Check start date
    if (voucher.startsAt && new Date() < new Date(voucher.startsAt)) {
      throw new BadRequestException('Mã giảm giá chưa có hiệu lực');
    }

    // Check max uses
    if (voucher.maxUses !== null && voucher.usedCount >= voucher.maxUses) {
      throw new BadRequestException('Mã giảm giá đã hết lượt sử dụng');
    }

    // Check applicable tiers
    if (!voucher.applicableTiers.includes(tier)) {
      throw new BadRequestException(
        `Mã giảm giá không áp dụng cho gói ${tier}`,
      );
    }

    // Check if partner already used this voucher
    if (partnerId) {
      const alreadyUsed = await this.voucherUsageRepository.findOne({
        where: { voucherId: voucher.id, partnerId },
      });
      if (alreadyUsed) {
        throw new BadRequestException('Bạn đã sử dụng mã giảm giá này rồi');
      }
    }

    const tierConfig = PARTNER_TIERS[tier as keyof typeof PARTNER_TIERS];
    const basePrice = tierConfig?.price || 0;

    // Check min amount
    if (basePrice < Number(voucher.minAmount)) {
      throw new BadRequestException(
        `Đơn hàng tối thiểu ${Number(voucher.minAmount).toLocaleString('vi-VN')}đ`,
      );
    }

    // Calculate discount
    let discount = 0;
    if (voucher.discountType === 'percentage') {
      discount = Math.round((basePrice * Number(voucher.discountValue)) / 100);
    } else {
      discount = Number(voucher.discountValue);
    }

    const finalPrice = Math.max(0, basePrice - discount);

    return { voucher, discount, finalPrice };
  }

  /**
   * Record voucher usage and increment counter
   */
  private async recordVoucherUsage(
    voucher: PartnerVoucher,
    partnerId: number,
    discountAmount: number,
  ): Promise<void> {
    await this.voucherUsageRepository.save({
      voucherId: voucher.id,
      partnerId,
      discountAmount,
    });
    await this.voucherRepository.increment({ id: voucher.id }, 'usedCount', 1);
  }

  /**
   * Activate a subscription after successful payment
   */
  async activate(
    partnerId: number,
    tierCode: string,
    amount: number,
    paymentId: number,
  ): Promise<void> {
    const partner = await this.partnerProfileRepository.findOne({
      where: { partnerId },
    });
    if (!partner) {
      throw new NotFoundException(`Đối tác với ID ${partnerId} không tồn tại`);
    }

    const now = new Date();
    const expiresAt = new Date(now);
    expiresAt.setDate(expiresAt.getDate() + 30);

    // Update partner profile tier
    partner.tier = tierCode;
    partner.subscriptionStartsAt = now;
    partner.subscriptionExpiresAt = expiresAt;
    partner.autoRenew = true;
    await this.partnerProfileRepository.save(partner);

    // Create subscription record
    const subscription = this.partnerSubscriptionRepository.create({
      partnerId,
      tier: tierCode,
      amount,
      paymentId,
      startsAt: now,
      expiresAt,
      status: 'active',
    });
    await this.partnerSubscriptionRepository.save(subscription);

    this.logger.log(
      `Subscription activated: partnerId=${partnerId}, tier=${tierCode}, expires=${expiresAt.toISOString()}`,
    );
  }

  /**
   * Cancel auto-renewal for a subscription
   */
  async cancelAutoRenew(partnerId: number): Promise<void> {
    const partner = await this.partnerProfileRepository.findOne({
      where: { partnerId },
    });
    if (!partner) {
      throw new NotFoundException(`Đối tác với ID ${partnerId} không tồn tại`);
    }

    partner.autoRenew = false;
    await this.partnerProfileRepository.save(partner);

    this.logger.log(`Auto-renew cancelled for partner ${partnerId}`);
  }

  /**
   * Enable auto-renewal for a subscription
   */
  async enableAutoRenew(partnerId: number): Promise<void> {
    const partner = await this.partnerProfileRepository.findOne({
      where: { partnerId },
    });
    if (!partner) {
      throw new NotFoundException(`Đối tác với ID ${partnerId} không tồn tại`);
    }

    partner.autoRenew = true;
    await this.partnerProfileRepository.save(partner);

    this.logger.log(`Auto-renew enabled for partner ${partnerId}`);
  }

  /**
   * Get current subscription status and history
   */
  async getSubscription(partnerId: number): Promise<{
    tier: string;
    status: string;
    expiresAt: Date | null;
    autoRenew: boolean;
    history: PartnerSubscription[];
  }> {
    const partner = await this.partnerProfileRepository.findOne({
      where: { partnerId },
    });
    if (!partner) {
      throw new NotFoundException(`Đối tác với ID ${partnerId} không tồn tại`);
    }

    const history = await this.partnerSubscriptionRepository.find({
      where: { partnerId },
      order: { createdAt: 'DESC' },
    });

    // Derive status from tier and expiry
    let status = 'inactive';
    if (partner.tier !== 'free') {
      if (
        partner.subscriptionExpiresAt &&
        new Date(partner.subscriptionExpiresAt) > new Date()
      ) {
        status = 'active';
      } else {
        status = 'expired';
      }
    }

    return {
      tier: partner.tier,
      status,
      expiresAt: partner.subscriptionExpiresAt,
      autoRenew: partner.autoRenew,
      history,
    };
  }
}
