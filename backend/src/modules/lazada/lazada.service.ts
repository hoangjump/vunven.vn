import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cron } from '@nestjs/schedule';
import { createHash } from 'crypto';
import { LazadaConfig, LazadaCampaign } from './entities/lazada-config.entity';
import { LazadaProduct } from './entities/lazada-product.entity';
import { CreateLazadaConfigDto, UpdateLazadaConfigDto } from './dto';
import { shouldRunSchedulers } from '@common/utils/runtime-flags';

const DEFAULT_CAMPAIGNS: LazadaCampaign[] = [
  { activityId: '3604', productGroupId: '11368', name: 'Bonus_TMALL' },
  { activityId: '3655', productGroupId: '12675', name: 'Tro_Gia' },
  { activityId: '3601', productGroupId: '12403', name: 'Ban_Chay' },
];

const MTOP_BASE = 'https://acs-m.lazada.vn/h5';
const ADSENSE_CONVERT_URL =
  'https://adsense.lazada.vn/newOffer/link-convert-v2.json';
const USER_AGENT =
  'AliApp(LA/7.95.0) WindVane/8.7.2 UCBrowser/2.0 LAZADA/7.95.0';
const WEB_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36';
const DEFAULT_APP_KEY = '23868882';

@Injectable()
export class LazadaService {
  private readonly logger = new Logger(LazadaService.name);

  constructor(
    @InjectRepository(LazadaConfig)
    private readonly configRepo: Repository<LazadaConfig>,
    @InjectRepository(LazadaProduct)
    private readonly productRepo: Repository<LazadaProduct>,
  ) {}

  // ========================================
  // CONFIG MANAGEMENT
  // ========================================

  async getActiveConfig(): Promise<LazadaConfig | null> {
    return this.configRepo.findOne({
      where: { isActive: true },
      order: { id: 'DESC' },
    });
  }

  async getConfig(): Promise<LazadaConfig | null> {
    const configs = await this.configRepo.find({
      order: { id: 'DESC' },
      take: 1,
    });
    return configs[0] || null;
  }

  async createConfig(dto: CreateLazadaConfigDto): Promise<LazadaConfig> {
    // Deactivate all existing
    await this.configRepo
      .createQueryBuilder()
      .update()
      .set({ isActive: false })
      .where('is_active = true')
      .execute();

    const token = this.extractToken(dto.cookie);
    const config = this.configRepo.create({
      cookie: dto.cookie,
      token,
      appKey: DEFAULT_APP_KEY,
      campaigns: dto.campaigns?.length ? dto.campaigns : DEFAULT_CAMPAIGNS,
      isActive: true,
    });
    return this.configRepo.save(config);
  }

  async updateConfig(dto: UpdateLazadaConfigDto): Promise<LazadaConfig> {
    const config = await this.getConfig();
    if (!config) throw new NotFoundException('No Lazada config found');

    if (dto.cookie) {
      config.cookie = dto.cookie;
      config.token = this.extractToken(dto.cookie);
    }
    if (dto.campaigns) config.campaigns = dto.campaigns;
    if (dto.isActive !== undefined) config.isActive = dto.isActive;

    return this.configRepo.save(config);
  }

  // ========================================
  // AUTH HELPERS
  // ========================================

  /**
   * Extract token from cookie _m_h5_tk=TOKEN_TIMESTAMP
   */
  extractToken(cookie: string): string {
    const match = cookie.match(/_m_h5_tk=([^;_]+)/);
    return match ? match[1] : '';
  }

  /**
   * Compute MD5 sign: MD5(token & timestamp & appKey & data)
   */
  computeSign(
    token: string,
    timestamp: number,
    appKey: string,
    data: string,
  ): string {
    const raw = `${token}&${timestamp}&${appKey}&${data}`;
    return createHash('md5').update(raw).digest('hex');
  }

  // ========================================
  // MTOP API CALL
  // ========================================

