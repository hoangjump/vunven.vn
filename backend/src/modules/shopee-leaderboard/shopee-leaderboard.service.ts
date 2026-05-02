import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ShopeeLbSnapshot } from './entities/shopee-lb-snapshot.entity';
import { ShopeeLbProduct } from './entities/shopee-lb-product.entity';
import { ShopeeLbShop } from './entities/shopee-lb-shop.entity';
import { ShopeeLbProductTracking } from './entities/shopee-lb-product-tracking.entity';
import { ShopeeLbDailySummary } from './entities/shopee-lb-daily-summary.entity';
import { SubmitLeaderboardDto } from './dto/submit-leaderboard.dto';

@Injectable()
export class ShopeeLeaderboardService {
  private readonly logger = new Logger(ShopeeLeaderboardService.name);

  constructor(
    @InjectRepository(ShopeeLbSnapshot)
    private readonly snapshotRepo: Repository<ShopeeLbSnapshot>,
    @InjectRepository(ShopeeLbProduct)
    private readonly productRepo: Repository<ShopeeLbProduct>,
    @InjectRepository(ShopeeLbShop)
    private readonly shopRepo: Repository<ShopeeLbShop>,
    @InjectRepository(ShopeeLbProductTracking)
    private readonly trackingRepo: Repository<ShopeeLbProductTracking>,
    @InjectRepository(ShopeeLbDailySummary)
    private readonly dailySummaryRepo: Repository<ShopeeLbDailySummary>,
  ) {}

  /**
   * Parse commission string "12,5%" → 12.5
   */
  private parseCommission(value: string | undefined | null): number {
    if (!value) return 0;
    return parseFloat(String(value).replace(',', '.').replace('%', '')) || 0;
  }

