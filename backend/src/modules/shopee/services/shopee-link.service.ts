import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ShopeeConfig } from '../entities/shopee-config.entity';

@Injectable()
export class ShopeeLinkService {
  private readonly logger = new Logger(ShopeeLinkService.name);
  private readonly defaultAffiliateId = '17363110033';

  constructor(
    @InjectRepository(ShopeeConfig)
    private configRepo: Repository<ShopeeConfig>,
  ) {}

  async generateAffiliateLink(
    region: string,
    originalLink: string,
    userRefCode: string,
    platformName: string = 'VV',
    subId3 = 'VVWeb',
    subId4 = '',
    subId5 = '',
  ): Promise<{
    success: boolean;
    shortLink?: string;
    longLink?: string;
    message: string;
  }> {
    try {
      const affiliateId = await this.getAffiliateId(region);
      const affiliateLink = await this.buildAnRedirLink(
        originalLink,
        affiliateId,
        platformName,
        userRefCode,
        subId3,
        subId4,
        subId5,
      );

      this.logger.log(
        `Generated Shopee an_redir link for ${userRefCode}: ${affiliateLink}`,
      );

      return {
        success: true,
        shortLink: affiliateLink,
        longLink: affiliateLink,
        message: 'Tạo link thành công!',
      };
    } catch (error) {
      this.logger.error(`Generate affiliate link error: ${error.message}`);
      return {
        success: false,
        message: error.message,
      };
    }
  }

  async generateAffiliateLinkForFacebook(
    region: string,
    originalLink: string,
    subId1: string = 'VunVenFacebook',
    subId2: string = 'FB0000',
  ): Promise<{
    success: boolean;
    shortLink?: string;
    longLink?: string;
    message: string;
  }> {
    try {
      const affiliateId = await this.getAffiliateId(region);
      const affiliateLink = await this.buildAnRedirLink(
        originalLink,
        affiliateId,
        subId1,
        subId2,
      );

      this.logger.log(`[Facebook] Generated an_redir link: ${affiliateLink}`);

      return {
        success: true,
        shortLink: affiliateLink,
        longLink: affiliateLink,
        message: 'Tạo link thành công!',
      };
    } catch (error) {
      this.logger.error(`[Facebook] Generate link error: ${error.message}`);
      return {
        success: false,
        message: error.message,
      };
    }
  }

  async generateAffiliateLinksBatch(
    region: string,
    links: string[],
    userRefCode: string,
    platformName: string = 'VunVen',
  ): Promise<{
    success: boolean;
    results: { originalLink: string; shortLink?: string; error?: string }[];
    message: string;
  }> {
    try {
      const affiliateId = await this.getAffiliateId(region);
      const results = await Promise.all(
        links.map(async (originalLink) => ({
          originalLink,
          shortLink: await this.buildAnRedirLink(
            originalLink,
            affiliateId,
            platformName,
            userRefCode,
          ),
        })),
      );

      return {
        success: true,
        results,
        message: `Đã xử lý ${links.length} links`,
      };
    } catch (error) {
      this.logger.error(`Generate affiliate links batch error: ${error.message}`);
      return {
        success: false,
        results: [],
        message: error.message,
      };
    }
  }

  private async getAffiliateId(region: string): Promise<string> {
    const config = await this.configRepo.findOne({
      where: { region, isActive: true },
      select: ['affiliateId'],
    });

    return config?.affiliateId || this.defaultAffiliateId;
  }

  private parseShopeeAffiliateOriginLink(url: string): string | null {
    try {
      const urlObj = new URL(url);
      const isAnRedir =
        (urlObj.hostname === 's.shopee.vn' || urlObj.hostname === 'shope.ee') &&
        urlObj.pathname.includes('an_redir');

      if (!isAnRedir) {
        return null;
      }

      const originLink = urlObj.searchParams.get('origin_link');
      return originLink ? decodeURIComponent(originLink) : null;
    } catch {
      return null;
    }
  }

  private isShopeeShortLink(url: string): boolean {
    try {
      const urlObj = new URL(url);
      const host = urlObj.hostname;
      if (
        (host === 's.shopee.vn' || host === 'shope.ee') &&
        urlObj.pathname.length > 1
      ) {
        return !urlObj.pathname.includes('an_redir');
      }
      return false;
    } catch {
      return false;
    }
  }