  async callMtopApi(
    apiName: string,
    data: Record<string, unknown>,
    config: LazadaConfig,
    retry = true,
  ): Promise<Record<string, unknown>> {
    const json = await this.doMtopRequest(apiName, data, config);

    // Check for new token in response or Set-Cookie
    const ret = json.ret as string[] | undefined;
    const isTokenExpired = ret?.some(
      (r) =>
        r.includes('TOKEN_EXOIRED') ||
        r.includes('TOKEN_EXPIRED') ||
        r.includes('TOKEN_EMPTY'),
    );

    if (isTokenExpired && retry) {
      this.logger.warn(`Token expired for ${apiName}, refreshing...`);

      // First call with empty token to get new token from Set-Cookie
      const refreshJson = await this.doMtopRequest(apiName, data, config, true);
      const refreshRet = refreshJson.ret as string[] | undefined;

      if (refreshRet?.some((r) => r.includes('SUCCESS'))) {
        return refreshJson;
      }

      // Retry with updated token
      return this.callMtopApi(apiName, data, config, false);
    }

    return json;
  }

  private async doMtopRequest(
    apiName: string,
    data: Record<string, unknown>,
    config: LazadaConfig,
    forceRefreshToken = false,
  ): Promise<Record<string, unknown>> {
    const token = forceRefreshToken ? '' : config.token;
    const timestamp = Date.now();
    const dataStr = JSON.stringify(data);
    const sign = this.computeSign(token, timestamp, config.appKey, dataStr);

    const params = new URLSearchParams({
      appKey: config.appKey,
      t: String(timestamp),
      sign,
      v: '1.0',
      type: 'originaljson',
      isSec: '0',
      dataType: 'json',
      timeout: '10000',
      api: apiName,
    });

    if (token) {
      params.set('token', token);
    }

    const url = `${MTOP_BASE}/${apiName}/1.0/?${params.toString()}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'User-Agent': USER_AGENT,
          'Content-Type': 'application/x-www-form-urlencoded',
          Cookie: config.cookie,
          Referer: 'https://pages.lazada.vn/',
          Origin: 'https://pages.lazada.vn',
        },
        body: `data=${encodeURIComponent(dataStr)}`,
        signal: controller.signal,
        redirect: 'follow',
      });
      clearTimeout(timeoutId);

      const json = (await res.json()) as Record<string, unknown>;

      // Update token + cookie from Set-Cookie if available
      const setCookieHeader = res.headers.get('set-cookie') || '';
      if (setCookieHeader) {
        const newTokenMatch = setCookieHeader.match(/_m_h5_tk=([^;]+)/);
        const newTokenEncMatch = setCookieHeader.match(/_m_h5_tk_enc=([^;]+)/);

        if (newTokenMatch) {
          const fullTokenValue = newTokenMatch[1]; // e.g. "abc123_1774363650508"
          const shortToken = fullTokenValue.split('_')[0]; // e.g. "abc123"

          if (shortToken !== config.token) {
            this.logger.log(
              `Token refreshed: ${config.token?.substring(0, 8)}... → ${shortToken.substring(0, 8)}...`,
            );
            config.token = shortToken;

            // Also update the cookie string with new token values
            let newCookie = config.cookie;
            newCookie = newCookie.replace(
              /_m_h5_tk=[^;]+/,
              `_m_h5_tk=${fullTokenValue}`,
            );
            if (newTokenEncMatch) {
              newCookie = newCookie.replace(
                /_m_h5_tk_enc=[^;]+/,
                `_m_h5_tk_enc=${newTokenEncMatch[1]}`,
              );
            }
            config.cookie = newCookie;

            if (config.id) {
              await this.configRepo.update(config.id, {
                token: config.token,
                cookie: config.cookie,
              });
            }
          }
        }
      }

      return json;
    } catch (err) {
      clearTimeout(timeoutId);
      this.logger.error(`Mtop API call failed: ${apiName} - ${err.message}`);
      throw err;
    }
  }

  // ========================================
  // VALIDATE COOKIE
  // ========================================

  async validateConfig(
    config?: LazadaConfig,
  ): Promise<{ valid: boolean; message: string }> {
    const cfg = config || (await this.getActiveConfig());
    if (!cfg) return { valid: false, message: 'No active config' };

    try {
      const result = await this.callMtopApi(
        'mtop.lazada.affiliate.lania.myaccount.getChannelUserInfoForFront',
        {},
        cfg,
      );

      const ret = (result as Record<string, unknown>).ret as
        | string[]
        | undefined;
      if (ret && ret.some((r) => r.includes('SUCCESS'))) {
        return { valid: true, message: 'Cookie is valid' };
      }

      if (
        ret &&
        ret.some(
          (r) => r.includes('TOKEN_EMPTY') || r.includes('SESSION_EXPIRED'),
        )
      ) {
        return { valid: false, message: 'Cookie expired' };
      }

      return {
        valid: false,
        message: `Unknown response: ${JSON.stringify(ret)}`,
      };
    } catch (err) {
      return { valid: false, message: `Error: ${err.message}` };
    }
  }

  // ========================================
  // CAMPAIGN SCRAPING
  // ========================================

  async fetchCampaignPage(
    activityId: string,
    productGroupId: string,
    page: number,
    config: LazadaConfig,
  ): Promise<{ items: Record<string, unknown>[]; finished: boolean }> {
    const data = {
      activityId,
      productGroupId,
      tabKey: 'all',
      page,
      pageSize: 20,
      n: 20,
    };

    const result = await this.callMtopApi(
      'mtop.lazada.affiliate.lania.homepage.activityDetailJfyData',
      data,
      config,
    );

    const responseData = (result as Record<string, unknown>).data as
      | Record<string, unknown>
      | undefined;
    if (!responseData) {
      return { items: [], finished: true };
    }

    const dataList = (responseData.dataList || []) as Record<string, unknown>[];
    const finished = responseData.finished === true || dataList.length === 0;

    return { items: dataList, finished };
  }

  async syncCampaign(
    activityId: string,
    productGroupId: string,
    name: string,
    config: LazadaConfig,
  ): Promise<number> {
    let page = 1;
    let totalSynced = 0;
    const now = new Date();

    while (true) {
      try {
        const { items, finished } = await this.fetchCampaignPage(
          activityId,
          productGroupId,
          page,
          config,
        );

        for (const item of items) {
          const itemId = String(item.itemId || item.id || '');
          if (!itemId) continue;

          await this.productRepo.upsert(
            {
              itemId,
              campaignId: name,
              activityId,
              title: (item.title as string) || '',
              price:
                (item.formatDiscountPrice as string) ||
                (item.price as string) ||
                '',
              discountPercent: (item.formatDiscountPercent as string) || '',
              commission: (item.formatCommission as string) || '',
              soldCount: (item.formatSoldCount as string) || '',
              link: (item.httpPdpLink as string) || '',
              affiliateLink: (item.earnJumpUrl as string) || '',
              imageUrl: (item.imageUrl as string) || '',
              rawData: item,
              syncedAt: now,
            },
            ['itemId', 'campaignId'],
          );
          totalSynced++;
        }

        this.logger.log(
          `Campaign ${name} page ${page}: ${items.length} items (finished: ${finished})`,
        );

        if (finished || page >= 50) break; // Safety limit
        page++;

        // Rate limit: 500ms between pages
        await new Promise((r) => setTimeout(r, 500));
      } catch (err) {
        this.logger.error(
          `Campaign ${name} page ${page} failed: ${err.message}`,
        );
        break;
      }
    }

    return totalSynced;
  }

  // ========================================
  // LINK CONVERSION
  // ========================================

  /**
   * Convert a Lazada product URL to affiliate short link
   */
  /**
   * Extract member_id from cookie (pid pattern: mm_MEMBERID_xxx_xxx)
   */
  private extractMemberId(config: LazadaConfig): string {
    // Try from exlaz cookie
    const exlazMatch = config.cookie.match(/mm_(\d+)_/);
    return exlazMatch ? exlazMatch[1] : '215991204';
  }

  async convertLink(
    jumpUrl: string,
    config: LazadaConfig,
  ): Promise<string | null> {
    try {
      const subIdKey = 'subId_VN_215991204_1774368970657_6';
      const res = await fetch(ADSENSE_CONVERT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: config.cookie,
          'User-Agent': WEB_USER_AGENT,
          Origin: 'https://adsense.lazada.vn',
          Referer: 'https://adsense.lazada.vn/index.htm',
        },
        body: JSON.stringify({ jumpUrl, subIdTemplateKey: subIdKey }),
        signal: AbortSignal.timeout(10000),
      });
      const json = (await res.json()) as {
        success?: boolean;
        data?: { shortLink?: string };
      };
      return json.data?.shortLink || null;
    } catch (err) {
      this.logger.warn(`Convert link failed: ${err.message}`);
      return null;
    }
  }

  /**
   * Convert all products that don't have a short affiliate link yet
   */
  async convertPendingLinks(): Promise<number> {
    const config = await this.getActiveConfig();
    if (!config) return 0;

    // Find products without short link (c.lazada.vn)
    const pending = await this.productRepo
      .createQueryBuilder('p')
      .where(
        "p.affiliate_link NOT LIKE '%c.lazada.vn%' OR p.affiliate_link IS NULL",
      )
      .andWhere('p.link IS NOT NULL')
      .orderBy('p.id', 'ASC')
      .limit(100) // batch of 100
      .getMany();

    let converted = 0;
    for (const product of pending) {
      const shortLink = await this.convertLink(product.link, config);
      if (shortLink) {
        await this.productRepo.update(product.id, { affiliateLink: shortLink });
        converted++;
      }
      // Rate limit: 300ms between conversions
      await new Promise((r) => setTimeout(r, 300));
    }

    this.logger.log(`Converted ${converted}/${pending.length} links`);
    return converted;
  }

  async syncAll(): Promise<{
    campaigns: { name: string; count: number }[];
    total: number;
  }> {
    const config = await this.getActiveConfig();
    if (!config) throw new NotFoundException('No active Lazada config');

    const validate = await this.validateConfig(config);
    if (!validate.valid) {
      this.logger.error(`Lazada cookie invalid: ${validate.message}`);
      throw new Error(`Cookie invalid: ${validate.message}`);
    }

    const results: { name: string; count: number }[] = [];
    let total = 0;

    for (const campaign of config.campaigns) {
      this.logger.log(`Syncing campaign: ${campaign.name}`);
      try {
        const count = await this.syncCampaign(
          campaign.activityId,
          campaign.productGroupId,
          campaign.name,
          config,
        );
        results.push({ name: campaign.name, count });
        total += count;
      } catch (err) {
        this.logger.error(`Campaign ${campaign.name} failed: ${err.message}`);
        results.push({ name: campaign.name, count: -1 });
      }

      // 1s between campaigns
      await new Promise((r) => setTimeout(r, 1000));
    }

    // Update last synced
    config.lastSyncedAt = new Date();
    await this.configRepo.save(config);

    this.logger.log(
      `Lazada sync complete: ${total} products across ${results.length} campaigns`,
    );

    // Convert links in background (don't block response)
    this.convertPendingLinks().catch((err) => {
      this.logger.error(`Link conversion failed: ${err.message}`);
    });

    return { campaigns: results, total };
  }

  // ========================================
  // PUBLIC QUERIES
  // ========================================

  async getProducts(opts: {
    campaign?: string;
    page?: number;
    limit?: number;
    minCommission?: number;
    maxPrice?: number;
    minPrice?: number;
    search?: string;
  }): Promise<{
    products: LazadaProduct[];
    total: number;
    page: number;
    limit: number;
  }> {
    const page = opts.page || 1;
    const limit = Math.min(opts.limit || 20, 100);

    // Build WHERE conditions with positional params ($1, $2, ...)
    const conditions: string[] = [];
    const paramValues: unknown[] = [];
    let idx = 1;

    if (opts.campaign) {
      conditions.push(`p.campaign_id = $${idx++}`);
      paramValues.push(opts.campaign);
    }
    if (opts.minCommission) {
      conditions.push(
        `CAST(REPLACE(p.commission, '%', '') AS NUMERIC) >= $${idx++}`,
      );
      paramValues.push(opts.minCommission);
    }
    if (opts.maxPrice) {
      conditions.push(
        `CAST(REPLACE(p.price, ',', '') AS NUMERIC) <= $${idx++}`,
      );
      paramValues.push(opts.maxPrice);
    }
    if (opts.minPrice) {
      conditions.push(
        `CAST(REPLACE(p.price, ',', '') AS NUMERIC) >= $${idx++}`,
      );
      paramValues.push(opts.minPrice);
    }
    if (opts.search) {
      conditions.push(`LOWER(p.title) LIKE LOWER($${idx++})`);
      paramValues.push(`%${opts.search}%`);
    }

    const where =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Count unique products
    const countResult = await this.productRepo.query(
      `SELECT COUNT(*) FROM (SELECT DISTINCT ON (p.item_id) p.id FROM lazada_products p ${where}) sub`,
      paramValues,
    );
    const total = parseInt(countResult[0]?.count || '0', 10);

    // Fetch deduplicated rows
    const rows = await this.productRepo.query(
      `SELECT DISTINCT ON (sub.item_id) sub.* FROM (
        SELECT p.* FROM lazada_products p ${where}
      ) sub
      ORDER BY sub.item_id, sub.synced_at DESC`,
      paramValues,
    );

    // Sort by price ASC and paginate in JS
    const offsetVal = (page - 1) * limit;
    const sorted = rows.sort(
      (a: Record<string, unknown>, b: Record<string, unknown>) => {
        const priceA = parseInt(String(a.price || '0').replace(/,/g, ''), 10);
        const priceB = parseInt(String(b.price || '0').replace(/,/g, ''), 10);
        return priceA - priceB;
      },
    );

    const paginated = sorted.slice(offsetVal, offsetVal + limit);

    // Map to entity-like objects
    const products = paginated.map((r: Record<string, unknown>) => ({
      id: r.id,
      itemId: r.item_id,
      campaignId: r.campaign_id,
      activityId: r.activity_id,
      title: r.title,
      price: r.price,
      discountPercent: r.discount_percent,
      commission: r.commission,
      soldCount: r.sold_count,
      link: r.link,
      affiliateLink: r.affiliate_link,
      imageUrl: r.image_url,
      rawData: r.raw_data,
      syncedAt: r.synced_at,
    }));

    return {
      products: products as unknown as LazadaProduct[],
      total,
      page,
      limit,
    };
  }

  async getProductByItemId(itemId: string): Promise<LazadaProduct> {
    const product = await this.productRepo.findOne({ where: { itemId } });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async convertLinkPublic(jumpUrl: string): Promise<string | null> {
    const config = await this.getActiveConfig();
    if (!config) return null;
    return this.convertLink(jumpUrl, config);
  }

  async updateAffiliateLink(id: number, shortLink: string): Promise<void> {
    await this.productRepo.update(id, { affiliateLink: shortLink });
  }

  async getCampaigns(): Promise<{ name: string; count: number }[]> {
    const results = await this.productRepo
      .createQueryBuilder('p')
      .select('p.campaign_id', 'name')
      .addSelect('COUNT(*)', 'count')
      .groupBy('p.campaign_id')
      .orderBy('count', 'DESC')
      .getRawMany();

    return results.map((r) => ({ name: r.name, count: parseInt(r.count, 10) }));
  }

  async getStats(): Promise<Record<string, unknown>> {
    const config = await this.getConfig();
    const totalProducts = await this.productRepo.count();
    const campaigns = await this.getCampaigns();

    return {
      totalProducts,
      campaigns,
      lastSyncedAt: config?.lastSyncedAt || null,
      configActive: config?.isActive || false,
      campaignCount: config?.campaigns?.length || 0,
    };
  }

  // ========================================
  // CRON: Auto sync every 6 hours
  // ========================================

  @Cron('0 */6 * * *')
  async handleAutoSync() {
    if (!shouldRunSchedulers()) {
      return;
    }

    this.logger.log('Starting auto Lazada sync...');
    try {
      const result = await this.syncAll();
      this.logger.log(`Auto sync done: ${result.total} products`);
    } catch (err) {
      this.logger.error(`Auto sync failed: ${err.message}`);
      // TODO: Alert Telegram admin if cookie expired
    }
  }
}
