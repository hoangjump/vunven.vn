import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SavedProduct } from './entities/saved-product.entity';
import { CreateSavedProductDto } from './dto/create-saved-product.dto';

@Injectable()
export class SavedProductsService {
  private readonly logger = new Logger(SavedProductsService.name);

  constructor(
    @InjectRepository(SavedProduct)
    private readonly repo: Repository<SavedProduct>,
  ) {}

  async saveProduct(
    userId: number,
    dto: CreateSavedProductDto,
  ): Promise<SavedProduct> {
    // Upsert: same user + same URL → update affiliate info
    const existing = await this.repo.findOne({
      where: { userId, productUrl: dto.productUrl },
    });

    // Auto-fetch image + price from Shopee if not provided
    if (!dto.imageUrl && dto.platform === 'shopee') {
      const info = await this.fetchShopeeProductInfo(dto.productUrl);
      if (info) {
        if (!dto.imageUrl && info.imageUrl) dto.imageUrl = info.imageUrl;
        if (!dto.price && info.price) dto.price = info.price;
        if (!dto.shopName && info.shopName) dto.shopName = info.shopName;
        if (!dto.name && info.name) dto.name = info.name;
      }
    }

    if (existing) {
      if (dto.affiliateUrl) existing.affiliateUrl = dto.affiliateUrl;
      if (dto.shortUrl) existing.shortUrl = dto.shortUrl;
      if (dto.imageUrl) existing.imageUrl = dto.imageUrl;
      if (dto.price) existing.price = dto.price;
      if (dto.shopName) existing.shopName = dto.shopName;
      if (dto.name) existing.name = dto.name;
      return this.repo.save(existing);
    }

    const product = this.repo.create({
      userId,
      platform: dto.platform,
      productUrl: dto.productUrl,
      affiliateUrl: dto.affiliateUrl,
      shortUrl: dto.shortUrl,
      imageUrl: dto.imageUrl,
      price: dto.price,
      shopName: dto.shopName,
      productId: dto.productId,
      name: dto.name || this.extractNameFromUrl(dto.productUrl, dto.platform),
    });

    return this.repo.save(product);
  }

  async getUserProducts(
    userId: number,
    page = 1,
    platform?: string,
    limit = 20,
  ): Promise<{ products: SavedProduct[]; total: number }> {
    const take = Math.min(limit, 50);
    const skip = (page - 1) * take;
    const where: Record<string, unknown> = { userId };
    if (platform) where.platform = platform;

    const [products, total] = await this.repo.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      take,
      skip,
    });

    return { products, total };
  }

  async updateProduct(
    userId: number,
    productId: number,
    updates: { name?: string; imageUrl?: string },
  ): Promise<SavedProduct> {
    const product = await this.repo.findOne({
      where: { id: productId, userId },
    });
    if (!product) throw new NotFoundException('Sản phẩm không tìm thấy');

    if (updates.name !== undefined) product.name = updates.name;
    if (updates.imageUrl !== undefined) product.imageUrl = updates.imageUrl;

    return this.repo.save(product);
  }

  async deleteProduct(userId: number, productId: number): Promise<void> {
    const product = await this.repo.findOne({
      where: { id: productId, userId },
    });
    if (!product) throw new NotFoundException('Sản phẩm không tìm thấy');
    await this.repo.remove(product);
  }

  /**
   * Fetch product image from Shopee by scraping og:image tag
   * Uses Googlebot UA to get server-rendered meta tags
   */
  private async fetchShopeeProductInfo(productUrl: string): Promise<{
    imageUrl?: string;
    price?: number;
    shopName?: string;
    name?: string;
  } | null> {
    try {
      // Use original URL directly for scraping (Shopee needs full slug path)
      const response = await fetch(productUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
        },
        redirect: 'follow',
      });

      if (!response.ok) return null;
      const html = await response.text();

      // Extract image from susercontent CDN pattern (most reliable)
      const imgMatch = html.match(
        /https:\/\/down-vn\.img\.susercontent\.com\/file\/([\w-]+)/,
      );
      const imageUrl = imgMatch
        ? `https://down-vn.img.susercontent.com/file/${imgMatch[1]}`
        : undefined;

      // Extract og:title for better name
      const ogTitleMatch = html.match(/og:title[^>]*content="([^"]+)"/);
      let name = ogTitleMatch?.[1] || undefined;
      // Clean "| Shopee Việt Nam" suffix
      if (name) {
        name = name.replace(/\s*\|\s*Shopee.*$/i, '').trim();
      }

      // Extract price from og:description or structured data
      const priceMatch = html.match(
        /og:description[^>]*content="[^"]*?(\d[\d,.]+)₫/,
      );
      const price = priceMatch
        ? parseInt(priceMatch[1].replace(/[,.]/g, ''))
        : undefined;

      this.logger.log(
        `Fetched Shopee product: "${name?.substring(0, 40)}..." image: ${imageUrl ? 'yes' : 'no'}`,
      );

      return { imageUrl, price, name };
    } catch (err) {
      this.logger.warn(`Failed to fetch Shopee product info: ${err.message}`);
      return null;
    }
  }

  /**
   * Extract shopId + itemId from Shopee URL
   * Formats: shopee.vn/product-name-i.SHOPID.ITEMID
   */
  private extractShopeeIds(url: string): { shopId: string; itemId: string } {
    try {
      // Pattern: -i.SHOPID.ITEMID at end of path
      const match = url.match(/i\.(\d+)\.(\d+)/);
      if (match) {
        return { shopId: match[1], itemId: match[2] };
      }
    } catch {
      // ignore
    }
    return { shopId: '', itemId: '' };
  }

  private extractNameFromUrl(url: string, platform: string): string {
    try {
      const u = new URL(url);

      if (platform === 'shopee') {
        const parts = u.pathname.split('/').filter(Boolean);
        if (parts.length > 0) {
          const slug = parts[parts.length - 1];
          const name = slug.replace(/-i\.\d+\.\d+.*$/, '').replace(/-/g, ' ');
          if (name.length > 3)
            return decodeURIComponent(name).substring(0, 200);
        }
      }

      if (platform === 'lazada') {
        const match = u.pathname.match(/\/products\/(.+?)-i\d+/);
        if (match)
          return decodeURIComponent(match[1].replace(/-/g, ' ')).substring(
            0,
            200,
          );
      }

      if (platform === 'tiktok') {
        return 'Sản phẩm TikTok Shop';
      }
    } catch {
      // ignore parse errors
    }

    const platformName = platform.charAt(0).toUpperCase() + platform.slice(1);
    return `Sản phẩm ${platformName}`;
  }
}
