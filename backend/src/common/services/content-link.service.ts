/**
 * Content Link Service
 *
 * Xử lý link trong nội dung social feed & chat:
 * - Link Shopee (*.shopee.*) → chuyển thành affiliate link VunVen + rút gọn qua vunven.vn/s/xxx
 * - Link TikTok Shop (*.tiktok.com, shop.tiktok.com) → AccessTrade affiliate + rút gọn vunven.vn/s/xxx
 * - Link Lazada (*.lazada.vn) → AccessTrade affiliate + rút gọn vunven.vn/s/xxx
 * - Link khác → xóa, không cho phép
 *
 * UTM params cho social/chat: utm_source=vunven, utm_medium=FB000
 *
 * Theo docs Shopee: https://help.shopee.vn/portal/10/article/172955
 * Format: https://s.shopee.vn/an_redir?origin_link={encoded_landing_page}&affiliate_id={id}&sub_id={v1}-{v2}-{v3}-{v4}-{v5}
 * sub_id PHẢI có đủ 5 phần cách nhau bởi dấu -
 * origin_link PHẢI là link trang đích gốc (shopee.vn/...), không phải short link (s.shopee.vn/xxx)
 */
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UrlShortenerService } from '@modules/url-shortener/url-shortener.service';
import { AccessTradeService } from '@modules/accesstrade/accesstrade.service';

const SHOPEE_AFFILIATE_ID = '17363110033';

/**
 * sub_id format: {value1}-{value2}-{value3}-{value4}-{value5}
 * value1 = sub-publisher id (vunven)
 * value2 = network click id (FB000)
 * value3 = referral source
 * value4 = custom value
 * value5 = custom value
 */
const SHOPEE_SUBID1 = 'vunven';
const SHOPEE_SUBID2 = 'FB000';
const SHOPEE_SUBID3 = '';
const SHOPEE_SUBID4 = '';
const SHOPEE_SUBID5 = '';

/** System user ID for auto-generated short links */
const SYSTEM_USER_ID = 1;

