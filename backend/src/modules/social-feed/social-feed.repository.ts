import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import {
  Post,
  Poll,
  PollOption,
  PollVote,
  PostLike,
  PostComment,
  PostMedia,
} from './entities';
import {
  CreatePostDto,
  CreateCommentDto,
  FeedQueryDto,
  CommentsQueryDto,
} from './dto';

/**
 * Social Feed Repository
 * Database operations for social feed
 */
@Injectable()
export class SocialFeedRepository {
  constructor(
    @InjectRepository(Post)
    private readonly postRepository: Repository<Post>,
    @InjectRepository(Poll)
    private readonly pollRepository: Repository<Poll>,
    @InjectRepository(PollOption)
    private readonly pollOptionRepository: Repository<PollOption>,
    @InjectRepository(PollVote)
    private readonly pollVoteRepository: Repository<PollVote>,
    @InjectRepository(PostLike)
    private readonly postLikeRepository: Repository<PostLike>,
    @InjectRepository(PostComment)
    private readonly postCommentRepository: Repository<PostComment>,
    @InjectRepository(PostMedia)
    private readonly postMediaRepository: Repository<PostMedia>,
  ) {}

  // ==================== Posts ====================

  /**
   * Create a new post
   */
  async createPost(userId: number, dto: CreatePostDto): Promise<Post> {
    const imageUrl = dto.imageUrl || dto.mediaUrls?.[0] || null;
    const post = this.postRepository.create({
      userId,
      content: dto.content,
      imageUrl,
      videoUrl: dto.videoUrl,
      postType: dto.postType,
      tags: dto.tags || [],
      source: dto.source || null,
      productName: dto.productName || null,
      productKey: dto.productKey || null,
    });
    const savedPost = await this.postRepository.save(post);

    const mediaUrls = dto.mediaUrls?.length
      ? dto.mediaUrls
      : imageUrl
        ? [imageUrl]
        : [];

    if (mediaUrls.length > 0) {
      await this.postMediaRepository.save(
        mediaUrls.slice(0, 9).map((url, index) =>
          this.postMediaRepository.create({
            postId: savedPost.id,
            type: 'image',
            url,
            provider: dto.source === 'telegram_ops' ? 'imgbb' : null,
            sortOrder: index,
            metadata: {},
          }),
        ),
      );
    }

    return savedPost;
  }

  async findRecentProductPost(
    productKey: string,
    since: Date,
    searchTokens: string[] = [],
  ): Promise<Post | null> {
    const tokens = Array.from(new Set(searchTokens))
      .filter((token) => /^[a-z0-9]+$/i.test(token))
      .slice(0, 5);

    const qb = this.postRepository
      .createQueryBuilder('post')
      .where('post.createdAt >= :since', { since })
      .andWhere('post.isPublished = true')
      .andWhere('post.source = :source', { source: 'webhook' })
      .andWhere(
        new Brackets((whereQb) => {
          whereQb.where('post.productKey = :productKey', { productKey });
          tokens.forEach((token, index) => {
            whereQb.orWhere(`post.content ILIKE :token${index}`, {
              [`token${index}`]: `%${token}%`,
            });
          });
        }),
      )
      .orderBy('post.createdAt', 'DESC')
      .limit(1);

    return qb.getOne();
  }

  /**
   * Get feed with cursor-based pagination
   */
  async getFeed(query: FeedQueryDto, currentUserId?: number): Promise<Post[]> {
    const qb = this.postRepository
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.user', 'user')
      .leftJoinAndSelect('post.media', 'media')
      .leftJoinAndSelect('post.poll', 'poll')
      .leftJoinAndSelect('poll.options', 'options')
      .where('post.isPublished = :isPublished', { isPublished: true })
      .andWhere('post.isPinned = :isPinned', { isPinned: false }); // Exclude pinned (fetched separately)

    if (query.cursor) {
      qb.andWhere('post.id < :cursor', { cursor: query.cursor });
    }

    if (query.userId) {
      qb.andWhere('post.userId = :userId', { userId: query.userId });
    }

    if (query.tag) {
      qb.andWhere('post.tags @> :tag', { tag: JSON.stringify([query.tag]) });
    }

    qb.orderBy('post.createdAt', 'DESC')
      .addOrderBy('media.sortOrder', 'ASC')
      .addOrderBy('post.id', 'DESC')
      .take(query.limit || 20);

    let posts = await qb.getMany();

    // First page (no cursor): prepend pinned posts
    if (!query.cursor) {
      const pinnedPosts = await this.postRepository
        .createQueryBuilder('post')
        .leftJoinAndSelect('post.user', 'user')
        .leftJoinAndSelect('post.media', 'media')
        .leftJoinAndSelect('post.poll', 'poll')
        .leftJoinAndSelect('poll.options', 'options')
        .where('post.isPublished = true')
        .andWhere('post.isPinned = true')
        .orderBy('post.createdAt', 'DESC')
        .addOrderBy('media.sortOrder', 'ASC')
        .getMany();
      posts = [...pinnedPosts, ...posts];
    }

    // Enrich posts with counts and user interaction status
    for (const post of posts) {
      post.likesCount = await this.getLikesCount(post.id);
      post.commentsCount = await this.getCommentsCount(post.id);

      if (currentUserId) {
        post.isLiked = await this.hasUserLiked(post.id, currentUserId);
      }

      // Enrich poll data
      if (post.poll) {
        post.poll.totalVotes = await this.getPollTotalVotes(post.poll.id);
        post.poll.isExpired = post.poll.expiresAt
          ? new Date() > post.poll.expiresAt
          : false;

        if (currentUserId) {
          const userVote = await this.getUserPollVote(
            post.poll.id,
            currentUserId,
          );
          post.poll.userVotedOptionId = userVote?.optionId;
        }

        // Add vote counts to options
        for (const option of post.poll.options) {
          option.votesCount = await this.getOptionVotesCount(option.id);
          option.percentage =
            post.poll.totalVotes > 0
              ? Math.round((option.votesCount / post.poll.totalVotes) * 100)
              : 0;
        }
      }
    }

    return posts;
  }

