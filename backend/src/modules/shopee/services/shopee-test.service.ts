import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ShopeeOrder } from '../entities/shopee-order.entity';
import { User } from '../../users/entities/user.entity';
import { CoinsService } from '../../coins/coins.service';
import { NotificationsService } from '../../notifications/notifications.service';
import { ShopeeOrderSyncService } from './shopee-order-sync.service';

@Injectable()
export class ShopeeTestService {
  private readonly logger = new Logger(ShopeeTestService.name);

  constructor(
    @InjectRepository(ShopeeOrder)
    private orderRepo: Repository<ShopeeOrder>,
    @InjectRepository(User)
    private userRepo: Repository<User>,
    private coinsService: CoinsService,
    private notificationsService: NotificationsService,
    private orderSyncService: ShopeeOrderSyncService,
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  async injectRealShopeeData(
    rawShopeeData: any[],
    targetUserId: number,
    region: string = 'vn',
    skipNotifications: boolean = false,
  ): Promise<{
    success: boolean;
    summary: {
      totalCheckouts: number;
      totalOrders: number;
      totalItems: number;
      created: number;
      updated: number;
      errors: string[];
    };
    message: string;
  }> {
    this.logger.log(
      `[InjectRealData] Starting: ${rawShopeeData.length} checkouts → user ${targetUserId}, region=${region}`,
    );

    const user = await this.userRepo.findOne({
      where: { userId: targetUserId },
      select: ['userId', 'referralCode', 'email'],
    });

    if (!user) {
      return {
        success: false,
        summary: {
          totalCheckouts: 0,
          totalOrders: 0,
          totalItems: 0,
          created: 0,
          updated: 0,
          errors: [`User ${targetUserId} not found`],
        },
        message: `User ${targetUserId} không tồn tại`,
      };
    }

    this.logger.log(
      `[InjectRealData] Target user: ${user.email} (refCode: ${user.referralCode})`,
    );

    const modifiedData = rawShopeeData.map((checkout) => ({
      ...checkout,
      utm_content: `VunVen----${user.referralCode || 'UNKNOWN'}----`,
    }));

    let totalOrders = 0;
    let totalItems = 0;
    for (const checkout of modifiedData) {
      for (const order of checkout.orders || []) {
        totalOrders++;
        totalItems += (order.items || []).length;
      }
    }

    this.logger.log(
      `[InjectRealData] Data: ${modifiedData.length} checkouts, ${totalOrders} orders, ${totalItems} items`,
    );

    const result = await this.orderSyncService.saveAffiliateOrders(
      region,
      modifiedData,
      user.userId,
      skipNotifications,
    );

    this.logger.log(
      `[InjectRealData] Result: created=${result.created}, updated=${result.updated}, errors=${result.errors.length}`,
    );

    return {
      success: true,
      summary: {
        totalCheckouts: modifiedData.length,
        totalOrders,
        totalItems,
        created: result.created,
        updated: result.updated,
        errors: result.errors,
      },
      message: `Đã inject ${result.created} đơn mới, cập nhật ${result.updated} đơn cho user ${user.email} (ID: ${targetUserId})`,
    };
  }

  async simulateShopeeSync(
    region: string = 'vn',
    scenario: 'mixed' | 'all_completed' | 'all_pending' = 'mixed',
    userIds?: number[],
  ): Promise<{
    success: boolean;
    summary: {
      totalCheckouts: number;
      totalOrders: number;
      totalItems: number;
      created: number;
      updated: number;
      errors: string[];
      userResults: Record<
        number,
        { created: number; updated: number; errors: string[] }
      >;
    };
    mockData: any[];
    message: string;
  }> {
    this.logger.log(
      `[SimulateSync] Starting simulation: scenario=${scenario}, region=${region}`,
    );

    const targetUserIds = userIds || [3, 4, 5];
    const users = await this.userRepo.find({
      where: targetUserIds.map((id) => ({ userId: id })),
      select: ['userId', 'referralCode', 'email'],
    });

    if (users.length === 0) {
      return {
        success: false,
        summary: {
          totalCheckouts: 0,
          totalOrders: 0,
          totalItems: 0,
          created: 0,
          updated: 0,
          errors: ['No users found'],
          userResults: {},
        },
        mockData: [],
        message: 'Không tìm thấy user nào',
      };
    }

    const mockProducts = [
      {
        item_id: '29241565564',
        item_name:
          '[Combo 2Kg] Xúc xích tiệt trùng ăn liền Bếp Ngon chất lượng',
        shop_id: '1414645948',
        shop_name: 'Nhà phân phối Harico.',
        item_price: 15500000000,
        actual_amount: 25730000000,
        cat_id: 100629,
        cat_name: 'Thực phẩm và đồ uống',
        platform_rate: 4500,
        brand_rate: 0,
      },
      {
        item_id: '10001001',
        item_name: 'Ốp lưng iPhone 15 Pro Max silicon chống sốc',
        shop_id: '100001',
        shop_name: 'PhoneCase Official',
        item_price: 8900000000,
        actual_amount: 8900000000,
        cat_id: 100017,
        cat_name: 'Điện thoại & Phụ kiện',
        platform_rate: 5000,
        brand_rate: 500,
      },
      {
        item_id: '10001002',
        item_name: 'Tai nghe Bluetooth TWS chống ồn ANC Baseus',
        shop_id: '100003',
        shop_name: 'Baseus Official',
        item_price: 45000000000,
        actual_amount: 45000000000,
        cat_id: 100017,
        cat_name: 'Điện thoại & Phụ kiện',
        platform_rate: 3800,
        brand_rate: 200,
      },
      {
        item_id: '10001003',
        item_name: 'Áo thun nam cotton oversize COOLMATE',
        shop_id: '100002',
        shop_name: 'COOLMATE Official',
        item_price: 19900000000,
        actual_amount: 19900000000,
        cat_id: 100011,
        cat_name: 'Thời trang nam',
        platform_rate: 5000,
        brand_rate: 1000,
      },
      {
        item_id: '10001004',
        item_name: 'Kem chống nắng Skin1004 Madagascar SPF50+',
        shop_id: '200001',
        shop_name: 'Skin1004 Official',
        item_price: 28500000000,
        actual_amount: 28500000000,
        cat_id: 100006,
        cat_name: 'Sức khỏe & Sắc đẹp',
        platform_rate: 5500,
        brand_rate: 1500,
      },
      {
        item_id: '10001005',
        item_name: 'Bàn phím cơ không dây Royal Kludge RK84 RGB',
        shop_id: '100004',
        shop_name: 'Royal Kludge Store',
        item_price: 89000000000,
        actual_amount: 89000000000,
        cat_id: 100013,
        cat_name: 'Máy tính & Laptop',
        platform_rate: 3000,
        brand_rate: 0,
      },
      {
        item_id: '10001006',
        item_name: 'Giày thể thao Nike Air Force 1 White',
        shop_id: '300001',
        shop_name: 'Nike Official VN',
        item_price: 280000000000,
        actual_amount: 280000000000,
        cat_id: 100012,
        cat_name: 'Giày dép',
        platform_rate: 2000,
        brand_rate: 500,
      },
      {
        item_id: '10001007',
        item_name: 'Serum Vitamin C Melano CC Rohto dưỡng trắng',
        shop_id: '200003',
        shop_name: 'Rohto Official',
        item_price: 15900000000,
        actual_amount: 15900000000,
        cat_id: 100006,
        cat_name: 'Sức khỏe & Sắc đẹp',
        platform_rate: 5000,
        brand_rate: 2000,
      },
      {
        item_id: '10001008',
        item_name: 'Pin sạc dự phòng Anker 10000mAh PD 22.5W',
        shop_id: '100007',
        shop_name: 'Anker Official',
        item_price: 35000000000,
        actual_amount: 35000000000,
        cat_id: 100017,
        cat_name: 'Điện thoại & Phụ kiện',
        platform_rate: 4000,
        brand_rate: 0,
      },
      {
        item_id: '10001009',
        item_name: 'Combo 10 mặt nạ Mediheal N.M.F Aquaring',
        shop_id: '200005',
        shop_name: 'Mediheal Official',
        item_price: 3500000000,
        actual_amount: 35000000000,
        cat_id: 100006,
        cat_name: 'Sức khỏe & Sắc đẹp',
        platform_rate: 5500,
        brand_rate: 1000,
      },
      {
        item_id: '10001010',
        item_name: 'Laptop ASUS Vivobook 15 OLED i5 16GB',
        shop_id: '400001',
        shop_name: 'ASUS Official',
        item_price: 1599000000000,
        actual_amount: 1599000000000,
        cat_id: 100013,
        cat_name: 'Máy tính & Laptop',
        platform_rate: 1500,
        brand_rate: 500,
      },
    ];

    const allMockData: any[] = [];
    const userResults: Record<
      number,
      { created: number; updated: number; errors: string[] }
    > = {};
    let totalCreated = 0;
    let totalUpdated = 0;
    const allErrors: string[] = [];
    const now = Math.floor(Date.now() / 1000);

    for (const user of users) {
      if (!user.referralCode) continue;

      const shuffled = [...mockProducts].sort(() => Math.random() - 0.5);
      const userProducts = shuffled.slice(0, 2 + Math.floor(Math.random() * 3));

      const userCheckouts: any[] = [];
      let checkoutIdx = 0;

      for (const product of userProducts) {
        checkoutIdx++;
        const checkoutId = `SIM_${user.userId}_${Date.now()}_${checkoutIdx}`;
        const orderSn = `SIM${String(user.userId).padStart(3, '0')}${Date.now().toString().slice(-6)}${String(checkoutIdx).padStart(2, '0')}`;

        let orderStatus: string;
        let checkoutStatus: string;
        let completeTime: number | null = null;

        if (scenario === 'all_completed') {
          orderStatus = Math.random() > 0.3 ? 'COMPLETED' : 'RATED';
          checkoutStatus = 'Completed';
          completeTime = now - Math.floor(Math.random() * 3 * 86400);
        } else if (scenario === 'all_pending') {
          orderStatus = Math.random() > 0.5 ? 'UNPAID' : 'PENDING';
          checkoutStatus = 'Waiting for payment';
        } else {
          const rand = Math.random();
          if (rand < 0.4) {
            orderStatus = 'COMPLETED';
            checkoutStatus = 'Completed';
            completeTime = now - Math.floor(Math.random() * 5 * 86400);
          } else if (rand < 0.7) {
            orderStatus = 'PENDING';
            checkoutStatus = 'Waiting for payment';
          } else if (rand < 0.85) {
            orderStatus = 'RATED';
            checkoutStatus = 'Completed';
            completeTime = now - Math.floor(Math.random() * 2 * 86400);
          } else {
            orderStatus = 'CANCEL';
            checkoutStatus = 'Invalid';
          }
        }

        const qty = 1 + Math.floor(Math.random() * 3);
        const totalCommission = Math.floor(
          (product.actual_amount *
            (product.platform_rate + product.brand_rate)) /
            1000000,
        );
        const purchaseTime = now - Math.floor(Math.random() * 7 * 86400);

        const checkout = {
          purchase_time: purchaseTime,
          checkout_id: checkoutId,
          checkout_status: checkoutStatus,
          checkout_status_app: checkoutStatus === 'Completed' ? 2 : 1,
          conversion_status: checkoutStatus === 'Completed' ? 2 : 1,
          user_status: Math.random() > 0.3 ? 'Existing' : 'New',
          device: Math.random() > 0.5 ? 'App' : 'Web',
          attribution_type: 2,
          gross_commission:
            orderStatus === 'COMPLETED' || orderStatus === 'RATED'
              ? totalCommission
              : 0,
          capped_commission: 0,
          total_brand_commission: Math.floor(
            (product.actual_amount * product.brand_rate) / 1000000,
          ),
          estimated_total_commission: totalCommission,
          affiliate_net_commission: totalCommission,
          estimated_total_commission_with_mcn: totalCommission,
          click_id: `simclick_${user.userId}_${checkoutIdx}_${Date.now()}`,
          utm_content: `VunVen----${user.referralCode}`,
          orders: [
            {
              order_id: `SIMORD${user.userId}${checkoutIdx}${Date.now().toString().slice(-4)}`,
              order_sn: orderSn,
              order_status: orderStatus,
              display_order_status:
                orderStatus === 'COMPLETED' || orderStatus === 'RATED'
                  ? 2
                  : orderStatus === 'CANCEL'
                    ? 3
                    : 1,
              shopee_order_status:
                orderStatus === 'COMPLETED' || orderStatus === 'RATED' ? 2 : 1,
              cancel_reason:
                orderStatus === 'CANCEL' ? 'Buyer cancelled' : null,
              shop_type: 'mall',
              complete_time: completeTime,
              items: [
                {
                  item_id: product.item_id,
                  item_name: product.item_name,
                  shop_id: product.shop_id,
                  shop_name: product.shop_name,
                  qty: qty,
                  item_price: product.item_price,
                  actual_amount: product.actual_amount * qty,
                  item_status:
                    orderStatus === 'COMPLETED'
                      ? 'COMPLETED'
                      : orderStatus === 'RATED'
                        ? 'RATED'
                        : orderStatus === 'CANCEL'
                          ? 'CANCELLED'
                          : 'PROCESSING',
                  display_item_status:
                    orderStatus === 'COMPLETED' || orderStatus === 'RATED'
                      ? 'Completed'
                      : orderStatus === 'CANCEL'
                        ? 'Cancelled'
                        : 'Processing',
                  affiliate_item_status:
                    orderStatus === 'COMPLETED' || orderStatus === 'RATED'
                      ? 2
                      : 1,
                  is_fraud: false,
                  fraud_reason: null,
                  fraud_status: 0,
                  item_commission: totalCommission,
                  capped_brand_commission: 0,
                  platform_commission_rate: product.platform_rate,
                  brand_commission_rate: product.brand_rate,
                  global_category_lv1_id: product.cat_id,
                  global_category_lv1_name: product.cat_name,
                  sku_id: Math.floor(Math.random() * 999999),
                },
              ],
            },
          ],
        };

        userCheckouts.push(checkout);
      }

      allMockData.push(...userCheckouts);

      try {
        this.logger.log(
          `[SimulateSync] Processing ${userCheckouts.length} checkouts for user ${user.userId} (${user.referralCode})`,
        );
        const result = await this.orderSyncService.saveAffiliateOrders(
          region,
          userCheckouts,
          user.userId,
        );
        userResults[user.userId] = result;
        totalCreated += result.created;
        totalUpdated += result.updated;
        allErrors.push(...result.errors);
      } catch (err) {
        const errMsg = `User ${user.userId}: ${err.message}`;
        allErrors.push(errMsg);
        userResults[user.userId] = { created: 0, updated: 0, errors: [errMsg] };
        this.logger.error(
          `[SimulateSync] Error for user ${user.userId}: ${err.message}`,
        );
      }
    }

    const totalItems = allMockData.reduce(
      (sum: number, c: any) =>
        sum +
        (c.orders?.reduce(
          (os: number, o: any) => os + (o.items?.length || 0),
          0,
        ) || 0),
      0,
    );

    this.logger.log(
      `[SimulateSync] Done: ${totalCreated} created, ${totalUpdated} updated, ${allErrors.length} errors`,
    );

    return {
      success: allErrors.length === 0,
      summary: {
        totalCheckouts: allMockData.length,
        totalOrders: allMockData.length,
        totalItems,
        created: totalCreated,
        updated: totalUpdated,
        errors: allErrors,
        userResults,
      },
      mockData: allMockData,
      message:
        `Simulation done: ${totalCreated} created, ${totalUpdated} updated` +
        (allErrors.length > 0 ? `, ${allErrors.length} errors` : ''),
    };
  }

  async simulateCompleteOrders(
    region: string = 'vn',
    userIds?: number[],
    limit: number = 5,
    skipNotifications: boolean = false,
  ): Promise<{
    success: boolean;
    ordersCompleted: number;
    ordersMissedCoinsCredited: number;
    coinsCredited: { userId: number; coins: number; orderSns: string[] }[];
    message: string;
  }> {
    this.logger.log(
      `[SimulateComplete] Starting: region=${region}, limit=${limit}`,
    );

    const completedOrdersByUser = new Map<
      number,
      { orderSn: string; cashbackAmount: number }[]
    >();

    const pendingQuery = this.orderRepo
      .createQueryBuilder('order')
      .where('order.region = :region', { region })
      .andWhere('order.shopeeStatus = :status', { status: 'pending' })
      .andWhere('order.coinsCredited = false');

    if (userIds && userIds.length > 0) {
      pendingQuery.andWhere('order.userId IN (:...userIds)', { userIds });
    }

    const pendingOrders = await pendingQuery
      .orderBy('order.orderTime', 'ASC')
      .take(limit)
      .getMany();

    this.logger.log(
      `[SimulateComplete] Found ${pendingOrders.length} pending orders to complete`,
    );

    for (const order of pendingOrders) {
      await this.orderRepo.update(order.id, {
        shopeeStatus: 'completed',
        internalStatus: 'processed',
        completedTime: new Date(),
        syncedAt: new Date(),
      });

      if (order.userId) {
        if (!completedOrdersByUser.has(order.userId)) {
          completedOrdersByUser.set(order.userId, []);
        }
        completedOrdersByUser.get(order.userId)!.push({
          orderSn: order.orderSn || order.orderId,
          cashbackAmount: Number(order.cashbackAmount) || 0,
        });
      }
    }

    const missedQuery = this.orderRepo
      .createQueryBuilder('order')
      .where('order.region = :region', { region })
      .andWhere('order.shopeeStatus = :status', { status: 'completed' })
      .andWhere('order.coinsCredited = false');

    if (userIds && userIds.length > 0) {
      missedQuery.andWhere('order.userId IN (:...userIds)', { userIds });
    }

    const missedOrders = await missedQuery
      .orderBy('order.orderTime', 'ASC')
      .take(limit)
      .getMany();

    this.logger.log(
      `[SimulateComplete] Found ${missedOrders.length} completed orders with missed coins`,
    );

    for (const order of missedOrders) {
      if (order.userId) {
        if (!completedOrdersByUser.has(order.userId)) {
          completedOrdersByUser.set(order.userId, []);
        }
        completedOrdersByUser.get(order.userId)!.push({
          orderSn: order.orderSn || order.orderId,
          cashbackAmount: Number(order.cashbackAmount) || 0,
        });
      }
    }

    const totalOrders = pendingOrders.length + missedOrders.length;

    if (totalOrders === 0) {
      return {
        success: true,
        ordersCompleted: 0,
        ordersMissedCoinsCredited: 0,
        coinsCredited: [],
        message:
          'Không có orders nào cần xử lý (không có pending hoặc missed coins)',
      };
    }

    const creditResults: {
      userId: number;
      coins: number;
      orderSns: string[];
    }[] = [];

    if (completedOrdersByUser.size > 0) {
      try {
        await this.orderSyncService.processCoinCredits(
          completedOrdersByUser,
          skipNotifications,
        );

        for (const [userId, orders] of completedOrdersByUser.entries()) {
          const totalCashback = orders.reduce(
            (sum, o) => sum + (Number(o.cashbackAmount) || 0),
            0,
          );
          const config = await this.coinsService.getConfig();
          const coins = Math.floor(totalCashback / Number(config.cashbackRate));
          creditResults.push({
            userId,
            coins,
            orderSns: orders.map((o) => o.orderSn),
          });
        }
      } catch (err) {
        this.logger.error(
          `[SimulateComplete] Coin credit error: ${err.message}`,
        );
      }
    }

    const messages: string[] = [];
    if (pendingOrders.length > 0) {
      messages.push(`${pendingOrders.length} pending → completed`);
    }
    if (missedOrders.length > 0) {
      messages.push(`${missedOrders.length} completed đã bị miss → cộng hạt gạo`);
    }

    return {
      success: true,
      ordersCompleted: pendingOrders.length,
      ordersMissedCoinsCredited: missedOrders.length,
      coinsCredited: creditResults,
      message: `Đã xử lý: ${messages.join(', ')}`,
    };
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */

  async sendInjectSummaryNotification(
    userId: number,
  ): Promise<{ success: boolean; message: string }> {
    this.logger.log(
      `[InjectSummary] Building summary notification for user ${userId}`,
    );

    try {
      const orders = await this.orderRepo.find({
        where: { userId },
        order: { orderTime: 'DESC' },
      });

      if (orders.length === 0) {
        return { success: false, message: 'Không có đơn hàng nào' };
      }

      const totalItems = orders.length;
      const uniqueOrderSns = new Set(orders.map((o) => o.orderSn)).size;
      const hasGroupedOrders = totalItems > uniqueOrderSns;

      const completedOrders = orders.filter(
        (o) => o.shopeeStatus === 'completed',
      );
      const pendingOrders = orders.filter((o) => o.shopeeStatus === 'pending');
      const rejectedOrders = orders.filter(
        (o) => o.shopeeStatus === 'cancelled' || o.shopeeStatus === 'rejected',
      );

      const config = await this.coinsService.getConfig();
      const coinRate = Number(config.cashbackRate) || 10;
      const totalCashbackVnd = completedOrders.reduce(
        (sum, o) => sum + (Number(o.cashbackAmount) || 0),
        0,
      );
      const totalCoins = Math.floor(totalCashbackVnd / coinRate);

      const currentBalance = await this.coinsService.getBalance(userId);

      const now = new Date();
      const dateStr = now.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
      const timeStr = now.toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      });

      let title = '';
      if (hasGroupedOrders) {
        title = `🎉 Cập nhật: ${uniqueOrderSns} đơn hàng (${totalItems} sản phẩm)!`;
      } else {
        title = `🎉 Cập nhật: ${totalItems} đơn hàng!`;
      }

      const lines: string[] = [title, `📅 ${dateStr} ${timeStr}`, ''];

      if (hasGroupedOrders) {
        lines.push(`📦 ${uniqueOrderSns} đơn gộp (${totalItems} sản phẩm)`);
      }

      if (completedOrders.length > 0) {
        lines.push(
          `✅ Hoàn thành: ${completedOrders.length} SP → +${totalCoins.toLocaleString('vi-VN')} hạt gạo`,
        );
      }
      if (pendingOrders.length > 0) {
        lines.push(`⏳ Chờ duyệt: ${pendingOrders.length} SP`);
      }
      if (rejectedOrders.length > 0) {
        lines.push(`❌ Huỷ: ${rejectedOrders.length} SP`);
      }

      lines.push('');
      lines.push(
        `💰 Số dư hiện tại: ${currentBalance.toLocaleString('vi-VN')} hạt gạo`,
      );

      const message = lines.join('\n');

      await this.notificationsService.sendPushNotification(
        userId,
        message,
        'Markdown',
      );

      this.logger.log(
        `[InjectSummary] Sent summary to user ${userId}: ${completedOrders.length} completed, ${pendingOrders.length} pending, ${totalCoins} hạt gạo`,
      );

      return {
        success: true,
        message: `Đã gửi 1 thông báo tổng hợp: ${totalItems} SP, ${totalCoins} hạt gạo, số dư ${currentBalance} hạt gạo`,
      };
    } catch (error) {
      this.logger.error(`[InjectSummary] Error: ${error.message}`);
      return { success: false, message: error.message };
    }
  }
}
