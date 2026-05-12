import { Injectable } from '@nestjs/common';
import { ShopeeConfigService } from './services/shopee-config.service';
import { ShopeeLinkService } from './services/shopee-link.service';
import { ShopeeOrderSyncService } from './services/shopee-order-sync.service';
import { ShopeeQueryService } from './services/shopee-query.service';
import { ShopeePriceService } from './services/shopee-price.service';
import { ShopeeTestService } from './services/shopee-test.service';
import { CreateShopeeConfigDto } from './dto/create-shopee-config.dto';
import { UpdateShopeeConfigDto } from './dto/update-shopee-config.dto';
import { ShopeeConfig } from './entities/shopee-config.entity';

/**
 * ShopeeService — Facade
 *
 * Delegates to focused sub-services while keeping the same public API
 * that all controllers depend on. No controller changes required.
 *
 * Sub-services:
 *  - ShopeeConfigService:     CRUD, encoding, verification, signature
 *  - ShopeeLinkService:       Affiliate link generation (single/batch/Facebook)
 *  - ShopeeOrderSyncService:  Order syncing, saving, coin credits
 *  - ShopeeQueryService:      Order queries, stats, commission stats
 *  - ShopeePriceService:      Price history proxy
 *  - ShopeeTestService:       Simulation & inject endpoints
 *  - ShopeeHealthService:     Cookie health cron (standalone, no facade needed)
 *  - ShopeeAlertService:      Telegram admin alerts (used by other services)
 */
@Injectable()
export class ShopeeService {
  constructor(
    private readonly configService: ShopeeConfigService,
    private readonly linkService: ShopeeLinkService,
    private readonly orderSyncService: ShopeeOrderSyncService,
    private readonly queryService: ShopeeQueryService,
    private readonly priceService: ShopeePriceService,
    private readonly testService: ShopeeTestService,
  ) {}

  // ===== Config CRUD (delegated to ShopeeConfigService) =====

  toSafeResponse(config: ShopeeConfig) {
    return this.configService.toSafeResponse(config);
  }

  create(dto: CreateShopeeConfigDto) {
    return this.configService.create(dto);
  }

  findAll() {
    return this.configService.findAll();
  }

  findOne(id: number) {
    return this.configService.findOne(id);
  }

  findByRegion(region: string) {
    return this.configService.findByRegion(region);
  }

  findByRegionInternal(region: string) {
    return this.configService.findByRegionInternal(region);
  }

  update(id: number, dto: UpdateShopeeConfigDto) {
    return this.configService.update(id, dto);
  }

  remove(id: number) {
    return this.configService.remove(id);
  }

  verifyCredentials(id: number) {
    return this.configService.verifyCredentials(id);
  }

  generateSignature(
    partnerId: string,
    partnerKey: string,
    apiPath: string,
    timestamp: number,
    accessToken?: string,
    shopId?: string,
  ) {
    return this.configService.generateSignature(
      partnerId,
      partnerKey,
      apiPath,
      timestamp,
      accessToken,
      shopId,
    );
  }

  // ===== Link Generation (delegated to ShopeeLinkService) =====

  generateAffiliateLink(
    region: string,
    originalLink: string,
    userRefCode: string,
    platformName?: string,
    subId3?: string,
    subId4?: string,
    subId5?: string,
  ) {
    return this.linkService.generateAffiliateLink(
      region,
      originalLink,
      userRefCode,
      platformName,
      subId3,
      subId4,
      subId5,
    );
  }

  generateAffiliateLinkForFacebook(
    region: string,
    originalLink: string,
    subId1?: string,
    subId2?: string,
  ) {
    return this.linkService.generateAffiliateLinkForFacebook(
      region,
      originalLink,
      subId1,
      subId2,
    );
  }

  generateAffiliateLinksBatch(
    region: string,
    links: string[],
    userRefCode: string,
    platformName?: string,
  ) {
    return this.linkService.generateAffiliateLinksBatch(
      region,
      links,
      userRefCode,
      platformName,
    );
  }

  // ===== Order Sync (delegated to ShopeeOrderSyncService) =====

