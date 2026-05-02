import {
  Controller,
  Post,
  Body,
  Headers,
  UnauthorizedException,
  Logger,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { SocialFeedService } from './social-feed.service';
import { WebhookPostDto } from './dto/webhook-post.dto';
import { ApiResponseDto } from '@common/dto/api-response.dto';
import { AiSocialPushService } from './ai-social-push.service';
import {
  SocialPostClassifierService,
  SocialPostProductClassification,
} from './social-post-classifier.service';

/**
 * Webhook Controller cho Social Feed
 * Cho phép bot bên ngoài gửi bài viết vào hệ thống
 */
@ApiTags('Webhook')
@Controller('webhook/social-feed')
export class WebhookSocialFeedController {
  private readonly logger = new Logger(WebhookSocialFeedController.name);
  private readonly webhookSecrets: string[];
  private readonly botUserId: number;
  private readonly productDedupeWindowMs = 60 * 60 * 1000;

  constructor(
    private readonly socialFeedService: SocialFeedService,
    private readonly configService: ConfigService,
    private readonly aiSocialPushService: AiSocialPushService,
    private readonly socialPostClassifier: SocialPostClassifierService,
  ) {
    // Load webhook secrets từ env (comma-separated)
    const secrets = this.configService.get<string>(
      'WEBHOOK_SECRETS',
      'vunven-webhook-secret-2026',
    );
    this.webhookSecrets = secrets.split(',').map((s) => s.trim());

    // Bot user ID để post (default = 1 = System)
    this.botUserId = this.configService.get<number>('WEBHOOK_BOT_USER_ID', 1);
  }

  /**
   * Validate webhook secret
   */
  private validateSecret(secret: string): boolean {
    if (!secret) return false;
    return this.webhookSecrets.includes(secret);
  }

  /**
   * Webhook: Tạo bài viết mới
   * Bot bên ngoài gọi API này để đăng bài
   */
  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Webhook: Tạo bài viết từ bot bên ngoài' })
  @ApiHeader({
    name: 'X-Webhook-Secret',
    description: 'Webhook secret key',
    required: true,
  })
  @ApiResponse({ status: 200, description: 'Bài viết được tạo thành công' })
  @ApiResponse({ status: 401, description: 'Webhook secret không hợp lệ' })
  async createPost(
    @Headers('x-webhook-secret') secret: string,
    @Body() dto: WebhookPostDto,
  ) {
    // Validate secret
    if (!this.validateSecret(secret)) {
      this.logger.warn(`Invalid webhook secret attempt`);
      throw new UnauthorizedException('Invalid webhook secret');
    }

    this.logger.log(`Webhook received: ${dto.postType || 'text'} post`);

    // Auto-detect post type nếu không được chỉ định
    let postType = dto.postType || 'text';
    if (!dto.postType) {
      if (dto.videoUrl) postType = 'video';
      else if (dto.imageUrl) postType = 'image';
    }

    // Normalize literal \n to real newlines (N8N sends escaped newlines)
    const normalizedContent = dto.content?.replace(/\\n/g, '\n');
    const classification = this.socialPostClassifier.classify({
      content: normalizedContent,
      productName: dto.productName,
    });

    let productKeyReserved = false;
    if (classification) {
      const skipped = await this.trySkipDuplicateProduct(classification);
      if (skipped) return skipped;
      productKeyReserved = await this.socialFeedService.reserveRecentProductKey(
        classification.productKey,
      );
      if (!productKeyReserved) {
        this.logger.log(
          `Webhook post skipped by in-flight product key: ${classification.productKey}`,
        );
        return this.duplicateProductResponse(classification, null);
      }
    }

    // Create post using social feed service
    let post;
    try {
      post = await this.socialFeedService.createPost(this.botUserId, {
        content: normalizedContent,
        imageUrl: dto.imageUrl,
        videoUrl: dto.videoUrl,
        postType: postType as any,
        tags: dto.tags,
        source: 'webhook',
        productName: classification?.productName,
        productKey: classification?.productKey,
      });
    } catch (error) {
      if (classification && productKeyReserved) {
        await this.socialFeedService.releaseRecentProductKey(
          classification.productKey,
        );
      }
      throw error;
    }

    if (classification) {
      await this.socialFeedService.markRecentProductKey(
        classification.productKey,
        post.id,
      );
    }

    this.logger.log(`Webhook post created: ID ${post.id}`);
    void this.aiSocialPushService
      .evaluateAndPush(post)
      .catch((error) =>
        this.logger.warn(
          `AI social push failed for webhook post ${post.id}: ${error?.message || error}`,
        ),
      );

    return ApiResponseDto.success(
      {
        postId: post.id,
        postType: post.postType,
        productName: post.productName,
        productKey: post.productKey,
        createdAt: post.createdAt,
      },
      'Post created successfully',
    );
  }

  /**
   * Webhook: Gửi thông báo (announcement)
   * Tạo bài viết loại announcement
   */
  @Post('announcement')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Webhook: Tạo thông báo từ bot bên ngoài' })
  @ApiHeader({
    name: 'X-Webhook-Secret',
    description: 'Webhook secret key',
    required: true,
  })
  @ApiResponse({ status: 200, description: 'Thông báo được tạo thành công' })
  @ApiResponse({ status: 401, description: 'Webhook secret không hợp lệ' })
  async createAnnouncement(
    @Headers('x-webhook-secret') secret: string,
    @Body() dto: WebhookPostDto,
  ) {
    // Validate secret
    if (!this.validateSecret(secret)) {
      this.logger.warn(`Invalid webhook secret attempt for announcement`);
      throw new UnauthorizedException('Invalid webhook secret');
    }

    this.logger.log(`Webhook announcement received`);

    // Normalize literal \n to real newlines
    const normalizedContent = dto.content?.replace(/\\n/g, '\n');

    // Create announcement post
    const post = await this.socialFeedService.createPost(this.botUserId, {
      content: normalizedContent,
      imageUrl: dto.imageUrl,
      postType: dto.imageUrl ? 'image' : 'text',
      tags: dto.tags,
      source: 'webhook',
    });

    this.logger.log(`Webhook announcement created: ID ${post.id}`);
    void this.aiSocialPushService
      .evaluateAndPush(post)
      .catch((error) =>
        this.logger.warn(
          `AI social push failed for webhook announcement ${post.id}: ${error?.message || error}`,
        ),
      );

    return ApiResponseDto.success(
      {
        postId: post.id,
        postType: post.postType,
        createdAt: post.createdAt,
      },
      'Announcement created successfully',
    );
  }

  private async trySkipDuplicateProduct(
    classification: SocialPostProductClassification,
  ): Promise<ApiResponseDto<any> | null> {
    const since = new Date(Date.now() - this.productDedupeWindowMs);
    const duplicate = await this.socialFeedService.findRecentProductPost(
      classification.productKey,
      since,
      classification.searchTokens,
    );

    if (!duplicate) return null;

    this.logger.log(
      `Webhook post skipped by duplicate product: ${classification.productKey} (existing post ${duplicate.id})`,
    );
    return this.duplicateProductResponse(classification, duplicate);
  }

  private duplicateProductResponse(
    classification: SocialPostProductClassification,
    duplicate: { id: number; createdAt: Date } | null,
  ): ApiResponseDto<any> {
    return ApiResponseDto.success(
      {
        skipped: true,
        reason: 'duplicate_product_recent',
        windowMinutes: 60,
        productName: classification.productName,
        productKey: classification.productKey,
        duplicatePostId: duplicate?.id || null,
        duplicateCreatedAt: duplicate?.createdAt || null,
      },
      'Duplicate product skipped',
    );
  }
}
