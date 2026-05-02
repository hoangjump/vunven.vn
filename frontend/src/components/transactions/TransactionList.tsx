import { CashbackTransaction, TransactionStatus } from '@/types';
import { formatDate, formatCurrency, formatXu } from '@/lib/utils';
import {
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  BanknotesIcon,
  ShoppingBagIcon,
} from '@heroicons/react/24/outline';

interface TransactionListProps {
  transactions: CashbackTransaction[];
}

const statusConfig: Record<
  TransactionStatus,
  { 
    label: string; 
    bgColor: string; 
    textColor: string;
    borderColor: string;
    icon: typeof ClockIcon;
    iconColor: string;
  }
> = {
  pending: {
    label: 'Đang chờ',
    bgColor: 'bg-amber-50',
    textColor: 'text-amber-700',
    borderColor: 'border-amber-200',
    icon: ClockIcon,
    iconColor: 'text-amber-500',
  },
  confirmed: {
    label: 'Đã xác nhận',
    bgColor: 'bg-blue-50',
    textColor: 'text-blue-700',
    borderColor: 'border-blue-200',
    icon: CheckCircleIcon,
    iconColor: 'text-blue-500',
  },
  approved: {
    label: 'Đã duyệt',
    bgColor: 'bg-emerald-50',
    textColor: 'text-emerald-700',
    borderColor: 'border-emerald-200',
    icon: CheckCircleIcon,
    iconColor: 'text-emerald-500',
  },
  rejected: {
    label: 'Từ chối',
    bgColor: 'bg-red-50',
    textColor: 'text-red-700',
    borderColor: 'border-red-200',
    icon: XCircleIcon,
    iconColor: 'text-red-500',
  },
  paid: {
    label: 'Đã thanh toán',
    bgColor: 'bg-purple-50',
    textColor: 'text-purple-700',
    borderColor: 'border-purple-200',
    icon: BanknotesIcon,
    iconColor: 'text-purple-500',
  },
};

export function TransactionList({ transactions }: TransactionListProps) {
  if (transactions.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <ShoppingBagIcon className="w-10 h-10 text-gray-400" />
        </div>
        <h3 className="font-semibold text-gray-900 mb-2">Chưa có giao dịch</h3>
        <p className="text-gray-500">Bắt đầu mua sắm để nhận hạt gạo thưởng!</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-gray-100">
      {transactions.map((tx, index) => {
        const status = statusConfig[tx.status];
        const StatusIcon = status.icon;
        
        return (
          <div
            key={tx.transactionId}
            className="p-5 hover:bg-gray-50/50 transition-all duration-200 group"
            style={{ animationDelay: `${index * 50}ms` }}
          >
            <div className="flex items-center gap-4">
              {/* Merchant Logo */}
              <div className="relative">
                <div className="w-14 h-14 bg-gradient-to-br from-gray-100 to-gray-200 rounded-2xl 
                                flex items-center justify-center shadow-sm group-hover:shadow-md 
                                transition-shadow duration-200 overflow-hidden">
                  {tx.merchant?.logoUrl ? (
                    <img 
                      src={tx.merchant.logoUrl} 
                      alt={tx.merchant.merchantName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="font-bold text-xl text-gray-500">
                      {tx.merchant?.merchantName?.charAt(0) || '?'}
                    </span>
                  )}
                </div>
                {/* Status indicator dot */}
                <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full ${status.bgColor} 
                                 border-2 border-white shadow-sm flex items-center justify-center`}>
                  <StatusIcon className={`w-3 h-3 ${status.iconColor}`} />
                </div>
              </div>

              {/* Transaction Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="font-semibold text-gray-900 truncate">
                    {tx.itemName || tx.merchant?.merchantName || 'Cửa hàng'}
                  </h4>
                  <span className={`flex-shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 
                                    rounded-full text-xs font-medium border
                                    ${status.bgColor} ${status.textColor} ${status.borderColor}`}>
                    <StatusIcon className="w-3 h-3" />
                    {status.label}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-gray-500">
                    {tx.merchant?.merchantName || 'Shopee'}
                  </span>
                  <span className="text-gray-300">•</span>
                  <span className="text-gray-400">
                    {formatDate(tx.purchaseDate)}
                  </span>
                </div>
              </div>

              {/* Amount */}
              <div className="text-right flex-shrink-0">
                <div className="flex items-center justify-end gap-1 mb-1">
                  <span className="text-lg font-bold bg-gradient-to-r from-primary-600 to-purple-600 
                                   bg-clip-text text-transparent">
                    +{formatXu(tx.cashbackAmount)}
                  </span>
                </div>
                <p className="text-sm text-gray-500">
                  từ <span className="font-medium">{formatCurrency(tx.orderAmount)}</span>
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
