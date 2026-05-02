import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { CacheService } from '@common/services/cache.service';
import { ContentLinkService } from '@common/services/content-link.service';
import { AccessTradeService } from '@modules/accesstrade/accesstrade.service';
import { UrlShortenerService } from '@modules/url-shortener/url-shortener.service';
import { AddonMessage } from './entities/addon-message.entity';
import { AddonWebhookDto } from './dto/addon-webhook.dto';

interface ProcessedLink {
  original: string;
  expanded: string;
  platform: string;
  itemId?: string;
  skuId?: string;
  affiliateUrl?: string;
  shortUrl?: string; // vunven.vn/s/xxx
}

@Injectable()
export class AddonWebhookService {
  private readonly logger = new Logger(AddonWebhookService.name);
  private readonly MAX_MESSAGES = 50;

  constructor(
    @InjectRepository(AddonMessage)
    private readonly addonMessageRepo: Repository<AddonMessage>,
    private readonly cache: CacheService,
    private readonly configService: ConfigService,
    private readonly contentLinkService: ContentLinkService,
    private readonly accessTradeService: AccessTradeService,
    private readonly urlShortenerService: UrlShortenerService,
  ) {}

  /**
   * Process incoming addon webhook
   * Pipeline: expand Lazada URLs → create affiliate links → replace in text → save
   */
  async processWebhook(
    dto: AddonWebhookDto,
  ): Promise<{ processed: boolean; message: string }> {
    if (dto.type === 'test') {
      this.logger.log(`[Addon] Test webhook received from ${dto.source}`);
      return { processed: true, message: 'Test received' };
    }

    if (dto.type !== 'new_message') {
      this.logger.warn(`[Addon] Unknown type: ${dto.type}`);
      return { processed: false, message: `Unknown type: ${dto.type}` };
    }

    const { data } = dto;

    // Dedup check
    const dedupKey = `addon:${data.channelUsername}:${data.messageId}`;
    const existing = await this.cache.get(dedupKey);
    if (existing) {
      this.logger.debug(`[Addon] Duplicate skipped: ${dedupKey}`);
      return { processed: false, message: 'Duplicate' };
    }
    await this.cache.set(dedupKey, '1', 60);

    try {
      // Step 1: Expand Lazada short links → final product URL
      const expandedLinks = await this.expandLazadaLinks(data.links || []);

      // Step 2: Create affiliate links for Lazada URLs via AccessTrade
      const affiliateLinks =
        await this.createLazadaAffiliateLinks(expandedLinks);

      // Step 3: Shorten affiliate links → vunven.vn/s/xxx
      const shortenedLinks = await this.shortenAffiliateLinks(affiliateLinks);

      // Step 4: Build final processed text — replace Lazada links with vunven.vn/s/ short links
      const finalText = this.buildFinalText(
        data.processedText || data.text || '',
        shortenedLinks,
      );

      // Save to DB
      const message = this.addonMessageRepo.create({
        source: dto.source,
        channelUsername: data.channelUsername,
        messageId: data.messageId,
        text: data.text,
        processedText: finalText,
        links: shortenedLinks,
        prices: data.prices || [],
        media: data.media || [],
        hasAffiliateLink: data.hasAffiliateLink ?? false,
        hasPriceInfo: data.hasPriceInfo ?? false,
        hasMedia: data.hasMedia ?? false,
        sentAt: data.sentAt ? new Date(data.sentAt * 1000) : null,
        capturedAt: data.capturedAt ? new Date(data.capturedAt * 1000) : null,
      });

      const saved = await this.addonMessageRepo.save(message);

      // Cleanup: keep only latest MAX_MESSAGES, delete older ones
      await this.cleanupOldMessages();

      // Forward to n8n only if message has Lazada affiliate links
      const hasLazadaAff = shortenedLinks.some(
        (l) => l.platform === 'lazada' && l.shortUrl,
      );
      if (hasLazadaAff) {
        this.forwardToN8n(saved, data.media || []).catch(() => {});
      }

      const affCount = shortenedLinks.filter((l) => l.shortUrl).length;
      this.logger.log(
        `[Addon] Saved #${saved.id} from ${data.channelUsername}:${data.messageId} ` +
          `(lazada_short=${affCount}/${shortenedLinks.filter((l) => l.platform === 'lazada').length})`,
      );

      return {
        processed: true,
        message: `Saved #${saved.id} (${affCount} affiliate links)`,
      };
    } catch (error) {
      if (error?.code === '23505') {
        this.logger.debug(`[Addon] Already in DB: ${dedupKey}`);
        return { processed: false, message: 'Already exists' };
      }
      this.logger.error(
        `[Addon] Error processing: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Step 1: Expand Lazada short links → final product URLs
   */
  private async expandLazadaLinks(
    links: Array<{ original: string; expanded: string; platform: string }>,
  ): Promise<ProcessedLink[]> {
    return Promise.all(
      links.map(async (link) => {
        if (link.platform !== 'lazada') return link;
        if (!link.original.includes('lazada.vn')) return link;

        // Skip if already a full product URL
        if (link.original.includes('lazada.vn/products/')) return link;

        try {
          const resolved = await this.contentLinkService.resolveLazadaShortLink(
            link.original,
          );
          if (resolved) {
            this.logger.debug(
              `[Addon] Expanded: ${link.original} → ${resolved.cleanUrl}`,
            );
            return {
              original: link.original,
              expanded: resolved.cleanUrl,
              platform: 'lazada',
              itemId: resolved.itemId,
              skuId: resolved.skuId,
            };
          }
        } catch (error) {
          this.logger.warn(
            `[Addon] Expand failed: ${link.original} — ${error.message}`,
          );
        }
        return link;
      }),
    );
  }

  /**
   * Step 2: Create affiliate links for expanded Lazada URLs via AccessTrade
   */
  private async createLazadaAffiliateLinks(
    links: ProcessedLink[],
  ): Promise<ProcessedLink[]> {
    return Promise.all(
      links.map(async (link) => {
        if (link.platform !== 'lazada') return link;

        // Use expanded URL (full product URL) for affiliate creation
        const productUrl = link.expanded || link.original;
        if (!productUrl.includes('lazada.vn')) return link;

        try {
          const result = await this.accessTradeService.createLazadaLink(
            productUrl,
            'vunven-addon', // utm_medium = addon (track source)
            { utmSource: 'vunven', utmCampaign: 'addon-webhook' },
          );

          if (result.success && result.data?.shortUrl) {
            this.logger.debug(
              `[Addon] Affiliate created: ${productUrl} → ${result.data.shortUrl}`,
            );
            return {
              ...link,
              affiliateUrl: result.data.shortUrl,
            };
          }
          this.logger.warn(
            `[Addon] Affiliate failed for ${productUrl}: ${result.message}`,
          );
        } catch (error) {
          this.logger.warn(`[Addon] AccessTrade error: ${error.message}`);
        }
        return link;
      }),
    );
  }

  /**
   * Step 3: Shorten affiliate links → vunven.vn/s/xxx
   */
  private async shortenAffiliateLinks(
    links: ProcessedLink[],
  ): Promise<ProcessedLink[]> {
    return Promise.all(
      links.map(async (link) => {
        if (!link.affiliateUrl) return link;

        try {
          // userId=1 = system/bot account
          const shortened = await this.urlShortenerService.create(1, {
            originalUrl: link.affiliateUrl,
            title: `Lazada ${link.itemId || 'product'}`,
          });

          const shortUrl = `https://vunven.vn/s/${shortened.shortCode}`;
          this.logger.debug(
            `[Addon] Shortened: ${link.affiliateUrl} → ${shortUrl}`,
          );
          return { ...link, shortUrl };
        } catch (error) {
          this.logger.warn(`[Addon] Shorten failed: ${error.message}`);
          return link;
        }
      }),
    );
  }

  /**
   * Step 4: Build final text — replace Lazada links with vunven.vn/s/ short links
   * Priority: shortUrl > affiliateUrl > original (keep as-is)
   * Non-Lazada links untouched (addon already processed Shopee etc.)
   */
  /**
   * Domains to remove entire line when found
   */
  private readonly JUNK_DOMAINS = [
    't.me/',
    'telegram.me/',
    'forms.gle/',
    'docs.google.com/forms',
    '1review.vn',
    'review.vn',
    'linhkaadz.com',
  ];

  private buildFinalText(text: string, links: ProcessedLink[]): string {
    let result = text;

    // Replace Lazada links with affiliate/short links
    for (const link of links) {
      if (link.platform !== 'lazada') continue;
      const replacement = link.shortUrl || link.affiliateUrl;
      if (!replacement) continue;

      if (result.includes(link.original)) {
        result = result.replace(link.original, replacement);
      }
    }

    // Remove lines containing junk domains (t.me, forms.gle, etc.)
    result = result
      .split('\n')
      .filter(
        (line) => !this.JUNK_DOMAINS.some((domain) => line.includes(domain)),
      )
      .join('\n')
      .replace(/\n{3,}/g, '\n\n') // collapse multiple blank lines
      .trim();

    return result;
  }

  /**
   * Forward processed message to n8n webhook for further automation
   * Sends: processedText + media URLs + metadata
   */
  private async forwardToN8n(
    message: AddonMessage,
    rawMedia: Array<{
      type: string;
      fileId?: string;
      url?: string;
      mimeType?: string;
      hasProduct?: boolean;
    }>,
  ): Promise<void> {
    const n8nUrl = this.configService.get<string>('N8N_ADDON_WEBHOOK_URL');
    if (!n8nUrl) return; // n8n not configured, skip silently

    try {
      // Collect image URLs from media
      const imageUrls = rawMedia
        .filter((m) => m.type === 'photo' && m.url)
        .map((m) => m.url);

      const payload = {
        id: message.id,
        source: message.source,
        channelUsername: message.channelUsername,
        messageId: message.messageId,
        // Text đã xử lý bởi VunVen (affiliate links + cleaned)
        processedText: message.processedText,
        // Links đã expand + affiliate + shorten
        links: message.links,
        prices: message.prices,
        // Image URLs
        images: imageUrls,
        // Flags
        hasAffiliateLink: message.hasAffiliateLink,
        hasPriceInfo: message.hasPriceInfo,
        hasMedia: message.hasMedia,
        // Timestamps
        sentAt: message.sentAt,
        capturedAt: message.capturedAt,
        processedAt: new Date().toISOString(),
      };

      const response = await fetch(n8nUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10000),
      });

      this.logger.debug(
        `[Addon→n8n] Forwarded #${message.id} → ${response.status}`,
      );
    } catch (error) {
      this.logger.warn(
        `[Addon→n8n] Forward failed #${message.id}: ${error.message}`,
      );
    }
  }

  /**
   * Cleanup: delete oldest messages, keep only MAX_MESSAGES
   */
  private async cleanupOldMessages(): Promise<void> {
    try {
      const total = await this.addonMessageRepo.count();
      if (total <= this.MAX_MESSAGES) return;

      // Find the ID cutoff — keep latest MAX_MESSAGES
      const cutoff = await this.addonMessageRepo
        .createQueryBuilder('m')
        .select('m.id')
        .orderBy('m.id', 'DESC')
        .offset(this.MAX_MESSAGES)
        .limit(1)
        .getOne();

      if (cutoff) {
        const result = await this.addonMessageRepo
          .createQueryBuilder()
          .delete()
          .where('id <= :id', { id: cutoff.id })
          .execute();

        if (result.affected) {
          this.logger.log(
            `[Addon] Cleaned up ${result.affected} old messages (keep ${this.MAX_MESSAGES})`,
          );
        }
      }
    } catch (error) {
      this.logger.warn(`[Addon] Cleanup error: ${error.message}`);
    }
  }

  /**
   * Get recent messages (for admin/debugging)
   */
  async getRecentMessages(
    limit = 20,
    channelUsername?: string,
  ): Promise<AddonMessage[]> {
    const qb = this.addonMessageRepo
      .createQueryBuilder('m')
      .orderBy('m.createdAt', 'DESC')
      .limit(limit);

    if (channelUsername) {
      qb.where('m.channelUsername = :channelUsername', { channelUsername });
    }

    return qb.getMany();
  }
}
