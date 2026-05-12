import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Repository,
  Between,
  In,
  Not,
  IsNull,
  FindOptionsWhere,
} from 'typeorm';
import { createHmac } from 'crypto';
import { AccessTradeConfig } from './entities/accesstrade-config.entity';
import { AccessTradeConversion } from './entities/accesstrade-conversion.entity';
import { AccessTradeCampaignLink } from './entities/accesstrade-campaign-link.entity';
import { AccessTradeOrderProduct } from './entities/accesstrade-order-product.entity';
import {
  AccessTradeConfigPlatform,
  AccessTradePlatformCode,
} from './entities/accesstrade-config-platform.entity';
import { User } from '../users/entities/user.entity';
import { CashbackTransaction } from '../cashback/entities/cashback-transaction.entity';
import { TransactionStatus } from '@common/interfaces';
import { CreateAccessTradeConfigDto } from './dto/create-accesstrade-config.dto';
import { UpdateAccessTradeConfigDto } from './dto/update-accesstrade-config.dto';
import { CreateAccessTradeCampaignLinkDto } from './dto/create-accesstrade-campaign-link.dto';
import { UpdateAccessTradeCampaignLinkDto } from './dto/update-accesstrade-campaign-link.dto';
import { RankConfigService } from '../platform-config/rank-config.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CoinsService } from '../coins/coins.service';

// Merchant ID mapping for AccessTrade merchants
const AT_MERCHANT_MAP: Record<string, number> = {
  // TikTok Shop
  tiktok: 21,
  'tiktok shop': 21,
  tiktokshop: 21,
  tiktok_cps: 21,
  // Highlands Coffee
  highlands: 22,
  'highlands coffee': 22,
  highlandscoffee: 22,
  highlands_cpv: 22,
  highlands_cps: 22,
  highland_antsomi_zalo: 22,
  // The Coffee House
  thecoffeehouse: 23,
  'the coffee house': 23,
  thecoffeehouse_cpv: 23,
  thecoffeehouse_cps: 23,
  coffeehouse: 23,
};
const DEFAULT_AT_MERCHANT_ID = 21; // TikTok Shop fallback

// Friendly name mapping for AT merchant codes
const AT_MERCHANT_DISPLAY: Record<string, string> = {
  tiktok_cps: 'TikTok Shop',
  tiktok: 'TikTok Shop',
  tiktokshop: 'TikTok Shop',
  'tiktok shop': 'TikTok Shop',
  highlands: 'Highlands Coffee',
  'highlands coffee': 'Highlands Coffee',
  highlandscoffee: 'Highlands Coffee',
  highlands_cpv: 'Highlands Coffee',
  highlands_cps: 'Highlands Coffee',
  highland_antsomi_zalo: 'Highlands Coffee',
  thecoffeehouse: 'The Coffee House',
  'the coffee house': 'The Coffee House',
  thecoffeehouse_cpv: 'The Coffee House',
  thecoffeehouse_cps: 'The Coffee House',
  coffeehouse: 'The Coffee House',
};

export type AccessTradeCampaignSurface =
  | 'web_homepage'
  | 'ios_dashboard'
  | 'ios_page';
export type AccessTradePlatform = 'tiktokshop' | 'lazada' | 'tiki';
const ACCESS_TRADE_CAMPAIGN_SURFACES: AccessTradeCampaignSurface[] = [
  'web_homepage',
  'ios_dashboard',
  'ios_page',
];

@Injectable()
export class AccessTradeService {
  private readonly logger = new Logger(AccessTradeService.name);

  constructor(
    @InjectRepository(AccessTradeConfig)
    private configRepo: Repository<AccessTradeConfig>,
    @InjectRepository(AccessTradeConversion)
    private conversionRepo: Repository<AccessTradeConversion>,
    @InjectRepository(AccessTradeCampaignLink)
    private campaignLinkRepo: Repository<AccessTradeCampaignLink>,
    @InjectRepository(AccessTradeConfigPlatform)
    private configPlatformRepo: Repository<AccessTradeConfigPlatform>,
    @InjectRepository(AccessTradeOrderProduct)
    private orderProductRepo: Repository<AccessTradeOrderProduct>,
    @InjectRepository(User)
    private userRepo: Repository<User>,
    @InjectRepository(CashbackTransaction)
    private cashbackTransactionRepo: Repository<CashbackTransaction>,
    @Inject(forwardRef(() => RankConfigService))
    private rankConfigService: RankConfigService,
    private notificationsService: NotificationsService,
    private coinsService: CoinsService,
  ) {}

  // ===== Encoding (simple base64) =====
  private encode(text: string): string {
    if (!text) return text;
    return Buffer.from(text).toString('base64');
  }

  private decode(encoded: string): string {
    if (!encoded) return encoded;
    try {
      return Buffer.from(encoded, 'base64').toString('utf-8');
    } catch {
      return encoded;
    }
  }

  private getAuthHeaders(accessKey: string): Record<string, string> {
    return {
      Authorization: `token ${accessKey}`,
      'Content-Type': 'application/json',
    };
  }

  private getTikTokAuthHeaders(accessKey: string): Record<string, string> {
    return {
      authorization: `Token ${accessKey}`,
      'content-type': 'application/json',
      accept: 'application/json',
    };
  }

  // ===== AccessTrade API Signature =====
  generateSignature(
    secretKey: string,
    timestamp: string,
    method: string,
    path: string,
    body: string = '',
  ): string {
    const baseString = `${timestamp}${method}${path}${body}`;
    return createHmac('sha256', secretKey).update(baseString).digest('hex');
  }

  // ===== Safe Response (không expose sensitive data) =====
  toSafeResponse(config: AccessTradeConfig) {
    return {
      id: config.id,
      region: config.region,
      displayName: config.displayName,
      isActive: config.isActive,
      verificationStatus: config.verificationStatus,
      verifiedAt: config.verifiedAt,
      platformMappings: (config.platformMappings || []).map((platform) => ({
        id: platform.id,
        configId: platform.configId,
        platformCode: platform.platformCode,
        displayName: platform.displayName,
        isActive: platform.isActive,
        defaultCampaignId: platform.defaultCampaignId,
        defaultRegionCode: platform.defaultRegionCode,
        createdAt: platform.createdAt,
        updatedAt: platform.updatedAt,
      })),

      // Boolean flags only
      hasAccessKey: !!config.accessKey,
      hasSecretKey: !!config.secretKey,
      hasPublisherId: !!config.publisherId,
      hasWebsiteId: !!config.websiteId,

      // Labels
      subId1Label: config.subId1Label,
      subId2Label: config.subId2Label,
      subId3Label: config.subId3Label,

      // Weighted random cashback rates
      defaultCommissionRate: config.defaultCommissionRate,
      cashbackMinPercentage: config.cashbackMinPercentage,
      cashbackMaxPercentage: config.cashbackMaxPercentage,
      cashbackWeightFactor: config.cashbackWeightFactor,
      merchantRates: config.merchantRates,

      // API URLs
      apiBaseUrl: config.apiBaseUrl,
      dashboardUrl: config.dashboardUrl,

      // Sync info
      autoSyncEnabled: config.autoSyncEnabled,
      syncIntervalMinutes: config.syncIntervalMinutes,
      lastSyncAt: config.lastSyncAt,
      lastSyncStatus: config.lastSyncStatus,
      lastSyncError: config.lastSyncError,
      lastSyncCount: config.lastSyncCount,

      createdAt: config.createdAt,
      updatedAt: config.updatedAt,
    };
  }

  private async syncPlatformMappings(
    configId: number,
    mappings: CreateAccessTradeConfigDto['platformMappings'],
  ): Promise<void> {
    if (!mappings) return;

    await this.configPlatformRepo.delete({ configId });

    if (mappings.length === 0) return;

    const entities = mappings.map((mapping) =>
      this.configPlatformRepo.create({
        configId,
        platformCode: mapping.platformCode,
        displayName: mapping.displayName,
        isActive: mapping.isActive ?? true,
        defaultCampaignId: mapping.defaultCampaignId || null,
        defaultRegionCode: mapping.defaultRegionCode || null,
      }),
    );

    await this.configPlatformRepo.save(entities);
  }

  // ===== CRUD Operations =====
  async create(dto: CreateAccessTradeConfigDto): Promise<any> {
    const { platformMappings, ...configDto } = dto;
    const config = this.configRepo.create({
      ...configDto,
      accessKey: dto.accessKey ? this.encode(dto.accessKey) : null,
      secretKey: dto.secretKey ? this.encode(dto.secretKey) : null,
    });

    const saved = await this.configRepo.save(config);
    await this.syncPlatformMappings(saved.id, platformMappings);
    const withMappings = await this.configRepo.findOne({
      where: { id: saved.id },
      relations: ['platformMappings'],
    });
    return this.toSafeResponse(withMappings || saved);
  }

  async findAll(): Promise<any[]> {
    const configs = await this.configRepo.find({
      relations: ['platformMappings'],
      order: { region: 'ASC' },
    });
    return configs.map((c) => this.toSafeResponse(c));
  }

  async findOne(id: number): Promise<any> {
    const config = await this.configRepo.findOne({
      where: { id },
      relations: ['platformMappings'],
    });
    if (!config)
      throw new NotFoundException(`AccessTrade config #${id} not found`);
    return this.toSafeResponse(config);
  }

  async findByRegion(region: string): Promise<any> {
    const config = await this.configRepo.findOne({
      where: { region },
      relations: ['platformMappings'],
    });
    if (!config)
      throw new NotFoundException(`AccessTrade config for ${region} not found`);
    return this.toSafeResponse(config);
  }

  // Internal method - trả về credentials thật cho backend services
  async findByRegionInternal(
    region: string,
  ): Promise<AccessTradeConfig | null> {
    const config = await this.configRepo.findOne({ where: { region } });
    if (!config) return null;

    return this.decodeConfig(config);
  }

  private decodeConfig(config: AccessTradeConfig): AccessTradeConfig {
    return {
      ...config,
      accessKey: this.decode(config.accessKey),
      secretKey: this.decode(config.secretKey),
    };
  }

