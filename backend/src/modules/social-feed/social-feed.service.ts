import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { InjectRedis } from '@nestjs-modules/ioredis';
import { SocialFeedRepository } from './social-feed.repository';
import { UsersService } from '@modules/users/users.service';
import {
  CreatePostDto,
  CreateCommentDto,
  VotePollDto,
  FeedQueryDto,
  CommentsQueryDto,
} from './dto';
import { Post, PostComment, Poll } from './entities';
import { ContentLinkService } from '@common/services/content-link.service';
import { SocialShareService } from '@modules/social-share/social-share.service';
import { ModerationService } from '@modules/moderation/moderation.service';

/**
 * Social Feed Service
 * Business logic for social feed
 */
@Injectable()
export class SocialFeedService {
  private readonly logger = new Logger(SocialFeedService.name);
  private readonly feedPageSize: number;

  constructor(
    private readonly socialFeedRepository: SocialFeedRepository,
    private readonly usersService: UsersService,
    private readonly configService: ConfigService,
    @InjectRedis() private readonly redis: Redis,
    private readonly contentLinkService: ContentLinkService,
    private readonly socialShareService: SocialShareService,
    private readonly moderationService: ModerationService,
  ) {
    this.feedPageSize = this.configService.get<number>('FEED_PAGE_SIZE', 20);
  }

  // ==================== Posts ====================

  async findRecentProductPost(
    productKey: string,
    since: Date,
    searchTokens: string[] = [],
  ): Promise<Post | null> {
    return this.socialFeedRepository.findRecentProductPost(
      productKey,
      since,
      searchTokens,
    );
  }

  async reserveRecentProductKey(
    productKey: string,
    ttlSeconds = 3600,
  ): Promise<boolean> {
    try {
      const result = await this.redis.set(
        this.getProductDedupeRedisKey(productKey),
        'pending',
        'EX',
        ttlSeconds,
        'NX',
      );
      return result === 'OK';
    } catch (error) {
      this.logger.warn(
        `[Feed] Product dedupe Redis reserve failed: ${error.message}`,
      );
      return true;
    }
  }

  async markRecentProductKey(
    productKey: string,
    postId: number,
    ttlSeconds = 3600,
  ): Promise<void> {
    try {
      await this.redis.set(
        this.getProductDedupeRedisKey(productKey),
        String(postId),
        'EX',
        ttlSeconds,
      );
    } catch (error) {
      this.logger.warn(
        `[Feed] Product dedupe Redis mark failed: ${error.message}`,
      );
    }
  }

  async releaseRecentProductKey(productKey: string): Promise<void> {
    try {
      await this.redis.del(this.getProductDedupeRedisKey(productKey));
    } catch (error) {
      this.logger.warn(
        `[Feed] Product dedupe Redis release failed: ${error.message}`,
      );
    }
  }

  private getProductDedupeRedisKey(productKey: string): string {
    return `social-feed:product-dedupe:${productKey.replace(/\s+/g, ':')}`;
  }

  /**
   * Create a new post (employee/bot only)
   */
  async createPost(userId: number, dto: CreatePostDto): Promise<Post> {
    // Check if user can create posts
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!['employee', 'bot', 'super_admin', 'staff'].includes(user.role)) {
      throw new ForbiddenException(
        'Only employees, staff and bots can create posts',
      );
    }

    this.moderationService.assertContentAllowed(dto.content);
    this.moderationService.assertContentAllowed(dto.pollQuestion);
    dto.pollOptions?.forEach((option) =>
      this.moderationService.assertContentAllowed(option.optionText),
    );

    // Validate post type
    if (dto.postType === 'poll') {
      if (!dto.pollQuestion || !dto.pollOptions || dto.pollOptions.length < 2) {
        throw new BadRequestException(
          'Poll requires question and at least 2 options',
        );
      }
    }

    if (
      dto.postType === 'image' &&
      !dto.imageUrl &&
      (!dto.mediaUrls || dto.mediaUrls.length === 0)
    ) {
      throw new BadRequestException('Image post requires imageUrl');
    }

    if (dto.postType === 'video' && !dto.videoUrl) {
      throw new BadRequestException('Video post requires videoUrl');
    }

    // Process links for regular users only (admin/staff/employee/bot can post any link)
    const isPrivilegedUser = [
      'employee',
      'bot',
      'super_admin',
      'staff',
    ].includes(user.role);
    if (dto.content && !isPrivilegedUser) {
      dto.content = await this.contentLinkService.processContentLinks(
        dto.content,
      );
    }

    // Create post
    const post = await this.socialFeedRepository.createPost(userId, dto);

