import {
  ConflictException,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MobileExtension } from './entities/mobile-extension.entity';
import {
  CreateMobileExtensionDto,
  GenerateFacebookOfferLinkDto,
  QueryMobileExtensionsDto,
  UpdateMobileExtensionDto,
} from './dto/mobile-extension.dto';
import { ShopeeService } from '@modules/shopee/shopee.service';
import { UrlShortenerService } from '@modules/url-shortener/url-shortener.service';
import { ConfigService } from '@nestjs/config';

type MobileExtensionListItem = {
  id: number;
  moduleKey: string;
  displayName: string;
  placement: string;
  renderType: string;
  icon: string | null;
  title: string | null;
  subtitle: string | null;
  actionType: string;
  actionValue: string | null;
  sortOrder: number;
  supportedPlatforms: string[];
  config: Record<string, unknown>;
};

@Injectable()
export class MobileExtensionsService {
  private readonly shortUrlBase: string;
  private readonly defaultFacebookPostUrl =
    'https://www.facebook.com/share/p/187cEUCxJL/';

  constructor(
    @InjectRepository(MobileExtension)
    private readonly repo: Repository<MobileExtension>,
    private readonly shopeeService: ShopeeService,
    private readonly urlShortenerService: UrlShortenerService,
    private readonly configService: ConfigService,
  ) {
    this.shortUrlBase = this.configService.get<string>(
      'SHORT_URL_BASE',
      'https://vunven.vn/s',
    );
  }

  async findAll(): Promise<MobileExtension[]> {
    return this.repo.find({
      order: { sortOrder: 'ASC', createdAt: 'ASC' },
    });
  }

  async findOne(id: number): Promise<MobileExtension> {
    const item = await this.repo.findOne({ where: { id } });
    if (!item) {
      throw new NotFoundException('Mobile extension not found');
    }
    return item;
  }

  async create(dto: CreateMobileExtensionDto): Promise<MobileExtension> {
    const existing = await this.repo.findOne({
      where: { moduleKey: dto.moduleKey },
    });
    if (existing) {
      throw new ConflictException(
        `Mobile extension ${dto.moduleKey} already exists`,
      );
    }

    const entity = this.repo.create({
      ...dto,
      supportedPlatforms: dto.supportedPlatforms?.length
        ? dto.supportedPlatforms
        : ['ios'],
      configJson: dto.configJson || {},
      startAt: dto.startAt ? new Date(dto.startAt) : null,
      endAt: dto.endAt ? new Date(dto.endAt) : null,
    });

    return this.repo.save(entity);
  }

  async update(
    id: number,
    dto: UpdateMobileExtensionDto,
  ): Promise<MobileExtension> {
    const item = await this.findOne(id);
    Object.assign(item, {
      ...dto,
      supportedPlatforms:
        dto.supportedPlatforms && dto.supportedPlatforms.length > 0
          ? dto.supportedPlatforms
          : item.supportedPlatforms,
      configJson: dto.configJson ?? item.configJson,
      startAt:
        dto.startAt === undefined
          ? item.startAt
          : dto.startAt
            ? new Date(dto.startAt)
            : null,
      endAt:
        dto.endAt === undefined ? item.endAt : dto.endAt ? new Date(dto.endAt) : null,
    });
    return this.repo.save(item);
  }

  async remove(id: number): Promise<void> {
    const item = await this.findOne(id);
    await this.repo.remove(item);
  }

  async findActiveForMobile(
    query: QueryMobileExtensionsDto,
  ): Promise<MobileExtensionListItem[]> {
    const platform = (query.platform || 'ios').toLowerCase();
    const now = new Date();
    const items = await this.repo.find({
      where: { isActive: true },
      order: { sortOrder: 'ASC', createdAt: 'ASC' },
    });

    return items
      .filter((item) => {
        if (query.placement && item.placement !== query.placement) {
          return false;
        }
        if (item.startAt && item.startAt > now) {
          return false;
        }
        if (item.endAt && item.endAt < now) {
          return false;
        }

        const platforms = Array.isArray(item.supportedPlatforms)
          ? item.supportedPlatforms.map((value) => value.toLowerCase())
          : [];

        return (
          platforms.length === 0 ||
          platforms.includes('all') ||
          platforms.includes(platform)
        );
      })
      .map((item) => this.toMobileListItem(item));
  }

