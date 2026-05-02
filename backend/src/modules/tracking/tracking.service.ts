import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';
import { TrackingRepository } from './tracking.repository';
import { ClickTracking } from './entities/click-tracking.entity';
import { CashbackService } from '@modules/cashback/cashback.service';
import { MerchantsService } from '@modules/merchants/merchants.service';
import { TrackClickDto, TrackingResponseDto } from './dto';

/**
 * Tracking Service
 * Business logic for click tracking
 */
@Injectable()
export class TrackingService {
  constructor(
    private readonly trackingRepository: TrackingRepository,
    @Inject(forwardRef(() => CashbackService))
    private readonly cashbackService: CashbackService,
    private readonly merchantsService: MerchantsService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Track a user click on an offer
   */
  async trackClick(
    userId: number,
    trackClickDto: TrackClickDto,
  ): Promise<TrackingResponseDto> {
    const { offerId, ipAddress, userAgent } = trackClickDto;

    // Verify offer exists and is active
    const offer = await this.cashbackService.findOfferById(offerId);
    if (!offer || !offer.isActive) {
      throw new NotFoundException('Offer not found or inactive');
    }

    // Generate tracking token
    const trackingToken = this.generateTrackingToken();

    // Calculate expiry date (30 days by default)
    const ttlDays = this.configService.get<number>(
      'CLICK_TRACKING_TTL_DAYS',
      30,
    );
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + ttlDays);

    // Create tracking record
    const tracking = await this.trackingRepository.create({
      userId,
      offerId,
      trackingToken,
      ipAddress: ipAddress || null,
      userAgent: userAgent || null,
      expiresAt,
    });

    // Increment merchant click count
    await this.merchantsService.incrementClickCount(offer.merchantId);

    // Build redirect URL with tracking token
    const redirectUrl = this.buildRedirectUrl(
      offer.merchant.websiteUrl,
      trackingToken,
    );

    return {
      trackingToken: tracking.trackingToken,
      redirectUrl,
      expiresAt: tracking.expiresAt,
    };
  }

  /**
   * Find tracking by token
   */
  async findByToken(trackingToken: string): Promise<ClickTracking | null> {
    return this.trackingRepository.findByToken(trackingToken);
  }

  /**
   * Find valid tracking by token
   */
  async findValidByToken(trackingToken: string): Promise<ClickTracking | null> {
    return this.trackingRepository.findValidByToken(trackingToken);
  }

  /**
   * Find tracking by ID
   */
  async findById(clickId: number): Promise<ClickTracking | null> {
    return this.trackingRepository.findById(clickId);
  }

  /**
   * Mark tracking as converted
   */
  async markAsConverted(clickId: number): Promise<void> {
    await this.trackingRepository.markAsConverted(clickId);
  }

  /**
   * Get user's click history
   */
  async getUserClicks(
    userId: number,
    page: number,
    limit: number,
  ): Promise<{ clicks: ClickTracking[]; total: number }> {
    return this.trackingRepository.findByUserId(userId, page, limit);
  }

  /**
   * Generate unique tracking token
   */
  private generateTrackingToken(): string {
    return uuidv4().replace(/-/g, '');
  }

  /**
   * Build redirect URL with tracking token
   */
  private buildRedirectUrl(merchantUrl: string, trackingToken: string): string {
    const url = new URL(merchantUrl);
    url.searchParams.set('ref', trackingToken);
    return url.toString();
  }
}
