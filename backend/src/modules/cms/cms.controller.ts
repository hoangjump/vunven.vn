import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  ParseIntPipe,
  Ip,
  Headers,
  HttpCode,
  Logger,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { CmsService } from './cms.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import {
  CreatePostDto,
  UpdatePostDto,
  CreateCareerDto,
  UpdateCareerDto,
  CreateContactDto,
  CreatePartnershipDto,
  CreateFaqDto,
  UpdateFaqDto,
  CreateBlogFromRewriterDto,
  PublishBlogDto,
} from './dto';
import { BlogApiKeyGuard } from './guards/blog-api-key.guard';

// ========== Public CMS Controller ==========
@Controller('cms')
export class CmsController {
  constructor(private readonly cmsService: CmsService) {}

  // Categories
  @Get('categories')
  async getCategories(@Query('type') type?: string) {
    return this.cmsService.getCategories(type);
  }

  @Get('categories/:slug')
  async getCategoryBySlug(@Param('slug') slug: string) {
    return this.cmsService.getCategoryBySlug(slug);
  }

  // Posts (Blog, Press, Guide)
  @Get('posts')
  async getPosts(
    @Query('type') type?: string,
    @Query('categoryId') categoryId?: string,
    @Query('featured') featured?: string,
    @Query('limit') limit?: string,
    @Query('page') page?: string,
  ) {
    return this.cmsService.getPosts({
      type,
      categoryId: categoryId ? parseInt(categoryId) : undefined,
      featured: featured === 'true',
      limit: limit ? parseInt(limit) : 10,
      page: page ? parseInt(page) : 1,
    });
  }

  @Get('posts/:slug')
  async getPostBySlug(
    @Param('slug') slug: string,
    @Ip() ip: string,
    @Headers('cf-connecting-ip') cfConnectingIp?: string,
    @Headers('x-forwarded-for') forwardedFor?: string,
  ) {
    // Get real IP — cf-connecting-ip from Cloudflare Tunnel
    const visitorIp =
      cfConnectingIp || forwardedFor?.split(',')[0]?.trim() || ip || 'unknown';
    return this.cmsService.getPostBySlug(slug, visitorIp);
  }

  // Blog posts
  @Get('blog')
  async getBlogPosts(
    @Query('categoryId') categoryId?: string,
    @Query('featured') featured?: string,
    @Query('limit') limit?: string,
    @Query('page') page?: string,
    @Query('search') search?: string,
  ) {
    return this.cmsService.getBlogPosts({
      categoryId: categoryId ? parseInt(categoryId) : undefined,
      featured: featured === 'true',
      limit: limit ? parseInt(limit) : 12,
      page: page ? parseInt(page) : 1,
      search,
    });
  }

  @Get('blog/:slug')
  async getBlogPostBySlug(
    @Param('slug') slug: string,
    @Ip() ip: string,
    @Headers('cf-connecting-ip') cfConnectingIp?: string,
    @Headers('x-forwarded-for') forwardedFor?: string,
  ) {
    // Get real IP — cf-connecting-ip from Cloudflare Tunnel
    const visitorIp =
      cfConnectingIp || forwardedFor?.split(',')[0]?.trim() || ip || 'unknown';
    return this.cmsService.getBlogPostBySlug(slug, visitorIp);
  }

  @Get('blog/:id/related')
  async getRelatedPosts(
    @Param('id') id: string,
    @Query('limit') limit?: string,
  ) {
    return this.cmsService.getRelatedPosts(
      parseInt(id),
      limit ? parseInt(limit) : 4,
    );
  }

  // Press releases
  @Get('press')
  async getPressReleases(
    @Query('limit') limit?: string,
    @Query('page') page?: string,
  ) {
    return this.cmsService.getPosts({
      type: 'press',
      limit: limit ? parseInt(limit) : 10,
      page: page ? parseInt(page) : 1,
    });
  }

  // Guide articles
  @Get('guides')
  async getGuides(
    @Query('categoryId') categoryId?: string,
    @Query('limit') limit?: string,
  ) {
    return this.cmsService.getPosts({
      type: 'guide',
      categoryId: categoryId ? parseInt(categoryId) : undefined,
      limit: limit ? parseInt(limit) : 20,
    });
  }

  // Careers
  @Get('careers')
  async getCareers(
    @Query('department') department?: string,
    @Query('featured') featured?: string,
    @Query('limit') limit?: string,
    @Query('page') page?: string,
  ) {
    return this.cmsService.getCareers({
      department,
      featured: featured === 'true',
      limit: limit ? parseInt(limit) : 10,
      page: page ? parseInt(page) : 1,
    });
  }