  async findConfigByIdInternal(id: number): Promise<AccessTradeConfig | null> {
    const config = await this.configRepo.findOne({ where: { id, isActive: true } });
    return config ? this.decodeConfig(config) : null;
  }

  async findActiveConfigForPlatform(
    platform: AccessTradePlatformCode,
  ): Promise<AccessTradeConfig | null> {
    const mapping = await this.configPlatformRepo.findOne({
      where: {
        platformCode: platform,
        isActive: true,
        config: { isActive: true },
      },
      relations: ['config'],
      order: { id: 'ASC' },
    });

    if (mapping?.config) {
      return this.decodeConfig(mapping.config);
    }

    return this.findByRegionInternal('vn');
  }

  async update(id: number, dto: UpdateAccessTradeConfigDto): Promise<any> {
    const config = await this.configRepo.findOne({ where: { id } });
    if (!config)
      throw new NotFoundException(`AccessTrade config #${id} not found`);

    const { platformMappings, ...configDto } = dto;
    const updateData: Partial<AccessTradeConfig> = { ...configDto };
    if (dto.accessKey) updateData.accessKey = this.encode(dto.accessKey);
    if (dto.secretKey) updateData.secretKey = this.encode(dto.secretKey);

    await this.configRepo.update(id, updateData);
    await this.syncPlatformMappings(id, platformMappings);
    const updated = await this.configRepo.findOne({
      where: { id },
      relations: ['platformMappings'],
    });
    return this.toSafeResponse(updated || config);
  }

  async remove(id: number): Promise<void> {
    const config = await this.configRepo.findOne({ where: { id } });
    if (!config)
      throw new NotFoundException(`AccessTrade config #${id} not found`);
    await this.configRepo.delete(id);
  }

  private toAdminCampaignLinkResponse(campaign: AccessTradeCampaignLink) {
    return {
      id: campaign.id,
      slug: campaign.slug,
      name: campaign.name,
      campaignId: campaign.campaignId,
      configId: campaign.configId,
      platformCode: campaign.platformCode,
      targetUrl: campaign.targetUrl,
      fallbackUrl: campaign.fallbackUrl,
      coverImageUrl: campaign.coverImageUrl,
      categorySlug: campaign.categorySlug,
      categoryName: campaign.categoryName,
      categoryEmoji: campaign.categoryEmoji,
      categorySortOrder: campaign.categorySortOrder,
      cashbackLabel: campaign.cashbackLabel,
      utmCampaign: campaign.utmCampaign,
      utmContent: campaign.utmContent,
      sortOrder: campaign.sortOrder,
      isActive: campaign.isActive,
      showOnWebHomepage: campaign.showOnWebHomepage,
      showOnIosDashboard: campaign.showOnIosDashboard,
      showOnIosPage: campaign.showOnIosPage,
      createdAt: campaign.createdAt,
      updatedAt: campaign.updatedAt,
    };
  }

  private toPublicCampaignLinkResponse(campaign: AccessTradeCampaignLink) {
    return {
      slug: campaign.slug,
      name: campaign.name,
      fallbackUrl: campaign.fallbackUrl,
      coverImageUrl: campaign.coverImageUrl,
      categorySlug: campaign.categorySlug,
      categoryName: campaign.categoryName,
      categoryEmoji: campaign.categoryEmoji,
      categorySortOrder: campaign.categorySortOrder,
      cashbackLabel: campaign.cashbackLabel,
      sortOrder: campaign.sortOrder,
    };
  }

  private buildCampaignSurfaceWhere(
    surface?: AccessTradeCampaignSurface,
  ): FindOptionsWhere<AccessTradeCampaignLink> {
    const where: FindOptionsWhere<AccessTradeCampaignLink> = {
      isActive: true,
    };

    switch (surface) {
      case 'web_homepage':
        where.showOnWebHomepage = true;
        break;
      case 'ios_dashboard':
        where.showOnIosDashboard = true;
        break;
      case 'ios_page':
        where.showOnIosPage = true;
        break;
    }

    return where;
  }

  async listCampaignLinks(surface?: AccessTradeCampaignSurface) {
    if (surface && !ACCESS_TRADE_CAMPAIGN_SURFACES.includes(surface)) {
      throw new BadRequestException(`Invalid surface: ${surface}`);
    }

    const campaigns = await this.campaignLinkRepo.find({
      where: this.buildCampaignSurfaceWhere(surface),
      order: { categorySortOrder: 'ASC', sortOrder: 'ASC', id: 'ASC' },
    });

    return campaigns.map((campaign) =>
      this.toPublicCampaignLinkResponse(campaign),
    );
  }

  async getCampaignLinksAdmin() {
    const campaigns = await this.campaignLinkRepo.find({
      order: { categorySortOrder: 'ASC', sortOrder: 'ASC', id: 'ASC' },
    });
    return campaigns.map((campaign) =>
      this.toAdminCampaignLinkResponse(campaign),
    );
  }

  async findCampaignLinkBySlug(slug: string) {
    return this.campaignLinkRepo.findOne({ where: { slug } });
  }

  async createCampaignLink(dto: CreateAccessTradeCampaignLinkDto) {
    const entity = this.campaignLinkRepo.create({
      ...dto,
      configId: dto.configId || null,
      platformCode: dto.platformCode || 'lazada',
      fallbackUrl: dto.fallbackUrl || null,
      categorySlug: dto.categorySlug || 'uncategorized',
      categoryName: dto.categoryName || 'Khac',
      categoryEmoji: dto.categoryEmoji || null,
      categorySortOrder: dto.categorySortOrder ?? 999,
      utmCampaign: dto.utmCampaign || null,
      utmContent: dto.utmContent || null,
      sortOrder: dto.sortOrder ?? 0,
      isActive: dto.isActive ?? true,
      showOnWebHomepage: dto.showOnWebHomepage ?? false,
      showOnIosDashboard: dto.showOnIosDashboard ?? false,
      showOnIosPage: dto.showOnIosPage ?? false,
    });

    const saved = await this.campaignLinkRepo.save(entity);
    return this.toAdminCampaignLinkResponse(saved);
  }

  async updateCampaignLink(id: number, dto: UpdateAccessTradeCampaignLinkDto) {
    const campaign = await this.campaignLinkRepo.findOne({ where: { id } });
    if (!campaign) {
      throw new NotFoundException(`AccessTrade campaign link #${id} not found`);
    }

    Object.assign(campaign, {
      ...dto,
      configId: dto.configId === undefined ? campaign.configId : dto.configId || null,
      platformCode: dto.platformCode || campaign.platformCode,
      fallbackUrl:
        dto.fallbackUrl === undefined
          ? campaign.fallbackUrl
          : dto.fallbackUrl || null,
      categorySlug:
        dto.categorySlug === undefined
          ? campaign.categorySlug
          : dto.categorySlug || 'uncategorized',
      categoryName:
        dto.categoryName === undefined
          ? campaign.categoryName
          : dto.categoryName || 'Khac',
      categoryEmoji:
        dto.categoryEmoji === undefined
          ? campaign.categoryEmoji
          : dto.categoryEmoji || null,
      categorySortOrder:
        dto.categorySortOrder === undefined
          ? campaign.categorySortOrder
          : dto.categorySortOrder,
      utmCampaign:
        dto.utmCampaign === undefined
          ? campaign.utmCampaign
          : dto.utmCampaign || null,
      utmContent:
        dto.utmContent === undefined
          ? campaign.utmContent
          : dto.utmContent || null,
    });

    const saved = await this.campaignLinkRepo.save(campaign);
    return this.toAdminCampaignLinkResponse(saved);
  }

  async removeCampaignLink(id: number): Promise<void> {
    const campaign = await this.campaignLinkRepo.findOne({ where: { id } });
    if (!campaign) {
      throw new NotFoundException(`AccessTrade campaign link #${id} not found`);
    }
    await this.campaignLinkRepo.delete(id);
  }