/** Regex to match URLs in text */
const URL_REGEX = /https?:\/\/[^\s<>"'{}|\\^`\[\])(,]+/g;

/** Shopee short link patterns that need resolving to original URL */
const SHOPEE_SHORT_LINK_REGEX =
  /^https?:\/\/(s\.shopee\.vn|shope\.ee)\/[A-Za-z0-9]+$/;

@Injectable()
export class ContentLinkService {
  private readonly logger = new Logger(ContentLinkService.name);
  private readonly shortUrlBase: string;

  constructor(
    private readonly urlShortenerService: UrlShortenerService,
    private readonly configService: ConfigService,
    private readonly accessTradeService: AccessTradeService,
  ) {
    this.shortUrlBase = this.configService.get<string>(
      'SHORT_URL_BASE',
      'https://vunven.vn/s',
    );
  }

  /**
   * Process all links in text content:
   * - Shopee links → affiliate + rút gọn vunven.vn/s/xxx
   * - TikTok/Lazada links → AccessTrade affiliate + rút gọn vunven.vn/s/xxx
   * - Other links → [link không được phép]
   */
  async processContentLinks(content: string): Promise<string> {
    if (!content) return content;

    // Extract all URLs first
    const urls = content.match(URL_REGEX);
    if (!urls || urls.length === 0) return content;

    // Deduplicate
    const uniqueUrls = [...new Set(urls)];

    // Build a replacement map: originalUrl → replacement
    const replacements = new Map<string, string>();

    for (const url of uniqueUrls) {
      try {
        if (this.isAlreadyVunVenLink(url)) {
          // Already a VunVen short link → keep
          replacements.set(url, url);
        } else if (this.isShopeeUrl(url)) {
          // Shopee → affiliate + shorten
          const shortUrl = await this.convertAndShortenShopeeUrl(url);
          replacements.set(url, shortUrl);
        } else if (this.accessTradeService.isTikTokUrl(url)) {
          // TikTok Shop → AccessTrade affiliate + shorten via VunVen
          const shortUrl = await this.convertAndShortenAccessTradeUrl(
            url,
            'tiktok',
          );
          replacements.set(url, shortUrl);
        } else if (this.accessTradeService.isLazadaUrl(url)) {
          // Lazada → AccessTrade affiliate + shorten via VunVen
          const shortUrl = await this.convertAndShortenAccessTradeUrl(
            url,
            'lazada',
          );
          replacements.set(url, shortUrl);
        } else {
          // Other links → block
          replacements.set(url, '[link không được phép]');
        }
      } catch (error) {
        this.logger.warn(`Failed to process URL ${url}: ${error.message}`);
        const isSupported =
          this.isShopeeUrl(url) ||
          this.accessTradeService.isTikTokUrl(url) ||
          this.accessTradeService.isLazadaUrl(url);
        replacements.set(url, isSupported ? url : '[link không được phép]');
      }
    }

    // Apply replacements
    let result = content;
    for (const [original, replacement] of replacements) {
      result = result.split(original).join(replacement);
    }

    return result;
  }

  /**
   * Convert Shopee URL to affiliate link, then shorten via VunVen
   *
   * Flow:
   * 1. Nếu là Shopee short link (s.shopee.vn/xxx) → resolve về URL gốc (shopee.vn/product/...)
   * 2. Clean URL gốc (xóa tracking params)
   * 3. Encode URL gốc
   * 4. Build an_redir link với affiliate_id + sub_id (5 phần)
   * 5. Rút gọn qua vunven.vn/s/xxx
   */
  private async convertAndShortenShopeeUrl(
    originalUrl: string,
  ): Promise<string> {
    // Step 1: Resolve short link to landing page if needed
    let landingPageUrl = originalUrl;
    if (this.isShopeeShortLink(originalUrl)) {
      const resolved = await this.resolveShopeeShortLink(originalUrl);
      if (resolved) {
        landingPageUrl = resolved;
        this.logger.log(
          `Resolved Shopee short link: ${originalUrl} → ${landingPageUrl}`,
        );
      }
    }

    // Step 2: Clean the landing page URL
    const cleanedUrl = this.cleanShopeeUrl(landingPageUrl);

    // Step 3: Encode the landing page URL
    const encodedUrl = encodeURIComponent(cleanedUrl);

    // Step 4: Build an_redir link with full 5-part sub_id
    // Format: https://s.shopee.vn/an_redir?origin_link={encoded}&affiliate_id={id}&sub_id={v1}-{v2}-{v3}-{v4}-{v5}
    const subId = [
      SHOPEE_SUBID1,
      SHOPEE_SUBID2,
      SHOPEE_SUBID3,
      SHOPEE_SUBID4,
      SHOPEE_SUBID5,
    ].join('-');
    const affiliateLink = `https://s.shopee.vn/an_redir?origin_link=${encodedUrl}&affiliate_id=${SHOPEE_AFFILIATE_ID}&sub_id=${subId}`;

    this.logger.debug(`Built affiliate link: ${affiliateLink}`);

    // Step 5: Shorten via UrlShortenerService → vunven.vn/s/xxx
    try {
      const shortened = await this.urlShortenerService.create(SYSTEM_USER_ID, {
        originalUrl: affiliateLink,
        title: `Shopee: ${this.extractShopeeTitle(cleanedUrl)}`,
      });
      const shortUrl = `${this.shortUrlBase}/${shortened.shortCode}`;
      this.logger.log(`Shortened: ${originalUrl} → ${shortUrl}`);
      return shortUrl;
    } catch (error) {
      this.logger.warn(
        `Failed to shorten URL, returning affiliate link directly: ${error.message}`,
      );
      return affiliateLink;
    }
  }

  /**
   * Convert TikTok/Lazada URL → AccessTrade affiliate link → rút gọn vunven.vn/s/xxx
   *
   * Flow:
   * 1. Gọi AccessTrade API tạo affiliate link (utm_source=vunven, utm_medium=FB000)
   * 2. Rút gọn qua vunven.vn/s/xxx
   * Note: Đưa thẳng link gốc/short link vào AT API, không cần resolve
   */
  private async convertAndShortenAccessTradeUrl(
    originalUrl: string,
    type: 'tiktok' | 'lazada',
  ): Promise<string> {
    // Call AccessTrade API directly — AT handles short links
    const utmOptions = {
      utmSource: 'vunven',
      utmMedium: 'FB000',
    };

    let result: {
      success: boolean;
      message: string;
      data?: { affiliateUrl?: string; shortUrl?: string };
    };

    if (type === 'tiktok') {
      result = await this.accessTradeService.createTikTokShopLink(
        originalUrl,
        'FB000',
        utmOptions,
      );
    } else {
      result = await this.accessTradeService.createLazadaLink(
        originalUrl,
        'FB000',
        utmOptions,
      );
    }

    if (!result.success || !result.data?.affiliateUrl) {
      this.logger.warn(
        `AccessTrade link creation failed for ${type}: ${result.message}`,
      );
      // Return original URL instead of blocking — it's a supported merchant
      return originalUrl;
    }

    const affiliateUrl = result.data.affiliateUrl;
    const label = type === 'tiktok' ? 'TikTok Shop' : 'Lazada';

    // Step 3: Shorten via VunVen URL shortener → vunven.vn/s/xxx
    try {
      const shortened = await this.urlShortenerService.create(SYSTEM_USER_ID, {
        originalUrl: affiliateUrl,
        title: `${label}: ${this.extractTitle(originalUrl, type)}`,
      });
      const shortUrl = `${this.shortUrlBase}/${shortened.shortCode}`;
      this.logger.log(`${label} shortened: ${originalUrl} → ${shortUrl}`);
      return shortUrl;
    } catch (error) {
      this.logger.warn(
        `Failed to shorten ${label} URL, returning AT link: ${error.message}`,
      );
      return result.data.shortUrl || affiliateUrl;
    }
  }

  /**
   * Extract a readable title from TikTok/Lazada URL
   */
  private extractTitle(url: string, type: 'tiktok' | 'lazada'): string {
    try {
      const urlObj = new URL(url);
      const path = urlObj.pathname.replace(/^\//, '');
      if (path && path.length > 5) {
        return decodeURIComponent(path).replace(/[-_]/g, ' ').substring(0, 60);
      }
      return urlObj.hostname;
    } catch {
      return type;
    }
  }

  /**
   * Check if URL is a Shopee short link (s.shopee.vn/xxx or shope.ee/xxx)
   * These need to be resolved to the actual landing page before encoding
   */
  private isShopeeShortLink(url: string): boolean {
    try {
      const urlObj = new URL(url);
      const host = urlObj.hostname;
      // s.shopee.vn/8KkHPZyDxI or shope.ee/xxx — short path, no query usually
      if (
        (host === 's.shopee.vn' || host === 'shope.ee') &&
        urlObj.pathname.length > 1
      ) {
        // But NOT an_redir (that's already an affiliate format)
        if (urlObj.pathname.includes('an_redir')) return false;
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  /**
   * Resolve a Shopee short link to its actual landing page URL
   * by following the redirect chain (HEAD request)
   */
  private async resolveShopeeShortLink(
    shortUrl: string,
  ): Promise<string | null> {
    try {
      // Use fetch with redirect: 'manual' to get Location header
      const response = await fetch(shortUrl, {
        method: 'GET',
        redirect: 'manual',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        },
      });

      const location = response.headers.get('location');
      if (location) {
        // Clean the resolved URL (remove affiliate/tracking params from the redirect)
        return this.cleanShopeeUrl(location);
      }

      // Some short links might do a 200 with meta refresh or JS redirect
      // Try reading the body for og:url or canonical
      if (response.ok) {
        const body = await response.text();
        const ogUrlMatch = body.match(/property="og:url"\s+content="([^"]+)"/);
        if (ogUrlMatch?.[1]) {
          return this.cleanShopeeUrl(ogUrlMatch[1]);
        }
      }

      this.logger.warn(
        `Could not resolve Shopee short link: ${shortUrl} (status: ${response.status})`,
      );
      return null;
    } catch (error) {
      this.logger.warn(
        `Error resolving Shopee short link ${shortUrl}: ${error.message}`,
      );
      return null;
    }
  }

  /**
   * Resolve a Lazada short link (s.lazada.vn) to its full product URL
   * Returns { expandedUrl, cleanUrl, itemId, skuId } or null
   */
  async resolveLazadaShortLink(shortUrl: string): Promise<{
    expandedUrl: string;
    cleanUrl: string;
    itemId: string | null;
    skuId: string | null;
  } | null> {
    try {
      // Step 1: Fetch the short URL
      const response = await fetch(shortUrl, {
        method: 'GET',
        redirect: 'manual',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        },
      });

      let expandedUrl = response.headers.get('location');

      if (!expandedUrl && response.ok) {
        // Lazada /s. links return 200 with JS redirect — parse REDIRECTURL from HTML
        const body = await response.text();
        const redirectMatch = body.match(
          /REDIRECTURL\s*=\s*new\s+URL\(\s*'([^']+)'\s*\)/,
        );
        if (redirectMatch?.[1]) {
          expandedUrl = redirectMatch[1];
        } else {
          // Fallback: og:url or setTimeout redirect
          const ogMatch = body.match(/property="og:url"\s+content="([^"]+)"/);
          if (ogMatch?.[1]) expandedUrl = ogMatch[1];
          else {
            const timeoutMatch = body.match(
              /setTimeout\("window\.location\.href\s*=\s*'([^']+)'/,
            );
            if (timeoutMatch?.[1]) expandedUrl = timeoutMatch[1];
          }
        }
      }

      if (!expandedUrl) {
        this.logger.warn(
          `Could not resolve Lazada short link: ${shortUrl} (status: ${response.status})`,
        );
        return null;
      }

      // Step 2: Follow redirect chain until final product URL (max 5 hops)
      for (let i = 0; i < 5; i++) {
        // Stop if we reached a product page
        if (
          expandedUrl.includes('lazada.vn/products/') ||
          expandedUrl.includes('lazada.vn/p/')
        )
          break;
        // Stop if not a Lazada domain
        if (!expandedUrl.includes('lazada.vn')) break;

        const hop = await fetch(expandedUrl, {
          method: 'GET',
          redirect: 'manual',
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
          },
        });
        const nextUrl = hop.headers.get('location');
        if (!nextUrl) break;
        expandedUrl = nextUrl;
      }

      // Clean URL: remove tracking params
      const cleanUrl = this.cleanLazadaUrl(expandedUrl);

      // Extract itemId and skuId from URL pattern: -i{itemId}-s{skuId}.html or i{itemId}
      const itemMatch = cleanUrl.match(/[-/]i(\d+)/);
      const skuMatch = cleanUrl.match(/[-/]s(\d+)/);

      return {
        expandedUrl,
        cleanUrl,
        itemId: itemMatch?.[1] || null,
        skuId: skuMatch?.[1] || null,
      };
    } catch (error) {
      this.logger.warn(
        `Error resolving Lazada short link ${shortUrl}: ${error.message}`,
      );
      return null;
    }
  }

  /**
   * Clean Lazada URL — remove tracking/affiliate params, keep product path
   */
  private cleanLazadaUrl(url: string): string {
    try {
      const urlObj = new URL(url);
      // Remove known tracking params
      const trackingParams = [
        'trafficFrom',
        'laz_trackid',
        'mkttid',
        'exlaz',
        'spm',
        'scm',
        'clickTrackInfo',
        'search',
        'mp',
        'c_product',
        'acm',
        'abtest',
        'from_gps',
      ];
      trackingParams.forEach((p) => urlObj.searchParams.delete(p));
      return urlObj.toString();
    } catch {
      return url;
    }
  }

  /**
   * Extract a readable title from Shopee URL
   */
  private extractShopeeTitle(url: string): string {
    try {
      const urlObj = new URL(url);
      const path = urlObj.pathname
        .replace(/^\//, '')
        .replace(/-i\.\d+\.\d+$/, '');
      if (path && path.length > 5) {
        return decodeURIComponent(path).replace(/-/g, ' ').substring(0, 80);
      }
      return urlObj.hostname;
    } catch {
      return 'link';
    }
  }

  private isShopeeUrl(url: string): boolean {
    try {
      const urlObj = new URL(url);
      return (
        urlObj.hostname.includes('shopee') || urlObj.hostname === 'shope.ee'
      );
    } catch {
      return false;
    }
  }

  private isAlreadyVunVenLink(url: string): boolean {
    return url.includes('vunven.vn/s/');
  }

  /**
   * Clean Shopee URL by removing ALL tracking/affiliate params
   * Keep only the essential path (product page, shop page, etc.)
   */
  private cleanShopeeUrl(url: string): string {
    try {
      // Decode any double-encoding first
      let decoded = url;
      let prev = '';
      while (prev !== decoded) {
        prev = decoded;
        try {
          decoded = decodeURIComponent(decoded);
        } catch {
          break;
        }
      }

      const urlObj = new URL(decoded);
      const paramsToRemove = [
        // Affiliate tracking
        'mmp_pid',
        'uls_trackid',
        'utm_campaign',
        'utm_content',
        'utm_medium',
        'utm_source',
        'utm_term',
        'af_siteid',
        'af_sub_siteid',
        'af_click_lookback',
        'af_viewthrough_lookback',
        'c',
        'pid',
        'is_from_login',
        'af_reengagement_window',
        'is_retargeting',
        'deep_link_value',
        'af_web_dp',
        'sp_atk',
        'xptdk',
        'smtt',
        'publish_id',
        'source',
        'extraParams',
        'ref',
        // Google ads tracking
        'gads_t_sig',
        'exp_group',
        'gclid',
        'gbraid',
        'wbraid',
      ];
      paramsToRemove.forEach((param) => urlObj.searchParams.delete(param));
      return urlObj.toString();
    } catch {
      return url;
    }
  }
}
