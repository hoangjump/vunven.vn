import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThanOrEqual, MoreThanOrEqual, In } from 'typeorm';
import { Banner } from './entities/banner.entity';
import { CreateBannerDto, UpdateBannerDto } from './dto/banner.dto';

@Injectable()
export class BannersService {
  constructor(
    @InjectRepository(Banner)
    private readonly bannerRepo: Repository<Banner>,
  ) {}

  /**
   * Get active banners for public display (iOS/web)
   */
  async getActiveBanners(platform?: string): Promise<Banner[]> {
    const now = new Date();
    const qb = this.bannerRepo
      .createQueryBuilder('b')
      .where('b.isActive = true')
      .andWhere('(b.startsAt IS NULL OR b.startsAt <= :now)', { now })
      .andWhere('(b.expiresAt IS NULL OR b.expiresAt >= :now)', { now })
      .orderBy('b.sortOrder', 'ASC')
      .addOrderBy('b.bannerId', 'DESC');

    if (platform && platform !== 'all') {
      qb.andWhere('b.platform IN (:...platforms)', {
        platforms: ['all', platform],
      });
    }

    return qb.getMany();
  }

  /**
   * Track banner click
   */
  async trackClick(bannerId: number): Promise<void> {
    await this.bannerRepo.increment({ bannerId }, 'clickCount', 1);
  }

  // ── Admin CRUD ──

  async findAll(): Promise<Banner[]> {
    return this.bannerRepo.find({
      order: { sortOrder: 'ASC', bannerId: 'DESC' },
    });
  }

  async findOne(bannerId: number): Promise<Banner> {
    const banner = await this.bannerRepo.findOne({ where: { bannerId } });
    if (!banner) throw new NotFoundException('Banner not found');
    return banner;
  }

  async create(dto: CreateBannerDto, createdBy?: number): Promise<Banner> {
    const banner = this.bannerRepo.create({
      ...dto,
      createdBy: createdBy || null,
    });
    return this.bannerRepo.save(banner);
  }

  async update(bannerId: number, dto: UpdateBannerDto): Promise<Banner> {
    const banner = await this.findOne(bannerId);
    Object.assign(banner, dto);
    return this.bannerRepo.save(banner);
  }

  async remove(bannerId: number): Promise<void> {
    const banner = await this.findOne(bannerId);
    await this.bannerRepo.remove(banner);
  }
}
