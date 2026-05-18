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
        <h2 className="text-display-md text-ink mb-6">{title}</h2>
      )}

      {merchants.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2 desktop:grid-cols-4">
          {merchants.map((merchant) => (
            <MerchantCard key={merchant.merchantId} merchant={merchant} />
          ))}
        </div>
      ) : (
        <div className="py-12 text-center text-vv-textMuted">{emptyMessage}</div>
      )}
    </div>
  );
}
