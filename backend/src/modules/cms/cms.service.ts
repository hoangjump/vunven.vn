import { Injectable, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';
import {
  CmsCategory,
  CmsPost,
  CmsCareer,
  CmsPartnership,
  CmsContact,
  CmsFaq,
  CmsSetting,
} from './entities';
import { CreateBlogFromRewriterDto } from './dto';

@Injectable()
export class CmsService {
  constructor(
    @InjectRepository(CmsCategory)
    private categoryRepo: Repository<CmsCategory>,
    @InjectRepository(CmsPost)
    private postRepo: Repository<CmsPost>,
    @InjectRepository(CmsCareer)
    private careerRepo: Repository<CmsCareer>,
    @InjectRepository(CmsPartnership)
    private partnershipRepo: Repository<CmsPartnership>,
    @InjectRepository(CmsContact)
    private contactRepo: Repository<CmsContact>,
    @InjectRepository(CmsFaq)
    private faqRepo: Repository<CmsFaq>,
    @InjectRepository(CmsSetting)
    private settingRepo: Repository<CmsSetting>,
    @InjectRedis() private readonly redis: Redis,
  ) {}

  // ========== Categories ==========
  async getCategories(type?: string) {
    const query = this.categoryRepo
      .createQueryBuilder('cat')
      .where('cat.isActive = true')
      .orderBy('cat.sortOrder', 'ASC');

    if (type) {
      query.andWhere('cat.type = :type', { type });
    }

    return query.getMany();
  }

  async getCategoryBySlug(slug: string) {
    return this.categoryRepo.findOne({ where: { slug, isActive: true } });
  }

  // ========== Posts (Blog, Press, Guide) ==========
  async getPosts(params: {
    type?: string;
    status?: string;
    categoryId?: number;
    featured?: boolean;
    limit?: number;
    page?: number;
  }) {
    const {
      type,
      status = 'published',
      categoryId,
      featured,
      limit = 10,
      page = 1,
    } = params;

    const query = this.postRepo
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.category', 'category')
      .orderBy('post.publishedAt', 'DESC');

    if (type) query.andWhere('post.type = :type', { type });
    if (status) query.andWhere('post.status = :status', { status });
    if (categoryId)
      query.andWhere('post.categoryId = :categoryId', { categoryId });
    if (featured) query.andWhere('post.isFeatured = true');

    const total = await query.getCount();
    const data = await query
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();

    return { data, total, page, limit };
  }

  // ========== Blog Posts ==========
  async getBlogPosts(params: {
    categoryId?: number;
    featured?: boolean;
    limit?: number;
    page?: number;
    search?: string;
  }) {
    const { categoryId, featured, limit = 12, page = 1, search } = params;

    const query = this.postRepo
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.category', 'category')
      .where('post.type IN (:...types)', { types: ['blog', 'press'] })
      .andWhere('post.status = :status', { status: 'published' })
      .orderBy('post.publishedAt', 'DESC');

    if (categoryId)
      query.andWhere('post.categoryId = :categoryId', { categoryId });
    if (featured) query.andWhere('post.isFeatured = true');
    if (search) {
      query.andWhere(
        '(LOWER(post.title) LIKE LOWER(:search) OR LOWER(post.excerpt) LIKE LOWER(:search))',
        { search: `%${search}%` },
      );
    }

    const total = await query.getCount();
    const data = await query
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();

    // Get featured posts for first page
    let featuredPosts: CmsPost[] = [];
    if (page === 1 && !featured) {
      featuredPosts = await this.postRepo.find({
        where: [
          { type: 'blog', status: 'published', isFeatured: true },
          { type: 'press', status: 'published', isFeatured: true },
        ],
        relations: ['category'],
        order: { publishedAt: 'DESC' },
        take: 3,
      });
      // Fallback: if no featured posts, use latest 3 posts
      if (featuredPosts.length === 0) {
        featuredPosts = await this.postRepo.find({
          where: [
            { type: 'blog', status: 'published' },
            { type: 'press', status: 'published' },
          ],
          relations: ['category'],
          order: { publishedAt: 'DESC' },
          take: 3,
        });
      }
    }

    // Get categories with post count
    const categories = await this.categoryRepo
      .createQueryBuilder('cat')
      .leftJoin(
        'cat.posts',
        'post',
        'post.status = :status AND post.type IN (:...types)',
        { status: 'published', types: ['blog', 'press'] },
      )
      .select(['cat.categoryId', 'cat.name', 'cat.slug', 'cat.icon'])
      .addSelect('COUNT(post.postId)', 'postCount')
      .where('cat.type IN (:...catTypes)', { catTypes: ['blog', 'press'] })
      .andWhere('cat.isActive = true')
      .groupBy('cat.categoryId')
      .orderBy('cat.sortOrder', 'ASC')
      .getRawMany();

    return {
      data,
      total,
      page,
      limit,
      featuredPosts,
      categories: categories.map((c) => ({
        categoryId: c.cat_categoryId || c.cat_category_id,
        name: c.cat_name,
        slug: c.cat_slug,
        icon: c.cat_icon,
        postCount: parseInt(c.postCount) || 0,
      })),
    };
  }

  /**
   * Increment view count with deduplication
   * Uses Redis to track unique views per IP within 24 hours
   */
  async incrementViewCount(
    postId: number,
    visitorIp: string,
  ): Promise<boolean> {
    const cacheKey = `post_view:${postId}:${visitorIp}`;

    try {
      // Check if this IP already viewed this post in last 24h
      const alreadyViewed = await this.redis.get(cacheKey);

      if (!alreadyViewed) {
        // First view from this IP - increment and cache
        await this.postRepo.increment({ postId }, 'viewCount', 1);
        // Cache for 24 hours (86400 seconds)
        await this.redis.setex(cacheKey, 86400, '1');
        return true;
      }

      return false; // Already counted
    } catch (error) {
      // If Redis fails, still increment but log error
      console.error('Redis error in incrementViewCount:', error);
      await this.postRepo.increment({ postId }, 'viewCount', 1);
      return true;
    }
  }

  async getBlogPostBySlug(slug: string, visitorIp?: string) {
    const post = await this.postRepo.findOne({
      where: [
        { slug, type: 'blog', status: 'published' },
        { slug, type: 'press', status: 'published' },
      ],
      relations: ['category'],
    });

    if (post && visitorIp) {
      // Increment view count with deduplication
      await this.incrementViewCount(post.postId, visitorIp);
    }

    return post;
  }

  async getRelatedPosts(postId: number, limit = 4) {
    const currentPost = await this.postRepo.findOne({ where: { postId } });
    if (!currentPost) return [];

    // Get related posts by same category or tags
    const query = this.postRepo
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.category', 'category')
      .where('post.type IN (:...types)', { types: ['blog', 'press'] })
      .andWhere('post.status = :status', { status: 'published' })
      .andWhere('post.postId != :postId', { postId });

    if (currentPost.categoryId) {
      query.andWhere('post.categoryId = :categoryId', {
        categoryId: currentPost.categoryId,
      });
    }

    return query.orderBy('post.publishedAt', 'DESC').take(limit).getMany();
  }

  async getPostBySlug(slug: string, visitorIp?: string) {
    const post = await this.postRepo.findOne({
      where: { slug, status: 'published' },
      relations: ['category'],
    });

    if (post && visitorIp) {
      // Increment view count with deduplication
      await this.incrementViewCount(post.postId, visitorIp);
    }

    return post;
  }

  async createPost(data: Partial<CmsPost>, authorId?: number) {
    const post = this.postRepo.create({
      ...data,
      authorId,
      publishedAt: data.status === 'published' ? new Date() : null,
    });
    return this.postRepo.save(post);
  }

  async updatePost(postId: number, data: Partial<CmsPost>) {
    if (data.status === 'published') {
      const existing = await this.postRepo.findOne({ where: { postId } });
      if (existing && !existing.publishedAt) {
        data.publishedAt = new Date();
      }
    }
    await this.postRepo.update(postId, data);
    return this.postRepo.findOne({ where: { postId } });
  }

  async deletePost(postId: number) {
    return this.postRepo.delete(postId);
  }

  // ========== Blog Rewriter — Auto Create ==========

  /**
   * Category name → category_id mapping
   * Sử dụng cho API nhận dữ liệu từ Blog Rewriter
   */
  private readonly CATEGORY_MAP: Record<string, string> = {
    'Review sản phẩm': 'review-san-pham',
    'Mẹo mua sắm': 'meo-mua-sam',
    'Khuyến mãi': 'khuyen-mai',
    'So sánh sản phẩm': 'so-sanh-san-pham',
    'Hướng dẫn': 'huong-dan',
    'Tin tức': 'tin-tuc-blog',
    'Làm đẹp': 'lam-dep',
    'Thời trang': 'thoi-trang',
    'Công nghệ': 'cong-nghe',
    'Gia dụng': 'gia-dung',
    'Sức khỏe': 'suc-khoe',
    'Ẩm thực': 'am-thuc',
  };

  /**
   * Map category name (string) → category_id (int)
   * Fallback → "Review sản phẩm" nếu không match
   */
  private async resolveCategoryId(
    categoryName?: string,
  ): Promise<number | null> {
    if (!categoryName) return null;

    const slug = this.CATEGORY_MAP[categoryName];
    if (slug) {
      const cat = await this.categoryRepo.findOne({
        where: { slug, type: 'blog' },
      });
      if (cat) return cat.categoryId;
    }

    // Try fuzzy match by name
    const cat = await this.categoryRepo.findOne({
      where: { name: categoryName, type: 'blog', isActive: true },
    });
    if (cat) return cat.categoryId;

    // Fallback → Review sản phẩm
    const fallback = await this.categoryRepo.findOne({
      where: { slug: 'review-san-pham', type: 'blog' },
    });
    return fallback?.categoryId || null;
  }

  /**
   * Ensure slug is unique — append -2, -3... if duplicate
   */
  private async ensureUniqueSlug(baseSlug: string): Promise<string> {
    let slug = baseSlug;
    let suffix = 1;

    while (true) {
      const existing = await this.postRepo.findOne({ where: { slug } });
      if (!existing) return slug;
      suffix++;
      slug = `${baseSlug}-${suffix}`;
    }
  }

  /**
   * Tạo bài viết từ Blog Rewriter API
   * POST /api/blog/create
   */
  async createBlogFromRewriter(dto: CreateBlogFromRewriterDto): Promise<{
    success: boolean;
    post_id?: number;
    url?: string;
    status?: string;
    message?: string;
    error?: string;
    code?: string;
  }> {
    try {
      // 1. Validate minimum content
      if (dto.word_count && dto.word_count < 300) {
        // Force draft for short content
        dto.status = 'draft';
      }

      // 2. Resolve category
      const categoryId = await this.resolveCategoryId(dto.category);

      // 3. Ensure unique slug
      const slug = await this.ensureUniqueSlug(dto.slug);

      // 4. Determine status
      const status = dto.status || 'draft';

      // 5. Create post
      const sanitizedContent = this.sanitizeBlogHtml(dto.content);
      const post = this.postRepo.create({
        title: dto.title,
        slug,
        content: sanitizedContent,
        contentMarkdown: dto.content_markdown || null,
        excerpt: dto.excerpt || null,
        featuredImage: dto.featured_image_url || null,
        featuredImageAlt: dto.featured_image_alt || null,
        metaTitle: dto.seo_title || dto.title,
        metaDescription: dto.seo_description || dto.excerpt || null,
        categoryId: categoryId,
        type: 'blog' as const,
        status,
        focusKeyword: dto.focus_keyword || null,
        secondaryKeywords: dto.secondary_keywords || [],
        tags: dto.tags || [],
        wordCount: dto.word_count || 0,
        readingTime: dto.reading_time || 0,
        schemaMarkup: dto.schema_markup || null,
        sourceUrl: dto.source_url || null,
        sourceAuthor: dto.source_author || null,
        allImages: dto.all_images || [],
        allShopeeLinks: dto.all_shopee_links || [],
        publishedAt: status === 'published' ? new Date() : null,
        viewCount: 0,
        isFeatured: false,
      });

      const saved = await this.postRepo.save(post);

      // Ping search engines nếu bài viết được publish
      if (status === 'published') {
        this.pingSearchEngines(`https://vunven.vn/blog/${saved.slug}`).catch(
          () => {},
        );
      }

      return {
        success: true,
        post_id: saved.postId,
        url: `https://vunven.vn/blog/${saved.slug}`,
        status: saved.status,
        message:
          status === 'published'
            ? 'Bài viết đã được tạo và đăng thành công'
            : 'Bài viết đã được tạo ở chế độ nháp',
      };
    } catch (error) {
      // Handle duplicate slug (shouldn't happen with ensureUniqueSlug, but just in case)
      if (error?.code === '23505' || error?.message?.includes('duplicate')) {
        return {
          success: false,
          error: 'Slug đã tồn tại',
          code: 'DUPLICATE_SLUG',
        };
      }

      throw error;
    }
  }

  /**
   * Sanitize blog HTML content trước khi lưu DB
   * - Xóa <h1> (hero section đã hiển thị title)
   * - Wrap orphaned inline elements (<strong>, <a>, text) trong <p>
   * - Đảm bảo tất cả content nằm trong block-level elements
   */
  private sanitizeBlogHtml(html: string): string {
    if (!html) return html;

    // 1. Remove <h1> tags (title đã hiển thị ở hero)
    let content = html.replace(/<h1[^>]*>[\s\S]*?<\/h1>\s*/gi, '');

    // ===== 2. REMOVE JUNK from crawled source =====

    // 2a. Remove junk images (product thumbnails, UI icons, related article thumbs)
    const JUNK_IMG_PATTERNS = [
      /tgdd\.vn\/Products\/Images\//i, // Product thumbnails (phones, appliances)
      /mwgcart\/mwgnews\/images\//i, // UI icons (emoji, close, tick)
      /mwg-static\/dmx\/News\/Thumb\//i, // Related article thumbs from TGDD/DMX
      /icon_smilingface/i,
      /icon_disappointedFace/i,
      /close\.png/i,
      /Flat_tick_icon/i,
      /\/thumb-?\d*x?\d*\./i, // Generic thumbnail patterns
    ];
    content = content.replace(
      /<img[^>]*src="([^"]*)"[^>]*\/?>/gi,
      (fullMatch, src: string) => {
        if (JUNK_IMG_PATTERNS.some((p) => p.test(src))) return '';
        return fullMatch;
      },
    );

    // 2b. Remove "Bài viết liên quan" heading from source site
    content = content.replace(
      /<h[1-6][^>]*>[^<]*Bài viết liên quan[^<]*<\/h[1-6]>\s*/gi,
      '',
    );

    // 2c. Remove feedback section ("Xin lỗi bài viết chưa đáp ứng...")
    content = content.replace(
      /<h[1-6][^>]*>[^<]*Xin lỗi bài viết[^<]*<\/h[1-6]>\s*/gi,
      '',
    );

    // 2d. Remove <ul> containing source site feedback items
    content = content.replace(/<ul>[\s\S]*?<\/ul>/gi, (ulMatch) => {
      const feedbackPhrases = [
        'khó hiểu, khó tiếp cận',
        'sơ sài, ít thông tin',
        'cần cập nhật nội dung mới',
        'sản phẩm chưa đẹp mắt',
        'đọc tin chưa thuận tiện',
      ];
      if (feedbackPhrases.some((phrase) => ulMatch.includes(phrase))) return '';
      return ulMatch;
    });

    // 2e. Remove paragraphs referencing removed product images
    content = content.replace(
      /<p>[^<]*chỉ mang tính chất minh họa[^<]*<\/p>\s*/gi,
      '',
    );

    // ===== 3. Wrap orphaned inline content in <p> tags =====
    // Strategy: match block-level elements as tokens, text between them = orphaned
    // IMPORTANT: img, hr, br are void elements → only match as self-closing (2nd alt)
    const BLOCK_REGEX =
      /(<(?:p|div|h[1-6]|ul|ol|table|blockquote|pre|figure|section|article)[^>]*>[\s\S]*?<\/(?:p|div|h[1-6]|ul|ol|table|blockquote|pre|figure|section|article)>|<(?:img|hr|br)[^>]*\/?>)/gi;

    const parts: string[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    // Reset regex
    BLOCK_REGEX.lastIndex = 0;
    while ((match = BLOCK_REGEX.exec(content)) !== null) {
      // Text between block elements = orphaned content
      if (match.index > lastIndex) {
        const orphan = content.slice(lastIndex, match.index).trim();
        if (orphan) {
          parts.push(`<p>${orphan}</p>`);
        }
      }
      parts.push(match[0]);
      lastIndex = BLOCK_REGEX.lastIndex;
    }

    // Remaining text after last block element
    if (lastIndex < content.length) {
      const remaining = content.slice(lastIndex).trim();
      if (remaining) {
        parts.push(`<p>${remaining}</p>`);
      }
    }

    content = parts.join('\n\n');

    // 4. Clean up empty <p> tags and whitespace
    content = content.replace(/<p>\s*<\/p>/g, '');
    // Clean multiple consecutive newlines
    content = content.replace(/\n{3,}/g, '\n\n');

    // 5. Ensure external links open in new tab
    content = content.replace(
      /<a\s+href="(https?:\/\/(?!vunven\.vn)[^"]*)"(?![^>]*target)/gi,
      '<a href="$1" target="_blank" rel="noopener noreferrer"',
    );

    // 6. Fix internal backlinks: add /blog/ prefix to vunven.vn links that are blog posts
    const KNOWN_ROUTES = [
      'login',
      'register',
      'dashboard',
      'merchants',
      'categories',
      'deals',
      'coupons',
      'flash-deals',
      'generate-link',
      'transactions',
      'withdraw',
      'profile',
      'settings',
      'rank',
      'referral',
      'nhap-don',
      'saved',
      'collections',
      'social',
      'announcements',
      'community',
      'blog',
      'faq',
      'about',
      's',
      'share-deals',
      'api',
      'wrapped',
    ];
    content = content.replace(
      /href="(https?:\/\/vunven\.vn)\/([^"]+)"/gi,
      (fullMatch, domain: string, path: string) => {
        const firstSegment = path.split('/')[0];
        // Skip if already has /blog/ prefix or is a known route
        if (firstSegment === 'blog' || KNOWN_ROUTES.includes(firstSegment)) {
          return fullMatch;
        }
        return `href="${domain}/blog/${path}"`;
      },
    );

    return content;
  }

  /**
   * Publish bài viết từ n8n automation
   * POST /api/blog/publish
   * Nested format + chống trùng source_url
   */
  async publishBlog(dto: import('./dto').PublishBlogDto): Promise<{
    success: boolean;
    post_id?: number;
    post_url?: string;
    title?: string;
    status?: string;
    error?: string;
    message?: string;
    existing_post_url?: string;
  }> {
    // 1. Chống trùng source_url
    if (dto.source_url) {
      const existing = await this.postRepo.findOne({
        where: { sourceUrl: dto.source_url },
      });
      if (existing) {
        return {
          success: false,
          error: 'duplicate',
          message: 'Bài viết từ source_url này đã tồn tại',
          existing_post_url: `https://vunven.vn/blog/${existing.slug}`,
        };
      }
    }

    // 2. Resolve category (tìm hoặc tạo mới)
    let categoryId = await this.resolveCategoryId(dto.category);
    if (!categoryId && dto.category) {
      // Tạo category mới
      const newSlug = dto.category
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const newCat = this.categoryRepo.create({
        slug: newSlug,
        name: dto.category,
        type: 'blog',
        isActive: true,
        sortOrder: 99,
      });
      try {
        const saved = await this.categoryRepo.save(newCat);
        categoryId = saved.categoryId;
      } catch {
        // slug conflict — try find again
        const found = await this.categoryRepo.findOne({
          where: { name: dto.category, type: 'blog' },
        });
        categoryId = found?.categoryId || null;
      }
    }

    // 3. Ensure unique slug
    const slug = await this.ensureUniqueSlug(dto.slug);

    // 4. Map status: "publish" → "published"
    const status =
      dto.status === 'publish' ? 'published' : dto.status || 'published';

    // 5. Create post
    const sanitizedContent = this.sanitizeBlogHtml(dto.content);
    const post = this.postRepo.create({
      title: dto.title,
      slug,
      content: sanitizedContent,
      excerpt: dto.excerpt || null,
      featuredImage: dto.featured_image?.url || null,
      featuredImageAlt: dto.featured_image?.alt || null,
      metaTitle: dto.seo?.meta_title || dto.title,
      metaDescription: dto.seo?.meta_description || dto.excerpt || null,
      categoryId,
      type: 'blog' as const,
      status: status as 'draft' | 'published',
      focusKeyword: dto.seo?.focus_keyword || null,
      secondaryKeywords: dto.seo?.secondary_keywords || [],
      tags: dto.tags || [],
      wordCount: dto.word_count || 0,
      readingTime: dto.reading_time || 0,
      schemaMarkup: dto.schema_markup || null,
      sourceUrl: dto.source_url || null,
      sourceTitle: dto.source_title || null,
      allImages: dto.all_images || [],
      allShopeeLinks: [],
      publishedAt: status === 'published' ? new Date() : null,
      viewCount: 0,
      isFeatured: false,
    });

    const saved = await this.postRepo.save(post);

    // Ping search engines nếu bài viết được publish
    if (status === 'published') {
      this.pingSearchEngines(`https://vunven.vn/blog/${saved.slug}`).catch(
        () => {},
      );
    }

    return {
      success: true,
      post_id: saved.postId,
      post_url: `https://vunven.vn/blog/${saved.slug}`,
      title: saved.title,
      status: dto.status === 'publish' ? 'publish' : saved.status,
    };
  }

  /**
   * Notify search engines khi có bài blog mới publish
   * - Bing sitemap ping (still supported)
   * - IndexNow protocol (Bing, Yandex, Naver, Seznam)
   * - Google: deprecated ping → relies on sitemap.xml in robots.txt + fast revalidate
   */
  private async pingSearchEngines(blogUrl: string): Promise<void> {
    try {
      // 1. Bing sitemap ping (lightweight, still works)
      const sitemapUrl = 'https://vunven.vn/sitemap.xml';
      await fetch(
        `https://www.bing.com/ping?sitemap=${encodeURIComponent(sitemapUrl)}`,
        { method: 'GET', signal: AbortSignal.timeout(5000) },
      ).catch(() => {});

      // 2. IndexNow — notify Bing/Yandex about the specific new URL
      // Key file served at https://vunven.vn/{key}.txt
      const indexNowKey = process.env.INDEXNOW_KEY || '';
      if (indexNowKey) {
        await fetch('https://api.indexnow.org/indexnow', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(5000),
          body: JSON.stringify({
            host: 'vunven.vn',
            key: indexNowKey,
            keyLocation: `https://vunven.vn/${indexNowKey}.txt`,
            urlList: [blogUrl, sitemapUrl],
          }),
        }).catch(() => {});
      }
    } catch {
      // Silent fail — ping is best-effort
    }

    console.log(`[CMS] Pinged search engines for: ${blogUrl}`);
  }

  // ========== Careers ==========
  async getCareers(params: {
    status?: string;
    department?: string;
    featured?: boolean;
    limit?: number;
    page?: number;
  }) {
    const {
      status = 'published',
      department,
      featured,
      limit = 10,
      page = 1,
    } = params;

    const query = this.careerRepo
      .createQueryBuilder('career')
      .orderBy('career.isFeatured', 'DESC')
      .addOrderBy('career.createdAt', 'DESC');

    if (status) query.andWhere('career.status = :status', { status });
    if (department)
      query.andWhere('career.department = :department', { department });
    if (featured) query.andWhere('career.isFeatured = true');

    const total = await query.getCount();
    const data = await query
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();

    return { data, total, page, limit };
  }

  async getCareerBySlug(slug: string) {
    return this.careerRepo.findOne({ where: { slug, status: 'published' } });
  }

  async createCareer(data: Partial<CmsCareer>) {
    const career = this.careerRepo.create(data);
    return this.careerRepo.save(career);
  }

  async updateCareer(careerId: number, data: Partial<CmsCareer>) {
    await this.careerRepo.update(careerId, data);
    return this.careerRepo.findOne({ where: { careerId } });
  }

  async deleteCareer(careerId: number) {
    return this.careerRepo.delete(careerId);
  }

  // ========== Partnerships ==========
  async getPartnerships(params: {
    status?: string;
    type?: string;
    limit?: number;
    page?: number;
  }) {
    const { status, type, limit = 10, page = 1 } = params;

    const query = this.partnershipRepo
      .createQueryBuilder('p')
      .orderBy('p.createdAt', 'DESC');

    if (status) query.andWhere('p.status = :status', { status });
    if (type) query.andWhere('p.partnershipType = :type', { type });

    const total = await query.getCount();
    const data = await query
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();

    return { data, total, page, limit };
  }

  async createPartnership(data: Partial<CmsPartnership>) {
    const partnership = this.partnershipRepo.create(data);
    return this.partnershipRepo.save(partnership);
  }

  async updatePartnershipStatus(
    partnershipId: number,
    status: string,
    reviewedBy: number,
    notes?: string,
  ) {
    await this.partnershipRepo.update(partnershipId, {
      status: status as any,
      reviewedBy,
      reviewedAt: new Date(),
      notes,
    });
    return this.partnershipRepo.findOne({ where: { partnershipId } });
  }

  // ========== Contacts ==========
  async getContacts(params: {
    status?: string;
    category?: string;
    limit?: number;
    page?: number;
  }) {
    const { status, category, limit = 10, page = 1 } = params;

    const query = this.contactRepo
      .createQueryBuilder('c')
      .orderBy('c.createdAt', 'DESC');

    if (status) query.andWhere('c.status = :status', { status });
    if (category) query.andWhere('c.category = :category', { category });

    const total = await query.getCount();
    const data = await query
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();

    return { data, total, page, limit };
  }

  async createContact(data: Partial<CmsContact>) {
    const contact = this.contactRepo.create(data);
    return this.contactRepo.save(contact);
  }

  async updateContactStatus(contactId: number, status: string) {
    await this.contactRepo.update(contactId, { status: status as any });
    return this.contactRepo.findOne({ where: { contactId } });
  }

  async replyContact(contactId: number, reply: string, repliedBy: number) {
    await this.contactRepo.update(contactId, {
      reply,
      repliedBy,
      repliedAt: new Date(),
      status: 'replied',
    });
    return this.contactRepo.findOne({ where: { contactId } });
  }

  // ========== FAQs ==========
  async getFaqs(params: {
    categoryId?: number;
    featured?: boolean;
    active?: boolean;
    limit?: number;
  }) {
    const { categoryId, featured, active, limit } = params;

    const query = this.faqRepo
      .createQueryBuilder('faq')
      .leftJoinAndSelect('faq.category', 'category')
      .orderBy('faq.sortOrder', 'ASC');

    if (categoryId)
      query.andWhere('faq.categoryId = :categoryId', { categoryId });
    if (featured) query.andWhere('faq.isFeatured = true');
    if (active !== undefined)
      query.andWhere('faq.isActive = :active', { active });
    if (limit) query.take(limit);

    return query.getMany();
  }

  async getFaqsGroupedByCategory() {
    const categories = await this.categoryRepo.find({
      where: { type: 'faq', isActive: true },
      order: { sortOrder: 'ASC' },
    });

    const result = [];
    for (const cat of categories) {
      const faqs = await this.faqRepo.find({
        where: { categoryId: cat.categoryId, isActive: true },
        order: { sortOrder: 'ASC' },
      });
      result.push({ category: cat, faqs });
    }

    return result;
  }

  async createFaq(data: Partial<CmsFaq>) {
    const faq = this.faqRepo.create(data);
    return this.faqRepo.save(faq);
  }

  async updateFaq(faqId: number, data: Partial<CmsFaq>) {
    await this.faqRepo.update(faqId, data);
    return this.faqRepo.findOne({ where: { faqId } });
  }

  async deleteFaq(faqId: number) {
    return this.faqRepo.delete(faqId);
  }

  async markFaqHelpful(faqId: number, helpful: boolean) {
    if (helpful) {
      await this.faqRepo.increment({ faqId }, 'helpfulCount', 1);
    } else {
      await this.faqRepo.increment({ faqId }, 'notHelpfulCount', 1);
    }
  }

  // ========== Settings ==========
  async getSettings(group?: string, publicOnly = false) {
    const query = this.settingRepo.createQueryBuilder('s');

    if (group) query.andWhere('s.groupName = :group', { group });
    if (publicOnly) query.andWhere('s.isPublic = true');

    const settings = await query.getMany();

    // Convert to key-value object
    const result: Record<string, any> = {};
    for (const s of settings) {
      result[s.key] = this.parseSettingValue(s);
    }
    return result;
  }

  async getSetting(key: string) {
    const setting = await this.settingRepo.findOne({ where: { key } });
    return setting ? this.parseSettingValue(setting) : null;
  }

  async updateSetting(key: string, value: string) {
    await this.settingRepo.update({ key }, { value });
    return this.getSetting(key);
  }

  /**
   * Lấy SEO metadata cho một page cụ thể
   */
  async getPageSeo(pageKey: string) {
    const setting = await this.settingRepo.findOne({
      where: { key: `seo_${pageKey}` },
    });

    if (!setting) {
      // Return default SEO nếu chưa config
      return this.getDefaultSeo(pageKey);
    }

    try {
      return JSON.parse(setting.value);
    } catch {
      return this.getDefaultSeo(pageKey);
    }
  }

  /**
   * Cập nhật SEO metadata cho một page
   */
  async updatePageSeo(
    pageKey: string,
    seoData: {
      title: string;
      description: string;
      keywords?: string[];
      ogTitle?: string;
      ogDescription?: string;
      ogImage?: string;
      twitterTitle?: string;
      twitterDescription?: string;
      twitterImage?: string;
      canonical?: string;
      noIndex?: boolean;
      noFollow?: boolean;
      structuredData?: any;
    },
  ) {
    const key = `seo_${pageKey}`;
    const existing = await this.settingRepo.findOne({ where: { key } });

    if (existing) {
      await this.settingRepo.update(
        { key },
        {
          value: JSON.stringify(seoData),
          updatedAt: new Date(),
        },
      );
    } else {
      await this.settingRepo.save({
        key,
        value: JSON.stringify(seoData),
        type: 'json',
        groupName: 'seo',
        description: `SEO settings for ${pageKey} page`,
        isPublic: true,
      });
    }

    return seoData;
  }

  /**
   * Lấy tất cả SEO settings
   */
  async getAllPageSeo() {
    const settings = await this.settingRepo.find({
      where: { groupName: 'seo' },
    });

    const result: Record<string, any> = {};
    for (const s of settings) {
      const pageKey = s.key.replace('seo_', '');
      try {
        result[pageKey] = JSON.parse(s.value);
      } catch {
        result[pageKey] = s.value;
      }
    }
    return result;
  }

  private getDefaultSeo(pageKey: string): any {
    const defaults: Record<string, any> = {
      blog: {
        title: 'Blog Vun Vén - Mẹo Tiết Kiệm, Săn Deal, Cashback | VunVen.vn',
        description:
          'Blog chia sẻ mẹo tiết kiệm, hướng dẫn săn deal, cách nhận cashback hiệu quả.',
        keywords: [
          'blog Vun Vén',
          'mẹo tiết kiệm',
          'săn deal shopee',
          'cashback vietnam',
        ],
        ogTitle: 'Blog Vun Vén - Mẹo Tiết Kiệm & Săn Deal',
        ogDescription:
          'Chia sẻ mẹo tiết kiệm, hướng dẫn săn deal, cách nhận cashback hiệu quả.',
        ogImage: 'https://vunven.vn/og-blog.jpg',
        canonical: 'https://vunven.vn/blog',
      },
      home: {
        title:
          'Vun Vén - Hoàn Tiền Mua Sắm Online | Cashback Shopee, Lazada, Tiki',
        description:
          'Nền tảng hạt gạo thưởng hàng đầu Việt Nam. Mua sắm Shopee, Lazada, Tiki và nhận hạt gạo lên đến 30%.',
        keywords: [
          'cashback',
          'hạt gạo thưởng',
          'Vun Vén',
          'shopee cashback',
          'lazada cashback',
        ],
        ogTitle: 'Vun Vén - Hoàn Tiền Mua Sắm Online',
        ogDescription:
          'Mua sắm và nhận hạt gạo lên đến 30% từ Shopee, Lazada, Tiki.',
        ogImage: 'https://vunven.vn/og-home.jpg',
        canonical: 'https://vunven.vn',
      },
      deals: {
        title: 'Deal Hot Hôm Nay - Săn Khuyến Mãi Giảm Giá | VunVen.vn',
        description:
          'Tổng hợp deal hot, mã giảm giá, voucher khuyến mãi từ Shopee, Lazada, Tiki. Cập nhật liên tục.',
        keywords: ['deal hot', 'mã giảm giá', 'voucher', 'khuyến mãi'],
        ogTitle: 'Deal Hot Hôm Nay - VunVen.vn',
        ogDescription: 'Tổng hợp deal hot, voucher khuyến mãi từ các sàn TMĐT.',
        ogImage: 'https://vunven.vn/og-deals.jpg',
        canonical: 'https://vunven.vn/deals',
      },
    };

    return (
      defaults[pageKey] || {
        title: 'Vun Vén - Cashback & Hoàn Tiền Mua Sắm',
        description: 'Nền tảng hạt gạo thưởng mua sắm online hàng đầu Việt Nam.',
        keywords: ['cashback', 'hạt gạo thưởng'],
        ogImage: 'https://vunven.vn/og-default.jpg',
      }
    );
  }

  private parseSettingValue(setting: CmsSetting) {
    switch (setting.type) {
      case 'number':
        return Number(setting.value);
      case 'boolean':
        return setting.value === 'true';
      case 'json':
        try {
          return JSON.parse(setting.value);
        } catch {
          return setting.value;
        }
      default:
        return setting.value;
    }
  }

  // ========== Stats for Admin ==========
  async getStats() {
    const [
      totalPosts,
      publishedPosts,
      totalCareers,
      openCareers,
      totalContacts,
      pendingContacts,
      totalPartnerships,
      pendingPartnerships,
      totalFaqs,
    ] = await Promise.all([
      this.postRepo.count(),
      this.postRepo.count({ where: { status: 'published' } }),
      this.careerRepo.count(),
      this.careerRepo.count({ where: { status: 'published' } }),
      this.contactRepo.count(),
      this.contactRepo.count({ where: { status: 'new' } }),
      this.partnershipRepo.count(),
      this.partnershipRepo.count({ where: { status: 'pending' } }),
      this.faqRepo.count({ where: { isActive: true } }),
    ]);

    return {
      totalPosts,
      publishedPosts,
      totalCareers,
      openCareers,
      totalContacts,
      pendingContacts,
      totalPartnerships,
      pendingPartnerships,
      totalFaqs,
    };
  }
}
