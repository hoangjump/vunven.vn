/**
 * Price History Service
 * Gọi API backend để lấy lịch sử giá sản phẩm (proxy qua giarevn.com)
 */

import api from './api';

export interface ProductInfo {
  name: string;
  price: string;
  priceNumber: number;
  priceBeforeDiscount: string;
  priceBeforeDiscountNumber: number;
  discount: number;
  ratingAvg: string;
  ratingCount: string;
  historicalSold: string;
  isOfficialShop: boolean;
  shopLocation: string;
  deltaPrice: number;
  description: string;
  image?: string;
}

export interface PriceHistoryPoint {
  date: string;
  price: number;
  timestamp: number;
}

export interface PriceHistoryData {
  product: ProductInfo | null;
  history: PriceHistoryPoint[];
  lowestPrice: number;
  highestPrice: number;
  currentPrice: number;
  compare: string;
}

/**
 * Fetch price history từ backend (proxy giarevn.com để tránh CORS)
 * @param url - Link sản phẩm Shopee/Lazada/Tiki
 */
export async function fetchPriceHistory(url: string): Promise<PriceHistoryData | null> {
  try {
    const response = await api.post('/shopee/price-history', { url });
    const data = response.data;

    if (!data.success) {
      console.error('Price history API error:', data.error);
      return null;
    }

    const productData = data.product;
    const historyData = data.history;

    // Parse product info
    const product: ProductInfo | null = productData ? {
      name: productData.name || '',
      price: productData.price || '0',
      priceNumber: parsePrice(productData.price),
      priceBeforeDiscount: productData.price_before_discount || productData.price || '0',
      priceBeforeDiscountNumber: parsePrice(productData.price_before_discount || productData.price),
      discount: calculateDiscount(productData.price_before_discount, productData.price),
      ratingAvg: productData.rating_avg || '0',
      ratingCount: productData.rating_count || '0',
      historicalSold: productData.historical_sold || '0',
      isOfficialShop: productData.is_official_shop || false,
      shopLocation: productData.shop_location || '',
      deltaPrice: productData.delta_price || 0,
      description: productData.description || '',
    } : null;

    // Parse price history
    const history: PriceHistoryPoint[] = [];
    if (historyData?.prices && historyData?.ts) {
      const prices = historyData.prices;
      const timestamps = historyData.ts;
      
      for (let i = 0; i < Math.min(prices.length, timestamps.length); i++) {
        history.push({
          date: formatDate(timestamps[i]),
          price: prices[i],
          timestamp: timestamps[i],
        });
      }
    }

    // Calculate stats
    const priceValues = history.map(h => h.price);
    const lowestPrice = priceValues.length > 0 ? Math.min(...priceValues) : 0;
    const highestPrice = priceValues.length > 0 ? Math.max(...priceValues) : 0;
    const currentPrice = historyData?.price || (priceValues.length > 0 ? priceValues[priceValues.length - 1] : 0);

    return {
      product,
      history,
      lowestPrice,
      highestPrice,
      currentPrice,
      compare: data.compare || '',
    };
  } catch (error) {
    console.error('Failed to fetch price history:', error);
    return null;
  }
}

/**
 * Parse price string to number
 * "86.000" -> 86000 (VN thousands separator)
 * "570000.00" -> 570000 (decimal format from DB)
 * 570000 -> 570000 (already number)
 */
function parsePrice(priceStr: string | number): number {
  if (typeof priceStr === 'number') return Math.round(priceStr);
  if (!priceStr) return 0;
  const s = String(priceStr).trim();
  // Detect decimal format: "570000.00" — has dot followed by exactly 1-2 digits at end
  if (/^\d+\.\d{1,2}$/.test(s)) {
    return Math.round(parseFloat(s));
  }
  // Vietnamese format: "570.000" — dots are thousands separators
  return parseInt(s.replace(/\./g, '').replace(/,/g, ''), 10) || 0;
}

/**
 * Calculate discount percentage
 */
function calculateDiscount(originalPrice: string, currentPrice: string): number {
  const original = parsePrice(originalPrice);
  const current = parsePrice(currentPrice);
  if (original <= 0 || current <= 0 || original <= current) return 0;
  return Math.round(((original - current) / original) * 100);
}

/**
 * Format timestamp to date string
 */
function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/**
 * Format price to Vietnamese currency
 */
export function formatPriceVN(price: number): string {
  return new Intl.NumberFormat('vi-VN').format(price) + 'đ';
}