  private extractCanonicalShopeeProductUrl(url: string): string | null {
    const productMatch = url.match(/shopee\.vn\/product\/(\d+)\/(\d+)/i);
    if (productMatch) {
      return `https://shopee.vn/product/${productMatch[1]}/${productMatch[2]}`;
    }

    const itemMatch = url.match(/[\-.]i\.(\d+)\.(\d+)/i);
    if (itemMatch) {
      return `https://shopee.vn/product/${itemMatch[1]}/${itemMatch[2]}`;
    }

    return null;
  }

  private normalizeShopeeLandingUrl(url: string): string {
    const extractedOrigin = this.parseShopeeAffiliateOriginLink(url);
    if (extractedOrigin) {
      return this.normalizeShopeeLandingUrl(extractedOrigin);
    }

    const canonicalProductUrl = this.extractCanonicalShopeeProductUrl(url);
    if (canonicalProductUrl) {
      return canonicalProductUrl;
    }

    return this.cleanShopeeUrl(url);
  }

  private formatShopeeSubId(
    subId1: string,
    subId2: string,
    subId3 = 'VVWeb',
    subId4 = '',
    subId5 = '',
  ): string {
    return [subId1, subId2, subId3, subId4, subId5]
      .map((value) => this.normalizeSubId(value))
      .join('-');
  }

  private cleanShopeeTrackingParams(urlObj: URL): void {
    const paramsToRemove = [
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
    ];

    paramsToRemove.forEach((param) => urlObj.searchParams.delete(param));
  }