  /**
   * Get post by ID
   */
  async getPostById(
    postId: number,
    currentUserId?: number,
  ): Promise<Post | null> {
    const post = await this.postRepository.findOne({
      where: { id: postId },
      relations: ['user', 'media', 'poll', 'poll.options'],
      order: { media: { sortOrder: 'ASC' } },
    });

    if (!post) return null;

    post.likesCount = await this.getLikesCount(post.id);
    post.commentsCount = await this.getCommentsCount(post.id);

    if (currentUserId) {
      post.isLiked = await this.hasUserLiked(post.id, currentUserId);
    }

    if (post.poll) {
      post.poll.totalVotes = await this.getPollTotalVotes(post.poll.id);
      post.poll.isExpired = post.poll.expiresAt
        ? new Date() > post.poll.expiresAt
        : false;

      if (currentUserId) {
        const userVote = await this.getUserPollVote(
          post.poll.id,
          currentUserId,
        );
        post.poll.userVotedOptionId = userVote?.optionId;
      }

      for (const option of post.poll.options) {
        option.votesCount = await this.getOptionVotesCount(option.id);
        option.percentage =
          post.poll.totalVotes > 0
            ? Math.round((option.votesCount / post.poll.totalVotes) * 100)
            : 0;
      }
    }

    return post;
  }

  /**
   * Delete post
   */
  async deletePost(postId: number): Promise<void> {
    await this.postRepository.delete(postId);
  }

  // ==================== Polls ====================

  /**
   * Create a poll for a post
   */
  async createPoll(
    postId: number,
    question: string,
    expiresAt?: Date,
  ): Promise<Poll> {
    const poll = this.pollRepository.create({
      postId,
      question,
      expiresAt,
    });
    return this.pollRepository.save(poll);
  }

  /**
   * Create poll options
   */
  async createPollOptions(
    pollId: number,
    options: string[],
  ): Promise<PollOption[]> {
    const pollOptions = options.map((text) =>
      this.pollOptionRepository.create({ pollId, optionText: text }),
    );
    return this.pollOptionRepository.save(pollOptions);
  }

  /**
   * Get poll by ID
   */
  async getPollById(pollId: number): Promise<Poll | null> {
    return this.pollRepository.findOne({
      where: { id: pollId },
      relations: ['options'],
    });
  }

  /**
   * Get poll by post ID
   */
  async getPollByPostId(postId: number): Promise<Poll | null> {
    return this.pollRepository.findOne({
      where: { postId },
      relations: ['options'],
    });
  }

  /**
   * Create poll vote
   */
  async createPollVote(
    pollId: number,
    optionId: number,
    userId: number,
  ): Promise<PollVote> {
    const vote = this.pollVoteRepository.create({ pollId, optionId, userId });
    return this.pollVoteRepository.save(vote);
  }

  /**
   * Get user's vote for a poll
   */
  async getUserPollVote(
    pollId: number,
    userId: number,
  ): Promise<PollVote | null> {
    return this.pollVoteRepository.findOne({
      where: { pollId, userId },
    });
  }

  /**
   * Get poll total votes
   */
  async getPollTotalVotes(pollId: number): Promise<number> {
    return this.pollVoteRepository.count({ where: { pollId } });
  }

  /**
   * Get option votes count
   */
  async getOptionVotesCount(optionId: number): Promise<number> {
    return this.pollVoteRepository.count({ where: { optionId } });
  }

  // ==================== Likes ====================

  /**
   * Like a post
   */
  async likePost(postId: number, userId: number): Promise<PostLike> {
    const like = this.postLikeRepository.create({ postId, userId });
    return this.postLikeRepository.save(like);
  }

  /**
   * Unlike a post
   */
  async unlikePost(postId: number, userId: number): Promise<void> {
    await this.postLikeRepository.delete({ postId, userId });
  }

