'use client';

import { CashbackTransaction, TransactionStatus } from '@/types';
import { formatDate, formatCurrency, formatXu } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import {
  Clock,
  CheckCircle,
  XCircle,
  Banknote,
  ShoppingBag,
  Store,
  Calendar,
  Layers,
} from 'lucide-react';

interface TransactionListProps {
  transactions: CashbackTransaction[];
}

const statusConfig: Record<
  TransactionStatus,
  {
    label: string;
    badgeVariant: 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning';
    icon: typeof Clock;
  }
> = {
  pending: {
    label: 'Chờ gạo về',
    badgeVariant: 'warning',
    icon: Clock,
  },
  confirmed: {
    label: 'Đã xác nhận',
    badgeVariant: 'default',
    icon: CheckCircle,
  },
  approved: {
    label: 'Có thể gom',
    badgeVariant: 'success',
    icon: CheckCircle,
  },
  rejected: {
    label: 'Không hợp lệ',
    badgeVariant: 'destructive',
    icon: XCircle,
  },
  paid: {
    label: 'Đã xử lý',
    badgeVariant: 'success',
    icon: Banknote,
  },
};

export function TransactionList({ transactions }: TransactionListProps) {
  if (transactions.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="w-16 h-16 bg-surface-soft rounded-full flex items-center justify-center mx-auto mb-4">
          <ShoppingBag className="w-8 h-8 text-vv-textMuted" />
        </div>
        <h3 className="text-title-md text-ink mb-2">Chưa có giao dịch</h3>
        <p className="text-body-sm text-vv-textMuted">
          Bắt đầu mua sắm để nhận hạt gạo thưởng!
        </p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-hairline">
      {transactions.map((tx) => {
        const status = statusConfig[tx.status];
        const StatusIcon = status.icon;

        // Parse orderId: format "orderSn_itemId_modelId"
        const orderParts = tx.orderId?.split('_') || [];
        const baseOrderSn = orderParts[0] || tx.orderId;
        const modelId = orderParts.length >= 3 ? orderParts[orderParts.length - 1] : null;
        const sameOrderItems = transactions.filter(
          (t) => t.orderId?.split('_')[0] === baseOrderSn
        );
        const isGroupedOrder = sameOrderItems.length >= 2;
        const groupIndex = isGroupedOrder ? sameOrderItems.indexOf(tx) : -1;
        const isFirstInGroup = groupIndex === 0;

        return (
          <div
            key={tx.transactionId}
            className="flex items-center gap-3 py-4 px-1 transition-colors hover:bg-surface-soft md:gap-4"
          >
            {/* Merchant Logo */}
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center overflow-hidden rounded-sm border border-hairline bg-surface-soft md:h-11 md:w-11">
              {tx.merchant?.logoUrl ? (
                <img
                  src={tx.merchant.logoUrl}
                  alt={tx.merchant.merchantName}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                    (e.target as HTMLImageElement).parentElement!.querySelector(
                      '.fallback-icon'
                    )?.classList.remove('hidden');
                  }}
                />
              ) : null}
              <Store
                className={`fallback-icon h-5 w-5 text-vv-textMuted ${tx.merchant?.logoUrl ? 'hidden' : ''}`}
              />
            </div>

            {/* Transaction Info */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                <h4 className="max-w-[200px] truncate text-body-sm font-semibold text-ink md:max-w-none md:text-body-md">
                  {tx.itemName || tx.merchant?.merchantName || 'Cửa hàng'}
                </h4>
                {isGroupedOrder && isFirstInGroup && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-surface-soft px-1.5 py-0.5 text-[10px] font-medium text-vv-textMuted">
                    <Layers className="h-2.5 w-2.5" />
                    {sameOrderItems.length} SP
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-body-sm text-vv-textMuted">
                <span className="hidden md:flex items-center gap-1">
                  <Store className="h-3.5 w-3.5" />
                  {tx.merchant?.merchantName || 'Shopee'}
                </span>
                <span className="hidden md:inline text-hairline">·</span>
                <span className="flex items-center gap-1">
                  <Calendar className="h-3 w-3 md:h-3.5 md:w-3.5" />
                  {formatDate(tx.purchaseDate)}
                </span>
                {baseOrderSn && (
                  <>
                    <span className="text-hairline">·</span>
                    <span className="font-mono text-[11px] text-vv-textMuted">
                      #{baseOrderSn}
                    </span>
                  </>
                )}
              </div>
              {tx.status === 'pending' && tx.estimatedApproveDate && (
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-vv-orange">
                  <Clock className="h-3 w-3" />
                  Dự kiến duyệt:{' '}
                  {new Date(tx.estimatedApproveDate).toLocaleDateString('vi-VN')}
                </p>
              )}
            </div>

            {/* Amount + Status */}
            <div className="flex-shrink-0 text-right">
              <p className="text-body-md font-bold text-vv-sprout">
                +{formatXu(tx.cashbackAmount)}
              </p>
              <Badge
                variant={status.badgeVariant}
                className="mt-0.5 inline-flex items-center gap-0.5 rounded-full px-2 py-0 text-[11px]"
              >
                <StatusIcon className="h-2.5 w-2.5" />
                {status.label}
              </Badge>
              {tx.orderAmount && (
                <p className="mt-0.5 text-[11px] text-vv-textMuted">
                  từ {formatCurrency(tx.orderAmount)}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
