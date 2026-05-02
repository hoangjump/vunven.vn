import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PartnerLandingPage } from './entities/partner-landing-page.entity';
import { PartnerCreative } from './entities/partner-creative.entity';
import { PartnerProfile } from './entities/partner-profile.entity';
import { CreateLandingPageDto, UpdateLandingPageDto } from './dto';
import { PARTNER_TIERS } from './constants/tier-limits.constant';
import { CacheService } from '@common/services/cache.service';

/**
 * Partner Landing Page Service
 * Manages landing pages, creatives, and public page serving
 */
@Injectable()
export class PartnerLandingService {
  private readonly logger = new Logger(PartnerLandingService.name);

  constructor(
    @InjectRepository(PartnerLandingPage)
    private readonly landingPageRepository: Repository<PartnerLandingPage>,
    @InjectRepository(PartnerCreative)
    private readonly creativeRepository: Repository<PartnerCreative>,
    @InjectRepository(PartnerProfile)
    private readonly partnerProfileRepository: Repository<PartnerProfile>,
    private readonly cacheService: CacheService,
  ) {}

  /**
   * Create a new landing page (respects tier page limits)
   */
  async createPage(
    partnerId: number,
    tier: string,
    dto: CreateLandingPageDto,
  ): Promise<PartnerLandingPage> {
    // Check page count vs tier limit
    const tierConfig = PARTNER_TIERS[tier as keyof typeof PARTNER_TIERS];
    if (tierConfig && tierConfig.maxPages !== -1) {
      const currentCount = await this.landingPageRepository.count({
        where: { partnerId },
      });
      if (currentCount >= tierConfig.maxPages) {
        throw new ForbiddenException(
          `Gói ${tierConfig.name} chỉ cho phép tối đa ${tierConfig.maxPages} trang. Vui lòng nâng cấp gói để tạo thêm.`,
        );
      }
    }

    // Check slug uniqueness globally (slug is globally unique across all partners)
    const existingSlug = await this.landingPageRepository.findOne({
      where: { slug: dto.slug },
    });
    if (existingSlug) {
      throw new BadRequestException(
        'Slug đã được sử dụng. Vui lòng chọn slug khác.',
      );
    }

    // Enforce SEO restrictions by tier
    if (
      !tierConfig?.seo &&
      (dto.seoTitle || dto.seoDescription || dto.ogImage)
    ) {
      throw new ForbiddenException('SEO settings yêu cầu gói Pro trở lên');
    }

    const page = this.landingPageRepository.create({
      partnerId,
      slug: dto.slug,
      title: dto.title,
      contentJson: dto.contentJson || {},
      seoTitle: dto.seoTitle || null,
      seoDescription: dto.seoDescription || null,
      ogImage: dto.ogImage || null,
    });

    const saved = await this.landingPageRepository.save(page);
    this.logger.log(
      `Landing page created: partnerId=${partnerId}, slug=${dto.slug}`,
    );
    return saved;
  }

