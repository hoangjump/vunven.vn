import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Brackets } from 'typeorm';
import { Coupon, CouponClaim } from './entities/coupon.entity';
import {
  CreateCouponDto,
  UpdateCouponDto,
  UseCouponDto,
  CouponQueryDto,
} from './dto/coupon.dto';

@Injectable()
export class CouponsService {
  private readonly logger = new Logger(CouponsService.name);

  constructor(
    @InjectRepository(Coupon)
    private readonly couponRepo: Repository<Coupon>,
    @InjectRepository(CouponClaim)
    private readonly claimRepo: Repository<CouponClaim>,
  ) {}

  // ══════════════════════════════════════════════════════════
  // ADMIN — CRUD
  // ══════════════════════════════════════════════════════════

  async create(dto: CreateCouponDto, adminId: number): Promise<Coupon> {
    // Check duplicate code
    const existing = await this.couponRepo.findOne({
      where: { code: dto.code.toUpperCase() },
    });
    if (existing) {
      throw new ConflictException(`Mã coupon "${dto.code}" đã tồn tại`);
    }

    const coupon = this.couponRepo.create({
      code: dto.code.toUpperCase(),
      title: dto.title,
      description: dto.description || null,
      imageUrl: dto.imageUrl || null,
      discountType: dto.discountType,
      discountValue: dto.discountValue,
      maxDiscount: dto.maxDiscount || null,
      minSpend: dto.minSpend || 0,
      merchantId: dto.merchantId || null,
      categoryId: dto.categoryId || null,
      platform: dto.platform || null,
      totalQuantity: dto.totalQuantity || null,
      perUserLimit: dto.perUserLimit || 1,
      startsAt: dto.startsAt ? new Date(dto.startsAt) : new Date(),
      expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      isActive: dto.isActive ?? true,
      isFeatured: dto.isFeatured ?? false,
      isPublic: dto.isPublic ?? true,
      sortOrder: dto.sortOrder || 0,
      terms: dto.terms || null,
      createdBy: adminId,
    });

    const saved = await this.couponRepo.save(coupon);
    this.logger.log(`Coupon created: ${saved.code} by admin=${adminId}`);

    // If assigned to specific users — auto-claim for each and make coupon non-public
    if (dto.assignToUserIds && dto.assignToUserIds.length > 0) {
      await this.couponRepo.update(saved.id, { isPublic: false });
      const claims = dto.assignToUserIds.map((userId) =>
        this.claimRepo.create({ couponId: saved.id, userId, status: 'saved' }),
      );
      await this.claimRepo.save(claims);
      this.logger.log(
        `Coupon ${saved.code} auto-claimed for ${dto.assignToUserIds.length} users: [${dto.assignToUserIds.join(', ')}]`,
      );
    }

    return saved;
  }

  async update(id: number, dto: UpdateCouponDto): Promise<Coupon> {
    const coupon = await this.couponRepo.findOne({ where: { id } });
    if (!coupon) {
      throw new NotFoundException('Coupon không tồn tại');
    }

    // Build update object — only set defined fields
    const updateData: Partial<Coupon> = {};
    if (dto.title !== undefined) updateData.title = dto.title;
    if (dto.description !== undefined)
      updateData.description = dto.description || null;
    if (dto.imageUrl !== undefined) updateData.imageUrl = dto.imageUrl || null;
    if (dto.discountType !== undefined)
      updateData.discountType = dto.discountType;
    if (dto.discountValue !== undefined)
      updateData.discountValue = dto.discountValue;
    if (dto.maxDiscount !== undefined)
      updateData.maxDiscount = dto.maxDiscount || null;
    if (dto.minSpend !== undefined) updateData.minSpend = dto.minSpend;
    if (dto.merchantId !== undefined)
      updateData.merchantId = dto.merchantId || null;
    if (dto.categoryId !== undefined)
      updateData.categoryId = dto.categoryId || null;
    if (dto.platform !== undefined) updateData.platform = dto.platform || null;
    if (dto.totalQuantity !== undefined)
      updateData.totalQuantity = dto.totalQuantity || null;
    if (dto.perUserLimit !== undefined)
      updateData.perUserLimit = dto.perUserLimit;
    if (dto.startsAt !== undefined)
      updateData.startsAt = new Date(dto.startsAt);
    if (dto.expiresAt !== undefined)
      updateData.expiresAt = dto.expiresAt ? new Date(dto.expiresAt) : null;
    if (dto.isActive !== undefined) updateData.isActive = dto.isActive;
    if (dto.isFeatured !== undefined) updateData.isFeatured = dto.isFeatured;
    if (dto.isPublic !== undefined) updateData.isPublic = dto.isPublic;
    if (dto.sortOrder !== undefined) updateData.sortOrder = dto.sortOrder;
    if (dto.terms !== undefined) updateData.terms = dto.terms || null;

    await this.couponRepo.update(id, updateData);
    return this.couponRepo.findOne({ where: { id } }) as Promise<Coupon>;
  }

