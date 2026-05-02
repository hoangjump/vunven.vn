import LazadaDealsClient from './LazadaDealsClient';
import {
  createWebToken,
  fetchProtectedBackend,
  getSessionIdForServerRender,
} from '@/lib/ecosystem-security';

type LazadaProduct = {
  id: number;
  itemId: string;
  title: string;
  imageUrl: string;
  price: string;
  discountPercent: string;
  commission: string;
  soldCount: string;
  campaignId: string;
  link: string;
  affiliateLink: string;
  rawData?: Record<string, unknown>;
};

type Campaign = {
  name: string;
  count: number;
};

export default async function LazadaDealsPage() {
  const sessionId = getSessionIdForServerRender();
  const initialToken = createWebToken(sessionId || 'anonymous', 'lazada');

  let campaigns: Campaign[] = [];
  let products: LazadaProduct[] = [];
  let total = 0;

  try {
    const [campaignsResponse, productsResponse] = await Promise.all([
      fetchProtectedBackend('/lazada/campaigns'),
      fetchProtectedBackend('/lazada/products?page=1&limit=20'),
    ]);

    const campaignsJson = await campaignsResponse.json();
    const productsJson = await productsResponse.json();

    campaigns = campaignsJson?.data || [];
    products = productsJson?.data?.products || [];
    total = productsJson?.data?.total || 0;
  } catch {
    // Let the client recover with follow-up requests.
  }

  return (
    <LazadaDealsClient
      initialToken={initialToken}
      initialCampaigns={campaigns}
      initialProducts={products}
      initialTotal={total}
    />
  );
}