  /**
   * Get all landing pages for a partner
   */
  async getPages(partnerId: number): Promise<PartnerLandingPage[]> {
    return this.landingPageRepository.find({
      where: { partnerId },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Get a single landing page (with partner data isolation)
   */
  async getPage(
    partnerId: number,
    pageId: number,
  ): Promise<PartnerLandingPage> {
    const page = await this.landingPageRepository.findOne({
      where: { partnerId, pageId },
    });
    if (!page) {
      throw new NotFoundException('Trang không tồn tại');
    }
    return page;
  }

  /**
   * Update a landing page (with partner data isolation)
   */
  async updatePage(
    partnerId: number,
    pageId: number,
    dto: UpdateLandingPageDto,
    tier?: string,
  ): Promise<PartnerLandingPage> {
    const page = await this.getPage(partnerId, pageId);

    // Enforce SEO restrictions by tier
    if (tier) {
      const tierConfig = PARTNER_TIERS[tier as keyof typeof PARTNER_TIERS];
      if (
        tierConfig &&
        !tierConfig.seo &&
        (dto.seoTitle || dto.seoDescription || dto.ogImage)
      ) {
        throw new ForbiddenException('SEO settings yêu cầu gói Pro trở lên');
      }
    }

    // Check slug uniqueness globally if slug is being changed
    if (dto.slug && dto.slug !== page.slug) {
      const existingSlug = await this.landingPageRepository.findOne({
        where: { slug: dto.slug },
      });
      if (existingSlug) {
        throw new BadRequestException(
          'Slug đã được sử dụng. Vui lòng chọn slug khác.',
        );
      }
    }

    Object.assign(page, dto);
    const saved = await this.landingPageRepository.save(page);

    this.logger.log(
      `Landing page updated: partnerId=${partnerId}, pageId=${pageId}`,
    );
    return saved;
  }

  /**
   * Delete a landing page (with partner data isolation)
   */
  async deletePage(partnerId: number, pageId: number): Promise<void> {
    const page = await this.getPage(partnerId, pageId);

    await this.landingPageRepository.remove(page);
    this.logger.log(
      `Landing page deleted: partnerId=${partnerId}, pageId=${pageId}`,
    );
  }

  /**
   * Get a public-facing landing page by globally unique slug
   * Increments view count atomically
   */
  async getPublicPageBySlug(
    slug: string,
    clientIp?: string,
  ): Promise<{ partner: PartnerProfile; page: PartnerLandingPage }> {
    // Find published page by globally unique slug, join with partner
    const page = await this.landingPageRepository.findOne({
      where: { slug, isPublished: true },
    });
    if (!page) {
      throw new NotFoundException('Trang không tồn tại hoặc chưa xuất bản');
    }

    // Find the partner who owns this page
    const partner = await this.partnerProfileRepository.findOne({
      where: { partnerId: page.partnerId, status: 'active' },
    });
    if (!partner) {
      throw new NotFoundException('Đối tác không tồn tại hoặc đã bị vô hiệu');
    }

    // Rate-limit view count: 1 view per IP per 5 minutes
    let shouldCount = true;
    if (clientIp) {
      const cacheKey = `page_view:${page.pageId}:${clientIp}`;
      const existing = await this.cacheService.get<string>(cacheKey);
      if (existing) {
        shouldCount = false;
      } else {
        await this.cacheService.set(cacheKey, '1', 300); // 5 minutes
      }
    }

    if (shouldCount) {
      await this.landingPageRepository.increment(
        { pageId: page.pageId },
        'viewCount',
        1,
      );
      page.viewCount += 1;
    }

    return { partner, page };
  }

  /**
   * @deprecated Use getPublicPageBySlug instead. Kept for backward compatibility.
   */
  async getPublicPage(
    nickname: string,
    slug?: string,
  ): Promise<{ partner: PartnerProfile; page: PartnerLandingPage }> {
    const partner = await this.partnerProfileRepository.findOne({
      where: { nickname, status: 'active' },
    });
    if (!partner) {
      throw new NotFoundException('Đối tác không tồn tại hoặc chưa kích hoạt');
    }

    const pageSlug = slug || 'home';
    const page = await this.landingPageRepository.findOne({
      where: {
        partnerId: partner.partnerId,
        slug: pageSlug,
        isPublished: true,
      },
    });
    if (!page) {
      throw new NotFoundException('Trang không tồn tại hoặc chưa xuất bản');
    }

    await this.landingPageRepository.increment(
      { pageId: page.pageId },
      'viewCount',
      1,
    );
    page.viewCount += 1;

    return { partner, page };
  }

  /**
   * Track a click on a landing page
   */
  async trackClick(pageId: number): Promise<void> {
    await this.landingPageRepository.increment({ pageId }, 'clickCount', 1);
  }

  /**
   * Track click and return page with partner info (for redirect)
   */
  async trackClickAndGetPage(
    pageId: number,
  ): Promise<PartnerLandingPage & { partner?: PartnerProfile }> {
    const page = await this.landingPageRepository.findOne({
      where: { pageId },
    });
    if (!page) {
      throw new NotFoundException('Trang không tồn tại');
    }

    await this.landingPageRepository.increment({ pageId }, 'clickCount', 1);

    const partner = await this.partnerProfileRepository.findOne({
      where: { partnerId: page.partnerId },
    });

    return Object.assign(page, { partner: partner || undefined });
  }

  /**
   * Create a creative asset
   */
  async createCreative(
    partnerId: number,
    dto: Partial<PartnerCreative>,
  ): Promise<PartnerCreative> {
    const creative = this.creativeRepository.create({
      partnerId,
      ...dto,
    });

    const saved = await this.creativeRepository.save(creative);
    this.logger.log(
      `Creative created: partnerId=${partnerId}, creativeId=${saved.creativeId}`,
    );
    return saved;
  }

  /**
   * List all creatives for a partner
   */
  async getCreatives(partnerId: number): Promise<PartnerCreative[]> {
    return this.creativeRepository.find({
      where: { partnerId },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Delete a creative (with partner data isolation)
   */
  async deleteCreative(partnerId: number, creativeId: number): Promise<void> {
    const creative = await this.creativeRepository.findOne({
      where: { partnerId, creativeId },
    });
    if (!creative) {
      throw new NotFoundException('Creative không tồn tại');
    }

    await this.creativeRepository.remove(creative);
    this.logger.log(
      `Creative deleted: partnerId=${partnerId}, creativeId=${creativeId}`,
    );
  }
}
