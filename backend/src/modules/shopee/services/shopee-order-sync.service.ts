import { Injectable, Logger, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not, IsNull, In } from 'typeorm';
import { ShopeeConfig } from '../entities/shopee-config.entity';
import { ShopeeOrder } from '../entities/shopee-order.entity';
import { User } from '../../users/entities/user.entity';
import { CashbackTransaction } from '../../cashback/entities/cashback-transaction.entity';
import { TransactionStatus } from '@common/interfaces';
import { RankConfigService } from '../../platform-config/rank-config.service';
import { NotificationsService } from '../../notifications/notifications.service';
import { CoinsService } from '../../coins/coins.service';
import { ShopeeConfigService } from './shopee-config.service';
import { ShopeeAlertService } from './shopee-alert.service';
import { Collection } from '../../collections/entities/collection.entity';
import { UrlClickLog } from '../../url-shortener/entities/url-click-log.entity';

@Injectable()
export class ShopeeOrderSyncService {
  private readonly logger = new Logger(ShopeeOrderSyncService.name);

  constructor(
    @InjectRepository(ShopeeConfig)
    private configRepo: Repository<ShopeeConfig>,
    @InjectRepository(ShopeeOrder)
    private orderRepo: Repository<ShopeeOrder>,
    @InjectRepository(User)
    private userRepo: Repository<User>,
    @InjectRepository(CashbackTransaction)
    private cashbackTxRepo: Repository<CashbackTransaction>,
    @InjectRepository(Collection)
    private collectionRepo: Repository<Collection>,
    @InjectRepository(UrlClickLog)
    private clickLogRepo: Repository<UrlClickLog>,
    @Inject(forwardRef(() => RankConfigService))
    private rankConfigService: RankConfigService,
    private notificationsService: NotificationsService,
    private coinsService: CoinsService,
    private shopeeConfigService: ShopeeConfigService,
    private alertService: ShopeeAlertService,
  ) {}

  parseShopeeSubIds(utmContent?: string): {
    subId1: string | null;
    subId2: string | null;
    subId3: string | null;
    subId4: string | null;
    subId5: string | null;
  } {
    const normalized = (utmContent || '').trim();
    if (!normalized) {
      return {
        subId1: null,
        subId2: null,
        subId3: null,
        subId4: null,
        subId5: null,
      };
    }

    const legacyParts = normalized
      .split('----')
      .map((part) => part.trim())
      .filter((part) => part.length > 0);
    if (legacyParts.length > 0) {
      return {
        subId1: legacyParts[0] || null,
        subId2: legacyParts[1] || null,
        subId3: legacyParts[2] || null,
        subId4: legacyParts[3] || null,
        subId5: legacyParts[4] || null,
      };
    }

    const match = normalized.match(/^([^-]+)-([^-]+)(?:-(.*))?$/);
    if (!match) {
      return {
        subId1: normalized || null,
        subId2: null,
        subId3: null,
        subId4: null,
        subId5: null,
      };
    }

    const rawTail = match[3] || '';
    const tailParts = rawTail ? rawTail.split('-') : [];
    const trimmedTailParts = tailParts.map((part) => part.trim());
    const nonEmptyTailParts = trimmedTailParts.filter((part) => part.length > 0);

    let subId3: string | null = null;
    let subId4: string | null = null;
    let subId5: string | null = null;

    if (nonEmptyTailParts.length === 1) {
      subId3 = nonEmptyTailParts[0] || null;
    } else if (nonEmptyTailParts.length >= 3) {
      subId3 = tailParts[0]?.trim() || null;
      subId4 = tailParts[1]?.trim() || null;
      subId5 = tailParts[2]?.trim() || null;
    } else if (nonEmptyTailParts.length === 2) {
      subId3 = nonEmptyTailParts[0] || null;
      subId4 = nonEmptyTailParts[1] || null;
    } else if (tailParts.length > 0) {
      subId3 = tailParts[0]?.trim() || null;
      subId4 = tailParts[1]?.trim() || null;
      subId5 = tailParts[2]?.trim() || null;
    }

    return {
      subId1: match[1]?.trim() || null,
      subId2: match[2]?.trim() || null,
      subId3,
      subId4,
      subId5,
    };
  }