  /**
   * Save snapshot from extension data
   */
  async saveSnapshot(dto: SubmitLeaderboardDto, userId: number) {
    // 1. Insert snapshot
    const snapshot = this.snapshotRepo.create({
      leaderboardType: dto.leaderboardType,
      timeWindow: dto.timeWindow,
      channel: dto.channel || 'All',
      categoryId: dto.categoryId || null,
      categoryName: dto.categoryName || null,
      totalOffers: dto.offers.length,
      rawResponse: { offers: dto.offers },
      source: 'chrome_extension_admin',
      submittedBy: userId,
      crawledAt: dto.crawledAt ? new Date(dto.crawledAt) : new Date(),
    });
    const saved = await this.snapshotRepo.save(snapshot);
    this.logger.log(
      `Snapshot created: ${saved.id}, ${dto.offers.length} offers`,
    );

    // 2. Insert products (bulk)
    const MONEY_DIV = 100000;
    const products: Partial<ShopeeLbProduct>[] = dto.offers.map(
      (offer: Record<string, unknown>, index: number) => {
        // detail can be JSON string from Shopee or parsed object
        let detail: Record<string, unknown> = {};
        if (typeof offer.detail === 'string') {
          try {
            detail = JSON.parse(offer.detail);
          } catch {
            detail = {};
          }
        } else if (offer.detail && typeof offer.detail === 'object') {
          detail = offer.detail as Record<string, unknown>;
        }

        const itemRating = (detail.itemRating ||
          detail.item_rating ||
          {}) as Record<string, unknown>;
        const tierVariations = (detail.tierVariations ||
          detail.tier_variations ||
          []) as Record<string, unknown>[];
        const camp = (offer.invitedCampaignOfferCard || {}) as Record<
          string,
          unknown
        >;
        const protection = (offer.sellerCommissionProtectionInfo ||
          {}) as Record<string, unknown>;
        const decreasing = (offer.lowerSellerCommissionRateInfo ||
          {}) as Record<string, unknown>;

        const sellerPct = this.parseCommission(
          offer.sellerCommissionRate as string,
        );
        const defaultPct = this.parseCommission(
          offer.defaultCommissionRate as string,
        );

        // Price: Shopee returns price × 100,000
        const rawPrice = Number(
          detail.price || detail.priceMin || detail.price_min || 0,
        );
        const currentPrice =
          rawPrice > 100000 ? Math.round(rawPrice / MONEY_DIV) : rawPrice;
        const rawPriceOrig = Number(
          detail.priceBeforeDiscount || detail.price_before_discount || 0,
        );
        const priceOriginal =
          rawPriceOrig > 100000
            ? Math.round(rawPriceOrig / MONEY_DIV)
            : rawPriceOrig;
        const rawPriceMin = Number(detail.priceMin || detail.price_min || 0);
        const priceMin =
          rawPriceMin > 100000
            ? Math.round(rawPriceMin / MONEY_DIV)
            : rawPriceMin;
        const rawPriceMax = Number(detail.priceMax || detail.price_max || 0);
        const priceMax =
          rawPriceMax > 100000
            ? Math.round(rawPriceMax / MONEY_DIV)
            : rawPriceMax;

        const soldPeriod = Number(offer.sold || 0);
        const ratingCounts = (itemRating.ratingCount ||
          itemRating.rating_count ||
          []) as number[];

        const variantCount = tierVariations
          .filter((t: Record<string, unknown>) => t.name)
          .reduce(
            (a: number, t: Record<string, unknown>) =>
              a + ((t.options as unknown[])?.length || 0),
            0,
          );

        return {
          snapshotId: saved.id,
          itemId: String(offer.itemId || detail.itemid || ''),
          shopId: String(offer.shopId || detail.shopid || ''),
          rankPosition: index + 1,
          name: String(detail.name || offer.name || ''),
          brand: (detail.brand as string) || null,
          categoryId: String(detail.catid || dto.categoryId || ''),
          imageUrl: (detail.image as string) || null,
          productLink: (offer.productLink as string) || null,
          affiliateLink: (offer.longLink as string) || null,
          price: currentPrice || null,
          priceMin: priceMin || null,
          priceMax: priceMax || null,
          priceOriginal: priceOriginal || null,
          discountPercent: Number(
            detail.rawDiscount || detail.raw_discount || 0,
          ),
          soldPeriod,
          soldHistorical: Number(
            detail.historicalSold || detail.historical_sold || 0,
          ),
          soldHistoricalText:
            (detail.historicalSoldText as string) ||
            (detail.sold_text as string) ||
            null,
          commissionSeller: (offer.sellerCommissionRate as string) || null,
          commissionSellerPct: sellerPct || null,
          commissionDefault: (offer.defaultCommissionRate as string) || null,
          commissionDefaultPct: defaultPct || null,
          commissionMax: (offer.maxCommissionRate as string) || null,
          commissionCampaignRate: (camp.shopCommissionRate as string) || null,
          commissionCampaignHigher: Boolean(camp.higherCommission),
          commissionProtected: Boolean(protection.commissionId),
          commissionProtectedUntil:
            Number(protection.protectionEndTime) || null,
          commissionDecreasing: Boolean(decreasing.commissionId),
          commissionDecreasingTo:
            (decreasing.defaultCommissionRateDecreaseTo as string) || null,
          ratingStar:
            Number(
              offer.ratingStar ||
                itemRating.ratingStar ||
                itemRating.rating_star,
            ) || null,
          ratingTotal: ratingCounts.reduce(
            (a: number, b: number) => a + (b || 0),
            0,
          ),
          shopName: ((detail.shopName || detail.shop_name) as string) || null,
          shopRating: Number(detail.shopRating || detail.shop_rating) || null,
          shopLocation:
            ((detail.shopLocation || detail.shop_location) as string) || null,
          shopIsOfficial: Boolean(
            detail.isOfficialShop || detail.is_official_shop,
          ),
          shopIsVerified: Boolean(
            detail.shopeeVerified || detail.shopee_verified,
          ),
          isFreeSample: Boolean(offer.isFreeSample),
          isFlashSale: Boolean(detail.isOnFlashSale || detail.flash_sale),
          hasFreeShipping: Boolean(
            detail.showFreeShipping || detail.show_free_shipping,
          ),
          hasVideo: Boolean(
            (detail.videoInfoList as unknown[])?.length ||
            (detail.video_info_list as unknown[])?.length,
          ),
          hasVoucher: Boolean(detail.voucherInfo || detail.voucher_info),
          hasBundleDeal: Boolean(
            detail.bundleDealInfo || detail.bundle_deal_info,
          ),
          hasAddonDeal: Boolean(
            detail.addOnDealInfo || detail.add_on_deal_info,
          ),
          productCreatedAt: Number(detail.ctime) || null,
          productAgeDays: detail.ctime
            ? Math.floor((Date.now() / 1000 - Number(detail.ctime)) / 86400)
            : null,
          likedCount: Number(detail.likedCount || detail.liked_count || 0),
          commentCount: Number(detail.cmtCount || detail.cmt_count || 0),
          stock: Number(detail.stock || 0),
          variantCount,
          estRevenue:
            sellerPct > 0 && currentPrice > 0
              ? Math.round((currentPrice * soldPeriod * sellerPct) / 100)
              : 0,
          rawOffer: offer,
        };
      },
    );

    if (products.length > 0) {
      await this.productRepo.save(products);
    }

    // 3. Upsert shops — parse detail for shop info
    const shopMap = new Map<string, Record<string, unknown>>();
    for (const offer of dto.offers) {
      const shopId = String(offer.shopId || '');
      if (!shopId || shopMap.has(shopId)) continue;
      let det: Record<string, unknown> = {};
      if (typeof offer.detail === 'string') {
        try {
          det = JSON.parse(offer.detail);
        } catch {
          /* */
        }
      } else if (offer.detail) {
        det = offer.detail as Record<string, unknown>;
      }
      shopMap.set(shopId, det);
    }
    for (const [shopId, det] of shopMap) {
      const shopName = ((det.shopName || det.shop_name) as string) || null;
      const shopLoc =
        ((det.shopLocation || det.shop_location) as string) || null;
      const isOff = Boolean(det.isOfficialShop || det.is_official_shop);
      const rating = Number(det.shopRating || det.shop_rating) || null;
      const existing = await this.shopRepo.findOne({ where: { shopId } });
      if (existing) {
        if (shopName) existing.shopName = shopName;
        if (shopLoc) existing.shopLocation = shopLoc;
        if (isOff) existing.isOfficial = true;
        if (rating) existing.lastRating = rating;
        existing.totalAppearances += 1;
        existing.lastSeenAt = new Date();
        await this.shopRepo.save(existing);
      } else {
        await this.shopRepo.save(
          this.shopRepo.create({
            shopId,
            shopName,
            shopLocation: shopLoc,
            isOfficial: isOff,
            lastRating: rating,
            totalAppearances: 1,
            totalProductsSeen: 1,
          }),
        );
      }
    }

    // 4. Upsert product tracking
    for (const [index, offer] of dto.offers.entries()) {
      const itemId = String(offer.itemId || '');
      if (!itemId) continue;
      const price = (offer.price ||
        (offer.detail as Record<string, unknown>)?.price ||
        {}) as Record<string, unknown>;
      const sales = (offer.sales || {}) as Record<string, unknown>;
      const currentPrice = Number(price.current || offer.price || 0);
      const soldPeriod = Number(sales.period || offer.sold || 0);
      const today = new Date().toISOString().split('T')[0];

      const existing = await this.trackingRepo.findOne({ where: { itemId } });
      if (existing) {
        existing.name = String(
          offer.name ||
            (offer.detail as Record<string, unknown>)?.name ||
            existing.name,
        );
        existing.currentPrice = currentPrice || existing.currentPrice;
        if (
          currentPrice &&
          (!existing.lowestPrice || currentPrice < existing.lowestPrice)
        )
          existing.lowestPrice = currentPrice;
        if (
          currentPrice &&
          (!existing.highestPrice || currentPrice > existing.highestPrice)
        )
          existing.highestPrice = currentPrice;
        existing.currentSoldPeriod = soldPeriod;
        if (soldPeriod > existing.maxSoldPeriod)
          existing.maxSoldPeriod = soldPeriod;
        existing.currentCommission =
          (offer.sellerCommissionRate as string) ||
          (((offer.commission || {}) as Record<string, unknown>)
            .seller as string) ||
          existing.currentCommission;
        const rank = index + 1;
        if (!existing.bestRank || rank < existing.bestRank)
          existing.bestRank = rank;
        existing.totalAppearances += 1;
        if (dto.leaderboardType.includes('BestSelling'))
          existing.appearancesBestSelling += 1;
        if (dto.leaderboardType.includes('Trending'))
          existing.appearancesTrending += 1;
        existing.lastSeenAt = new Date();
        // Append to rank history (keep last 100)
        const rh = (existing.rankHistory as unknown[]) || [];
        rh.push({
          date: today,
          rank,
          type: dto.leaderboardType,
          tw: dto.timeWindow,
        });
        existing.rankHistory = rh.slice(-100);
        await this.trackingRepo.save(existing);
      } else {
        await this.trackingRepo.save(
          this.trackingRepo.create({
            itemId,
            shopId: String(offer.shopId || ''),
            name: String(offer.name || ''),
            currentPrice: currentPrice || null,
            lowestPrice: currentPrice || null,
            highestPrice: currentPrice || null,
            currentSoldPeriod: soldPeriod,
            maxSoldPeriod: soldPeriod,
            currentCommission: (offer.sellerCommissionRate as string) || null,
            bestRank: index + 1,
            totalAppearances: 1,
            appearancesBestSelling: dto.leaderboardType.includes('BestSelling')
              ? 1
              : 0,
            appearancesTrending: dto.leaderboardType.includes('Trending')
              ? 1
              : 0,
            rankHistory: [
              {
                date: today,
                rank: index + 1,
                type: dto.leaderboardType,
                tw: dto.timeWindow,
              },
            ],
          }),
        );
      }
    }

    // 5. Compute analytics
    const analytics = this.computeAnalytics(products);
    await this.snapshotRepo.update(saved.id, { analytics });

    this.logger.log(
      `Snapshot ${saved.id} processed: ${products.length} products, ${shopMap.size} shops`,
    );
    return { snapshotId: saved.id, totalProducts: products.length, analytics };
  }