  /**
   * Check if user has liked a post
   */
  async hasUserLiked(postId: number, userId: number): Promise<boolean> {
    const like = await this.postLikeRepository.findOne({
      where: { postId, userId },
    });
    return !!like;
  }

  /**
   * Get likes count for a post
   */
  async getLikesCount(postId: number): Promise<number> {
    return this.postLikeRepository.count({ where: { postId } });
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
    const comment = this.postCommentRepository.create({
      postId,
      userId,
      content: dto.content,
      parentId: dto.parentId || null,
    });
    return this.postCommentRepository.save(comment);
  }

  /**
   * Get comments for a post
   */
  async getComments(
    postId: number,
    query: CommentsQueryDto,
  ): Promise<PostComment[]> {
    const qb = this.postCommentRepository
      .createQueryBuilder('comment')
      .leftJoinAndSelect('comment.user', 'user')
      .where('comment.postId = :postId', { postId });

    // Filter by parent (top-level or replies)
    if (query.parentId !== undefined) {
      qb.andWhere('comment.parentId = :parentId', { parentId: query.parentId });
    } else {
      qb.andWhere('comment.parentId IS NULL');
    }

    if (query.cursor) {
      qb.andWhere('comment.id < :cursor', { cursor: query.cursor });
    }

    qb.orderBy('comment.createdAt', 'DESC')
      .addOrderBy('comment.id', 'DESC')
      .take(query.limit || 20);

    const comments = await qb.getMany();

    // Add replies count
    for (const comment of comments) {
      comment.repliesCount = await this.getRepliesCount(comment.id);
    }

    return comments;
  }

  /**
   * Get comment by ID with user
   */
  async getCommentById(commentId: number): Promise<PostComment | null> {
    return this.postCommentRepository.findOne({
      where: { id: commentId },
      relations: ['user'],
    });
  }

  /**
   * Delete comment
   */
  async deleteComment(commentId: number): Promise<void> {
    await this.postCommentRepository.delete(commentId);
  }

  /**
   * Get comments count for a post
   */
  async getCommentsCount(postId: number): Promise<number> {
    return this.postCommentRepository.count({ where: { postId } });
  }

  /**
   * Get replies count for a comment
   */
  async getRepliesCount(commentId: number): Promise<number> {
    return this.postCommentRepository.count({ where: { parentId: commentId } });
  }

  /**
   * Check if post exists
   */
  async postExists(postId: number): Promise<boolean> {
    const count = await this.postRepository.count({ where: { id: postId } });
    return count > 0;
  }

  // ==================== Admin Methods ====================

  /**
   * Get all posts for admin
   */
  async findAllForAdmin(
    filter: 'all' | 'hidden' | 'reported',
    page: number,
    limit: number,
  ): Promise<Post[]> {
    const qb = this.postRepository
      .createQueryBuilder('post')
      .leftJoin('post.user', 'user')
      .leftJoinAndSelect('post.media', 'media')
      .addSelect(['user.userId', 'user.fullName', 'user.email']);

    if (filter === 'hidden') {
      qb.where('post.isPublished = :isPublished', { isPublished: false });
    }

    qb.orderBy('post.createdAt', 'DESC')
      .addOrderBy('media.sortOrder', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    const posts = await qb.getMany();

    // Enrich with likes count for each post
    const enrichedPosts = await Promise.all(
      posts.map(async (post) => {
        const likesCount = await this.getLikesCount(post.id);
        const commentsCount = await this.getCommentsCount(post.id);
        return {
          ...post,
          postId: post.id,
          isHidden: !post.isPublished,
          likesCount,
          commentsCount,
          _count: {
            reactions: likesCount,
          },
        };
      }),
    );

    return enrichedPosts as any;
  }

  /**
   * Toggle post visibility
   */
  async togglePostVisibility(postId: number): Promise<Post> {
    const post = await this.postRepository.findOne({ where: { id: postId } });
    if (!post) {
      throw new Error('Post not found');
    }
    post.isPublished = !post.isPublished;
    return this.postRepository.save(post);
  }

  /**
   * Count non-pinned published posts
   */
  async countNonPinnedPosts(): Promise<number> {
    return this.postRepository.count({
      where: { isPublished: true, isPinned: false },
    });
  }

  /**
   * Delete oldest non-pinned posts beyond keepCount
   */
  async deleteOldestNonPinnedPosts(keepCount: number): Promise<number> {
    const cutoff = await this.postRepository
      .createQueryBuilder('post')
      .select('post.id')
      .where('post.isPublished = true')
      .andWhere('post.isPinned = false')
      .orderBy('post.id', 'DESC')
      .offset(keepCount)
      .limit(1)
      .getOne();

    if (!cutoff) return 0;

    const result = await this.postRepository
      .createQueryBuilder()
      .delete()
      .where('id <= :id', { id: cutoff.id })
      .andWhere('is_pinned = false')
      .execute();

    return result.affected || 0;
  }
}