  syncOrders(region: string, startDate: Date, endDate: Date) {
    return this.orderSyncService.syncOrders(region, startDate, endDate);
  }

  fetchAffiliateOrders(
    region: string,
    options?: {
      subId?: string;
      orderSn?: string;
      pageNum?: number;
      pageSize?: number;
    },
  ) {
    return this.orderSyncService.fetchAffiliateOrders(region, options);
  }

  /* eslint-disable @typescript-eslint/no-explicit-any */
  saveAffiliateOrders(
    region: string,
    shopeeOrders: any[],
    userId?: number,
    skipNotifications?: boolean,
  ) {
    return this.orderSyncService.saveAffiliateOrders(
      region,
      shopeeOrders,
      userId,
      skipNotifications,
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */

  syncOrdersByUser(region: string, userRefCode: string, userId: number) {
    return this.orderSyncService.syncOrdersByUser(region, userRefCode, userId);
  }

  syncAllOrders(region: string, platformName?: string, maxPages?: number) {
    return this.orderSyncService.syncAllOrders(region, platformName, maxPages);
  }

  getOrderDetail(region: string, orderSn: string) {
    return this.orderSyncService.getOrderDetail(region, orderSn);
  }

  // ===== Queries & Stats (delegated to ShopeeQueryService) =====

  fetchCommissionRates(region: string) {
    return this.queryService.fetchCommissionRates(region);
  }

  getOrderStats(region: string, startDate: Date, endDate: Date) {
    return this.queryService.getOrderStats(region, startDate, endDate);
  }

  findOrdersByUser(userId: number, page?: number, limit?: number) {
    return this.queryService.findOrdersByUser(userId, page, limit);
  }

  getOrders(
    region: string,
    options?: {
      userId?: number;
      subId1?: string;
      subId2?: string;
      status?: string;
      startDate?: Date;
      endDate?: Date;
      page?: number;
      limit?: number;
    },
  ) {
    return this.queryService.getOrders(region, options);
  }

  getOrdersByRefCode(
    region: string,
    userRefCode: string,
    options?: {
      status?: string;
      startDate?: Date;
      endDate?: Date;
      page?: number;
      limit?: number;
    },
  ) {
    return this.queryService.getOrdersByRefCode(region, userRefCode, options);
  }

  getCommissionStats(
    region: string,
    options?: {
      userId?: number;
      subId1?: string;
      subId2?: string;
      startDate?: Date;
      endDate?: Date;
    },
  ) {
    return this.queryService.getCommissionStats(region, options);
  }

  getCommissionStatsByRefCode(
    region: string,
    userRefCode: string,
    options?: { startDate?: Date; endDate?: Date },
  ) {
    return this.queryService.getCommissionStatsByRefCode(
      region,
      userRefCode,
      options,
    );
  }

  // ===== Price History (delegated to ShopeePriceService) =====

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetchPriceHistory(url: string): Promise<any> {
    return this.priceService.fetchPriceHistory(url);
  }

  // ===== Test / Simulation (delegated to ShopeeTestService) =====

  /* eslint-disable @typescript-eslint/no-explicit-any */
  injectRealShopeeData(
    rawShopeeData: any[],
    targetUserId: number,
    region?: string,
    skipNotifications?: boolean,
  ) {
    return this.testService.injectRealShopeeData(
      rawShopeeData,
      targetUserId,
      region,
      skipNotifications,
    );
  }

  simulateShopeeSync(
    region?: string,
    scenario?: 'mixed' | 'all_completed' | 'all_pending',
    userIds?: number[],
  ) {
    return this.testService.simulateShopeeSync(region, scenario, userIds);
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */

  simulateCompleteOrders(
    region?: string,
    userIds?: number[],
    limit?: number,
    skipNotifications?: boolean,
  ) {
    return this.testService.simulateCompleteOrders(
      region,
      userIds,
      limit,
      skipNotifications,
    );
  }

  sendInjectSummaryNotification(userId: number) {
    return this.testService.sendInjectSummaryNotification(userId);
  }
}
