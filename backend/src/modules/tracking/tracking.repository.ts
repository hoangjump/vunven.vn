import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, MoreThan } from 'typeorm';
import { ClickTracking } from './entities/click-tracking.entity';

/**
 * Tracking Repository
 * Database operations for click tracking
 */
@Injectable()
export class TrackingRepository {
  constructor(
    @InjectRepository(ClickTracking)
    private readonly trackingRepository: Repository<ClickTracking>,
  ) {}

  /**
   * Create a new click tracking record
   */
  async create(trackingData: Partial<ClickTracking>): Promise<ClickTracking> {
    const tracking = this.trackingRepository.create(trackingData);
    return this.trackingRepository.save(tracking);
  }

  /**
   * Find by tracking token
   */
  async findByToken(trackingToken: string): Promise<ClickTracking | null> {
    return this.trackingRepository.findOne({
      where: { trackingToken },
      relations: ['user', 'offer', 'offer.merchant'],
    });
  }

  /**
   * Find by ID
   */
  async findById(clickId: number): Promise<ClickTracking | null> {
    return this.trackingRepository.findOne({
      where: { clickId },
      relations: ['user', 'offer', 'offer.merchant'],
    });
  }

  /**
   * Find valid (non-expired) tracking by token
   */
  async findValidByToken(trackingToken: string): Promise<ClickTracking | null> {
    return this.trackingRepository.findOne({
      where: {
        trackingToken,
        expiresAt: MoreThan(new Date()),
        isConverted: false,
      },
      relations: ['user', 'offer', 'offer.merchant'],
    });
  }

  /**
   * Mark tracking as converted
   */
  async markAsConverted(clickId: number): Promise<void> {
    await this.trackingRepository.update(clickId, { isConverted: true });
  }

  /**
   * Find user clicks by user ID
   */
  async findByUserId(
    userId: number,
    page: number,
    limit: number,
  ): Promise<{ clicks: ClickTracking[]; total: number }> {
    const [clicks, total] = await this.trackingRepository.findAndCount({
      where: { userId },
      relations: ['offer', 'offer.merchant'],
      skip: (page - 1) * limit,
      take: limit,
      order: { clickedAt: 'DESC' },
    });

    return { clicks, total };
  }

  /**
   * Delete expired trackings (cleanup job)
   */
  async deleteExpired(): Promise<number> {
    const result = await this.trackingRepository.delete({
      expiresAt: LessThan(new Date()),
      isConverted: false,
    });
    return result.affected || 0;
  }
}
