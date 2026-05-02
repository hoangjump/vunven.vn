import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { ShopeeOrder } from '../entities/shopee-order.entity';

@Injectable()
export class ShopeeQueryService {
  private readonly logger = new Logger(ShopeeQueryService.name);

  constructor(
    @InjectRepository(ShopeeOrder)
    private orderRepo: Repository<ShopeeOrder>,
  ) {}

  async fetchCommissionRates(region: string): Promise<{
    success: boolean;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rates: any[];
    message: string;
  }> {
    this.logger.warn(
      `fetchCommissionRates() is deprecated - rates are included in syncOrders() response`,
    );

    return {
      success: true,
      rates: [],
      message:
        'Commission rates không cần fetch riêng - đã có trong syncOrders() response (platform_commission_rate, brand_commission_rate)',
    };
  }

  // ===== Order Statistics =====
  async getOrderStats(region: string, startDate: Date, endDate: Date) {
    const orders = await this.orderRepo.find({
      where: {
        region,
        orderTime: Between(startDate, endDate),
      },
    });

    const stats = {
      totalOrders: orders.length,
      totalAmount: orders.reduce((sum, o) => sum + Number(o.orderAmount), 0),
      totalCommission: orders.reduce(
        (sum, o) => sum + Number(o.estimatedCommission),
        0,
      ),
      totalCashback: orders.reduce(
        (sum, o) => sum + Number(o.cashbackAmount),
        0,
      ),
      byStatus: {
        pending: orders.filter((o) => o.shopeeStatus === 'pending').length,
        approved: orders.filter((o) => o.shopeeStatus === 'approved').length,
        rejected: orders.filter((o) => o.shopeeStatus === 'rejected').length,
        completed: orders.filter((o) => o.shopeeStatus === 'completed').length,
      },
    };

    return stats;
  }

  // ===== Find orders by user =====
  async findOrdersByUser(userId: number, page = 1, limit = 20) {
    const [orders, total] = await this.orderRepo.findAndCount({
      where: { userId },
      order: { orderTime: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data: orders,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getOrders(
    region: string,
    options: {
      userId?: number;
      subId1?: string;
      subId2?: string;
      status?: string;
      startDate?: Date;
      endDate?: Date;
      page?: number;
      limit?: number;
    } = {},
  ) {
    const {
      userId,
      subId1,
      subId2,
      status,
      startDate,
      endDate,
      page = 1,
      limit = 20,
    } = options;

    const query = this.orderRepo
      .createQueryBuilder('order')
      .where('order.region = :region', { region });

    if (userId) {
      query.andWhere('order.userId = :userId', { userId });
    }

    if (subId1) {
      query.andWhere('order.subId1 = :subId1', { subId1 });
    }

    if (subId2) {
      query.andWhere('order.subId2 = :subId2', { subId2 });
    }

    if (status) {
      query.andWhere('order.shopeeStatus = :status', { status });
    }

    if (startDate) {
      query.andWhere('order.orderTime >= :startDate', { startDate });
    }

    if (endDate) {
      query.andWhere('order.orderTime <= :endDate', { endDate });
    }

    const [orders, total] = await query
      .orderBy('order.orderTime', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data: orders,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getOrdersByRefCode(
    region: string,
    userRefCode: string,
    options: {
      status?: string;
      startDate?: Date;
      endDate?: Date;
      page?: number;
      limit?: number;
    } = {},
  ) {
    return this.getOrders(region, {
      ...options,
      subId2: userRefCode,
    });
  }

  async getCommissionStats(
    region: string,
    options: {
      userId?: number;
      subId1?: string;
      subId2?: string;
      startDate?: Date;
      endDate?: Date;
    } = {},
  ) {
    const { userId, subId1, subId2, startDate, endDate } = options;

    const query = this.orderRepo
      .createQueryBuilder('order')
      .select([
        'COUNT(*) as total_orders',
        'SUM(order.orderAmount) as total_amount',
        'SUM(order.estimatedCommission) as total_estimated_commission',
        'SUM(order.actualCommission) as total_actual_commission',
        'SUM(order.cashbackAmount) as total_cashback',
        "COUNT(CASE WHEN order.shopeeStatus = 'completed' THEN 1 END) as completed_orders",
        "COUNT(CASE WHEN order.shopeeStatus = 'pending' THEN 1 END) as pending_orders",
        "COUNT(CASE WHEN order.shopeeStatus = 'rejected' THEN 1 END) as rejected_orders",
      ])
      .where('order.region = :region', { region });

    if (userId) {
      query.andWhere('order.userId = :userId', { userId });
    }

    if (subId1) {
      query.andWhere('order.subId1 = :subId1', { subId1 });
    }

    if (subId2) {
      query.andWhere('order.subId2 = :subId2', { subId2 });
    }

    if (startDate) {
      query.andWhere('order.orderTime >= :startDate', { startDate });
    }

    if (endDate) {
      query.andWhere('order.orderTime <= :endDate', { endDate });
    }

    const result = await query.getRawOne();

    return {
      totalOrders: parseInt(result.total_orders) || 0,
      totalAmount: parseFloat(result.total_amount) || 0,
      totalEstimatedCommission:
        parseFloat(result.total_estimated_commission) || 0,
      totalActualCommission: parseFloat(result.total_actual_commission) || 0,
      totalCashback: parseFloat(result.total_cashback) || 0,
      completedOrders: parseInt(result.completed_orders) || 0,
      pendingOrders: parseInt(result.pending_orders) || 0,
      rejectedOrders: parseInt(result.rejected_orders) || 0,
    };
  }

  async getCommissionStatsByRefCode(
    region: string,
    userRefCode: string,
    options: {
      startDate?: Date;
      endDate?: Date;
    } = {},
  ) {
    return this.getCommissionStats(region, {
      ...options,
      subId2: userRefCode,
    });
  }
}