  async delete(id: number): Promise<void> {
    const result = await this.couponRepo.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException('Coupon không tồn tại');
    }
  }

  async getAdminList(
    query: CouponQueryDto,
  ): Promise<{ data: Coupon[]; total: number }> {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 20, 100);

    const qb = this.couponRepo
      .createQueryBuilder('c')
      .loadRelationCountAndMap('c.claimCount', 'c.claims');

    // Filters
    if (query.platform) {
      qb.andWhere('c.platform = :platform', { platform: query.platform });
    }
    if (query.merchantId) {
      qb.andWhere('c.merchant_id = :merchantId', {
        merchantId: query.merchantId,
      });
    }
    if (query.categoryId) {
      qb.andWhere('c.category_id = :categoryId', {
        categoryId: query.categoryId,
      });
    }
    if (query.discountType) {
      qb.andWhere('c.discount_type = :discountType', {
        discountType: query.discountType,
      });
    }
    if (query.status === 'active') {
      qb.andWhere('c.is_active = TRUE');
      qb.andWhere('(c.expires_at IS NULL OR c.expires_at > NOW())');
    } else if (query.status === 'expired') {
      qb.andWhere('c.expires_at IS NOT NULL AND c.expires_at <= NOW()');
    }
    if (query.search) {
      qb.andWhere(
        new Brackets((sub) => {
          sub
            .where('c.code ILIKE :search', { search: `%${query.search}%` })
            .orWhere('c.title ILIKE :search', { search: `%${query.search}%` });
        }),
      );
    }

    qb.orderBy('c.sort_order', 'ASC')
      .addOrderBy('c.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();
    return { data, total };
  }

  async getById(id: number): Promise<Coupon> {
    const coupon = await this.couponRepo.findOne({ where: { id } });
    if (!coupon) {
      throw new NotFoundException('Coupon không tồn tại');
    }
    return coupon;
  }

  // ══════════════════════════════════════════════════════════
  // PUBLIC — Listing
  // ══════════════════════════════════════════════════════════

  async getPublicList(
    query: CouponQueryDto,
  ): Promise<{ data: Coupon[]; total: number }> {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 20, 50);

    const qb = this.couponRepo
      .createQueryBuilder('c')
      .where('c.is_active = TRUE')
      .andWhere('c.is_public = TRUE')
      .andWhere('c.starts_at <= NOW()')
      .andWhere('(c.expires_at IS NULL OR c.expires_at > NOW())')
      .andWhere(
        '(c.total_quantity IS NULL OR c.used_count < c.total_quantity)',
      );

    if (query.platform) {
      qb.andWhere('(c.platform = :platform OR c.platform IS NULL)', {
        platform: query.platform,
      });
    }
    if (query.merchantId) {
      qb.andWhere('(c.merchant_id = :merchantId OR c.merchant_id IS NULL)', {
        merchantId: query.merchantId,
      });
    }
    if (query.categoryId) {
      qb.andWhere('(c.category_id = :categoryId OR c.category_id IS NULL)', {
        categoryId: query.categoryId,
      });
    }
    if (query.discountType) {
      qb.andWhere('c.discount_type = :discountType', {
        discountType: query.discountType,
      });
    }
    if (query.search) {
      qb.andWhere(
        new Brackets((sub) => {
          sub
            .where('c.code ILIKE :search', { search: `%${query.search}%` })
            .orWhere('c.title ILIKE :search', { search: `%${query.search}%` });
        }),
      );
    }

    qb.orderBy('c.is_featured', 'DESC')
      .addOrderBy('c.sort_order', 'ASC')
      .addOrderBy('c.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();
    return { data, total };
  }

  async getFeatured(limit: number = 6): Promise<Coupon[]> {
    return this.couponRepo
      .createQueryBuilder('c')
      .where('c.is_active = TRUE')
      .andWhere('c.is_public = TRUE')
      .andWhere('c.is_featured = TRUE')
      .andWhere('c.starts_at <= NOW()')
      .andWhere('(c.expires_at IS NULL OR c.expires_at > NOW())')
      .andWhere('(c.total_quantity IS NULL OR c.used_count < c.total_quantity)')
      .orderBy('c.sort_order', 'ASC')
      .limit(limit)
      .getMany();
  }

  async getByCode(code: string): Promise<Coupon | null> {
    return this.couponRepo.findOne({
      where: { code: code.toUpperCase(), isActive: true },
    });
  }

  // ══════════════════════════════════════════════════════════
  // USER — Claim / Save / Use
  // ══════════════════════════════════════════════════════════

  /**
   * User saves/claims a coupon by code
   */
  async claimCoupon(userId: number, code: string): Promise<CouponClaim> {
    const coupon = await this.couponRepo.findOne({
      where: { code: code.toUpperCase(), isActive: true },
    });

    if (!coupon) {
      throw new NotFoundException(
        'Mã coupon không tồn tại hoặc đã hết hiệu lực',
      );
    }

    // Check expiry
    if (coupon.expiresAt && coupon.expiresAt < new Date()) {
      throw new BadRequestException('Mã coupon đã hết hạn');
    }

    // Check start time
    if (coupon.startsAt > new Date()) {
      throw new BadRequestException('Mã coupon chưa bắt đầu');
    }

    // Check total quantity
    if (
      coupon.totalQuantity !== null &&
      coupon.usedCount >= coupon.totalQuantity
    ) {
      throw new BadRequestException('Mã coupon đã hết lượt sử dụng');
    }

    // Check per-user limit
    const userClaimCount = await this.claimRepo.count({
      where: { couponId: coupon.id, userId },
    });
    if (userClaimCount >= coupon.perUserLimit) {
      throw new BadRequestException(
        `Bạn đã lưu coupon này (tối đa ${coupon.perUserLimit} lần)`,
      );
    }

    const claim = this.claimRepo.create({
      couponId: coupon.id,
      userId,
      status: 'saved',
    });

    return this.claimRepo.save(claim);
  }

  /**
   * User marks a coupon as used
   */
  async useCoupon(
    userId: number,
    claimId: number,
    dto: UseCouponDto,
  ): Promise<void> {
    const claim = await this.claimRepo.findOne({
      where: { id: claimId, userId },
      relations: ['coupon'],
    });

    if (!claim) {
      throw new NotFoundException('Coupon claim không tồn tại');
    }

    if (claim.status === 'used') {
      throw new BadRequestException('Coupon đã được sử dụng');
    }

    if (claim.status === 'expired') {
      throw new BadRequestException('Coupon đã hết hạn');
    }

    // Check coupon still valid
    if (claim.coupon.expiresAt && claim.coupon.expiresAt < new Date()) {
      await this.claimRepo.update(claimId, { status: 'expired' });
      throw new BadRequestException('Coupon đã hết hạn');
    }

    // Mark as used
    await this.claimRepo.update(claimId, {
      status: 'used',
      usedAt: new Date(),
      orderId: dto.orderId || null,
      discountApplied: dto.discountApplied || null,
    });

    // Increment used_count on coupon
    await this.couponRepo.increment({ id: claim.couponId }, 'usedCount', 1);
  }

  /**
   * Get user's saved coupons
   */
  async getUserCoupons(
    userId: number,
    status?: string,
  ): Promise<CouponClaim[]> {
    const qb = this.claimRepo
      .createQueryBuilder('cc')
      .leftJoinAndSelect('cc.coupon', 'c')
      .where('cc.user_id = :userId', { userId });

    if (status) {
      qb.andWhere('cc.status = :status', { status });
    }

    return qb.orderBy('cc.claimed_at', 'DESC').getMany();
  }

  /**
   * Remove a saved coupon (only if not used)
   */
  async removeClaim(userId: number, claimId: number): Promise<void> {
    const claim = await this.claimRepo.findOne({
      where: { id: claimId, userId },
    });

    if (!claim) {
      throw new NotFoundException('Coupon claim không tồn tại');
    }

    if (claim.status === 'used') {
      throw new BadRequestException('Không thể xoá coupon đã sử dụng');
    }

    await this.claimRepo.delete(claimId);
  }

  // ══════════════════════════════════════════════════════════
  // ADMIN — Stats
  // ══════════════════════════════════════════════════════════

  async getStats(): Promise<{
    totalCoupons: number;
    activeCoupons: number;
    totalClaims: number;
    totalUsed: number;
    byDiscountType: Record<string, number>;
  }> {
    const [total, active, totalClaims, totalUsed, typeStats] =
      await Promise.all([
        this.couponRepo.count(),
        this.couponRepo
          .createQueryBuilder('c')
          .where('c.is_active = TRUE')
          .andWhere('(c.expires_at IS NULL OR c.expires_at > NOW())')
          .getCount(),
        this.claimRepo.count(),
        this.claimRepo.count({ where: { status: 'used' } }),
        this.couponRepo
          .createQueryBuilder('c')
          .select('c.discount_type', 'type')
          .addSelect('COUNT(*)', 'count')
          .groupBy('c.discount_type')
          .getRawMany(),
      ]);

    const byDiscountType: Record<string, number> = {};
    for (const row of typeStats) {
      byDiscountType[row.type] = parseInt(row.count, 10);
    }

    return {
      totalCoupons: total,
      activeCoupons: active,
      totalClaims,
      totalUsed,
      byDiscountType,
    };
  }
}
