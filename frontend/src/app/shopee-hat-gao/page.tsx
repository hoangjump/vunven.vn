import ShopeeXuClient from './ShopeeXuClient';
import {
  createWebToken,
  fetchProtectedBackend,
  getSessionIdForServerRender,
} from '@/lib/ecosystem-security';

type ShopeeXuItem = {
  drawId: number;
  sessionId: number;
  userId: number;
  shopId: string;
  userName: string;
  startTime: number;
  slot: number;
  maxcoin: number;
  viewer_count: string | number;
};

export default async function ShopeeXuPage() {
  const sessionId = getSessionIdForServerRender();
  const initialToken = createWebToken(sessionId || 'anonymous', 'shopee-hat-gao');

  let initialItems: ShopeeXuItem[] = [];
  try {
    const response = await fetchProtectedBackend('/flash-deals/shopee-hat-gao');
    const json = await response.json();
    initialItems = json?.data || [];
  } catch {
    // Let the client retry.
  }

  return (
    <ShopeeXuClient initialToken={initialToken} initialItems={initialItems} />
  );
}