  async getFacebookOfferContent(platform = 'ios') {
    const extension = await this.repo.findOne({
      where: { moduleKey: 'facebook_offer' },
    });

    const config = (extension?.configJson || {}) as Record<string, unknown>;
    const generator = (config.generator || {}) as Record<string, unknown>;
    const trackingSource =
      this.readString(config.trackingSource) || 'VunVenFacebook';

    return {
      moduleKey: 'facebook_offer',
      isEnabled: extension?.isActive ?? true,
      placement: extension?.placement || 'home.shortcuts',
      actionType: extension?.actionType || 'native_module',
      actionValue: extension?.actionValue || 'facebook_offer',
      supportedPlatforms: extension?.supportedPlatforms || ['ios'],
      platform,
      title:
        extension?.title || this.readString(generator.title) || 'Tạo Link Shopee cho Facebook',
      subtitle:
        extension?.subtitle ||
        this.readString(generator.subtitle) ||
        'Tạo link nhận hạt gạo và dán vào bài viết Facebook mẫu',
      icon: extension?.icon || 'facebook_offer',
      facebookPostUrl:
        this.readString(config.facebookPostUrl) || this.defaultFacebookPostUrl,
      inputLabel:
        this.readString(generator.inputLabel) || 'Link Shopee gốc',
      inputPlaceholder:
        this.readString(generator.inputPlaceholder) ||
        'https://shopee.vn/product/...',
      submitLabel:
        this.readString(generator.submitLabel) || 'Tạo Link',
      loadingLabel:
        this.readString(generator.loadingLabel) || 'Đang tạo...',
      supportText:
        this.readString(config.supportText) ||
        'Hỗ trợ link sản phẩm, shop, deal, voucher từ Shopee',
      successTitle:
        this.readString(generator.successTitle) || 'Link đã tạo thành công',
      copyLabel: this.readString(generator.copyLabel) || 'Copy',
      copiedLabel: this.readString(generator.copiedLabel) || 'Đã copy!',
      openFacebookCtaTitle:
        this.readString(generator.openFacebookCtaTitle) ||
        'Đăng lên Facebook ngay',
      openFacebookCtaSubtitle:
        this.readString(generator.openFacebookCtaSubtitle) ||
        'Mở bài viết mẫu để comment link',
      articleCtaTitle:
        this.readString(generator.articleCtaTitle) ||
        'Bấm vào đây để mở bài viết',
      articleCtaSubtitle:
        this.readString(generator.articleCtaSubtitle) ||
        'Dán link ngay dưới bài viết này để nhận voucher MXH',
      trackingNote:
        this.readString(config.trackingNote) ||
        'Link chỉ tracking nguồn VunVenFacebook, không tracking user cụ thể.',
      trackingSource,
      steps: this.readSteps(config.steps),
    };
  }

  async generateFacebookOfferLink(dto: GenerateFacebookOfferLinkDto) {
    const content = await this.getFacebookOfferContent('ios');
    const config = await this.repo.findOne({
      where: { moduleKey: 'facebook_offer' },
    });

    if (config && !config.isActive) {
      throw new ForbiddenException('Facebook offer is currently disabled');
    }

    const trackingSource =
      dto.subId1?.trim() ||
      this.readString(config?.configJson?.trackingSource) ||
      'VunVenFacebook';
    const region = dto.region || 'vn';

    const result = await this.shopeeService.generateAffiliateLinkForFacebook(
      region,
      dto.originalLink,
      trackingSource,
    );

    if (!result.success || !result.shortLink) {
      return {
        success: false,
        error: result.message,
      };
    }

    const shortened = await this.urlShortenerService.create(1, {
      originalUrl: result.shortLink,
      title: 'Facebook Shopee Link',
    });

    return {
      success: true,
      data: {
        originalLink: dto.originalLink,
        shortLink: `${this.shortUrlBase}/${shortened.shortCode}`,
        affiliateLink: result.shortLink,
        facebookPostUrl: content.facebookPostUrl,
        trackingSource,
      },
    };
  }

  private toMobileListItem(item: MobileExtension): MobileExtensionListItem {
    return {
      id: item.id,
      moduleKey: item.moduleKey,
      displayName: item.displayName,
      placement: item.placement,
      renderType: item.renderType,
      icon: item.icon,
      title: item.title,
      subtitle: item.subtitle,
      actionType: item.actionType,
      actionValue: item.actionValue,
      sortOrder: item.sortOrder,
      supportedPlatforms: item.supportedPlatforms || [],
      config: item.configJson || {},
    };
  }

  private readString(value: unknown): string | null {
    return typeof value === 'string' && value.trim().length > 0
      ? value.trim()
      : null;
  }

  private readSteps(value: unknown) {
    if (!Array.isArray(value)) {
      return [
        'Dán link Shopee vào ô nhập',
        'Nhấn Tạo Link để lấy link nhận hạt gạo',
        'Mở bài viết Facebook mẫu và dán link vừa tạo',
      ];
    }

    return value
      .map((item) =>
        typeof item === 'string'
          ? item
          : typeof item === 'object' && item && 'text' in item
            ? this.readString((item as Record<string, unknown>).text)
            : null,
      )
      .filter((item): item is string => Boolean(item));
  }
}