    // Create poll if needed
    if (dto.postType === 'poll') {
      const expiresAt = dto.pollExpiresAt ? new Date(dto.pollExpiresAt) : null;
      const poll = await this.socialFeedRepository.createPoll(
        post.id,
        dto.pollQuestion!,
        expiresAt,
      );
      await this.socialFeedRepository.createPollOptions(
        poll.id,
        dto.pollOptions!.map((o) => o.optionText),
      );
    }

    this.logger.log(`Post created by user ${userId}: ${post.id}`);

    // Cleanup: keep only 100 non-pinned posts
    await this.cleanupOldPosts();

    // Get full post with user info
    const fullPost = await this.socialFeedRepository.getPostById(
      post.id,
      userId,
    );

    if (fullPost) {
      void this.socialShareService.publishPostSnapshot(fullPost);
    }

    // Publish real-time event for new post with full data
    await this.redis.publish('feed:new_post', JSON.stringify(fullPost));

    return fullPost;
  }

  /**
   * Cleanup: delete oldest non-pinned posts, keep only MAX_POSTS
   */
  private async cleanupOldPosts(): Promise<void> {
    const MAX_POSTS = 100;
    try {
      const total = await this.socialFeedRepository.countNonPinnedPosts();
      if (total <= MAX_POSTS) return;

      const deleted =
        await this.socialFeedRepository.deleteOldestNonPinnedPosts(MAX_POSTS);
      if (deleted > 0) {
        this.logger.log(
          `[Feed] Cleaned up ${deleted} old posts (keep ${MAX_POSTS} + pinned)`,
        );
      }
    } catch (error) {
      this.logger.warn(`[Feed] Cleanup error: ${error.message}`);
    }
  }

  /**
   * Get feed with pagination
   */
  async getFeed(query: FeedQueryDto, currentUserId?: number): Promise<Post[]> {
    const posts = await this.socialFeedRepository.getFeed(query, currentUserId);
    const blockedUserIds =
      await this.moderationService.getBlockedUserIds(currentUserId);
    if (blockedUserIds.length === 0) return posts;

    const blocked = new Set(blockedUserIds);
    return posts.filter((post) => !blocked.has(post.userId));
  }

  /**
   * Get single post by ID
   */
  async getPost(postId: number, currentUserId?: number): Promise<Post> {
    const post = await this.socialFeedRepository.getPostById(
      postId,
      currentUserId,
    );
    if (!post) {
      throw new NotFoundException('Post not found');
    }
    const blockedUserIds =
      await this.moderationService.getBlockedUserIds(currentUserId);
    if (blockedUserIds.includes(post.userId)) {
      throw new NotFoundException('Post not found');
    }
    return post;
  }

  /**
   * Delete post (owner or admin only)
   */
  async deletePost(postId: number, userId: number): Promise<void> {
    const post = await this.socialFeedRepository.getPostById(postId);
    if (!post) {
      throw new NotFoundException('Post not found');
    }

    const user = await this.usersService.findById(userId);
    const isAdmin = ['super_admin', 'staff'].includes(user?.role);
    if (post.userId !== userId && !isAdmin) {
      throw new ForbiddenException('Cannot delete this post');
    }

    await this.socialFeedRepository.deletePost(postId);
    this.logger.log(`Post ${postId} deleted by user ${userId}`);
  }

  // ==================== Likes ====================

  /**
   * Like a post
   */
  async likePost(postId: number, userId: number): Promise<void> {
    if (!(await this.socialFeedRepository.postExists(postId))) {
      throw new NotFoundException('Post not found');
    }

    const hasLiked = await this.socialFeedRepository.hasUserLiked(
      postId,
      userId,
    );
    if (hasLiked) {
      throw new ConflictException('Already liked this post');
    }

    await this.socialFeedRepository.likePost(postId, userId);

    // Publish real-time event
    await this.redis.publish(
      `post:${postId}:new_like`,
      JSON.stringify({
        postId,
        userId,
        likesCount: await this.socialFeedRepository.getLikesCount(postId),
      }),
    );
  }

  /**
   * Unlike a post
   */
  async unlikePost(postId: number, userId: number): Promise<void> {
    if (!(await this.socialFeedRepository.postExists(postId))) {
      throw new NotFoundException('Post not found');
    }

    await this.socialFeedRepository.unlikePost(postId, userId);

    // Publish real-time event
    await this.redis.publish(
      `post:${postId}:unlike`,
      JSON.stringify({
        postId,
        userId,
        likesCount: await this.socialFeedRepository.getLikesCount(postId),
      }),
    );
  }

  /**
   * Toggle like on a post
   */
  async toggleLike(
    postId: number,
    userId: number,
  ): Promise<{ liked: boolean; likesCount: number }> {
    if (!(await this.socialFeedRepository.postExists(postId))) {
      throw new NotFoundException('Post not found');
    }

    const hasLiked = await this.socialFeedRepository.hasUserLiked(
      postId,
      userId,
    );

    if (hasLiked) {
      await this.socialFeedRepository.unlikePost(postId, userId);
    } else {
      await this.socialFeedRepository.likePost(postId, userId);
    }

    const likesCount = await this.socialFeedRepository.getLikesCount(postId);

    // Publish real-time event
    await this.redis.publish(
      `post:${postId}:like_updated`,
      JSON.stringify({
        postId,
        userId,
        liked: !hasLiked,
        likesCount,
      }),
    );

    return { liked: !hasLiked, likesCount };
  }

  // ==================== Comments ====================

  /**
   * Create a comment
   */
  async createComment(
    postId: number,
    userId: number,
    dto: CreateCommentDto,
  ): Promise<PostComment> {
    if (!(await this.socialFeedRepository.postExists(postId))) {
      throw new NotFoundException('Post not found');
    }

    this.moderationService.assertContentAllowed(dto.content);

    // Validate parent comment if replying
    if (dto.parentId) {
      const parentComment = await this.socialFeedRepository.getCommentById(
        dto.parentId,
      );
      if (!parentComment || parentComment.postId !== postId) {
        throw new BadRequestException('Invalid parent comment');
      }
    }

    // Process links for regular users only (admin/staff/employee/bot can post any link)
    const user = await this.usersService.findById(userId);
    const isPrivilegedUser =
      user && ['employee', 'bot', 'super_admin', 'staff'].includes(user.role);
    if (dto.content && !isPrivilegedUser) {
      dto.content = await this.contentLinkService.processContentLinks(
        dto.content,
      );
    }

    const comment = await this.socialFeedRepository.createComment(
      postId,
      userId,
      dto,
    );
    const enrichedComment = await this.socialFeedRepository.getCommentById(
      comment.id,
    );

    // Publish real-time event
    await this.redis.publish(
      `post:${postId}:new_comment`,
      JSON.stringify(enrichedComment),
    );

    this.logger.log(`Comment created by user ${userId} on post ${postId}`);

    return enrichedComment!;
  }

  /**
   * Get comments for a post
   */
  async getComments(
    postId: number,
    query: CommentsQueryDto,
    currentUserId?: number,
  ): Promise<PostComment[]> {
    if (!(await this.socialFeedRepository.postExists(postId))) {
      throw new NotFoundException('Post not found');
    }

    const comments = await this.socialFeedRepository.getComments(postId, query);
    const blockedUserIds =
      await this.moderationService.getBlockedUserIds(currentUserId);
    if (blockedUserIds.length === 0) return comments;

    const blocked = new Set(blockedUserIds);
    return comments.filter((comment) => !blocked.has(comment.userId));
  }

  /**
   * Delete comment (owner or admin only)
   */
  async deleteComment(commentId: number, userId: number): Promise<void> {
    const comment = await this.socialFeedRepository.getCommentById(commentId);
    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    const user = await this.usersService.findById(userId);
    const isAdmin = ['super_admin', 'staff'].includes(user?.role);
    if (comment.userId !== userId && !isAdmin) {
      throw new ForbiddenException('Cannot delete this comment');
    }

    const postId = comment.postId;
    await this.socialFeedRepository.deleteComment(commentId);

    // Publish real-time event
    await this.redis.publish(
      `post:${postId}:comment_deleted`,
      JSON.stringify({
        commentId,
        postId,
      }),
    );

    this.logger.log(`Comment ${commentId} deleted by user ${userId}`);
  }

  // ==================== Polls ====================

  /**
   * Vote on a poll
   */
  async votePoll(
    postId: number,
    userId: number,
    dto: VotePollDto,
  ): Promise<Poll> {
    const poll = await this.socialFeedRepository.getPollByPostId(postId);
    if (!poll) {
      throw new NotFoundException('Poll not found');
    }

    // Check if poll is expired
    if (poll.expiresAt && new Date() > poll.expiresAt) {
      throw new BadRequestException('Poll has expired');
    }

    // Check if option exists
    const option = poll.options.find((o) => o.id === dto.optionId);
    if (!option) {
      throw new BadRequestException('Invalid option');
    }

    // Check if user already voted
    const existingVote = await this.socialFeedRepository.getUserPollVote(
      poll.id,
      userId,
    );
    if (existingVote) {
      throw new ConflictException('Already voted on this poll');
    }

    await this.socialFeedRepository.createPollVote(
      poll.id,
      dto.optionId,
      userId,
    );

    // Publish real-time event
    await this.redis.publish(
      `post:${postId}:poll_vote`,
      JSON.stringify({
        postId,
        pollId: poll.id,
        optionId: dto.optionId,
        userId,
      }),
    );

    this.logger.log(`User ${userId} voted on poll ${poll.id}`);

    // Return updated poll data
    const post = await this.getPost(postId, userId);
    return post.poll!;
  }
}