  @Get('careers/:slug')
  async getCareerBySlug(@Param('slug') slug: string) {
    return this.cmsService.getCareerBySlug(slug);
  }

  // FAQs
  @Get('faqs')
  async getFaqs(
    @Query('categoryId') categoryId?: string,
    @Query('featured') featured?: string,
    @Query('grouped') grouped?: string,
  ) {
    if (grouped === 'true') {
      return this.cmsService.getFaqsGroupedByCategory();
    }
    return this.cmsService.getFaqs({
      categoryId: categoryId ? parseInt(categoryId) : undefined,
      featured: featured === 'true',
      active: true,
    });
  }

  @Post('faqs/:id/helpful')
  async markFaqHelpful(
    @Param('id', ParseIntPipe) id: number,
    @Body('helpful') helpful: boolean,
  ) {
    await this.cmsService.markFaqHelpful(id, helpful);
    return { success: true };
  }

  // Settings (public only)
  @Get('settings')
  async getPublicSettings(@Query('group') group?: string) {
    return this.cmsService.getSettings(group, true);
  }

  // SEO metadata for pages
  @Get('seo/:pageKey')
  async getPageSeo(@Param('pageKey') pageKey: string) {
    return this.cmsService.getPageSeo(pageKey);
  }

  // Contact form submission
  @Post('contact')
  async submitContact(@Body() dto: CreateContactDto) {
    return this.cmsService.createContact(dto);
  }

  // Partnership application
  @Post('partnership')
  async submitPartnership(@Body() dto: CreatePartnershipDto) {
    return this.cmsService.createPartnership(dto);
  }
}

// ========== Admin CMS Controller ==========
@Controller('admin/cms')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin', 'staff')
export class AdminCmsController {
  constructor(private readonly cmsService: CmsService) {}

  // Stats
  @Get('stats')
  async getStats() {
    return this.cmsService.getStats();
  }

  // ========== SEO Management ==========
  @Get('seo')
  async getAllPageSeo() {
    return this.cmsService.getAllPageSeo();
  }

  @Get('seo/:pageKey')
  async getPageSeo(@Param('pageKey') pageKey: string) {
    return this.cmsService.getPageSeo(pageKey);
  }

  @Put('seo/:pageKey')
  async updatePageSeo(
    @Param('pageKey') pageKey: string,
    @Body()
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
    return this.cmsService.updatePageSeo(pageKey, seoData);
  }

  // Categories
  @Get('categories')
  async getCategories(@Query('type') type?: string) {
    return this.cmsService.getCategories(type);
  }

  // Posts
  @Get('posts')
  async getPosts(
    @Query('type') type?: string,
    @Query('status') status?: string,
    @Query('limit') limit?: string,
    @Query('page') page?: string,
  ) {
    return this.cmsService.getPosts({
      type,
      status: status || undefined, // Allow viewing drafts
      limit: limit ? parseInt(limit) : 20,
      page: page ? parseInt(page) : 1,
    });
  }

  @Post('posts')
  async createPost(@Body() dto: CreatePostDto, @Request() req) {
    return this.cmsService.createPost(dto, req.user.userId);
  }

  @Put('posts/:id')
  async updatePost(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePostDto,
  ) {
    return this.cmsService.updatePost(id, dto);
  }

  @Delete('posts/:id')
  async deletePost(@Param('id', ParseIntPipe) id: number) {
    return this.cmsService.deletePost(id);
  }

  // Careers
  @Get('careers')
  async getCareers(
    @Query('status') status?: string,
    @Query('limit') limit?: string,
    @Query('page') page?: string,
  ) {
    return this.cmsService.getCareers({
      status: status || undefined,
      limit: limit ? parseInt(limit) : 20,
      page: page ? parseInt(page) : 1,
    });
  }

  @Post('careers')
  async createCareer(@Body() dto: CreateCareerDto) {
    return this.cmsService.createCareer(dto);
  }

  @Put('careers/:id')
  async updateCareer(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCareerDto,
  ) {
    return this.cmsService.updateCareer(id, dto);
  }

  @Delete('careers/:id')
  async deleteCareer(@Param('id', ParseIntPipe) id: number) {
    return this.cmsService.deleteCareer(id);
  }

  // Contacts
  @Get('contacts')
  async getContacts(
    @Query('status') status?: string,
    @Query('category') category?: string,
    @Query('limit') limit?: string,
    @Query('page') page?: string,
  ) {
    return this.cmsService.getContacts({
      status,
      category,
      limit: limit ? parseInt(limit) : 20,
      page: page ? parseInt(page) : 1,
    });
  }

