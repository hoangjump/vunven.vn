import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, FindOptionsWhere } from 'typeorm';
import { Merchant } from './entities/merchant.entity';

/**
 * Merchants Repository
 * Custom repository for merchant-related database operations
 */
@Injectable()
export class MerchantsRepository {
  constructor(
    @InjectRepository(Merchant)
    private readonly merchantRepository: Repository<Merchant>,
  ) {}

  /**
   * Find all merchants with pagination and filters
   */
  async findAll(options: {
    page: number;
    limit: number;
    categoryId?: number;
    search?: string;
    isActive?: boolean;
  }): Promise<{ merchants: Merchant[]; total: number }> {
    const { page, limit, categoryId, search, isActive = true } = options;

    const where: FindOptionsWhere<Merchant> = { isActive };

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (search) {
      where.merchantName = Like(`%${search}%`);
    }

    const [merchants, total] = await this.merchantRepository.findAndCount({
      where,
      relations: ['category'],
      skip: (page - 1) * limit,
      take: limit,
      order: { merchantName: 'ASC' },
    });

    return { merchants, total };
  }

  /**
   * Find merchant by ID
   */
  async findById(merchantId: number): Promise<Merchant | null> {
    return this.merchantRepository.findOne({
      where: { merchantId },
      relations: ['category'],
    });
  }

  /**
   * Find featured merchants
   */
  async findFeatured(limit: number = 10): Promise<Merchant[]> {
    return this.merchantRepository.find({
      where: { isActive: true, isFeatured: true },
      relations: ['category'],
      take: limit,
      order: { clickCount: 'DESC' },
    });
  }

  /**
   * Find popular merchants
   */
  async findPopular(limit: number = 10): Promise<Merchant[]> {
    return this.merchantRepository.find({
      where: { isActive: true },
      relations: ['category'],
      take: limit,
      order: { clickCount: 'DESC' },
    });
  }

  /**
   * Find merchants by category
   */
  async findByCategory(
    categoryId: number,
    page: number,
    limit: number,
  ): Promise<{ merchants: Merchant[]; total: number }> {
    const [merchants, total] = await this.merchantRepository.findAndCount({
      where: { categoryId, isActive: true },
      relations: ['category'],
      skip: (page - 1) * limit,
      take: limit,
      order: { merchantName: 'ASC' },
    });

    return { merchants, total };
  }

  /**
   * Increment click count
   */
  async incrementClickCount(merchantId: number): Promise<void> {
    await this.merchantRepository.increment({ merchantId }, 'clickCount', 1);
  }

  /**
   * Create merchant
   */
  async create(merchantData: Partial<Merchant>): Promise<Merchant> {
    const merchant = this.merchantRepository.create(merchantData);
    return this.merchantRepository.save(merchant);
  }

  /**
   * Update merchant
   */
  async update(
    merchantId: number,
    updateData: Partial<Merchant>,
  ): Promise<Merchant | null> {
    await this.merchantRepository.update(merchantId, updateData);
    return this.findById(merchantId);
  }
}
