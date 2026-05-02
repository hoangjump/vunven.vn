import { Injectable, NotFoundException } from '@nestjs/common';
import { MerchantsRepository } from './merchants.repository';
import { Merchant } from './entities/merchant.entity';
import { PaginatedResponseDto } from '@common/dto';

/**
 * Merchants Service
 * Business logic for merchant management
 */
@Injectable()
export class MerchantsService {
  constructor(private readonly merchantsRepository: MerchantsRepository) {}

  /**
   * Get all merchants with pagination
   */
  async findAll(options: {
    page: number;
    limit: number;
    categoryId?: number;
    search?: string;
  }): Promise<PaginatedResponseDto<Merchant>> {
    const { merchants, total } =
      await this.merchantsRepository.findAll(options);
    return PaginatedResponseDto.create(
      merchants,
      total,
      options.page,
      options.limit,
    );
  }

  /**
   * Get merchant by ID
   */
  async findById(merchantId: number): Promise<Merchant> {
    const merchant = await this.merchantsRepository.findById(merchantId);
    if (!merchant) {
      throw new NotFoundException(`Merchant with ID ${merchantId} not found`);
    }
    return merchant;
  }

  /**
   * Get featured merchants
   */
  async findFeatured(limit: number = 10): Promise<Merchant[]> {
    return this.merchantsRepository.findFeatured(limit);
  }

  /**
   * Get popular merchants
   */
  async findPopular(limit: number = 10): Promise<Merchant[]> {
    return this.merchantsRepository.findPopular(limit);
  }

  /**
   * Get merchants by category
   */
  async findByCategory(
    categoryId: number,
    page: number,
    limit: number,
  ): Promise<PaginatedResponseDto<Merchant>> {
    const { merchants, total } = await this.merchantsRepository.findByCategory(
      categoryId,
      page,
      limit,
    );
    return PaginatedResponseDto.create(merchants, total, page, limit);
  }

  /**
   * Search merchants
   */
  async search(
    query: string,
    page: number,
    limit: number,
  ): Promise<PaginatedResponseDto<Merchant>> {
    return this.findAll({ page, limit, search: query });
  }

  /**
   * Increment click count (called when user clicks merchant link)
   */
  async incrementClickCount(merchantId: number): Promise<void> {
    await this.findById(merchantId); // Verify merchant exists
    await this.merchantsRepository.incrementClickCount(merchantId);
  }
}
