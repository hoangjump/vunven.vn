import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThanOrEqual, MoreThanOrEqual } from 'typeorm';
import { ManagedFlashDeal } from './entities/managed-flash-deal.entity';
import {
  CreateManagedFlashDealDto,
  UpdateManagedFlashDealDto,
} from './dto/managed-flash-deal.dto';
import { PaginatedResponseDto } from '@common/dto';

/**
 * Managed Flash Deals Service
 * Admin creates/manages custom flash deals with time windows
 * Separate from Piggi API proxy (FlashDealsService)
 */
@Injectable()
export class ManagedFlashDealsService {
  private readonly logger = new Logger(ManagedFlashDealsService.name);

  constructor(
    @InjectRepository(ManagedFlashDeal)
    private readonly dealRepo: Repository<ManagedFlashDeal>,
  ) {}

  /**
   * Create a new flash deal (admin)
   */
  async create(
    dto: CreateManagedFlashDealDto,
    adminUserId: number,
  ): Promise<ManagedFlashDeal> {
    const deal = this.dealRepo.create({
      ...dto,
      startTime: new Date(dto.startTime),
      endTime: new Date(dto.endTime),
      createdBy: adminUserId,
    });

    return this.dealRepo.save(deal);
  }

  /**
   * Update a flash deal (admin)
   */
  async update(
    id: number,
    dto: UpdateManagedFlashDealDto,
  ): Promise<ManagedFlashDeal> {
    const deal = await this.dealRepo.findOne({ where: { id } });
    if (!deal) {
      throw new NotFoundException('Flash deal không tồn tại');
    }

    if (dto.title !== undefined) deal.title = dto.title;
    if (dto.description !== undefined) deal.description = dto.description;
    if (dto.merchantId !== undefined) deal.merchantId = dto.merchantId;
    if (dto.merchantName !== undefined) deal.merchantName = dto.merchantName;
    if (dto.productUrl !== undefined) deal.productUrl = dto.productUrl;
    if (dto.imageUrl !== undefined) deal.imageUrl = dto.imageUrl;
    if (dto.originalPrice !== undefined) deal.originalPrice = dto.originalPrice;
    if (dto.dealPrice !== undefined) deal.dealPrice = dto.dealPrice;
    if (dto.discountPercent !== undefined)
      deal.discountPercent = dto.discountPercent;
    if (dto.cashbackRate !== undefined) deal.cashbackRate = dto.cashbackRate;
    if (dto.cashbackExtra !== undefined) deal.cashbackExtra = dto.cashbackExtra;
    if (dto.stock !== undefined) deal.stock = dto.stock;
    if (dto.startTime) deal.startTime = new Date(dto.startTime);
    if (dto.endTime) deal.endTime = new Date(dto.endTime);
    if (dto.isActive !== undefined) deal.isActive = dto.isActive;
    if (dto.isFeatured !== undefined) deal.isFeatured = dto.isFeatured;
    if (dto.priority !== undefined) deal.priority = dto.priority;
    if (dto.dealType !== undefined) deal.dealType = dto.dealType;
    if (dto.platform !== undefined) deal.platform = dto.platform;

    return this.dealRepo.save(deal);
  }

  /**
   * Delete a flash deal (admin)
   */
  async delete(id: number): Promise<void> {
    const result = await this.dealRepo.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException('Flash deal không tồn tại');
    }
  }

  /**
   * Get all deals (admin — includes inactive)
   */
  async getAll(
    page: number = 1,
    limit: number = 20,
  ): Promise<PaginatedResponseDto<ManagedFlashDeal>> {
    const [items, total] = await this.dealRepo.findAndCount({
      order: { priority: 'DESC', startTime: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return PaginatedResponseDto.create(items, total, page, limit);
  }

  /**
   * Get active deals for users (public)
   * Only active deals within current time window
   */
  async getActiveDeals(
    page: number = 1,
    limit: number = 20,
    dealType?: string,
  ): Promise<PaginatedResponseDto<ManagedFlashDeal>> {
    const now = new Date();
    const qb = this.dealRepo
      .createQueryBuilder('deal')
      .where('deal.is_active = :active', { active: true })
      .andWhere('deal.start_time <= :now', { now })
      .andWhere('deal.end_time >= :now', { now });

    if (dealType) {
      qb.andWhere('deal.deal_type = :dealType', { dealType });
    }

    qb.orderBy('deal.priority', 'DESC')
      .addOrderBy('deal.end_time', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, total] = await qb.getManyAndCount();
    return PaginatedResponseDto.create(items, total, page, limit);
  }

  /**
   * Get upcoming deals (public — starts in the future)
   */
  async getUpcomingDeals(
    page: number = 1,
    limit: number = 20,
  ): Promise<PaginatedResponseDto<ManagedFlashDeal>> {
    const now = new Date();
    const [items, total] = await this.dealRepo.findAndCount({
      where: {
        isActive: true,
        startTime: MoreThanOrEqual(now),
      },
      order: { startTime: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return PaginatedResponseDto.create(items, total, page, limit);
  }

  /**
   * Get featured deals (public)
   */
  async getFeaturedDeals(limit: number = 10): Promise<ManagedFlashDeal[]> {
    const now = new Date();
    return this.dealRepo
      .createQueryBuilder('deal')
      .where('deal.is_active = :active', { active: true })
      .andWhere('deal.is_featured = :featured', { featured: true })
      .andWhere('deal.start_time <= :now', { now })
      .andWhere('deal.end_time >= :now', { now })
      .orderBy('deal.priority', 'DESC')
      .limit(limit)
      .getMany();
  }

  /**
   * Get a single deal by ID
   */
  async getById(id: number): Promise<ManagedFlashDeal> {
    const deal = await this.dealRepo.findOne({ where: { id } });
    if (!deal) {
      throw new NotFoundException('Flash deal không tồn tại');
    }
    return deal;
  }

  /**
   * Increment sold count
   */
  async incrementSold(id: number): Promise<void> {
    await this.dealRepo.increment({ id }, 'sold', 1);
  }

  /**
   * Toggle active status (admin)
   */
  async toggleActive(id: number): Promise<ManagedFlashDeal> {
    const deal = await this.getById(id);
    deal.isActive = !deal.isActive;
    return this.dealRepo.save(deal);
  }

  /**
   * Get deal stats for admin dashboard
   */
  async getStats(): Promise<{
    totalDeals: number;
    activeDeals: number;
    upcomingDeals: number;
    expiredDeals: number;
  }> {
    const now = new Date();
    const [totalDeals, activeDeals, upcomingDeals] = await Promise.all([
      this.dealRepo.count(),
      this.dealRepo
        .createQueryBuilder('deal')
        .where('deal.is_active = true')
        .andWhere('deal.start_time <= :now', { now })
        .andWhere('deal.end_time >= :now', { now })
        .getCount(),
      this.dealRepo
        .createQueryBuilder('deal')
        .where('deal.is_active = true')
        .andWhere('deal.start_time > :now', { now })
        .getCount(),
    ]);

    return {
      totalDeals,
      activeDeals,
      upcomingDeals,
      expiredDeals: totalDeals - activeDeals - upcomingDeals,
    };
  }
}
