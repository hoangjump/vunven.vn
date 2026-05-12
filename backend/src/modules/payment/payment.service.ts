import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, FindOptionsWhere, ILike } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import { CacheService } from '@common/services/cache.service';
import { PaymentRecord } from './entities/payment-record.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PartnerSubscriptionService } from '@modules/partner/partner-subscription.service';
import { shouldRunSchedulers } from '@common/utils/runtime-flags';

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  private readonly bankCode: string;
  private readonly accountNumber: string;
  private readonly accountName: string;
  private readonly bankName: string;

  constructor(
    @InjectRepository(PaymentRecord)
    private paymentRecordRepository: Repository<PaymentRecord>,
    private configService: ConfigService,
    private cacheService: CacheService,
    @Inject(forwardRef(() => PartnerSubscriptionService))
    private partnerSubscriptionService: PartnerSubscriptionService,
  ) {
    this.bankCode = this.configService.get<string>('SEPAY_BANK_CODE', 'MBBank');
    this.accountNumber = this.configService.get<string>(
      'SEPAY_ACCOUNT_NUMBER',
      '',
    );
    this.accountName = this.configService.get<string>('SEPAY_ACCOUNT_NAME', '');
    this.bankName = this.configService.get<string>(
      'SEPAY_BANK_NAME',
      'MB Bank',
    );

    if (!this.accountNumber) {
      this.logger.warn(
        'SEPAY_ACCOUNT_NUMBER not configured — payment disabled',
      );
    } else {
      this.logger.log(`SePay ready: ${this.bankName} - ${this.accountNumber}`);
    }
  }

  // ==========================================
  // GENERATE PAYMENT CODE: HDS{ddMMyyyy}{6 digits}
  // ==========================================

  private genPaymentCode(): string {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    const seq = Date.now().toString().slice(-6);
    return `HDS${dd}${mm}${yyyy}${seq}`;
  }

  private qrUrl(amount: number, paymentCode: string): string {
    return `https://qr.sepay.vn/img?bank=${this.bankCode}&acc=${this.accountNumber}&amount=${amount}&des=${paymentCode}&template=qronly`;
  }

  // ==========================================
  // CREATE PAYMENT
  // ==========================================

  async createPaymentLink(userId: number, dto: CreatePaymentDto) {
    if (!this.accountNumber) {
      throw new BadRequestException('Payment service is not configured');
    }

    const paymentCode = this.genPaymentCode();
    const orderCode = paymentCode; // HDS... is the orderCode

    // Save to Redis (TTL 2 hours) for fast webhook lookup
    await this.cacheService.set(
      `sepay:${paymentCode}`,
      {
        type: dto.paymentType || 'NAP_TIEN',
        userId,
        amount: dto.amount,
        referenceId: dto.referenceId,
        referenceType: dto.referenceType,
      },
      7200,
    );

    // Default URLs
    const baseUrl = this.configService.get<string>(
      'FRONTEND_URL',
      'https://vunven.vn',
    );
    const returnUrl = dto.returnUrl || `${baseUrl}/payment/success`;
    const cancelUrl = dto.cancelUrl || `${baseUrl}/payment/cancel`;

    // Save to DB
    const paymentRecord = this.paymentRecordRepository.create({
      userId,
      orderCode,
      amount: dto.amount,
      description: dto.description,
      paymentStatus: 'PENDING',
      checkoutUrl: this.qrUrl(dto.amount, paymentCode),
      returnUrl,
      cancelUrl,
      paymentType: dto.paymentType || 'NAP_TIEN',
      referenceId: dto.referenceId,
      referenceType: dto.referenceType,
      payosData: { provider: 'sepay', paymentCode },
    });

    await this.paymentRecordRepository.save(paymentRecord);
    this.logger.log(
      `Payment created: ${paymentCode}, user ${userId}, ${dto.amount}đ`,
    );

    return {
      orderCode,
      amount: dto.amount,
      description: dto.description,
      qrUrl: this.qrUrl(dto.amount, paymentCode),
      bankInfo: {
        bankName: this.bankName,
        bankCode: this.bankCode,
        accountNumber: this.accountNumber,
        accountName: this.accountName,
      },
      transferContent: paymentCode,
    };
  }

  // ==========================================
  // SEPAY WEBHOOK — bank transfer detected
  // ==========================================

  async handleSepayWebhook(payload: {
    id?: number;
    gateway?: string;
    transactionDate?: string;
    accountNumber?: string;
    content?: string;
    transferType?: string;
    transferAmount?: number;
    referenceCode?: string;
    description?: string;
  }): Promise<{ success: boolean }> {
    // Only process incoming transfers
    if (payload.transferType !== 'in') return { success: true };

    const { content, transferAmount } = payload;
    if (!content || !transferAmount) return { success: true };

    this.logger.log(
      `SePay webhook: amount=${transferAmount}, content="${content}"`,
    );

    // Extract payment code from transfer content
    const match = content.match(/(HDS\d+)/i);
    if (!match) return { success: true }; // Normal transfer, not ours

    const paymentCode = match[1].toUpperCase();

    // Dedup lock (60s) — SePay may call webhook twice
    const locked = await this.cacheService.setNX(
      `sepay:lock:${paymentCode}`,
      '1',
      60,
    );
    if (!locked) return { success: true }; // Already processing

    // Lookup Redis first (fast path)
    const cached = await this.cacheService.get<{
      type: string;
      userId: number;
      amount: number;
      referenceId?: number;
      referenceType?: string;
    }>(`sepay:${paymentCode}`);

    // Find DB record
    const paymentRecord = await this.paymentRecordRepository.findOne({
      where: { orderCode: paymentCode },
    });

    if (!paymentRecord) {
      this.logger.warn(`Payment not found: ${paymentCode}`);
      return { success: true }; // Always 200
    }

    // Already paid — idempotent
    if (paymentRecord.paymentStatus === 'PAID') {
      return { success: true };
    }

    // Verify amount
    const expectedAmount = Number(cached?.amount || paymentRecord.amount);
    if (Number(transferAmount) < expectedAmount) {
      this.logger.warn(
        `Amount short: expected ${expectedAmount}, got ${transferAmount} for ${paymentCode}`,
      );
      return { success: true }; // Don't reject, SePay will retry on 5xx
    }

    // Mark PAID
    paymentRecord.paymentStatus = 'PAID';
    paymentRecord.transactionCode =
      payload.referenceCode || String(payload.id || '');
    paymentRecord.paidAt = new Date();
    paymentRecord.payosData = payload;
    await this.paymentRecordRepository.save(paymentRecord);

    this.logger.log(`Payment confirmed: ${paymentCode}, ${transferAmount}đ`);

    // Process completion (activate subscription, etc.)
    await this.processPaymentCompletion(paymentRecord);

    // Cleanup Redis
    await this.cacheService.del(`sepay:${paymentCode}`);

    return { success: true };
  }

  // ==========================================
  // PROCESS COMPLETION — unchanged business logic
  // ==========================================

  private async processPaymentCompletion(
    paymentRecord: PaymentRecord,
  ): Promise<void> {
    const { userId, amount, paymentType, referenceId, referenceType } =
      paymentRecord;

    switch (paymentType) {
      case 'NAP_TIEN':
        this.logger.log(`NAP_TIEN: user ${userId}, ${amount}đ`);
        break;
      case 'MUA_XU':
        this.logger.log(`MUA_XU: user ${userId}, ref ${referenceId}`);
        break;
      case 'DICH_VU':
        this.logger.log(
          `DICH_VU: user ${userId}, ${referenceType}:${referenceId}`,
        );
        break;
      case 'PARTNER_SUB':
        this.logger.log(
          `PARTNER_SUB: partner ${referenceId}, tier ${referenceType}`,
        );
        await this.partnerSubscriptionService.activate(
          referenceId,
          referenceType,
          amount,
          paymentRecord.id,
        );
        break;
      default:
        this.logger.warn(`Unknown paymentType: ${paymentType}`);
    }
  }

  // ==========================================
  // QUERIES
  // ==========================================

  async getPaymentByOrderCode(orderCode: string): Promise<PaymentRecord> {
    const payment = await this.paymentRecordRepository.findOne({
      where: { orderCode },
    });
    if (!payment) throw new NotFoundException('Payment not found');
    return payment;
  }

  async getUserPayments(userId: number, page = 1, limit = 20) {
    const [payments, total] = await this.paymentRecordRepository.findAndCount({
      where: { userId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { payments, total };
  }

  async getAdminPayments(params: {
    page?: number;
    limit?: number;
    status?: string;
    paymentType?: string;
    search?: string;
  }) {
    const page = Number(params.page || 1);
    const limit = Number(params.limit || 20);
    const baseWhere: FindOptionsWhere<PaymentRecord> = {};

    if (params.status) {
      baseWhere.paymentStatus = params.status as PaymentRecord['paymentStatus'];
    }

    if (params.paymentType) {
      baseWhere.paymentType = params.paymentType as PaymentRecord['paymentType'];
    }

    const search = params.search?.trim();
    const where = search
      ? [
          { ...baseWhere, orderCode: ILike(`%${search}%`) },
          { ...baseWhere, description: ILike(`%${search}%`) },
          { ...baseWhere, transactionCode: ILike(`%${search}%`) },
        ]
      : baseWhere;

    const [payments, total] = await this.paymentRecordRepository.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { payments, total, page, limit };
  }

  async cancelPayment(orderCode: string, userId: number): Promise<void> {
    const payment = await this.getPaymentByOrderCode(orderCode);
    if (payment.userId !== userId)
      throw new BadRequestException('Not your payment');
    if (payment.paymentStatus !== 'PENDING')
      throw new BadRequestException('Only pending payments can be cancelled');

    payment.paymentStatus = 'CANCELLED';
    payment.cancelledAt = new Date();
    await this.paymentRecordRepository.save(payment);

    // Cleanup Redis
    await this.cacheService.del(`sepay:${orderCode}`);

    this.logger.log(`Payment cancelled: ${orderCode}`);
  }

  // ==========================================
  // CRON: Auto-expire PENDING payments after 2 hours
  // ==========================================

  @Cron('*/15 * * * *') // Every 15 minutes
  async cleanupExpiredPayments() {
    if (!shouldRunSchedulers()) {
      return;
    }

    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);

    const expired = await this.paymentRecordRepository.find({
      where: {
        paymentStatus: 'PENDING',
        createdAt: LessThan(twoHoursAgo),
      },
    });

    if (expired.length === 0) return;

    for (const payment of expired) {
      payment.paymentStatus = 'CANCELLED';
      payment.cancelledAt = new Date();
      await this.paymentRecordRepository.save(payment);
      await this.cacheService.del(`sepay:${payment.orderCode}`);
    }

    this.logger.log(
      `Auto-expired ${expired.length} pending payments (older than 2h)`,
    );
  }
}
