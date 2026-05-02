import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class ShopeePriceService {
  private readonly logger = new Logger(ShopeePriceService.name);

  private readonly HEADERS = {
    accept: 'text/html,application/json',
    'accept-language': 'vi,en;q=0.9',
    origin: 'https://giarevn.com',
    referer: 'https://giarevn.com/',
    'user-agent':
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36',
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async fetchPriceHistory(url: string): Promise<any> {
    try {
      this.logger.log(`Fetching price history for: ${url}`);

      // Step 1: Search product → get slug + name
      const searchResult = await this.searchProduct(url);
      if (!searchResult) {
        return { success: false, error: 'Product not found on giarevn.com' };
      }
      const { slug, name: searchName } = searchResult;
      this.logger.log(
        `Found slug: ${slug}, name: ${searchName?.substring(0, 50)}`,
      );

      // Step 2: Fetch product page → parse product info + server island URL
      const pageUrl = `https://giarevn.com${slug}`;
      const pageRes = await fetch(pageUrl, {
        headers: this.HEADERS,
        signal: AbortSignal.timeout(12000),
        redirect: 'follow',
      });
      if (!pageRes.ok) {
        return {
          success: false,
          error: `Product page error: ${pageRes.status}`,
        };
      }
      const html = await pageRes.text();

      // Parse product info from HTML (use search name as fallback)
      const product = this.parseProductFromHtml(html, searchName);

      // Extract shopId/itemId from input URL for DB caching
      const ids = this.extractShopeeIds(url);
      if (product && ids) {
        product.shopid = ids.shopId;
        product.itemid = ids.itemId;
      }

      // Step 3: Extract server island URL for price chart and fetch it
      const islandUrl = this.extractServerIslandUrl(html, 'PriceHistoryChart');
      let history = null;

      if (islandUrl) {
        try {
          const islandRes = await fetch(`https://giarevn.com${islandUrl}`, {
            headers: this.HEADERS,
            signal: AbortSignal.timeout(10000),
            redirect: 'follow',
          });
          if (islandRes.ok) {
            const islandHtml = await islandRes.text();
            history = this.parsePriceChartFromHtml(islandHtml);
          }
        } catch (err) {
          this.logger.warn(`Server island fetch failed: ${err.message}`);
        }
      }

      if (!product && !history) {
        return { success: false, error: 'Could not parse product data' };
      }

      this.logger.log(
        `Price history: ${history?.prices?.length || 0} data points`,
      );

      // Convert date labels "15/08/2025" → unix timestamps (ms)
      const timestamps: number[] = (history?.labels || []).map(
        (label: string) => {
          const parts = label.split('/');
          if (parts.length === 3) {
            // DD/MM/YYYY → Date
            return new Date(`${parts[2]}-${parts[1]}-${parts[0]}`).getTime();
          }
          return Date.now();
        },
      );

      // Prefer history prices (reliable) over HTML-parsed prices (regex can be wrong)
      const currentPrice = history?.currentPrice || product?.price || 0;
      const originalPrice =
        history?.highestPrice || product?.price || currentPrice;

      return {
        success: true,
        product: product
          ? {
              name: product.name,
              image: product.image,
              shopid: product.shopid || null,
              itemid: product.itemid || null,
              price: currentPrice,
              price_before_discount: originalPrice,
              rating_avg: String(product.rating || 0),
              rating_count: '0',
              historical_sold: String(product.sold || 0),
              sold: product.sold || 0,
              is_official_shop: false,
              shop_location: product.location || '',
              delta_price: 0,
              description: '',
            }
          : null,
        history: history
          ? {
              prices: history.prices,
              ts: timestamps,
              price: history.currentPrice,
            }
          : null,
        compare: '',
      };
    } catch (error) {
      this.logger.error(`Failed to fetch price history: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Step 1: Search product by URL → returns slug + name
   */
  private async searchProduct(
    url: string,
  ): Promise<{ slug: string; name: string } | null> {
    try {
      const res = await fetch(
        'https://giarevn.com/_actions/searchProductByUrl/',
        {
          method: 'POST',
          headers: { ...this.HEADERS, 'content-type': 'application/json' },
          body: JSON.stringify(url),
          signal: AbortSignal.timeout(10000),
          redirect: 'follow',
        },
      );
      if (!res.ok) return null;

      const data = await res.json();
      // Response format: [{"slug":1,"name":2},"/product/xxx","Product Name"]
      if (Array.isArray(data) && data.length >= 2) {
        return {
          slug: data[1] as string,
          name: (data.length >= 3 ? (data[2] as string) : '') || '',
        };
      }
      return null;
    } catch (err) {
      this.logger.warn(`Search product failed: ${err.message}`);
      return null;
    }
  }

  /**
   * Parse product info from product page HTML
   * Fallback name: searchName passed externally
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private parseProductFromHtml(html: string, fallbackName?: string): any {
    // Try multiple selectors for product name (giarevn.com may change HTML)
    // Note: product-name h1 may contain <img> before text, so skip child tags
    const name =
      this.extractHtml(
        html,
        /id="product-name"[^>]*>(?:<[^>]*>|\s)*([^<]{5,})/,
      ) ||
      this.extractHtml(
        html,
        /class="product-name"[^>]*>(?:<[^>]*>|\s)*([^<]{5,})/,
      ) ||
      this.extractHtml(
        html,
        /<h1[^>]*class="[^"]*title[^"]*"[^>]*>(?:<[^>]*>|\s)*([^<]{5,})/,
      ) ||
      this.extractHtml(html, /<h1[^>]*>(?:<[^>]*>|\s)*([^<]{10,})/) ||
      this.extractHtml(html, /<title>\s*(?:Xem giá\s+)?([^<|–\-]+)/) ||
      fallbackName ||
      null;

    const image = this.extractHtml(html, /og:image"\s*content="([^"]+)"/);
    const priceStr = this.extractHtml(html, /(\d[\d,.]+)đ/);
    const ratingStr = this.extractHtml(html, /([\d.]+)\s*đánh giá/);
    const soldStr =
      this.extractHtml(html, /([\d,.k]+)\s*lượt bán/i) ||
      this.extractHtml(html, /([\d,.k]+)\s*luot bán/i);

    // Don't bail if only name is missing — still parse what we can
    if (!name && !priceStr && !image) return null;

    let sold = 0;
    if (soldStr) {
      if (soldStr.includes('k')) {
        sold = Math.round(
          parseFloat(soldStr.replace('k', '').replace(',', '.')) * 1000,
        );
      } else {
        sold = parseInt(soldStr.replace(/[,.]/g, ''), 10) || 0;
      }
    }

    return {
      name: name ? name.trim() : '',
      image: image || null,
      price: priceStr ? parseInt(priceStr.replace(/[,.]/g, ''), 10) : 0,
      rating: ratingStr ? parseFloat(ratingStr) : 0,
      sold,
      location: null,
    };
  }

  /**
   * Extract server island URL from HTML
   */
  private extractServerIslandUrl(
    html: string,
    component: string,
  ): string | null {
    const regex = new RegExp(`/_server-islands/${component}\\?[^"'\\s]+`, 'i');
    const match = html.match(regex);
    if (!match) return null;
    // Decode HTML entities
    return match[0].replace(/&amp;/g, '&').replace(/&#34;/g, '"');
  }

  /**
   * Parse price chart data from server island HTML
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private parsePriceChartFromHtml(html: string): any {
    // Extract data-prices="[...]"
    const pricesMatch = html.match(/data-prices="(\[[^\]]+\])"/);
    // Extract data-labels="[...]" (HTML entities encoded)
    const labelsMatch = html.match(/data-labels="([^"]+)"/);
    // Extract price stats
    const highest = this.extractHtml(html, /highest">(\d[\d,.k]*)/);
    const current = this.extractHtml(html, /current">(\d[\d,.k]*)/);
    const lowest = this.extractHtml(html, /lowest">(\d[\d,.k]*)/);

    if (!pricesMatch) return null;

    const prices: number[] = JSON.parse(pricesMatch[1]);

    let labels: string[] = [];
    if (labelsMatch) {
      // Decode HTML entities: &#34; → "
      const decoded = labelsMatch[1]
        .replace(/&#34;/g, '"')
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&');
      try {
        labels = JSON.parse(decoded);
      } catch {
        labels = [];
      }
    }

    const parsePrice = (s: string | null): number => {
      if (!s) return 0;
      if (s.includes('k'))
        return Math.round(
          parseFloat(s.replace('k', '').replace(',', '.')) * 1000,
        );
      return parseInt(s.replace(/[,.]/g, ''), 10) || 0;
    };

    return {
      prices,
      labels,
      highestPrice: parsePrice(highest),
      currentPrice: parsePrice(current),
      lowestPrice: parsePrice(lowest),
    };
  }

  /**
   * Extract shopId/itemId from Shopee URL
   */
  private extractShopeeIds(
    url: string,
  ): { shopId: number; itemId: number } | null {
    // Format: -i.{shopId}.{itemId}
    const iMatch = url.match(/[\-.]i\.(\d+)\.(\d+)/);
    if (iMatch)
      return {
        shopId: parseInt(iMatch[1], 10),
        itemId: parseInt(iMatch[2], 10),
      };

    // Format: /product/{shopId}/{itemId}
    const pMatch = url.match(/product\/(\d+)\/(\d+)/);
    if (pMatch)
      return {
        shopId: parseInt(pMatch[1], 10),
        itemId: parseInt(pMatch[2], 10),
      };

    return null;
  }

  private extractHtml(html: string, regex: RegExp): string | null {
    const match = html.match(regex);
    return match ? match[1] : null;
  }
}