  private decodeUrlRepeatedly(url: string): string {
    let decoded = url;
    let previous = '';

    while (decoded !== previous) {
      previous = decoded;
      try {
        decoded = decodeURIComponent(decoded);
      } catch {
        break;
      }
    }

    return decoded;
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  private decodeHtmlEntities(value: string): string {
    return value
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
  }

  private extractRedirectFromHtml(html: string): string | null {
    const ogUrlMatch = html.match(
      /property=["']og:url["']\s+content=["']([^"']+)["']/i,
    );
    if (ogUrlMatch?.[1]) {
      return this.decodeHtmlEntities(ogUrlMatch[1]);
    }

    const canonicalMatch = html.match(
      /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i,
    );
    if (canonicalMatch?.[1]) {
      return this.decodeHtmlEntities(canonicalMatch[1]);
    }

    const metaRefreshMatch = html.match(/url=([^"'>\s]+)/i);
    if (metaRefreshMatch?.[1]) {
      return this.decodeHtmlEntities(metaRefreshMatch[1]);
    }

    return null;
  }

  private isValidResolvedShopeeUrl(url: string): boolean {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname.includes('shopee');
    } catch {
      return false;
    }
  }

  private async followShopeeShortRedirects(url: string): Promise<string | null> {
    let currentUrl = url;

    for (let attempt = 0; attempt < 3; attempt++) {
      const response = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        },
      });

      const location = response.headers.get('location');
      if (location) {
        const nextUrl = new URL(location, currentUrl).toString();
        if (
          this.isValidResolvedShopeeUrl(nextUrl) &&
          !this.isShopeeShortLink(nextUrl)
        ) {
          return nextUrl;
        }
        currentUrl = nextUrl;
        continue;
      }

      if (response.ok) {
        const html = await response.text();
        const extractedUrl = this.extractRedirectFromHtml(html);
        if (extractedUrl && this.isValidResolvedShopeeUrl(extractedUrl)) {
          return extractedUrl;
        }
      }

      break;
    }

    return null;
  }

  private async resolveShopeeShortLinkWithAddon(
    url: string,
  ): Promise<string | null> {
    const response = await fetch('https://addlivetag.com/tool/clean-link.php', {
      method: 'POST',
      headers: {
        accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'content-type': 'application/x-www-form-urlencoded',
        origin: 'https://addlivetag.com',
        referer: 'https://addlivetag.com/tool/clean-link.php',
        'user-agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Safari/537.36',
      },
      body: new URLSearchParams({ inputText: url }).toString(),
      signal: AbortSignal.timeout(6000),
    });

    if (!response.ok) {
      return null;
    }

    const html = await response.text();
    const safeInput = this.escapeHtml(url);
    const textareaRegex = new RegExp(
      `<textarea[^>]*id=["']outputText["'][^>]*>${safeInput}[\\s\\S]*?<\\/textarea>|<textarea[^>]*id=["']outputText["'][^>]*>([\\s\\S]*?)<\\/textarea>`,
      'i',
    );
    const match = html.match(textareaRegex);
    const output = (
      match?.[1] ||
      match?.[0]?.replace(/^[\s\S]*?>/, '').replace(/<\/textarea>$/, '')
    )
      ?.replace(/<[^>]+>/g, '')
      ?.trim();

    if (!output) {
      return null;
    }

    const decodedOutput = this.decodeHtmlEntities(output);
    return this.isValidResolvedShopeeUrl(decodedOutput) ? decodedOutput : null;
  }

  private async resolveShopeeLandingLink(originalLink: string): Promise<string> {
    const extractedOrigin = this.parseShopeeAffiliateOriginLink(originalLink);
    const decodedOriginalLink = this.decodeUrlRepeatedly(
      extractedOrigin || originalLink,
    );

    try {
      const addtagliveResolved = await this.resolveShopeeShortLinkWithAddon(
        decodedOriginalLink,
      );
      if (addtagliveResolved) {
        return this.normalizeShopeeLandingUrl(addtagliveResolved);
      }
    } catch (error) {
      this.logger.warn(`Addtaglive resolve failed: ${error.message}`);
    }

    if (!this.isShopeeShortLink(decodedOriginalLink)) {
      return this.normalizeShopeeLandingUrl(decodedOriginalLink);
    }

    try {
      const directResolved = await this.followShopeeShortRedirects(
        decodedOriginalLink,
      );
      if (directResolved) {
        return this.normalizeShopeeLandingUrl(directResolved);
      }
    } catch (error) {
      this.logger.warn(`Resolve Shopee landing link failed: ${error.message}`);
    }

    return this.normalizeShopeeLandingUrl(decodedOriginalLink);
  }

  private async buildAnRedirLink(
    originalLink: string,
    affiliateId: string,
    subId1: string,
    subId2: string,
    subId3 = 'VVWeb',
    subId4 = '',
    subId5 = '',
  ): Promise<string> {
    const landingLink = await this.resolveShopeeLandingLink(originalLink);
    const cleanedLink = this.normalizeShopeeLandingUrl(landingLink);
    const subId = this.formatShopeeSubId(
      subId1,
      subId2,
      subId3,
      subId4,
      subId5,
    );
    return `https://s.shopee.vn/an_redir?origin_link=${encodeURIComponent(cleanedLink)}&affiliate_id=${encodeURIComponent(affiliateId)}&sub_id=${subId}`;
  }

  cleanShopeeUrl(url: string): string {
    try {
      const urlObj = new URL(this.decodeUrlRepeatedly(url));
      this.cleanShopeeTrackingParams(urlObj);
      return `${urlObj.origin}${urlObj.pathname}${urlObj.search}`;
    } catch {
      return url;
    }
  }

  getShopeeAnRedirLink(
    originalLink: string,
    affiliateId: string,
    subId1: string,
    subId2: string,
    subId3 = 'VVWeb',
    subId4 = '',
    subId5 = '',
  ): Promise<string> {
    return this.buildAnRedirLink(
      originalLink,
      affiliateId,
      subId1,
      subId2,
      subId3,
      subId4,
      subId5,
    );
  }

  formatShopeeSubIdForReuse(
    subId1: string,
    subId2: string,
    subId3 = 'VVWeb',
    subId4 = '',
    subId5 = '',
  ): string {
    return this.formatShopeeSubId(subId1, subId2, subId3, subId4, subId5);
  }

  normalizeShopeeUrlForReuse(url: string): string {
    return this.normalizeShopeeLandingUrl(url);
  }

  isShopeeShortLinkForReuse(url: string): boolean {
    return this.isShopeeShortLink(url);
  }

  resolveShopeeLandingLinkForReuse(url: string): Promise<string> {
    return this.resolveShopeeLandingLink(url);
  }

  resolveShopeeShortLinkForReuse(url: string): Promise<string> {
    return this.resolveShopeeLandingLink(url);
  }

  resolveShopeeViaAddtagliveForReuse(url: string): Promise<string | null> {
    return this.resolveShopeeShortLinkWithAddon(url);
  }

  private normalizeSubId(value?: string): string {
    return (value || '')
      .replace(/[.:]/g, '')
      .replace(/[^a-zA-Z0-9_]/g, '_')
      .slice(0, 50);
  }
}
