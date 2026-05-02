import Deal1KClient from './Deal1KClient';
import {
  createWebToken,
  fetchProtectedBackend,
  getSessionIdForServerRender,
} from '@/lib/ecosystem-security';

type TimeSlot = {
  startTime: number;
  endTime: number;
  startTimeDisplay: string;
  endTimeDisplay: string;
};

type FlashDealProduct = {
  id: number;
  itemId: string;
  shopId: string;
  productName: string;
  stock: number;
  imageUrl: string;
  discountPercent: number;
  priceBeforeDiscount: number;
  priceAfterDiscount: number;
  price: string;
  ratingStar: number;
  startTime: number;
  endTime: number;
};

export default async function Deal1KPage() {
  const sessionId = getSessionIdForServerRender();
  const initialToken = createWebToken(sessionId || 'anonymous', 'deal1k');

  let timeSlots: TimeSlot[] = [];
  let activeSlot: number | null = null;
  let products: FlashDealProduct[] = [];
  let hasNext = false;

  try {
    const timeSlotsResponse = await fetchProtectedBackend(
      '/flash-deals/time-slots',
    );
    const timeSlotsJson = await timeSlotsResponse.json();
    timeSlots = timeSlotsJson?.data?.timeSlots || [];
    activeSlot = timeSlotsJson?.data?.defaultStartTime || null;

    if (activeSlot) {
      const productsResponse = await fetchProtectedBackend(
        `/flash-deals/products?startTime=${activeSlot}&page=1&pageSize=20&priceRange=1K`,
      );
      const productsJson = await productsResponse.json();
      products = productsJson?.data?.products || [];
      hasNext = Boolean(productsJson?.data?.hasNext);
    }
  } catch {
    // Render page shell and let client recover on interaction.
  }

  return (
    <Deal1KClient
      initialToken={initialToken}
      initialTimeSlots={timeSlots}
      initialActiveSlot={activeSlot}
      initialProducts={products}
      initialHasNext={hasNext}
    />
  );
}