  async generateCampaignLink(
    slug: string,
    userRefCode: string | null | undefined,
  ): Promise<{
    success: boolean;
    shortLink?: string;
    slug: string;
    userRefCode?: string;
    message?: string;
  }> {
    const campaign = await this.campaignLinkRepo.findOne({ where: { slug } });
    if (!campaign || !campaign.isActive) {
      return {
        success: false,
        slug,
        message: 'Campaign không tồn tại hoặc đã ngừng hoạt động',
      };
    }

    const normalizedUserRefCode = userRefCode?.trim();
    if (!normalizedUserRefCode) {
      return {
        success: false,
        slug,
        message: 'Tài khoản của bạn chưa có mã giới thiệu để tracking cashback',
      };
    }

    const config = campaign.configId
      ? await this.findConfigByIdInternal(campaign.configId)
      : await this.findActiveConfigForPlatform(campaign.platformCode || 'lazada');
    if (!config || !config.accessKey) {
      return {
        success: false,
        slug,
        userRefCode: normalizedUserRefCode,
        message: 'AccessTrade chưa được cấu hình cho campaign links',
      };
    }

    try {
      const response = await this.fetchWithRetry(
        `${config.apiBaseUrl}/v1/product_link/create`,
        {
          method: 'POST',
          headers: this.getAuthHeaders(config.accessKey),
          body: JSON.stringify({
            campaign_id: campaign.campaignId,
            urls: [campaign.targetUrl],
            url_enc: true,
            utm_source: 'vunven',
            utm_medium: normalizedUserRefCode,
            utm_campaign: campaign.utmCampaign || campaign.slug,
            utm_content: campaign.utmContent || 'campaign_link',
            sub1: 'vunven',
            sub2: normalizedUserRefCode,
            sub3: campaign.slug,
            sub4: campaign.platformCode || 'lazada',
          }),
        },
      );

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        const text = await response.text();
        this.logger.warn(
          `Campaign link API returned non-JSON (${response.status}): ${text.substring(0, 200)}`,
        );
        return {
          success: false,
          slug,
          userRefCode: normalizedUserRefCode,
          message: `AT campaign API trả về lỗi (HTTP ${response.status})`,
        };
      }

      const responseData = await response.json();
      const shortLink = responseData?.data?.success_link?.[0]?.short_link;
      if (responseData?.success && shortLink) {
        return {
          success: true,
          shortLink,
          slug,
          userRefCode: normalizedUserRefCode,
        };
      }

      return {
        success: false,
        slug,
        userRefCode: normalizedUserRefCode,
        message:
          responseData?.message ||
          (responseData?.data?.error_link?.length
            ? `Lỗi: ${JSON.stringify(responseData.data.error_link)}`
            : 'Không thể tạo link affiliate cho campaign này'),
      };
    } catch (error) {
      const isTimeout = error.name === 'AbortError';
      this.logger.error(
        `Campaign link API ${isTimeout ? 'timeout' : 'error'}: ${error.message}`,
      );
      return {
        success: false,
        slug,
        userRefCode: normalizedUserRefCode,
        message: isTimeout
          ? 'AT campaign API timeout sau 3 lần thử'
          : error.message || 'Lỗi kết nối AccessTrade API',
      };
    }
  }

  // ===== API Integration =====
  async verifyCredentials(id: number): Promise<any> {
    const config = await this.configRepo.findOne({ where: { id } });
    if (!config) throw new NotFoundException(`Config #${id} not found`);

    const accessKey = this.decode(config.accessKey);
    if (!accessKey) {
      await this.configRepo.update(id, {
        verificationStatus: 'failed',
      });
      return { success: false, message: 'Access Key chưa được cấu hình' };
    }

    try {
      const response = await fetch(
        `${config.apiBaseUrl}/v2/tiktokshop_product_feeds?sort_field=RECOMMENDED&limit=1`,
        {
          method: 'GET',
          headers: this.getTikTokAuthHeaders(accessKey),
        },
      );

      if (response.ok) {
        const data = await response.json().catch(() => ({}));
        await this.configRepo.update(id, {
          verificationStatus: 'verified',
          verifiedAt: new Date(),
        });
        return {
          success: true,
          message: 'Xác thực thành công',
          data,
        };
      }

      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `HTTP ${response.status}`);
    } catch (error) {
      this.logger.error(`Verify failed for config #${id}:`, error.message);
      await this.configRepo.update(id, {
        verificationStatus: 'failed',
      });
      return {
        success: false,
        message: error.message || 'Không thể kết nối AccessTrade API',
      };
    }
  }

  async syncConversions(
    region: string,
    startDate: Date,
    endDate: Date,
  ): Promise<any> {
    const config = await this.findByRegionInternal(region);
    if (!config) throw new NotFoundException(`Config for ${region} not found`);

    if (!config.accessKey) {
      return { success: false, message: 'Access Key chưa được cấu hình' };
    }

    // Docs: https://developers.accesstrade.vn/api-publisher-vietnamese/lay-danh-sach-giao-dich
    // Strategy: 1 bulk fetch (paginated) → match utm_medium to userId in-memory
    // Thay vì loop N users × N API calls → chỉ cần vài calls pagination

    try {
      await this.configRepo.update(
        { region },
        {
          lastSyncStatus: 'syncing',
        },
      );

      // ===== BULK FETCH: Lấy tất cả transactions, paginate nếu cần =====
      // AT API cần format YYYY-MM-DD, until có thể exclusive → +1 ngày để bao gồm hôm nay
      const formatDate = (d: Date) => d.toISOString().split('T')[0];
      const since = formatDate(startDate);
      const untilDate = new Date(endDate);
      untilDate.setDate(untilDate.getDate() + 1); // +1 day to include today
      const until = formatDate(untilDate);
      const PAGE_SIZE = 500; // Max per API call
      let allTransactions: any[] = [];
      let page = 1;
      let hasMore = true;
      const MAX_PAGES = 100; // Safety limit

      while (hasMore && page <= MAX_PAGES) {
        const url = `${config.apiBaseUrl}/v1/transactions?since=${encodeURIComponent(since)}&until=${encodeURIComponent(until)}&limit=${PAGE_SIZE}&page=${page}`;

        this.logger.log(`[${region}] Fetching page ${page}: ${url}`);

        const response = await fetch(url, {
          method: 'GET',
          headers: this.getAuthHeaders(config.accessKey),
        });

        if (!response.ok) {
          if (response.status === 429) {
            // Rate limit — wait 10s and retry same page
            this.logger.warn(
              `[${region}] Rate limited on page ${page}, waiting 10s...`,
            );
            await new Promise((resolve) => setTimeout(resolve, 10000));
            continue;
          }
          throw new Error(`API error: HTTP ${response.status}`);
        }

        const responseData = await response.json();
        const pageData = responseData?.data || [];
        allTransactions = allTransactions.concat(pageData);

        this.logger.log(
          `[${region}] Page ${page}: got ${pageData.length} transactions (total so far: ${allTransactions.length})`,
        );

        // AT API thường cap ở 20 records/page bất kể limit param
        // Dừng khi: empty page hoặc ít hơn 1 record
        if (pageData.length === 0) {
          hasMore = false;
        } else {
          page++;
          // Respect rate limit: 10 req/min → wait 7s between pages
          await new Promise((resolve) => setTimeout(resolve, 7000));
        }
      }

      this.logger.log(
        `[${region}] Total fetched: ${allTransactions.length} transactions in ${page} page(s)`,
      );

      // ===== FILTER: Chỉ lấy transactions từ vunven =====
      const vunvenTransactions = allTransactions.filter(
        (tx: any) => tx.utm_source?.toLowerCase() === 'vunven',
      );
      this.logger.log(
        `[${region}] ${vunvenTransactions.length}/${allTransactions.length} from vunven`,
      );

      // ===== BUILD USER MAP: referralCode → userId (1 DB query) =====
      const usersWithRefCode = await this.userRepo.find({
        where: { referralCode: Not(IsNull()) },
        select: ['userId', 'referralCode'],
      });
      const refCodeToUser = new Map(
        usersWithRefCode
          .filter((u) => u.referralCode && u.referralCode.trim() !== '')
          .map((u) => [u.referralCode!, u.userId]),
      );

      let newCount = 0;
      let updateCount = 0;
      let unmatchedCount = 0;
      const usersWithConversionsSet = new Set<number>();

      // Track notifications và coin credits
      const newConversionsByUser = new Map<
        number,
        {
          conversionId: string;
          merchantName: string;
          cashbackAmount: number;
          status: string;
        }[]
      >();
      const approvedConversionsByUser = new Map<
        number,
        { conversionId: string; cashbackAmount: number }[]
      >();

      // ===== PROCESS: Loop transactions, match to users =====
      // Sort: non-bonus conversions first, then bonus — ensures main tx exists before merge
      const sortedTransactions = [...vunvenTransactions].sort((a, b) => {
        const aIsBonus =
          a.product_category === 'bonus' || a.product_id?.endsWith?.('_bonus')
            ? 1
            : 0;
        const bIsBonus =
          b.product_category === 'bonus' || b.product_id?.endsWith?.('_bonus')
            ? 1
            : 0;
        return aIsBonus - bIsBonus;
      });

      // Logic: utm_source=vunven là điều kiện tiên quyết (đã filter ở trên)
      //        utm_medium → refCode → userId (nếu ko match → save userId=null, ko thuộc ai)
      for (const tx of sortedTransactions) {
        const convId = (tx.conversion_id || tx.id)?.toString();
        if (!convId) continue;

        // Match utm_medium → userId (có thể null nếu ko match refCode)
        const userId = refCodeToUser.get(tx.utm_medium) || null;
        if (!userId) {
          unmatchedCount++;
          // Vẫn save vào DB nhưng userId = null (có vunven nhưng ko khớp user nào)
        }

        const existing = await this.conversionRepo.findOne({
          where: { conversionId: convId, region },
        });

        const result = await this.processConversionData(
          region,
          tx,
          existing,
          userId,
          newConversionsByUser,
          approvedConversionsByUser,
        );

        if (result === 'new') {
          newCount++;
          usersWithConversionsSet.add(userId);
        } else if (result === 'updated') {
          updateCount++;
          usersWithConversionsSet.add(userId);
        }
      }

      if (unmatchedCount > 0) {
        this.logger.warn(
          `[${region}] ${unmatchedCount} transactions had no matching user (utm_medium not found)`,
        );
      }

      // Refresh cashback amounts from DB — bonus merge may have updated main tx
      await this.refreshCashbackAmountsFromDb(
        newConversionsByUser,
        approvedConversionsByUser,
      );

      // Send notifications và process coin credits
      await this.handlePostSyncNotifications(
        newConversionsByUser,
        approvedConversionsByUser,
        region,
      );

      await this.configRepo.update(
        { region },
        {
          lastSyncAt: new Date(),
          lastSyncStatus: 'success',
          lastSyncError: null,
          lastSyncCount: newCount + updateCount,
        },
      );

      const usersWithConversions = usersWithConversionsSet.size;
      this.logger.log(
        `[${region}] Sync completed: ${usersWithConversions} users had conversions, ${newCount} new, ${updateCount} updated`,
      );

      const totalFromApi = allTransactions.length;
      const fromVunVen = vunvenTransactions.length;
      const summary = [
        `📊 Fetch ${page} page(s): ${totalFromApi} transactions, ${fromVunVen} từ vunven`,
        newCount > 0 ? `✅ Mới: ${newCount}` : null,
        updateCount > 0 ? `🔄 Cập nhật: ${updateCount}` : null,
        unmatchedCount > 0 ? `👤 Chưa khớp user: ${unmatchedCount}` : null,
        newCount === 0 && updateCount === 0 && fromVunVen === 0
          ? '📭 Không có đơn vunven nào'
          : null,
        newCount === 0 && updateCount === 0 && fromVunVen > 0
          ? '📭 Đã sync hết, không có đơn mới'
          : null,
      ]
        .filter(Boolean)
        .join('\n');

      return {
        success: true,
        message: summary,
        data: {
          new: newCount,
          updated: updateCount,
          total: totalFromApi,
          fromVunVen,
          unmatched: unmatchedCount,
          usersSynced: refCodeToUser.size,
          usersWithConversions,
        },
      };
    } catch (error) {
      this.logger.error(`Sync failed for ${region}:`, error.message);
      await this.configRepo.update(
        { region },
        {
          lastSyncStatus: 'failed',
          lastSyncError: error.message,
        },
      );
      return {
        success: false,
        message: error.message || 'Lỗi khi đồng bộ conversions',
      };
    }
  }

  /**
   * Process và save 1 conversion - dùng chung cho cả sync thường và TikTok Shop
   */
  private async processConversionData(
    region: string,
    conv: any,
    existing: AccessTradeConversion | null,
    userId: number | null,
    newConversionsByUser: Map<
      number,
      {
        conversionId: string;
        merchantName: string;
        cashbackAmount: number;
        status: string;
      }[]
    >,
    approvedConversionsByUser: Map<
      number,
      { conversionId: string; cashbackAmount: number }[]
    >,
  ): Promise<'new' | 'updated' | 'skipped'> {
    const convId = (conv.conversion_id || conv.id)?.toString();
    if (!convId) return 'skipped';

    // ===== WEIGHTED RANDOM CASHBACK THEO RANK =====
    let cashbackRatePercent: number;
    let userRankCode = 'trainee';

    if (existing && existing.cashbackRate > 0) {
      cashbackRatePercent = existing.cashbackRate;
    } else if (userId) {
      // Đếm số conversions đã hoàn thành của user này
      const userConversions = await this.conversionRepo.count({
        where: {
          userId,
          status: 'approved',
        },
      });

      const rankConfig =
        await this.rankConfigService.getRankByOrders(userConversions);
      userRankCode = rankConfig.code;
      cashbackRatePercent =
        this.rankConfigService.calculateWeightedCashback(rankConfig);
    } else {
      // No user → dùng default min cashback rate
      cashbackRatePercent = 0; // Chưa gán user, chưa tính cashback
    }

    const commission = parseFloat(conv.commission) || 0;
    const cashbackAmount = commission * (cashbackRatePercent / 100);

    const conversionData: Partial<AccessTradeConversion> = {
      region,
      conversionId: convId,
      transactionId: conv.transaction_id,
      clickId: conv.click_id || conv.at_unique_id,
      subId1: conv.utm_source,
      subId2: conv.utm_medium,
      subId3: conv.utm_campaign,
      merchantId: conv.merchant_id?.toString() || conv.merchant,
      merchantName: conv.merchant_name || conv.merchant,
      campaignId: conv.campaign_id?.toString(),
      campaignName: conv.campaign_name,
      productName: conv.product_name,
      productCategory: conv.product_category,
      quantity: conv.product_quantity || conv.quantity || 1,
      saleAmount: parseFloat(conv.transaction_value || conv.sale_amount) || 0,
      currency: 'VND',
      commissionRate: parseFloat(conv.commission_rate) || 0,
      commission: commission,
      cashbackRate: cashbackRatePercent,
      cashbackAmount: cashbackAmount,
      accessTradeStatus: conv.status?.toString(),
      status: this.mapStatus(conv.status),
      clickTime: conv.click_time ? new Date(conv.click_time) : null,
      conversionTime: conv.transaction_time
        ? new Date(conv.transaction_time)
        : conv.conversion_time
          ? new Date(conv.conversion_time)
          : null,
      userId, // Gán userId từ loop user
    };

    // Tính ngày duyệt dự kiến: conversion_time + 22 ngày (TikTok Shop default)
    // AT API có thể trả billing_date/confirm_date, nếu có thì dùng
    const convTime = conversionData.conversionTime;
    if (convTime) {
      const billingDate =
        conv.billing_date || conv.billing || conv.confirm_date;
      if (billingDate) {
        conversionData.estimatedApproveDate = new Date(billingDate);
      } else {
        const estimated = new Date(convTime);
        estimated.setDate(estimated.getDate() + 22); // Default 22 ngày
        conversionData.estimatedApproveDate = estimated;
      }
    }

    // Detect bonus conversion (AT TikTok sends main + bonus per order)
    const isBonus =
      conv.product_category === 'bonus' ||
      conv.product_id?.endsWith?.('_bonus');

    if (existing) {
      const wasApproved = existing.status === 'approved';
      const isNowApproved = this.mapStatus(conv.status) === 'approved';

      // Skip notification for bonus — it merges into main tx, not a separate order
      if (
        userId &&
        !isBonus &&
        !wasApproved &&
        isNowApproved &&
        !existing.coinsCredited
      ) {
        if (!approvedConversionsByUser.has(userId)) {
          approvedConversionsByUser.set(userId, []);
        }
        approvedConversionsByUser.get(userId)!.push({
          conversionId: convId,
          cashbackAmount: cashbackAmount,
        });
      }

      await this.conversionRepo.update(existing.id, conversionData);

      // Update corresponding cashback_transaction if exists
      if (userId) {
        await this.syncCashbackTransaction(
          convId,
          conversionData,
          userId,
          conv.product_id,
        );
      }

      return 'updated';
    } else {
      // Skip notification for bonus conversions — they merge into main, not separate orders
      if (userId && !isBonus) {
        if (!newConversionsByUser.has(userId)) {
          newConversionsByUser.set(userId, []);
        }
        newConversionsByUser.get(userId)!.push({
          conversionId: convId,
          merchantName: conv.merchant_name || conv.merchant || region,
          cashbackAmount: cashbackAmount,
          status: this.mapStatus(conv.status),
        });
      }

      await this.conversionRepo.save(
        this.conversionRepo.create(conversionData),
      );

      // Create cashback_transaction for matched users
      if (userId) {
        await this.syncCashbackTransaction(
          convId,
          conversionData,
          userId,
          conv.product_id,
        );
      }

      return 'new';
    }
  }

  /**
   * Sync AT conversion → cashback_transactions table
   * Tạo hoặc update record trong cashback_transactions để hiển thị trên admin
   */
  private async syncCashbackTransaction(
    conversionId: string,
    conversionData: Partial<AccessTradeConversion>,
    userId: number,
    productId?: string,
  ): Promise<void> {
    try {
      const merchantId = this.resolveMerchantId(
        conversionData.merchantName || '',
      );
      const statusStr = conversionData.status || 'pending';
      const txStatus = this.mapToTransactionStatus(statusStr);
      const isBonus =
        conversionData.productCategory === 'bonus' ||
        productId?.endsWith('_bonus');

      // Resolve product name: AT API → saved_products lookup → merchant name fallback
      let itemName = conversionData.productName || '';
      if (!itemName && productId) {
        try {
          // Strip _bonus suffix for lookup (same product, bonus commission)
          const cleanProductId = productId.replace(/_bonus$/, '');
          const saved = await this.cashbackTransactionRepo.manager.query(
            `SELECT name FROM saved_products WHERE product_url LIKE $1 AND name IS NOT NULL AND name != '' AND name != 'Sản phẩm TikTok Shop' LIMIT 1`,
            [`%${cleanProductId}%`],
          );
          if (saved?.length > 0 && saved[0].name) {
            itemName = saved[0].name;
          }
        } catch (e) {
          // Ignore lookup errors
        }
      }
      if (!itemName) {
        const rawName = conversionData.merchantName || '';
        itemName =
          AT_MERCHANT_DISPLAY[rawName.toLowerCase().trim()] ||
          rawName ||
          'AccessTrade Order';
      }

      // === BONUS MERGE: bonus conversion merges into main transaction ===
      // AT TikTok: main conversion (commission=0, real orderAmount) + bonus (actual commission)
      // We merge bonus cashback into the main transaction instead of creating a separate one
      if (isBonus && conversionData.transactionId) {
        // Find the main (non-bonus) conversion for same AT transaction_id
        const mainConversion = await this.conversionRepo.findOne({
          where: {
            transactionId: conversionData.transactionId,
            userId,
            productCategory: Not('bonus'),
          },
        });

        if (mainConversion) {
          // Find the cashback_transaction linked to the main conversion
          const mainTx = await this.cashbackTransactionRepo.findOne({
            where: { orderId: mainConversion.conversionId, userId },
          });

          if (mainTx) {
            // Merge: add bonus cashback to main transaction
            const bonusCashback = conversionData.cashbackAmount || 0;
            await this.cashbackTransactionRepo.update(mainTx.transactionId, {
              cashbackAmount: bonusCashback, // Bonus IS the real cashback (main has 0)
              cashbackRate: conversionData.cashbackRate || mainTx.cashbackRate,
              status: txStatus,
              ...(itemName &&
              (!mainTx.itemName ||
                mainTx.itemName === 'tiktok_cps' ||
                mainTx.itemName === 'AccessTrade Order' ||
                mainTx.itemName === 'TikTok Shop')
                ? { itemName }
                : {}),
              ...(conversionData.estimatedApproveDate
                ? { estimatedApproveDate: conversionData.estimatedApproveDate }
                : {}),
              ...(txStatus === TransactionStatus.APPROVED &&
              !mainTx.approvedDate
                ? { approvedDate: new Date() }
                : {}),
            });
            this.logger.debug(
              `Merged bonus conversion ${conversionId} into main tx ${mainTx.transactionId}`,
            );

            // Cleanup: delete orphaned standalone bonus tx if it was created in a previous sync
            // (happens when bonus was processed before main in an earlier batch)
            try {
              await this.cashbackTransactionRepo.delete({
                orderId: conversionId,
                userId,
              });
            } catch (e) {
              // Ignore — no orphan existed
            }

            return; // Done — no separate transaction needed
          }
        }
        // If main not found yet, fall through to create standalone (will merge on next sync)
      }

      // Use conversionId as orderId to find existing
      const existingTx = await this.cashbackTransactionRepo.findOne({
        where: { orderId: conversionId, userId },
      });

      if (existingTx) {
        // Update existing transaction
        const updateData: Partial<CashbackTransaction> = {
          orderAmount: conversionData.saleAmount || 0,
          cashbackAmount: conversionData.cashbackAmount || 0,
          cashbackRate: conversionData.cashbackRate || 0,
          status: txStatus,
        };

        // Update item name if was generic before
        if (
          itemName &&
          (!existingTx.itemName ||
            existingTx.itemName === 'tiktok_cps' ||
            existingTx.itemName === 'AccessTrade Order')
        ) {
          updateData.itemName = itemName;
        }

        if (conversionData.estimatedApproveDate) {
          updateData.estimatedApproveDate = conversionData.estimatedApproveDate;
        }
        if (
          txStatus === TransactionStatus.APPROVED &&
          !existingTx.approvedDate
        ) {
          updateData.approvedDate = new Date();
        }
        if (
          txStatus === TransactionStatus.REJECTED &&
          !existingTx.rejectedDate
        ) {
          updateData.rejectedDate = new Date();
        }

        await this.cashbackTransactionRepo.update(
          existingTx.transactionId,
          updateData,
        );
      } else {
        // Create new transaction
        const newTx = this.cashbackTransactionRepo.create({
          userId,
          merchantId,
          orderId: conversionId,
          itemName,
          orderAmount: conversionData.saleAmount || 0,
          cashbackAmount: conversionData.cashbackAmount || 0,
          cashbackRate: conversionData.cashbackRate || 0,
          status: txStatus,
          purchaseDate: conversionData.conversionTime || new Date(),
          estimatedApproveDate: conversionData.estimatedApproveDate || null,
          approvedDate:
            txStatus === TransactionStatus.APPROVED ? new Date() : null,
          rejectedDate:
            txStatus === TransactionStatus.REJECTED ? new Date() : null,
        });
        await this.cashbackTransactionRepo.save(newTx);
      }
    } catch (error) {
      this.logger.error(
        `Failed to sync cashback transaction for conversion ${conversionId}: ${error.message}`,
      );
    }
  }

  /**
   * Refresh cashback amounts from DB after all conversions are processed.
   * Bonus merge updates the main cashback_transaction, so we re-read final amounts
   * before sending notifications to ensure correct values.
   */
  private async refreshCashbackAmountsFromDb(
    newConversionsByUser: Map<
      number,
      {
        conversionId: string;
        merchantName: string;
        cashbackAmount: number;
        status: string;
      }[]
    >,
    approvedConversionsByUser: Map<
      number,
      { conversionId: string; cashbackAmount: number }[]
    >,
  ): Promise<void> {
    for (const [userId, conversions] of newConversionsByUser.entries()) {
      for (const conv of conversions) {
        try {
          const tx = await this.cashbackTransactionRepo.findOne({
            where: { orderId: conv.conversionId, userId },
          });
          if (tx && tx.cashbackAmount > 0) {
            conv.cashbackAmount = tx.cashbackAmount;
          }
        } catch (e) {
          // Keep original amount
        }
      }
    }
    for (const [userId, conversions] of approvedConversionsByUser.entries()) {
      for (const conv of conversions) {
        try {
          const tx = await this.cashbackTransactionRepo.findOne({
            where: { orderId: conv.conversionId, userId },
          });
          if (tx && tx.cashbackAmount > 0) {
            conv.cashbackAmount = tx.cashbackAmount;
          }
        } catch (e) {
          // Keep original amount
        }
      }
    }
  }

  /**
   * Handle notifications và coin credits sau khi sync
   */
  private async handlePostSyncNotifications(
    newConversionsByUser: Map<
      number,
      {
        conversionId: string;
        merchantName: string;
        cashbackAmount: number;
        status: string;
      }[]
    >,
    approvedConversionsByUser: Map<
      number,
      { conversionId: string; cashbackAmount: number }[]
    >,
    region: string,
  ): Promise<void> {
    // Send notifications for new orders
    if (newConversionsByUser.size > 0) {
      const ordersMap = new Map<
        number,
        {
          orderSn: string;
          itemName: string;
          cashbackAmount: number;
          shopeeStatus: string;
        }[]
      >();

      for (const [userId, conversions] of newConversionsByUser.entries()) {
        ordersMap.set(
          userId,
          conversions.map((c) => ({
            orderSn: c.conversionId,
            itemName: c.merchantName,
            cashbackAmount: c.cashbackAmount,
            shopeeStatus: c.status === 'approved' ? 'completed' : 'pending',
          })),
        );
      }

      this.notificationsService
        .sendOrderSyncNotifications(ordersMap)
        .catch((err) => {
          this.logger.error(
            'Failed to send order sync notifications:',
            err.message,
          );
        });
    }

    // Process coin credits for approved conversions
    if (approvedConversionsByUser.size > 0) {
      await this.processCoinCredits(approvedConversionsByUser, region);
    }
  }

  private mapStatus(atStatus: string | number): string {
    // API trả về: 1 = approved, 0 = pending, -1 = rejected
    // Hoặc string: 'approved', 'pending', 'rejected'
    const status = atStatus?.toString()?.toLowerCase();
    switch (status) {
      case '1':
      case 'approved':
        return 'approved';
      case '-1':
      case 'rejected':
        return 'rejected';
      case '0':
      case 'pending':
        return 'pending';
      default:
        return 'pending';
    }
  }

  private mapToTransactionStatus(atStatusStr: string): TransactionStatus {
    switch (atStatusStr) {
      case 'approved':
        return TransactionStatus.APPROVED;
      case 'rejected':
        return TransactionStatus.REJECTED;
      case 'pending':
      default:
        return TransactionStatus.PENDING;
    }
  }

  /**
   * Fetch with timeout + retry — AT API hay timeout/502
   * Retry up to maxRetries times with increasing timeout
   */
  private async fetchWithRetry(
    url: string,
    options: RequestInit,
    {
      maxRetries = 2,
      baseTimeout = 15000,
    }: { maxRetries?: number; baseTimeout?: number } = {},
  ): Promise<Response> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const controller = new AbortController();
      // Increase timeout per retry: 15s → 20s → 25s
      const timeoutMs = baseTimeout + attempt * 5000;
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        if (attempt > 0) {
          this.logger.log(
            `AT API retry #${attempt} (timeout ${timeoutMs / 1000}s)...`,
          );
          // Small delay before retry
          await new Promise((r) => setTimeout(r, 1000 * attempt));
        }

        const response = await fetch(url, {
          ...options,
          signal: controller.signal,
        });
        clearTimeout(timer);

        // Retry on 502/503/504
        if ([502, 503, 504].includes(response.status) && attempt < maxRetries) {
          this.logger.warn(`AT API returned ${response.status}, retrying...`);
          lastError = new Error(`HTTP ${response.status}`);
          continue;
        }

        return response;
      } catch (error) {
        clearTimeout(timer);
        lastError = error;

        // Only retry on timeout or network errors
        if (
          error.name === 'AbortError' ||
          error.code === 'ECONNRESET' ||
          error.code === 'ECONNREFUSED'
        ) {
          if (attempt < maxRetries) continue;
        }
        throw error;
      }
    }

    throw lastError || new Error('AT API failed after retries');
  }

  private resolveMerchantId(merchantName: string): number {
    if (!merchantName) return DEFAULT_AT_MERCHANT_ID;
    const key = merchantName.toLowerCase().trim();
    return AT_MERCHANT_MAP[key] || DEFAULT_AT_MERCHANT_ID;
  }

  // ===== Fetch Merchants =====
  async fetchMerchants(region: string): Promise<any> {
    const config = await this.findByRegionInternal(region);
    if (!config) throw new NotFoundException(`Config for ${region} not found`);

    if (!config.accessKey) {
      return { success: false, message: 'Access Key chưa được cấu hình' };
    }

    try {
      const response = await fetch(
        `${config.apiBaseUrl}/v1/merchants?limit=100`,
        {
          method: 'GET',
          headers: this.getAuthHeaders(config.accessKey),
        },
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      const responseData = await response.json();
      const merchants = responseData?.data || [];
      return {
        success: true,
        data: merchants.map((m: any) => ({
          id: m.id,
          name: m.name,
          domain: m.domain,
          logo: m.logo,
          category: m.category?.name,
          commissionType: m.commission_type,
          commissionValue: m.commission_value,
        })),
      };
    } catch (error) {
      this.logger.error(`Fetch merchants failed for ${region}:`, error.message);
      return {
        success: false,
        message: error.message || 'Lỗi khi lấy danh sách merchants',
      };
    }
  }

  private getOrderProductStatus(item: any): string {
    if (Number(item.commission?.approved || 0) > 0) return 'approved';
    if (Number(item.commission?.reject || 0) > 0) return 'rejected';
    return 'pending';
  }

  private toDate(value: string | null | undefined): Date | null {
    return value ? new Date(value) : null;
  }

  async fetchProductDetail(
    region: string,
    merchant: string,
    productId: string,
    transactionId: string,
  ): Promise<any> {
    const config = await this.findByRegionInternal(region);
    if (!config) throw new NotFoundException(`Config for ${region} not found`);

    if (!config.accessKey) {
      return { success: false, message: 'Access Key chưa được cấu hình' };
    }

    try {
      const params = new URLSearchParams({
        merchant,
        product_id: productId,
        transaction_id: transactionId,
      });
      const response = await fetch(
        `${config.apiBaseUrl}/v1/product_detail?${params.toString()}`,
        {
          method: 'GET',
          headers: this.getAuthHeaders(config.accessKey),
        },
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      const data = await response.json();
      return {
        success: true,
        data,
      };
    } catch (error) {
      this.logger.error(
        `Fetch product detail failed for ${region}/${merchant}/${productId}:`,
        error.message,
      );
      return {
        success: false,
        message: error.message || 'Lỗi khi lấy chi tiết sản phẩm',
      };
    }
  }

  async syncOrderProducts(
    region: string,
    orderId: string,
    merchant: string,
  ): Promise<any> {
    const config = await this.findByRegionInternal(region);
    if (!config) throw new NotFoundException(`Config for ${region} not found`);

    if (!config.accessKey) {
      return { success: false, message: 'Access Key chưa được cấu hình' };
    }

    try {
      const limit = 100;
      const maxPages = 50;
      let page = 1;
      let total = 0;
      let upserted = 0;

      while (page <= maxPages) {
        const params = new URLSearchParams({
          order_id: orderId,
          merchant,
          page: page.toString(),
          limit: limit.toString(),
        });
        const response = await fetch(
          `${config.apiBaseUrl}/v1/order-products?${params.toString()}`,
          {
            method: 'GET',
            headers: this.getAuthHeaders(config.accessKey),
          },
        );

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.message || `HTTP ${response.status}`);
        }

        const responseData = await response.json();
        const items = responseData?.data || [];
        total = Number(responseData?.total || total || items.length);

        for (const item of items) {
          const productLineId = (item._id || item._at?.seq_no || item._at?.goods_id)?.toString();
          if (!productLineId) continue;

          const existing = await this.orderProductRepo.findOne({
            where: { region, orderId, merchant, productLineId },
          });
          const data: Partial<AccessTradeOrderProduct> = {
            region,
            orderId,
            merchant,
            productLineId,
            campaignId: item.campaign_id?.toString() || null,
            goodsId: item._at?.goods_id?.toString() || null,
            resultId: item._at?.result_id?.toString() || null,
            seqNo: item._at?.seq_no?.toString() || null,
            vnClickId: item._at?.vn_click_id || null,
            billingApproved: Number(item.billing?.approved || 0),
            billingPending: Number(item.billing?.pending || 0),
            billingReject: Number(item.billing?.reject || 0),
            commissionApproved: Number(item.commission?.approved || 0),
            commissionPending: Number(item.commission?.pending || 0),
            commissionReject: Number(item.commission?.reject || 0),
            quantityApproved: Number(item.quantity?.approved || 0),
            quantityPending: Number(item.quantity?.pending || 0),
            quantityReject: Number(item.quantity?.reject || 0),
            productPrice: Number(item.product_price || 0),
            productQuantity: Number(item.product_quantity || 0),
            status: this.getOrderProductStatus(item),
            reasonRejected: item.reason_rejected || null,
            clickTime: this.toDate(item.click_time),
            salesTime: this.toDate(item.sales_time),
            confirmedTime: this.toDate(item.confirmed_time),
            utmSource: item._extra?.parameters?.utm_source || null,
            utmCampaign: item._extra?.parameters?.utm_campaign || null,
            utmTool: item._extra?.parameters?.utm_tool || null,
            rawData: item,
          };

          if (existing) {
            await this.orderProductRepo.update(existing.id, data);
          } else {
            await this.orderProductRepo.save(this.orderProductRepo.create(data));
          }
          upserted++;
        }

        if (items.length < limit || upserted >= total) break;
        page++;
        await new Promise((resolve) => setTimeout(resolve, 7000));
      }

      return {
        success: true,
        message: `Đã import ${upserted}/${total || upserted} sản phẩm của đơn ${orderId}`,
        data: { imported: upserted, total: total || upserted },
      };
    } catch (error) {
      this.logger.error(
        `Sync order products failed for ${region}/${merchant}/${orderId}:`,
        error.message,
      );
      return {
        success: false,
        message: error.message || 'Lỗi khi import sản phẩm của đơn hàng',
      };
    }
  }

  // ===== Statistics =====
  async getStats(
    region: string,
    startDate?: Date,
    endDate?: Date,
  ): Promise<any> {
    const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate || new Date();

    const conversions = await this.conversionRepo.find({
      where: {
        region,
        conversionTime: Between(start, end),
      },
    });

    const stats = {
      totalConversions: conversions.length,
      totalSaleAmount: conversions.reduce(
        (sum, c) => sum + Number(c.saleAmount),
        0,
      ),
      totalCommission: conversions.reduce(
        (sum, c) => sum + Number(c.commission),
        0,
      ),
      totalCashback: conversions.reduce(
        (sum, c) => sum + Number(c.cashbackAmount),
        0,
      ),
      byStatus: {
        pending: conversions.filter((c) => c.status === 'pending').length,
        approved: conversions.filter((c) => c.status === 'approved').length,
        rejected: conversions.filter((c) => c.status === 'rejected').length,
      },
    };

    return stats;
  }

  // ===== Get Conversions =====
  async getConversions(
    region: string,
    options: {
      page?: number;
      limit?: number;
      status?: string;
      startDate?: Date;
      endDate?: Date;
    },
  ): Promise<any> {
    const { page = 1, limit = 20, status, startDate, endDate } = options;
    const skip = (page - 1) * limit;

    const qb = this.conversionRepo
      .createQueryBuilder('conv')
      .where('conv.region = :region', { region });

    if (status) {
      qb.andWhere('conv.status = :status', { status });
    }

    if (startDate && endDate) {
      qb.andWhere('conv.conversionTime BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      });
    }

    const [items, total] = await qb
      .orderBy('conv.conversionTime', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // ===== User-facing: Lịch sử đơn hàng AT/TikTok/Lazada =====
  async getUserConversions(
    userId: number,
    options: {
      page?: number;
      limit?: number;
      status?: string;
      region?: string;
    },
  ): Promise<any> {
    const { page = 1, limit = 20, status, region } = options;
    const skip = (page - 1) * limit;

    const qb = this.conversionRepo
      .createQueryBuilder('conv')
      .where('conv.userId = :userId', { userId });

    if (status) {
      qb.andWhere('conv.status = :status', { status });
    }

    if (region) {
      qb.andWhere('conv.region = :region', { region });
    }

    const [items, total] = await qb
      .orderBy('conv.conversionTime', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    // Map to user-friendly response (hide internal fields)
    const data = items.map((item) => ({
      id: item.id,
      conversionId: item.conversionId,
      region: item.region,
      merchantName: item.merchantName || item.region,
      productName: item.productName,
      productCategory: item.productCategory,
      quantity: item.quantity,
      saleAmount: Number(item.saleAmount),
      commission: Number(item.commission),
      cashbackAmount: Number(item.cashbackAmount),
      status: item.status,
      coinsCredited: item.coinsCredited,
      conversionTime: item.conversionTime,
      createdAt: item.createdAt,
    }));

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ===== User-facing: Summary thống kê =====
  async getUserConversionSummary(userId: number): Promise<any> {
    const qb = this.conversionRepo
      .createQueryBuilder('conv')
      .where('conv.userId = :userId', { userId });

    const all = await qb.getMany();

    const pending = all.filter((c) => c.status === 'pending');
    const approved = all.filter((c) => c.status === 'approved');
    const rejected = all.filter((c) => c.status === 'rejected');

    const totalCashback = approved.reduce(
      (sum, c) => sum + Number(c.cashbackAmount),
      0,
    );
    const pendingCashback = pending.reduce(
      (sum, c) => sum + Number(c.cashbackAmount),
      0,
    );

    // Group by region
    const byRegion: Record<string, number> = {};
    for (const c of all) {
      byRegion[c.region] = (byRegion[c.region] || 0) + 1;
    }

    return {
      totalOrders: all.length,
      pendingCount: pending.length,
      approvedCount: approved.length,
      rejectedCount: rejected.length,
      totalCashback,
      pendingCashback,
      byRegion,
    };
  }

  // ===== TikTok Shop API Integration =====
  /**
   * Create TikTok Shop affiliate link using AccessTrade API
   * API: POST https://api.accesstrade.vn/v2/tiktokshop_product_feeds/create_link
   */
  async createTikTokShopLink(
    productUrl: string,
    userId: string,
    options?: {
      productId?: string;
      utmSource?: string;
      utmMedium?: string;
      utmCampaign?: string;
      utmContent?: string;
    },
  ): Promise<{
    success: boolean;
    message: string;
    data?: {
      affiliateUrl: string;
      shortUrl: string;
      productId: string;
      productName: string;
      productImage: string;
      productPrice: { amount: string; currency: string };
      commission: { amount: string; currency: string; rate: number };
      estimatedCashback: number;
      cashbackPercent: number;
    };
  }> {
    const config = await this.findActiveConfigForPlatform('tiktokshop');
    if (!config || !config.accessKey) {
      return {
        success: false,
        message: 'AccessTrade chưa được cấu hình cho TikTok Shop',
      };
    }

    // Cashback % from DB config (dùng min để estimate an toàn, user luôn nhận >= estimate)
    const cashbackPercent = Number(config.cashbackMinPercentage || 40) / 100;

    try {
      const apiUrl =
        'https://api.accesstrade.vn/v2/tiktokshop_product_feeds/create_link';

      // Build request body with UTM tracking params
      // utm_source = vunven (platform), utm_medium = userRefCode
      const requestBody: Record<string, string> = {
        product_url: productUrl,
        utm_source: options?.utmSource || 'vunven',
        utm_medium: options?.utmMedium || userId,
        utm_campaign: options?.utmCampaign || 'tiktokshop',
        utm_content: options?.utmContent || 'product_link',
        sub1: 'vunven',
        sub2: userId,
        sub3: options?.utmCampaign || 'tiktokshop',
        sub4: 'tiktokshop',
      };

      if (options?.productId) requestBody.product_id = options.productId;

      this.logger.log(`Creating TikTok Shop link for: ${productUrl}`);

      const response = await this.fetchWithRetry(apiUrl, {
        method: 'POST',
        headers: this.getTikTokAuthHeaders(config.accessKey),
        body: JSON.stringify(requestBody),
      });

      // Check content-type — AT sometimes returns HTML on error/timeout
      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        const text = await response.text();
        this.logger.warn(
          `TikTok Shop API returned non-JSON (${response.status}): ${text.substring(0, 200)}`,
        );
        return {
          success: false,
          message: `AT API trả về lỗi (HTTP ${response.status})`,
        };
      }

      const responseData = await response.json();

      if (responseData.status === true && responseData.data) {
        const data = responseData.data;
        const commissionAmount = parseFloat(
          data.product_commission?.amount || '0',
        );
        const estimatedCashback = Math.round(
          commissionAmount * cashbackPercent,
        );

        return {
          success: true,
          message: responseData.message || 'Tạo link thành công',
          data: {
            affiliateUrl: data.aff_url || '',
            shortUrl: data.aff_short_url || data.aff_url || '',
            productId: data.product_id || '',
            productName: data.product_name || '',
            productImage: data.product_image || '',
            productPrice: data.product_price || {
              amount: '0',
              currency: 'VND',
            },
            commission: data.product_commission || {
              amount: '0',
              currency: 'VND',
              rate: 0,
            },
            estimatedCashback,
            cashbackPercent: Math.round(cashbackPercent * 100),
          },
        };
      } else {
        return {
          success: false,
          message:
            responseData.message ||
            'Không thể tạo link affiliate cho sản phẩm này',
        };
      }
    } catch (error) {
      const isTimeout = error.name === 'AbortError';
      this.logger.error(
        `TikTok Shop API ${isTimeout ? 'timeout' : 'error'} after retries: ${error.message}`,
      );
      return {
        success: false,
        message: isTimeout
          ? 'AT TikTok API timeout sau 3 lần thử'
          : error.message || 'Lỗi kết nối TikTok Shop API',
      };
    }
  }

  async searchTikTokShopProducts(options: {
    keyword?: string;
    sortField?: string;
    limit?: number;
    pageToken?: string;
    productIds?: string[];
  }): Promise<any> {
    const config = await this.findActiveConfigForPlatform('tiktokshop');
    if (!config || !config.accessKey) {
      return {
        success: false,
        message: 'AccessTrade chưa được cấu hình cho TikTok Shop',
      };
    }

    try {
      const params = new URLSearchParams({
        sort_field: options.sortField || 'RECOMMENDED',
        limit: String(Math.min(Math.max(options.limit || 20, 1), 100)),
      });

      if (options.keyword) params.set('title_keywords', options.keyword);
      if (options.pageToken) params.set('page_token', options.pageToken);
      if (options.productIds?.length) {
        params.set('product_ids', options.productIds.join(','));
      }

      const response = await this.fetchWithRetry(
        `https://api.accesstrade.vn/v2/tiktokshop_product_feeds?${params.toString()}`,
        {
          method: 'GET',
          headers: this.getTikTokAuthHeaders(config.accessKey),
        },
      );

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        const text = await response.text();
        this.logger.warn(
          `TikTok Shop search API returned non-JSON (${response.status}): ${text.substring(0, 200)}`,
        );
        return {
          success: false,
          message: `AT TikTok search API trả về lỗi (HTTP ${response.status})`,
        };
      }

      const responseData = await response.json();
      if (responseData.status !== true) {
        return {
          success: false,
          message: responseData.message || 'Không thể tìm sản phẩm TikTok Shop',
        };
      }

      const products = responseData.data?.products || [];
      return {
        success: true,
        data: {
          nextPageToken: responseData.data?.next_page_token || '',
          totalCount: responseData.data?.total_count || products.length,
          items: products.map((product: any) => ({
            externalId: product.id,
            title: product.title,
            url: product.detail_link,
            imageUrl: product.main_image_url,
            shopName: product.shop?.name || '',
            inStock: Boolean(product.has_inventory),
            unitsSold: Number(product.units_sold || 0),
            saleRegion: product.sale_region,
            currency: product.sales_price?.currency || product.original_price?.currency || 'VND',
            salePriceMin: product.sales_price?.minimum_amount || null,
            salePriceMax: product.sales_price?.maximum_amount || null,
            originalPriceMin: product.original_price?.minimum_amount || null,
            originalPriceMax: product.original_price?.maximum_amount || null,
            commissionAmount: product.commission?.amount || null,
            commissionCurrency: product.commission?.currency || 'VND',
            commissionRateRaw: Number(product.commission?.rate || 0),
            commissionRatePercent: Number(product.commission?.rate || 0) / 100,
            categories: product.category_chains || [],
          })),
        },
      };
    } catch (error) {
      const isTimeout = error.name === 'AbortError';
      this.logger.error(
        `TikTok Shop search API ${isTimeout ? 'timeout' : 'error'} after retries: ${error.message}`,
      );
      return {
        success: false,
        message: isTimeout
          ? 'AT TikTok search API timeout sau 3 lần thử'
          : error.message || 'Lỗi tìm kiếm sản phẩm TikTok Shop',
      };
    }
  }

  /**
   * Check if URL is TikTok/TikTok Shop URL
   */
  isTikTokUrl(url: string): boolean {
    const tikTokPatterns = [
      /tiktok\.com/i,
      /vt\.tiktok\.com/i,
      /shop\.tiktok\.com/i,
      /tiktokshop/i,
    ];
    return tikTokPatterns.some((pattern) => pattern.test(url));
  }

  /**
   * Check if URL is Lazada URL
   */
  isLazadaUrl(url: string): boolean {
    const lazadaPatterns = [
      /lazada\.vn/i,
      /lazada\.co\.th/i,
      /lazada\.sg/i,
      /lazada\.com/i,
    ];
    return lazadaPatterns.some((pattern) => pattern.test(url));
  }

  isTikiUrl(url: string): boolean {
    const tikiPatterns = [/tiki\.vn/i, /tiki\.me/i];
    return tikiPatterns.some((pattern) => pattern.test(url));
  }

  detectPlatform(url: string): AccessTradePlatform | null {
    if (this.isTikTokUrl(url)) return 'tiktokshop';
    if (this.isLazadaUrl(url)) return 'lazada';
    if (this.isTikiUrl(url)) return 'tiki';
    return null;
  }

  async createPlatformLink(
    platform: AccessTradePlatform,
    productUrl: string,
    userId: string,
    options?: {
      productId?: string;
      utmSource?: string;
      utmMedium?: string;
      utmCampaign?: string;
      utmContent?: string;
    },
  ): Promise<{
    success: boolean;
    message: string;
    data?: {
      affiliateUrl: string;
      shortUrl: string;
      originalUrl?: string;
      productId?: string;
      productName?: string;
      productImage?: string;
      productPrice?: { amount: string; currency: string };
      commission?: { amount: string; currency: string; rate: number };
      estimatedCashback?: number;
      cashbackPercent?: number;
    };
  }> {
    if (platform === 'tiktokshop') {
      return this.createTikTokShopLink(productUrl, userId, options);
    }

    if (platform === 'lazada') {
      return this.createLazadaLink(productUrl, userId, options);
    }

    return {
      success: false,
      message: 'Tiki hiện chưa có AccessTrade link flow riêng trong hệ thống',
    };
  }

  async createLinkForUrl(
    productUrl: string,
    userId: string,
    options?: {
      productId?: string;
      utmSource?: string;
      utmMedium?: string;
      utmCampaign?: string;
      utmContent?: string;
    },
  ) {
    const platform = this.detectPlatform(productUrl);
    if (!platform) {
      return {
        success: false,
        message: 'URL không thuộc nền tảng AccessTrade được hỗ trợ',
      };
    }

    return this.createPlatformLink(platform, productUrl, userId, options);
  }

  // ===== Lazada API Integration =====
  /**
   * Create Lazada affiliate link using AccessTrade API
   * API: POST https://api.accesstrade.vn/v1/product_link/create
   */
  async createLazadaLink(
    productUrl: string,
    userId: string,
    options?: {
      utmSource?: string;
      utmMedium?: string;
      utmCampaign?: string;
      utmContent?: string;
    },
  ): Promise<{
    success: boolean;
    message: string;
    data?: {
      affiliateUrl: string;
      shortUrl: string;
      originalUrl: string;
    };
  }> {
    const config = await this.findActiveConfigForPlatform('lazada');
    if (!config || !config.accessKey) {
      return {
        success: false,
        message: 'AccessTrade chưa được cấu hình cho Lazada',
      };
    }

    try {
      const apiUrl = 'https://api.accesstrade.vn/v1/product_link/create';

      // Lazada campaign_id from AccessTrade
      const campaignId = '5087153089503673507';

      const requestBody = {
        campaign_id: campaignId,
        urls: [productUrl],
        url_enc: true,
        utm_source: options?.utmSource || 'vunven',
        utm_medium: options?.utmMedium || userId,
        utm_campaign: options?.utmCampaign || '',
        utm_content: options?.utmContent || '',
        sub1: 'vunven',
        sub2: userId,
        sub3: options?.utmCampaign || 'lazada',
        sub4: 'lazada',
      };

      this.logger.log(`Creating Lazada link for: ${productUrl}`);

      const response = await this.fetchWithRetry(apiUrl, {
        method: 'POST',
        headers: this.getAuthHeaders(config.accessKey),
        body: JSON.stringify(requestBody),
      });

      // Check content-type — AT sometimes returns HTML on error
      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        const text = await response.text();
        this.logger.warn(
          `Lazada API returned non-JSON (${response.status}): ${text.substring(0, 200)}`,
        );
        return {
          success: false,
          message: `AT Lazada API trả về lỗi (HTTP ${response.status})`,
        };
      }

      const responseData = await response.json();

      if (responseData.success && responseData.data?.success_link?.length > 0) {
        const linkData = responseData.data.success_link[0];
        return {
          success: true,
          message: 'Tạo link Lazada thành công',
          data: {
            affiliateUrl: linkData.aff_link || '',
            shortUrl: linkData.short_link || linkData.aff_link || '',
            originalUrl: linkData.url_origin || productUrl,
          },
        };
      } else {
        const errorLinks = responseData.data?.error_link || [];
        return {
          success: false,
          message:
            errorLinks.length > 0
              ? `Lỗi: ${JSON.stringify(errorLinks)}`
              : 'Không thể tạo link affiliate cho sản phẩm Lazada này',
        };
      }
    } catch (error) {
      const isTimeout = error.name === 'AbortError';
      this.logger.error(
        `Lazada API ${isTimeout ? 'timeout' : 'error'} after retries: ${error.message}`,
      );
      return {
        success: false,
        message: isTimeout
          ? 'AT Lazada API timeout sau 3 lần thử'
          : error.message || 'Lỗi kết nối Lazada API',
      };
    }
  }

  // ===== Sync Orders from AccessTrade (API v2) =====
  /**
   * Sync orders from AccessTrade
   * API: GET https://api.accesstrade.vn/v1/order-list
   * Docs: https://developers.accesstrade.vn/api-publisher-vietnamese/lay-danh-sach-don-hang-v2
   *
   * Response includes: utm_source, utm_medium, utm_campaign, utm_content
   * We use: utm_source=vunven, utm_medium={refcode}
   */
  /**
   * Fetch orders from AccessTrade (READ-ONLY - admin view)
   * API: GET /v1/order-list — returns order-level data (order_id, billing, pub_commission)
   *
   * ⚠️ KHÔNG save DB vì:
   * - order-list dùng `order_id`, khác `conversion_id` từ /v1/transactions
   * - Save sẽ tạo bản ghi trùng với syncConversions/syncTransactions
   * - Dùng syncConversions() hoặc syncTransactions() để save DB
   */
  async syncOrders(
    region: string,
    startDate: Date,
    endDate: Date,
  ): Promise<{
    success: boolean;
    message: string;
    data?: { orders: any[]; total: number };
  }> {
    const config = await this.findByRegionInternal(region);
    if (!config || !config.accessKey) {
      return { success: false, message: 'AccessTrade chưa được cấu hình' };
    }

    try {
      const since = startDate.toISOString();
      const until = endDate.toISOString();
      const limit = 300;
      const maxPages = 100;
      let page = 1;
      let total = 0;
      const orders: any[] = [];

      while (page <= maxPages) {
        const url = `${config.apiBaseUrl}/v1/order-list?since=${encodeURIComponent(since)}&until=${encodeURIComponent(until)}&limit=${limit}&page=${page}`;

        this.logger.log(`Fetching orders from AccessTrade: ${url}`);

        const response = await fetch(url, {
          method: 'GET',
          headers: this.getAuthHeaders(config.accessKey),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.message || `HTTP ${response.status}`);
        }

        const responseData = await response.json();
        const pageOrders = responseData?.data || [];
        total = Number(responseData?.total || total || pageOrders.length);
        orders.push(...pageOrders);

        if (pageOrders.length < limit || orders.length >= total) break;
        page++;
      }

      const vunvenOrders = orders.filter(
        (order: any) => order.utm_source?.toLowerCase() === 'vunven' || order.sub1?.toLowerCase() === 'vunven',
      );

      this.logger.log(
        `Found ${orders.length} total orders, ${vunvenOrders.length} from vunven`,
      );

      // Map for admin viewing (read-only)
      const mappedOrders = vunvenOrders.map((order: any) => ({
        orderId: order.order_id,
        merchant: order.merchant,
        billing: order.billing,
        commission: order.pub_commission,
        status:
          order.order_approved > 0
            ? 'approved'
            : order.order_reject > 0
              ? 'rejected'
              : 'pending',
        userRefCode: order.utm_medium,
        utmSource: order.utm_source,
        utmCampaign: order.utm_campaign,
        utmContent: order.utm_content,
        clickTime: order.click_time,
        salesTime: order.sales_time,
        confirmedTime: order.confirmed_time,
        updateTime: order.update_time,
        productCategory: order.product_category,
        productsCount: order.products_count,
      }));

      return {
        success: true,
        message: `Lấy ${vunvenOrders.length}/${orders.length} đơn hàng từ vunven (read-only, không lưu DB)`,
        data: {
          orders: mappedOrders,
          total: total || orders.length,
        },
      };
    } catch (error) {
      this.logger.error(`Fetch orders failed for ${region}:`, error.message);
      return {
        success: false,
        message: error.message || 'Lỗi khi lấy orders',
      };
    }
  }

  // ===== Sync Transactions from AccessTrade =====
  /**
   * Sync transactions from AccessTrade
   * API: GET https://api.accesstrade.vn/v1/transactions
   * Docs: https://developers.accesstrade.vn/api-publisher-vietnamese/lay-danh-sach-giao-dich
   *
   * Response includes: utm_source, utm_medium, utm_campaign, utm_content
   * We use: utm_source=vunven, utm_medium={refcode}
   */
  async syncTransactions(
    region: string,
    startDate: Date,
    endDate: Date,
  ): Promise<{
    success: boolean;
    message: string;
    data?: { new: number; updated: number; total: number };
  }> {
    const config = await this.findByRegionInternal(region);
    if (!config || !config.accessKey) {
      return { success: false, message: 'AccessTrade chưa được cấu hình' };
    }

    try {
      const since = startDate.toISOString();
      const until = endDate.toISOString();
      const url = `${config.apiBaseUrl}/v1/transactions?since=${encodeURIComponent(since)}&until=${encodeURIComponent(until)}&limit=500`;

      this.logger.log(`Syncing transactions from AccessTrade: ${url}`);

      const response = await fetch(url, {
        method: 'GET',
        headers: this.getAuthHeaders(config.accessKey),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      const responseData = await response.json();
      const transactions = responseData?.data || [];

      // Filter transactions from vunven (utm_source = 'vunven')
      const vunvenTransactions = transactions.filter(
        (tx: any) => tx.utm_source?.toLowerCase() === 'vunven',
      );

      this.logger.log(
        `Found ${transactions.length} total transactions, ${vunvenTransactions.length} from vunven`,
      );

      // Build referralCode → userId map
      const usersWithRefCode = await this.userRepo.find({
        where: { referralCode: Not(IsNull()) },
        select: ['userId', 'referralCode'],
      });
      const refCodeToUser = new Map(
        usersWithRefCode.map((u) => [u.referralCode, u.userId]),
      );

      let newCount = 0;
      let updateCount = 0;
      const newConversionsByUser = new Map<
        number,
        {
          conversionId: string;
          merchantName: string;
          cashbackAmount: number;
          status: string;
        }[]
      >();
      const approvedConversionsByUser = new Map<
        number,
        { conversionId: string; cashbackAmount: number }[]
      >();

      // Sort: non-bonus conversions first, then bonus — ensures main tx exists before merge
      const sortedVunVen = [...vunvenTransactions].sort((a: any, b: any) => {
        const aIsBonus =
          a.product_category === 'bonus' || a.product_id?.endsWith?.('_bonus')
            ? 1
            : 0;
        const bIsBonus =
          b.product_category === 'bonus' || b.product_id?.endsWith?.('_bonus')
            ? 1
            : 0;
        return aIsBonus - bIsBonus;
      });

      for (const tx of sortedVunVen) {
        const convId = (tx.conversion_id || tx.transaction_id)?.toString();
        if (!convId) continue;

        const userId = refCodeToUser.get(tx.utm_medium);
        if (!userId) {
          this.logger.warn(
            `[syncTransactions] No user found for refCode: ${tx.utm_medium}`,
          );
          continue;
        }

        const existing = await this.conversionRepo.findOne({
          where: { conversionId: convId, region },
        });

        const result = await this.processConversionData(
          region,
          tx,
          existing,
          userId,
          newConversionsByUser,
          approvedConversionsByUser,
        );

        if (result === 'new') newCount++;
        else if (result === 'updated') updateCount++;
      }

      // Refresh cashback amounts from DB — bonus merge may have updated main tx
      await this.refreshCashbackAmountsFromDb(
        newConversionsByUser,
        approvedConversionsByUser,
      );

      // Handle notifications + coin credits
      await this.handlePostSyncNotifications(
        newConversionsByUser,
        approvedConversionsByUser,
        region,
      );

      this.logger.log(
        `[syncTransactions][${region}] Done: ${newCount} new, ${updateCount} updated out of ${vunvenTransactions.length}`,
      );

      return {
        success: true,
        message: `Đồng bộ ${vunvenTransactions.length} giao dịch: ${newCount} mới, ${updateCount} cập nhật`,
        data: {
          new: newCount,
          updated: updateCount,
          total: vunvenTransactions.length,
        },
      };
    } catch (error) {
      this.logger.error(
        `Sync transactions failed for ${region}:`,
        error.message,
      );
      return {
        success: false,
        message: error.message || 'Lỗi khi đồng bộ transactions',
      };
    }
  }

  /**
   * Process coin credits for approved AccessTrade conversions
   * @param approvedConversionsByUser Map of userId to approved conversions
   * @param region The region (tiktokshop, lazada, etc.)
   */
  private async processCoinCredits(
    approvedConversionsByUser: Map<
      number,
      { conversionId: string; cashbackAmount: number }[]
    >,
    region: string,
  ): Promise<void> {
    // Lấy config để convert VND → hạt gạo
    const coinConfig = await this.coinsService.getConfig();
    const cashbackRate = Number(coinConfig.cashbackRate);

    for (const [userId, conversions] of approvedConversionsByUser.entries()) {
      try {
        let totalCoinsAdded = 0;
        let newBalance = 0;
        const orderSns: string[] = [];

        for (const conv of conversions) {
          // Convert VND → hạt gạo theo cashbackRate (giống Shopee)
          const coinsToCredit = Math.floor(conv.cashbackAmount / cashbackRate);

          if (coinsToCredit > 0) {
            const result = await this.coinsService.addCoins(userId, {
              coins: coinsToCredit,
              type: 'bonus',
              description: `Hạt gạo thưởng đơn hàng ${region.toUpperCase()} #${conv.conversionId}`,
              referenceType: 'accesstrade_conversion',
              referenceId: conv.conversionId,
            });

            totalCoinsAdded += coinsToCredit;
            newBalance = result.newBalance;
            orderSns.push(conv.conversionId);

            // Mark conversion as credited + link to coin transaction
            await this.conversionRepo.update(
              { conversionId: conv.conversionId, region },
              {
                coinsCredited: true,
                coinsCreditedAt: new Date(),
                isProcessed: true,
                cashbackTransactionId: result.transaction?.id || null,
              },
            );

            this.logger.log(
              `Credited ${coinsToCredit} coins to user ${userId} for conversion ${conv.conversionId}`,
            );
          }
        }

        // Send single notification for all coins credited
        if (totalCoinsAdded > 0) {
          await this.notificationsService.sendCoinCreditNotification(
            userId,
            totalCoinsAdded,
            newBalance,
            orderSns,
          );
        }
      } catch (error) {
        this.logger.error(
          `Failed to credit coins to user ${userId}:`,
          error.message,
        );
      }
    }
  }

  // ===== Lookup conversion by transaction_id (for order-claims verification) =====
  async findConversionByTransactionId(
    transactionId: string,
  ): Promise<AccessTradeConversion | null> {
    return this.conversionRepo.findOne({
      where: { transactionId },
      order: { createdAt: 'DESC' },
    });
  }
}