  private computeAnalytics(products: Partial<ShopeeLbProduct>[]) {
    const prices = products.map((p) => Number(p.price)).filter((p) => p > 0);
    const commissions = products
      .map((p) => Number(p.commissionSellerPct))
      .filter((c) => c > 0);
    const soldArr = products
      .map((p) => Number(p.soldPeriod))
      .filter((s) => s > 0);

    return {
      totalProducts: products.length,
      avgPrice: prices.length
        ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length)
        : 0,
      avgCommission: commissions.length
        ? +(
            commissions.reduce((a, b) => a + b, 0) / commissions.length
          ).toFixed(2)
        : 0,
      totalSold: soldArr.reduce((a, b) => a + b, 0),
      avgRating: +(
        products
          .map((p) => Number(p.ratingStar))
          .filter((r) => r > 0)
          .reduce((a, b) => a + b, 0) /
        (products.filter((p) => Number(p.ratingStar) > 0).length || 1)
      ).toFixed(2),
      officialShops: products.filter((p) => p.shopIsOfficial).length,
      flashSales: products.filter((p) => p.isFlashSale).length,
      freeShipping: products.filter((p) => p.hasFreeShipping).length,
      totalEstRevenue: products.reduce(
        (a, p) => a + Number(p.estRevenue || 0),
        0,
      ),
    };
  }

  async getLatestSnapshot(type?: string, timeWindow?: string) {
    const qb = this.snapshotRepo
      .createQueryBuilder('s')
      .orderBy('s.crawledAt', 'DESC')
      .limit(1);
    if (type) qb.andWhere('s.leaderboardType = :type', { type });
    if (timeWindow) qb.andWhere('s.timeWindow = :timeWindow', { timeWindow });
    const snapshot = await qb.getOne();
    if (!snapshot) return null;
    const products = await this.productRepo.find({
      where: { snapshotId: snapshot.id },
      order: { rankPosition: 'ASC' },
    });
    return { snapshot, products };
  }

  async getHistory(limit = 20) {
    return this.snapshotRepo.find({
      order: { crawledAt: 'DESC' },
      take: limit,
      select: [
        'id',
        'leaderboardType',
        'timeWindow',
        'channel',
        'categoryId',
        'categoryName',
        'totalOffers',
        'analytics',
        'crawledAt',
      ],
    });
  }

  async getTopProducts(by: string = 'appearances', limit: number = 20) {
    const orderField =
      {
        appearances: 'total_appearances',
        streak: 'streak_days',
        sold: 'current_sold_period',
      }[by] || 'total_appearances';

    return this.trackingRepo
      .createQueryBuilder('t')
      .orderBy(`t.${orderField}`, 'DESC')
      .limit(limit)
      .getMany();
  }

  async getTopShops(limit: number = 20) {
    return this.shopRepo.find({
      order: { totalAppearances: 'DESC' },
      take: limit,
    });
  }

  async getProductHistory(itemId: string) {
    return this.trackingRepo.findOne({ where: { itemId } });
  }

  async getNewArrivals(hours: number = 24) {
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);
    return this.trackingRepo
      .createQueryBuilder('t')
      .where('t.firstSeenAt > :since', { since })
      .orderBy('t.currentSoldPeriod', 'DESC')
      .limit(50)
      .getMany();
  }

  async queryProducts(query: {
    snapshotId?: string;
    shopId?: string;
    minPrice?: number;
    maxPrice?: number;
    minSold?: number;
    minCommission?: number;
    location?: string;
    isOfficial?: boolean;
    sortBy?: string;
    sortOrder?: 'ASC' | 'DESC';
    limit?: number;
    page?: number;
  }) {
    const qb = this.productRepo.createQueryBuilder('p');

    if (query.snapshotId) {
      qb.andWhere('p.snapshotId = :snapshotId', {
        snapshotId: query.snapshotId,
      });
    } else {
      // Default: latest snapshot
      const latest = await this.snapshotRepo.findOne({
        order: { crawledAt: 'DESC' },
      });
      if (latest)
        qb.andWhere('p.snapshotId = :snapshotId', { snapshotId: latest.id });
    }

    if (query.shopId)
      qb.andWhere('p.shopId = :shopId', { shopId: query.shopId });
    if (query.minPrice)
      qb.andWhere('p.price >= :minPrice', { minPrice: query.minPrice });
    if (query.maxPrice)
      qb.andWhere('p.price <= :maxPrice', { maxPrice: query.maxPrice });
    if (query.minSold)
      qb.andWhere('p.soldPeriod >= :minSold', { minSold: query.minSold });
    if (query.minCommission)
      qb.andWhere('p.commissionSellerPct >= :minComm', {
        minComm: query.minCommission,
      });
    if (query.location)
      qb.andWhere('p.shopLocation = :location', { location: query.location });
    if (query.isOfficial !== undefined)
      qb.andWhere('p.shopIsOfficial = :isOfficial', {
        isOfficial: query.isOfficial,
      });

    const sortField = query.sortBy || 'rankPosition';
    qb.orderBy(`p.${sortField}`, query.sortOrder || 'ASC');

    const limit = Math.min(query.limit || 50, 200);
    const page = query.page || 1;
    qb.skip((page - 1) * limit).take(limit);

    const [data, total] = await qb.getManyAndCount();
    return { data, total, page, limit };
  }
}
