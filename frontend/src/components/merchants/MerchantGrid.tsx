import { Merchant } from '@/types';
import { MerchantCard } from './MerchantCard';

interface MerchantGridProps {
  merchants: Merchant[];
  title?: string;
  emptyMessage?: string;
}

export function MerchantGrid({
  merchants,
  title,
  emptyMessage = 'Không có cửa hàng nào',
}: MerchantGridProps) {
  return (
    <div>
      {title && (
        <h2 className="text-2xl font-bold text-gray-900 mb-6">{title}</h2>
      )}
      
      {merchants.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {merchants.map((merchant) => (
            <MerchantCard key={merchant.merchantId} merchant={merchant} />
          ))}
        </div>
      ) : (
        <div className="text-center py-12 text-gray-500">{emptyMessage}</div>
      )}
    </div>
  );
}