  @Put('contacts/:id/status')
  async updateContactStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body('status') status: string,
  ) {
    return this.cmsService.updateContactStatus(id, status);
  }

  @Post('contacts/:id/reply')
  async replyContact(
    @Param('id', ParseIntPipe) id: number,
    @Body('reply') reply: string,
    @Request() req,
  ) {
    return this.cmsService.replyContact(id, reply, req.user.userId);
  }

  // Partnerships
  @Get('partnerships')
  async getPartnerships(
    @Query('status') status?: string,
    @Query('type') type?: string,
    @Query('limit') limit?: string,
    @Query('page') page?: string,
  ) {
    return this.cmsService.getPartnerships({
      status,
      type,
      limit: limit ? parseInt(limit) : 20,
      page: page ? parseInt(page) : 1,
    });
  }

  @Put('partnerships/:id/status')
  async updatePartnershipStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body('status') status: string,
    @Body('notes') notes: string,
    @Request() req,
  ) {
    return this.cmsService.updatePartnershipStatus(
      id,
      status,
      req.user.userId,
      notes,
    );
  }

  // FAQs
  @Get('faqs')
  async getFaqs(
    @Query('categoryId') categoryId?: string,
    @Query('active') active?: string,
  ) {
    return this.cmsService.getFaqs({
      categoryId: categoryId ? parseInt(categoryId) : undefined,
      active: active === 'all' ? undefined : active !== 'false',
    });
  }

  @Post('faqs')
  async createFaq(@Body() dto: CreateFaqDto) {
    return this.cmsService.createFaq(dto);
  }

  @Put('faqs/:id')
  async updateFaq(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateFaqDto,
  ) {
    return this.cmsService.updateFaq(id, dto);
  }

  @Delete('faqs/:id')
  async deleteFaq(@Param('id', ParseIntPipe) id: number) {
    return this.cmsService.deleteFaq(id);
  }

  // Settings (all)
  @Get('settings')
  async getAllSettings(@Query('group') group?: string) {
    return this.cmsService.getSettings(group, false);
  }

  @Put('settings/:key')
  async updateSetting(@Param('key') key: string, @Body('value') value: string) {
    return this.cmsService.updateSetting(key, value);
  }
}

// ========== Blog API Controller (for automation / n8n) ==========
@Controller('blog')
@UseGuards(BlogApiKeyGuard)
export class BlogApiController {
  private readonly logger = new Logger(BlogApiController.name);

  constructor(private readonly cmsService: CmsService) {}

  /**
   * POST /api/v1/blog/create
   * Nhận dữ liệu từ Blog Rewriter → tự động tạo bài viết
   *
   * Headers: X-API-Key hoặc Authorization: Bearer <key>
   */
  @Post('create')
  @HttpCode(200)
  async createFromRewriter(@Body() dto: CreateBlogFromRewriterDto) {
    this.logger.log(
      `[Blog Rewriter] Creating post: "${dto.title}" (slug: ${dto.slug})`,
    );

    const result = await this.cmsService.createBlogFromRewriter(dto);

    if (result.success) {
      this.logger.log(
        `[Blog Rewriter] ✅ Created post #${result.post_id}: ${result.url}`,
      );
    } else {
      this.logger.warn(
        `[Blog Rewriter] ❌ Failed: ${result.error} (${result.code})`,
      );
      throw new HttpException(
        { success: false, error: result.error, code: result.code },
        HttpStatus.BAD_REQUEST,
      );
    }

    return result;
  }

  /**
   * POST /api/v1/blog/publish
   * Nhận bài viết từ n8n automation (nested format)
   * Chống trùng bằng source_url
   */
  @Post('publish')
  @HttpCode(201)
  async publishBlog(@Body() dto: PublishBlogDto) {
    // Validate required fields
    if (!dto.title || !dto.content || !dto.source_url) {
      throw new HttpException(
        {
          success: false,
          error: 'validation_error',
          message: 'Thiếu trường title, content hoặc source_url',
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    this.logger.log(
      `[Blog Publish] "${dto.title}" (slug: ${dto.slug}, source: ${dto.source_url})`,
    );

    const result = await this.cmsService.publishBlog(dto);

    if (!result.success) {
      if (result.error === 'duplicate') {
        this.logger.warn(`[Blog Publish] ⚠️ Duplicate: ${dto.source_url}`);
        throw new HttpException(
          {
            success: false,
            error: 'duplicate',
            message: result.message,
            existing_post_url: result.existing_post_url,
          },
          HttpStatus.CONFLICT,
        );
      }
      throw new HttpException(
        { success: false, error: result.error, message: result.message },
        HttpStatus.BAD_REQUEST,
      );
    }

    this.logger.log(`[Blog Publish] ✅ #${result.post_id}: ${result.post_url}`);
    return result;
  }
}