  /**
   * Main sync: fetch by sub_id=[VunVen] (platform name = sub_id1),
   * then auto-detect userId from utm_content's sub_id2 (referralCode).
   *
   * ĐÃ FIX: Trước đây sync per-user bằng sub_id=[refCode] nhưng Shopee API
   * chỉ filter sub_id1 → miss orders có refCode ở sub_id2.
   *
   * Giải pháp: Fetch tất cả orders của platform (sub_id1=VunVen),
   * dùng early termination khi gặp orders đã có trong DB để tối ưu.
   */
  async syncOrders(
    region: string,
    startDate: Date,
    endDate: Date,
  ): Promise<{
    success: boolean;
    synced: number;
    message: string;
  }> {
    const config = await this.configRepo.findOne({ where: { region } });
    if (!config) {
      return { success: false, synced: 0, message: 'Config not found' };
    }

    await this.configRepo.update(config.id, {
      lastSyncStatus: 'in_progress',
    });

    try {
      let synced = 0;
      let created = 0;
      let updated = 0;

      if (config.integrationMethod === 'cookie') {
        if (!config.cookies) {
          throw new Error('Cookies not configured');
        }

        this.logger.log(
          `Syncing orders for ${region} using cookies API (smart bulk)...`,
        );

        // Step 1: Build refCode → userId map (1 query, nhẹ)
        const usersWithRefCode = await this.userRepo.find({
          where: { referralCode: Not(IsNull()) },
          select: ['userId', 'referralCode'],
        });
        const refCodeToUserId = new Map<string, number>();
        for (const u of usersWithRefCode) {
          if (u.referralCode && u.referralCode.trim()) {
            refCodeToUserId.set(u.referralCode.trim(), u.userId);
          }
        }
        this.logger.log(`[SmartSync] ${refCodeToUserId.size} users loaded`);

        // Step 2: Fetch orders by sub_id1=VunVen, page by page
        // Dùng early termination: nếu 1 page toàn orders cũ → dừng
        let pageNum = 1;
        const pageSize = 50;
        let hasMore = true;
        let consecutiveFullyExistingPages = 0;
        const MAX_FULLY_EXISTING_PAGES = 2; // Dừng sau 2 page liên tiếp toàn orders cũ
        const MAX_PAGES = 50; // Safety limit

        while (hasMore) {
          const result = await this.fetchAffiliateOrders(region, {
            // Không filter subId — Shopee API không support filter sub_id1 riêng
            // Fetch ALL orders, rồi filter bằng utm_content chứa 'VunVen'
            pageNum,
            pageSize,
          });

          if (!result.success || !result.data) {
            this.logger.warn(
              `[SmartSync] Failed to fetch page ${pageNum}: ${result.message}`,
            );
            break;
          }

          const checkouts = result.data.list || [];
          if (checkouts.length === 0) break;

          // Process page: auto-detect user from utm_content
          let pageCreated = 0;
          let pageUpdated = 0;

          for (const checkout of checkouts) {
            try {
              const utmContent = checkout.utm_content || '';
              const { subId1, subId2 } = this.parseShopeeSubIds(utmContent);

              if (subId1 !== 'VunVen') {
                continue;
              }

              const normalizedSubId2 = subId2 || undefined;

              let userId: number | undefined;
              if (normalizedSubId2) {
                userId = refCodeToUserId.get(normalizedSubId2.trim());
              }

              if (
                !userId &&
                normalizedSubId2 &&
                normalizedSubId2.startsWith('REF')
              ) {
                this.logger.debug(
                  `[SmartSync] No user for refCode: ${normalizedSubId2}`,
                );
              }

              const saveResult = await this.saveAffiliateOrders(
                region,
                [checkout],
                userId,
                true,
              );
              pageCreated += saveResult.created;
              pageUpdated += saveResult.updated;
            } catch (err) {
              this.logger.error(`[SmartSync] Error: ${err.message}`);
            }
          }

          created += pageCreated;
          updated += pageUpdated;

          // Early termination: nếu page này không có order mới → đã bắt kịp
          if (pageCreated === 0) {
            consecutiveFullyExistingPages++;
            if (consecutiveFullyExistingPages >= MAX_FULLY_EXISTING_PAGES) {
              this.logger.log(
                `[SmartSync] Early stop: ${consecutiveFullyExistingPages} pages fully existing, caught up`,
              );
              break;
            }
          } else {
            consecutiveFullyExistingPages = 0;
          }

          // Pagination check
          const totalCount = result.data.total_count || 0;
          if (pageNum * pageSize >= totalCount || checkouts.length < pageSize) {
            hasMore = false;
          } else {
            pageNum++;
          }

          if (pageNum > MAX_PAGES) {
            this.logger.log(
              `[SmartSync] Reached max pages limit (${MAX_PAGES})`,
            );
            break;
          }

          await new Promise((resolve) => setTimeout(resolve, 300));
        }

        synced = created + updated;
        this.logger.log(
          `[SmartSync] Done: ${pageNum} pages fetched, ${created} created, ${updated} updated`,
        );
      }

      if (config.integrationMethod === 'oauth') {
        if (!config.appId || !config.appSecret) {
          throw new Error('OAuth credentials not configured');
        }

        const decodedConfig = {
          ...config,
          appSecret: this.shopeeConfigService.decode(config.appSecret),
          accessToken: this.shopeeConfigService.decode(config.accessToken),
        };

        const timestamp = Math.floor(Date.now() / 1000);
        const path = '/api/v2/affiliate/order/list';
        const signature = this.shopeeConfigService.generateSignature(
          decodedConfig.appId,
          decodedConfig.appSecret,
          path,
          timestamp,
          decodedConfig.accessToken,
        );

        const url = `https://partner.shopeemall.com${path}`;
        const params = new URLSearchParams({
          partner_id: decodedConfig.appId,
          timestamp: timestamp.toString(),
          sign: signature,
          access_token: decodedConfig.accessToken,
          start_time: Math.floor(startDate.getTime() / 1000).toString(),
          end_time: Math.floor(endDate.getTime() / 1000).toString(),
          page_no: '1',
          page_size: '100',
        });

        this.logger.log(`Syncing orders for ${region} using OAuth API`);

        const response = await fetch(`${url}?${params.toString()}`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        });
        const data = await response.json();

        if (data.error) {
          throw new Error(data.message || 'API error');
        }

        synced = data.data?.orders?.length || 0;
      }

      await this.configRepo.update(config.id, {
        lastSyncAt: new Date(),
        lastSyncStatus: 'success',
        lastSyncError: null,
      });

      return {
        success: true,
        synced,
        message: `Synced ${synced} orders`,
      };
    } catch (error) {
      this.logger.error(`Sync orders failed: ${error.message}`);

      await this.configRepo.update(config.id, {
        lastSyncAt: new Date(),
        lastSyncStatus: 'failed',
        lastSyncError: error.message,
      });

      await this.alertService.sendAdminAlert(
        'Shopee Sync Failed',
        `Không thể sync orders.\n\nLỗi: ${error.message}`,
        region,
      );

      return {
        success: false,
        synced: 0,
        message: error.message,
      };
    }
  }

  async fetchAffiliateOrders(
    region: string,
    options: {
      subId?: string;
      orderSn?: string;
      pageNum?: number;
      pageSize?: number;
    } = {},
  ): Promise<{
    success: boolean;
    data?: {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      list: any[];
      total_count: number;
      page_num: number;
      page_size: number;
    };
    message: string;
  }> {
    try {
      const config = await this.configRepo.findOne({
        where: { region, isActive: true },
      });

      if (!config) {
        return {
          success: false,
          message: `Không tìm thấy cấu hình Shopee cho region: ${region}`,
        };
      }

      if (!config.cookies) {
        return {
          success: false,
          message: 'Chưa cấu hình cookies cho Shopee',
        };
      }

      const { subId, orderSn, pageNum = 1, pageSize = 50 } = options;
      const cookies = config.cookies;

      const params = new URLSearchParams({
        page_size: pageSize.toString(),
        page_num: pageNum.toString(),
        version: '1',
      });

      if (subId) {
        params.append('sub_id', `[${subId}]`);
      }

      if (orderSn) {
        params.append('order_sn', orderSn);
      }

      const url = `${config.affiliateBaseUrl}/api/v3/report/list?${params.toString()}`;

      this.logger.log(`Fetching Shopee orders: ${url}`);

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Cookie: cookies,
          accept: 'application/json, text/plain, */*',
          'accept-language': 'vi,en-GB;q=0.9,en;q=0.8',
          'affiliate-program-type': '1',
          dnt: '1',
          referer: `${config.affiliateBaseUrl}/report/conversion_report`,
          'sec-ch-ua':
            '"Microsoft Edge";v="143", "Chromium";v="143", "Not A(Brand";v="24"',
          'sec-ch-ua-mobile': '?0',
          'sec-ch-ua-platform': '"macOS"',
          'sec-fetch-dest': 'empty',
          'sec-fetch-mode': 'cors',
          'sec-fetch-site': 'same-origin',
          'user-agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0',
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        this.logger.error(
          `Shopee API error: ${response.status} - ${errorText.substring(0, 200)}`,
        );
        return {
          success: false,
          message: `Shopee API lỗi: ${response.status}`,
        };
      }

      const data = await response.json();

      if (data.code !== 0) {
        return {
          success: false,
          message: data.msg || 'Shopee API trả về lỗi',
        };
      }

      return {
        success: true,
        data: data.data,
        message: 'Lấy dữ liệu thành công',
      };
    } catch (error) {
      this.logger.error(`Fetch affiliate orders error: ${error.message}`);
      return {
        success: false,
        message: error.message,
      };
    }
  }

  /* eslint-disable @typescript-eslint/no-explicit-any */
  async saveAffiliateOrders(
    region: string,
    shopeeOrders: any[],
    userId?: number,
    skipNotifications: boolean = false,
  ): Promise<{
    created: number;
    updated: number;
    errors: string[];
  }> {
    let created = 0;
    let updated = 0;
    const errors: string[] = [];

    const newOrdersByUser = new Map<
      number,
      {
        orderSn: string;
        itemName: string;
        cashbackAmount: number;
        shopeeStatus: string;
      }[]
    >();

    const completedOrdersByUser = new Map<
      number,
      { orderSn: string; cashbackAmount: number }[]
    >();

    for (const checkout of shopeeOrders) {
      try {
        for (const order of checkout.orders || []) {
          for (const item of order.items || []) {
            const orderSn = order.order_sn;

            const modelId =
              item.model_id?.toString() || item.sku_id?.toString() || null;
            const existingOrder = await this.orderRepo.findOne({
              where: {
                region,
                orderSn,
                itemId: item.item_id,
                ...(modelId ? { modelId } : {}),
              },
            });

            const utmContent = checkout.utm_content || '';
            const { subId1, subId2, subId3 } = this.parseShopeeSubIds(
              utmContent,
            );

            let actualBuyerUserId: number | null = userId || null;
            let isCollectionOrder = false;
            let collectionOwnerId: number | null = null;

            if (subId3 && subId3.startsWith('COL')) {
              isCollectionOrder = true;
              const collectionId = parseInt(subId3.replace('COL', ''), 10);
              if (!isNaN(collectionId)) {
                const collectionBuyerInfo = await this.findCollectionBuyer(
                  collectionId,
                  new Date(checkout.purchase_time * 1000),
                );
                if (collectionBuyerInfo) {
                  collectionOwnerId = collectionBuyerInfo.ownerUserId;
                  if (collectionBuyerInfo.isSelfPurchase) {
                    // Owner buys through own collection — normal cashback, no bonus
                    actualBuyerUserId = collectionBuyerInfo.ownerUserId;
                    this.logger.log(
                      `[Collection] Self-purchase detected for COL${collectionId}, owner=${collectionOwnerId}`,
                    );
                  } else if (collectionBuyerInfo.buyerUserId) {
                    actualBuyerUserId = collectionBuyerInfo.buyerUserId;
                    this.logger.log(
                      `[Collection] Buyer found: ${actualBuyerUserId} for COL${collectionId}, owner=${collectionOwnerId}`,
                    );
                  } else {
                    // No buyer tracked — cashback unclaimed, owner still gets bonus
                    actualBuyerUserId = null;
                    this.logger.log(
                      `[Collection] No buyer tracked for COL${collectionId}, owner=${collectionOwnerId} gets bonus only`,
                    );
                  }
                }
              }
            }

            const totalItemsValue =
              checkout.orders?.reduce(
                (sum: number, o: any) =>
                  sum +
                  (o.items?.reduce(
                    (s: number, i: any) => s + (i.actual_amount || 0),
                    0,
                  ) || 0),
                0,
              ) || 1;
            const itemValueRatio = (item.actual_amount || 0) / totalItemsValue;

            const SHOPEE_MONEY_DIVISOR = 100000;
            const itemEstimatedCommission =
              ((checkout.estimated_total_commission || 0) * itemValueRatio) /
              SHOPEE_MONEY_DIVISOR;
            const itemActualCommission =
              ((checkout.gross_commission || 0) * itemValueRatio) /
              SHOPEE_MONEY_DIVISOR;

            let cashbackRatePercent: number;
            let userRankCode = 'trainee';

            if (existingOrder && Number(existingOrder.cashbackRate) > 0) {
              cashbackRatePercent = Number(existingOrder.cashbackRate);
            } else {
              let totalCompletedOrders = 0;
              if (actualBuyerUserId) {
                const userOrders = await this.orderRepo.count({
                  where: {
                    userId: actualBuyerUserId,
                    shopeeStatus: 'completed',
                  },
                });
                totalCompletedOrders = userOrders;
              }

              const rankConfig =
                await this.rankConfigService.getRankByOrders(
                  totalCompletedOrders,
                );
              userRankCode = rankConfig.code;

              cashbackRatePercent =
                this.rankConfigService.calculateWeightedCashback(rankConfig);

              this.logger.log(
                `[WeightedCashback] User ${actualBuyerUserId || 'unknown'} (${totalCompletedOrders} orders) -> ` +
                  `Rank: ${rankConfig.nameVi} -> Cashback: ${cashbackRatePercent}% ` +
                  `(Range: ${rankConfig.cashbackMinPercent}-${rankConfig.cashbackMaxPercent}%)` +
                  (isCollectionOrder ? ` [Collection: ${subId3}]` : ''),
              );
            }

            const itemCashback =
              itemEstimatedCommission * (cashbackRatePercent / 100);

            const orderData: Partial<ShopeeOrder> = {
              region,
              orderId: order.order_id,
              orderSn: order.order_sn,
              trackingId: checkout.click_id,

              subId1: subId1 || null,
              subId2: subId2 || null,
              subId3: subId3 || null,
              utmContent: utmContent,

              itemId: item.item_id,
              modelId: modelId,
              itemName: item.item_name,
              shopId: item.shop_id,
              shopName: item.shop_name,
              quantity: item.qty,

              itemPrice: (item.item_price || 0) / SHOPEE_MONEY_DIVISOR,
              orderAmount: (item.actual_amount || 0) / SHOPEE_MONEY_DIVISOR,
              currency: 'VND',

              commissionRate:
                ((item.platform_commission_rate || 0) +
                  (item.brand_commission_rate || 0)) /
                1000,
              estimatedCommission: itemEstimatedCommission,
              actualCommission: itemActualCommission,

              cashbackRate: cashbackRatePercent,
              cashbackAmount: itemCashback,

              shopeeStatus: this.mapShopeeOrderStatus(
                order.order_status,
                checkout.checkout_status,
              ),

              orderTime: new Date(checkout.purchase_time * 1000),
              completedTime: order.complete_time
                ? new Date(order.complete_time * 1000)
                : null,

              categoryId: item.global_category_lv1_id?.toString(),
              categoryName: item.global_category_lv1_name,

              userId: actualBuyerUserId,

              rawData: {
                checkout: {
                  checkout_id: checkout.checkout_id,
                  checkout_status: checkout.checkout_status,
                  checkout_status_app: checkout.checkout_status_app,
                  conversion_status: checkout.conversion_status,
                  user_status: checkout.user_status,
                  device: checkout.device,
                  attribution_type: checkout.attribution_type,
                  gross_commission: checkout.gross_commission,
                  capped_commission: checkout.capped_commission,
                  total_brand_commission: checkout.total_brand_commission,
                  estimated_total_commission:
                    checkout.estimated_total_commission,
                  affiliate_net_commission: checkout.affiliate_net_commission,
                  estimated_total_commission_with_mcn:
                    checkout.estimated_total_commission_with_mcn,
                },
                order: {
                  order_status: order.order_status,
                  display_order_status: order.display_order_status,
                  shopee_order_status: order.shopee_order_status,
                  cancel_reason: order.cancel_reason,
                  shop_type: order.shop_type,
                },
                item: {
                  item_status: item.item_status,
                  display_item_status: item.display_item_status,
                  affiliate_item_status: item.affiliate_item_status,
                  is_fraud: item.is_fraud,
                  fraud_reason: item.fraud_reason,
                  fraud_status: item.fraud_status,
                  item_commission: item.item_commission,
                  capped_brand_commission: item.capped_brand_commission,
                  platform_commission_rate: item.platform_commission_rate,
                  brand_commission_rate: item.brand_commission_rate,
                },
                calculated: {
                  itemValueRatio: itemValueRatio,
                  itemEstimatedCommission: itemEstimatedCommission,
                  itemActualCommission: itemActualCommission,
                  cashbackRatePercent: cashbackRatePercent,
                  itemCashback: itemCashback,
                  userRank: userRankCode,
                  isExistingRate: !!(
                    existingOrder && existingOrder.cashbackRate > 0
                  ),
                },
              },

              syncedAt: new Date(),
            };

            if (existingOrder) {
              const wasNotCompleted =
                existingOrder.shopeeStatus !== 'completed';
              const isNowCompleted = orderData.shopeeStatus === 'completed';
              const hasNotBeenCredited = !existingOrder.coinsCredited;
              const hasUserId = existingOrder.userId;

              await this.orderRepo.update(existingOrder.id, orderData);
              updated++;

              await this.syncToCashbackTransaction(
                orderData,
                existingOrder.orderSn,
              );

              if (
                wasNotCompleted &&
                isNowCompleted &&
                hasNotBeenCredited &&
                hasUserId
              ) {
                if (!completedOrdersByUser.has(existingOrder.userId)) {
                  completedOrdersByUser.set(existingOrder.userId, []);
                }
                completedOrdersByUser.get(existingOrder.userId)!.push({
                  orderSn: existingOrder.orderSn,
                  cashbackAmount: Number(existingOrder.cashbackAmount) || 0,
                });
                this.logger.log(
                  `[CoinCredit] Order ${existingOrder.orderSn} completed, will credit ${existingOrder.cashbackAmount} hạt gạo to user ${existingOrder.userId}`,
                );
              }
            } else {
              const newOrder = this.orderRepo.create(orderData);
              await this.orderRepo.save(newOrder);
              created++;

              await this.syncToCashbackTransaction(orderData);

              if (orderData.userId) {
                if (!newOrdersByUser.has(orderData.userId)) {
                  newOrdersByUser.set(orderData.userId, []);
                }
                newOrdersByUser.get(orderData.userId)!.push({
                  orderSn: orderData.orderSn,
                  itemName: orderData.itemName || 'Sản phẩm',
                  cashbackAmount: orderData.cashbackAmount || 0,
                  shopeeStatus: orderData.shopeeStatus || 'pending',
                });
              }

              // Collection referral bonus: owner gets 10% of commission
              if (
                isCollectionOrder &&
                collectionOwnerId &&
                orderData.cashbackAmount > 0
              ) {
                const isSelfPurchase = collectionOwnerId === actualBuyerUserId;
                if (!isSelfPurchase) {
                  try {
                    await this.processCollectionBonus(
                      collectionOwnerId,
                      orderData,
                      subId3 || '',
                    );
                    this.logger.log(
                      `[Collection] Bonus processed for owner ${collectionOwnerId}, order ${orderData.orderId}, ${subId3}`,
                    );
                  } catch (bonusError) {
                    this.logger.warn(
                      `[Collection] Bonus failed for order ${orderData.orderId}: ${bonusError.message}`,
                    );
                  }
                } else {
                  this.logger.log(
                    `[Collection] Skipped bonus for self-purchase order ${orderData.orderId}`,
                  );
                }
              }
            }
          }
        }
      } catch (error) {
        errors.push(`Order ${checkout.checkout_id}: ${error.message}`);
        this.logger.error(`Save order error: ${error.message}`);
      }
    }

    if (newOrdersByUser.size > 0 && !skipNotifications) {
      this.notificationsService
        .sendOrderSyncNotifications(newOrdersByUser)
        .catch((err) => {
          this.logger.warn(
            `Failed to send order notifications: ${err.message}`,
          );
        });
    } else if (skipNotifications && newOrdersByUser.size > 0) {
      this.logger.log(
        `[SaveOrders] Skipped notifications for ${newOrdersByUser.size} users (skipNotifications=true)`,
      );
    }

    if (completedOrdersByUser.size > 0) {
      this.processCoinCredits(completedOrdersByUser, skipNotifications).catch(
        (err) => {
          this.logger.warn(`Failed to process coin credits: ${err.message}`);
        },
      );
    }

    return { created, updated, errors };
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */

  async processCoinCredits(
    completedOrdersByUser: Map<
      number,
      { orderSn: string; cashbackAmount: number }[]
    >,
    skipNotifications: boolean = false,
  ): Promise<void> {
    const creditsByUser = new Map<
      number,
      { coinsAdded: number; newBalance: number; orderSns: string[] }
    >();

    for (const [userId, orders] of completedOrdersByUser.entries()) {
      try {
        const totalCashback = orders.reduce(
          (sum, o) => sum + (Number(o.cashbackAmount) || 0),
          0,
        );
        const orderSns = orders.map((o) => o.orderSn);

        if (totalCashback <= 0) continue;

        const config = await this.coinsService.getConfig();
        const coins = Math.floor(totalCashback / Number(config.cashbackRate));

        if (coins <= 0) continue;

        const referenceId =
          orderSns.length > 5
            ? `${orderSns.slice(0, 5).join(',')}...(+${orderSns.length - 5} more)`
            : orderSns.join(',');

        await this.coinsService.addCoins(userId, {
          coins,
          type: 'bonus',
          description: `Hạt gạo thưởng ${orderSns.length} đơn hàng hoàn thành`,
          referenceType: 'shopee_order',
          referenceId: referenceId.substring(0, 100),
        });

        await this.orderRepo.update(
          { orderSn: In(orderSns), userId },
          { coinsCredited: true, coinsCreditedAt: new Date() },
        );

        const newBalance = await this.coinsService.getBalance(userId);

        creditsByUser.set(userId, {
          coinsAdded: coins,
          newBalance,
          orderSns,
        });

        this.logger.log(
          `[CoinCredit] User ${userId}: +${coins} hạt gạo from ${orderSns.length} orders`,
        );
      } catch (error) {
        this.logger.error(
          `[CoinCredit] Failed for user ${userId}: ${error.message}`,
        );
      }
    }

    if (creditsByUser.size > 0 && !skipNotifications) {
      await this.notificationsService.sendBatchCoinCreditNotifications(
        creditsByUser,
      );
    } else if (skipNotifications && creditsByUser.size > 0) {
      this.logger.log(
        `[CoinCredit] Skipped notifications for ${creditsByUser.size} users (skipNotifications=true)`,
      );
    }
  }

  private async syncToCashbackTransaction(
    orderData: Partial<ShopeeOrder>,
    existingOrderSn?: string,
  ): Promise<void> {
    if (!orderData.userId || !orderData.orderSn) return;

    try {
      const orderSn = existingOrderSn || orderData.orderSn;

      let txOrderId = orderSn;
      if (orderData.itemId && orderData.modelId) {
        txOrderId = `${orderSn}_${orderData.itemId}_${orderData.modelId}`;
      } else if (orderData.itemId) {
        txOrderId = `${orderSn}_${orderData.itemId}`;
      }

      const statusMap: Record<string, TransactionStatus> = {
        pending: TransactionStatus.PENDING,
        completed: TransactionStatus.APPROVED,
        rejected: TransactionStatus.REJECTED,
      };
      const txStatus =
        statusMap[orderData.shopeeStatus || 'pending'] ||
        TransactionStatus.PENDING;

      let existing = await this.cashbackTxRepo.findOne({
        where: { userId: orderData.userId, orderId: txOrderId },
      });

      if (!existing && orderData.itemId) {
        const oldFormatWithItem = `${orderSn}_${orderData.itemId}`;
        existing = await this.cashbackTxRepo.findOne({
          where: { userId: orderData.userId, orderId: oldFormatWithItem },
        });
        if (!existing) {
          existing = await this.cashbackTxRepo.findOne({
            where: { userId: orderData.userId, orderId: orderSn },
          });
        }
        if (existing) {
          await this.cashbackTxRepo.update(existing.transactionId, {
            orderId: txOrderId,
          });
        }
      }

      if (existing) {
        const updateData: Partial<CashbackTransaction> = {
          status: txStatus,
          orderAmount: Number(orderData.orderAmount) || 0,
          cashbackAmount: Number(orderData.cashbackAmount) || 0,
          itemName: orderData.itemName || existing.itemName || null,
          cashbackRate: Number(orderData.cashbackRate) || 0,
        };
        if (txStatus === TransactionStatus.APPROVED && !existing.approvedDate) {
          updateData.approvedDate = new Date();
        }
        if (txStatus === TransactionStatus.REJECTED && !existing.rejectedDate) {
          updateData.rejectedDate = new Date();
        }
        await this.cashbackTxRepo.update(existing.transactionId, updateData);
      } else {
        const tx = this.cashbackTxRepo.create({
          userId: orderData.userId,
          merchantId: 1,
          orderId: txOrderId,
          itemName: orderData.itemName || null,
          orderAmount: Number(orderData.orderAmount) || 0,
          cashbackAmount: Number(orderData.cashbackAmount) || 0,
          cashbackRate: Number(orderData.cashbackRate) || 0,
          status: txStatus,
          purchaseDate: orderData.orderTime || new Date(),
          confirmedDate:
            txStatus === TransactionStatus.APPROVED ? new Date() : null,
          approvedDate:
            txStatus === TransactionStatus.APPROVED ? new Date() : null,
          rejectedDate:
            txStatus === TransactionStatus.REJECTED ? new Date() : null,
        });
        await this.cashbackTxRepo.save(tx);
      }
    } catch (error) {
      this.logger.warn(
        `[SyncCashbackTx] Failed for order ${orderData.orderSn}: ${error.message}`,
      );
    }
  }

  private mapShopeeOrderStatus(
    orderStatus: string,
    checkoutStatus: string,
  ): string {
    const status = orderStatus?.toUpperCase();

    const statusMap: Record<string, string> = {
      COMPLETED: 'completed',
      CANCEL: 'rejected',
      CANCELLED: 'rejected',
      UNPAID: 'pending',
      PENDING: 'pending',
      RATED: 'completed',
      UNRATED: 'completed',
    };

    if (status && statusMap[status]) {
      return statusMap[status];
    }

    const checkout = checkoutStatus?.toLowerCase() || '';

    if (checkout.includes('invalid') || checkout.includes('cancel')) {
      return 'rejected';
    }

    if (checkout.includes('waiting') || checkout.includes('pending')) {
      return 'pending';
    }

    if (checkout.includes('complete')) {
      return 'completed';
    }

    return 'pending';
  }

  private async findCollectionBuyer(
    collectionId: number,
    orderTime: Date,
  ): Promise<{
    buyerUserId: number | null;
    ownerUserId: number;
    isSelfPurchase: boolean;
  } | null> {
    try {
      // Find collection to get owner
      const collection = await this.collectionRepo.findOne({
        where: { id: collectionId },
      });
      if (!collection) {
        this.logger.warn(
          `[findCollectionBuyer] Collection not found: ${collectionId}`,
        );
        return null;
      }

      // Find click logs around order time (2 hours before) for links with this collection
      // Look for shortened URLs that contain COL{id} pattern
      const twoHoursBefore = new Date(orderTime.getTime() - 2 * 60 * 60 * 1000);

      const clickLogs = await this.clickLogRepo
        .createQueryBuilder('cl')
        .innerJoin('shortened_urls', 'su', 'su.url_id = cl.url_id')
        .where('su.user_id = :ownerId', { ownerId: collection.userId })
        .andWhere('cl.clicked_at BETWEEN :start AND :end', {
          start: twoHoursBefore,
          end: orderTime,
        })
        .andWhere('cl.clicker_user_id IS NOT NULL')
        .orderBy('cl.clicked_at', 'DESC')
        .limit(10)
        .getMany();

      const relevantClick = clickLogs.find((c) => c.clickerUserId !== null);

      if (!relevantClick) {
        return {
          buyerUserId: null,
          ownerUserId: collection.userId,
          isSelfPurchase: false,
        };
      }

      const isSelfPurchase = relevantClick.clickerUserId === collection.userId;

      return {
        buyerUserId: relevantClick.clickerUserId,
        ownerUserId: collection.userId,
        isSelfPurchase,
      };
    } catch (error) {
      this.logger.error(`[findCollectionBuyer] Error: ${error.message}`);
      return null;
    }
  }

  /**
   * Process collection referral bonus: owner gets 10% of estimated commission as hạt gạo
   */
  private async processCollectionBonus(
    ownerUserId: number,
    orderData: Partial<ShopeeOrder>,
    collectionTag: string,
  ): Promise<void> {
    const COLLECTION_BONUS_PERCENT = 10; // Owner gets 10% of commission
    const bonusAmount =
      (orderData.estimatedCommission || 0) * (COLLECTION_BONUS_PERCENT / 100);

    if (bonusAmount <= 0) return;

    const config = await this.coinsService.getConfig();
    const bonusCoins = Math.floor(bonusAmount / Number(config.cashbackRate));

    if (bonusCoins <= 0) return;

    const referenceId =
      `col_bonus_${orderData.orderSn}_${collectionTag}`.substring(0, 100);

    await this.coinsService.addCoins(ownerUserId, {
      coins: bonusCoins,
      type: 'bonus',
      description: `Thưởng bộ sưu tập: đơn ${orderData.orderSn?.substring(0, 15)}`,
      referenceType: 'collection_bonus',
      referenceId,
    });

    // Notify owner
    try {
      await this.notificationsService.sendPushNotification(
        ownerUserId,
        `🎁 *Thưởng bộ sưu tập!*\n\n` +
          `Có người mua qua bộ sưu tập của bạn\\.\n` +
          `\\+${bonusCoins} hạt gạo đã được cộng vào tài khoản\\.`,
        'Markdown',
      );
    } catch {
      // Ignore notification errors
    }

    this.logger.log(
      `[CollectionBonus] Owner ${ownerUserId}: +${bonusCoins} hạt gạo from order ${orderData.orderSn}`,
    );
  }

  /**
   * Full bulk sync — fetch ALL VunVen orders without early termination.
   * Dành cho admin khi cần sync lại toàn bộ (ví dụ fix dữ liệu).
   *
   * Khác syncOrders(): KHÔNG dừng sớm, quét hết tất cả pages.
   * Có maxPages để giới hạn (default 100 pages = 5000 orders).
   */
  async syncAllOrders(
    region: string,
    platformName: string = 'VunVen',
    maxPages: number = 100,
  ): Promise<{
    success: boolean;
    synced: number;
    created: number;
    updated: number;
    unmatchedOrders: number;
    totalPages: number;
    message: string;
  }> {
    const config = await this.configRepo.findOne({ where: { region } });
    if (!config || !config.cookies) {
      return {
        success: false,
        synced: 0,
        created: 0,
        updated: 0,
        unmatchedOrders: 0,
        totalPages: 0,
        message: 'Config/cookies not found',
      };
    }

    await this.configRepo.update(config.id, { lastSyncStatus: 'in_progress' });

    try {
      // Step 1: Build refCode → userId map
      const usersWithRefCode = await this.userRepo.find({
        where: { referralCode: Not(IsNull()) },
        select: ['userId', 'referralCode'],
      });
      const refCodeToUserId = new Map<string, number>();
      for (const u of usersWithRefCode) {
        if (u.referralCode && u.referralCode.trim()) {
          refCodeToUserId.set(u.referralCode.trim(), u.userId);
        }
      }
      this.logger.log(
        `[FullSync] ${refCodeToUserId.size} users loaded, maxPages=${maxPages}`,
      );

      // Step 2: Fetch page by page (KHÔNG load tất cả vào memory)
      let pageNum = 1;
      const pageSize = 50;
      let hasMore = true;
      let created = 0;
      let updated = 0;
      let unmatchedOrders = 0;

      while (hasMore) {
        const result = await this.fetchAffiliateOrders(region, {
          // Không filter subId — Shopee API không hỗ trợ filter sub_id1
          pageNum,
          pageSize,
        });

        if (!result.success || !result.data) {
          this.logger.warn(
            `[FullSync] Failed page ${pageNum}: ${result.message}`,
          );
          break;
        }

        const checkouts = result.data.list || [];
        if (checkouts.length === 0) break;

        // Process page: parse utm_content → detect user
        for (const checkout of checkouts) {
          try {
            const utmContent = checkout.utm_content || '';
            const { subId1, subId2 } = this.parseShopeeSubIds(utmContent);

            if (subId1 !== platformName) {
              continue;
            }

            const normalizedSubId2 = subId2 || undefined;

            let userId: number | undefined;
            if (normalizedSubId2) {
              userId = refCodeToUserId.get(normalizedSubId2.trim());
            }

            if (!userId) {
              if (
                normalizedSubId2 &&
                normalizedSubId2.startsWith('REF')
              ) {
                this.logger.warn(
                  `[FullSync] No user for refCode: ${normalizedSubId2} (checkout ${checkout.checkout_id})`,
                );
              }
              unmatchedOrders++;
            }

            const saveResult = await this.saveAffiliateOrders(
              region,
              [checkout],
              userId,
              true,
            );
            created += saveResult.created;
            updated += saveResult.updated;
          } catch (err) {
            this.logger.error(`[FullSync] Error: ${err.message}`);
          }
        }

        this.logger.log(
          `[FullSync] Page ${pageNum}: +${created} created, +${updated} updated`,
        );

        const totalCount = result.data.total_count || 0;
        if (pageNum * pageSize >= totalCount || checkouts.length < pageSize) {
          hasMore = false;
        } else {
          pageNum++;
        }

        if (pageNum > maxPages) {
          this.logger.log(`[FullSync] Reached maxPages limit (${maxPages})`);
          break;
        }

        await new Promise((resolve) => setTimeout(resolve, 300));
      }

      const synced = created + updated;
      this.logger.log(
        `[FullSync] Done: ${pageNum} pages, ${created} created, ${updated} updated, ${unmatchedOrders} unmatched`,
      );

      await this.configRepo.update(config.id, {
        lastSyncAt: new Date(),
        lastSyncStatus: 'success',
        lastSyncError: null,
      });

      return {
        success: true,
        synced,
        created,
        updated,
        unmatchedOrders,
        totalPages: pageNum,
        message: `Full sync: ${pageNum} pages, ${created} created, ${updated} updated, ${unmatchedOrders} unmatched`,
      };
    } catch (error) {
      this.logger.error(`[FullSync] Failed: ${error.message}`);

      await this.configRepo.update(config.id, {
        lastSyncAt: new Date(),
        lastSyncStatus: 'failed',
        lastSyncError: error.message,
      });

      return {
        success: false,
        synced: 0,
        created: 0,
        updated: 0,
        unmatchedOrders: 0,
        totalPages: 0,
        message: error.message,
      };
    }
  }

  async syncOrdersByUser(
    region: string,
    userRefCode: string,
    userId: number,
  ): Promise<{
    success: boolean;
    created: number;
    updated: number;
    message: string;
  }> {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let allOrders: any[] = [];
      let pageNum = 1;
      const pageSize = 50;
      let hasMore = true;

      while (hasMore) {
        const result = await this.fetchAffiliateOrders(region, {
          subId: userRefCode,
          pageNum,
          pageSize,
        });

        if (!result.success || !result.data) {
          return {
            success: false,
            created: 0,
            updated: 0,
            message: result.message,
          };
        }

        allOrders = [...allOrders, ...(result.data.list || [])];

        hasMore =
          result.data.list?.length === pageSize &&
          allOrders.length < result.data.total_count;
        pageNum++;

        if (pageNum > 100) break;
      }

      this.logger.log(
        `Fetched ${allOrders.length} orders for user ${userRefCode}`,
      );

      const saveResult = await this.saveAffiliateOrders(
        region,
        allOrders,
        userId,
      );

      return {
        success: true,
        created: saveResult.created,
        updated: saveResult.updated,
        message: `Synced ${allOrders.length} checkouts: ${saveResult.created} created, ${saveResult.updated} updated`,
      };
    } catch (error) {
      this.logger.error(`Sync orders by user error: ${error.message}`);
      return {
        success: false,
        created: 0,
        updated: 0,
        message: error.message,
      };
    }
  }

  async getOrderDetail(
    region: string,
    orderSn: string,
  ): Promise<{
    success: boolean;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data?: any;
    message: string;
  }> {
    const result = await this.fetchAffiliateOrders(region, {
      orderSn,
      pageSize: 10,
    });

    if (!result.success) {
      return result;
    }

    const order = result.data?.list?.[0];
    if (!order) {
      return {
        success: false,
        message: 'Không tìm thấy order',
      };
    }

    return {
      success: true,
      data: order,
      message: 'Lấy chi tiết order thành công',
    };
  }
}
