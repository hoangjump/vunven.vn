import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  Query,
  Req,
  UseGuards,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { SocialFeedService } from './social-feed.service';
import {
  CreatePostDto,
  CreateCommentDto,
  VotePollDto,
  FeedQueryDto,
  CommentsQueryDto,
} from './dto';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '@modules/auth/guards/optional-jwt-auth.guard';
import { ApiResponseDto } from '@common/dto/api-response.dto';

/**
 * Social Feed Controller
 * REST endpoints for social feed
 */
@ApiTags('Social Feed')
@Controller('social-feed')
export class SocialFeedController {
  constructor(private readonly socialFeedService: SocialFeedService) {}

  // ==================== Posts ====================

  /**
   * Get available tags for filtering
   */
  @Get('tags')
  @ApiOperation({ summary: 'Get available post tags' })
  async getTags() {
    const tags = [
      { slug: 'hot', name: 'HOT', color: '#EF4444' },
      { slug: 'khoe-dep', name: 'Khoẻ - Đẹp', color: '#10B981' },
      { slug: 'bach-hoa', name: 'Bách hoá', color: '#F59E0B' },
      { slug: 'dien-tu', name: 'Điện tử - Công nghệ', color: '#3B82F6' },
      { slug: 'gia-dinh', name: 'Gia đình', color: '#8B5CF6' },
      { slug: 'tips', name: 'Tips & Trick', color: '#EC4899' },
      { slug: 'review', name: 'Review Thật', color: '#14B8A6' },
    ];
    return ApiResponseDto.success(tags);
  }

  /**
   * Get feed (paginated)
   */
  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get social feed' })
  @ApiResponse({ status: 200, description: 'Feed retrieved successfully' })
  async getFeed(@Query() query: FeedQueryDto, @Req() req: any) {
    const posts = await this.socialFeedService.getFeed(query, req.user?.userId);
    return ApiResponseDto.success(posts, 'Feed retrieved successfully');
  }

  /**
   * Get single post
   */
  @Get(':postId')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get single post by ID' })
  @ApiResponse({ status: 200, description: 'Post retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Post not found' })
  async getPost(
    @Param('postId', ParseIntPipe) postId: number,
    @Req() req: any,
  ) {
    const post = await this.socialFeedService.getPost(postId, req.user?.userId);
    return ApiResponseDto.success(post, 'Post retrieved successfully');
  }

  /**
   * Create post (employee/bot only)
   */
  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new post (employee/bot only)' })
  @ApiResponse({ status: 201, description: 'Post created successfully' })
  @ApiResponse({
    status: 403,
    description: 'Only employees and bots can create posts',
  })
  async createPost(@Body() dto: CreatePostDto, @Req() req: any) {
    const post = await this.socialFeedService.createPost(req.user.userId, dto);
    return ApiResponseDto.success(post, 'Post created successfully');
  }

  /**
   * Delete post
   */
  @Delete(':postId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a post' })
  @ApiResponse({ status: 200, description: 'Post deleted successfully' })
  @ApiResponse({ status: 403, description: 'Cannot delete this post' })
  @ApiResponse({ status: 404, description: 'Post not found' })
  async deletePost(
    @Param('postId', ParseIntPipe) postId: number,
    @Req() req: any,
  ) {
    await this.socialFeedService.deletePost(postId, req.user.userId);
    return ApiResponseDto.success(null, 'Post deleted successfully');
  }

  // ==================== Likes ====================

  /**
   * Toggle like on a post
   */
  @Post(':postId/like')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Toggle like on a post' })
  @ApiResponse({ status: 200, description: 'Like toggled successfully' })
  @ApiResponse({ status: 404, description: 'Post not found' })
  async toggleLike(
    @Param('postId', ParseIntPipe) postId: number,
    @Req() req: any,
  ) {
    const result = await this.socialFeedService.toggleLike(
      postId,
      req.user.userId,
    );
    return ApiResponseDto.success(
      result,
      result.liked ? 'Post liked' : 'Post unliked',
    );
  }

  // ==================== Comments ====================

  /**
   * Get comments for a post
   */
  @Get(':postId/comments')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get comments for a post' })
  @ApiResponse({ status: 200, description: 'Comments retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Post not found' })
  async getComments(
    @Param('postId', ParseIntPipe) postId: number,
    @Query() query: CommentsQueryDto,
    @Req() req: any,
  ) {
    const rawComments = await this.socialFeedService.getComments(
      postId,
      query,
      req.user.userId,
    );

    // Transform comments để frontend có userName, userAvatar
    const comments = rawComments.map((comment) => ({
      id: comment.id,
      postId: comment.postId,
      userId: comment.userId,
      userName: comment.user?.fullName || 'Ẩn danh',
      userAvatar: comment.user?.avatar || null,
      content: comment.content,
      parentId: comment.parentId,
      repliesCount: comment.repliesCount || 0,
      createdAt: comment.createdAt,
      updatedAt: comment.updatedAt,
    }));

    return ApiResponseDto.success(
      { comments, total: comments.length },
      'Comments retrieved successfully',
    );
  }

  /**
   * Create a comment
   */
  @Post(':postId/comments')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a comment on a post' })
  @ApiResponse({ status: 201, description: 'Comment created successfully' })
  @ApiResponse({ status: 404, description: 'Post not found' })
  async createComment(
    @Param('postId', ParseIntPipe) postId: number,
    @Body() dto: CreateCommentDto,
    @Req() req: any,
  ) {
    const rawComment = await this.socialFeedService.createComment(
      postId,
      req.user.userId,
      dto,
    );

    // Transform để frontend có userName, userAvatar
    const comment = {
      id: rawComment.id,
      postId: rawComment.postId,
      userId: rawComment.userId,
      userName: rawComment.user?.fullName || 'Ẩn danh',
      userAvatar: rawComment.user?.avatar || null,
      content: rawComment.content,
      parentId: rawComment.parentId,
      repliesCount: 0,
      createdAt: rawComment.createdAt,
      updatedAt: rawComment.updatedAt,
    };

    return ApiResponseDto.success(comment, 'Comment created successfully');
  }

  /**
   * Delete a comment
   */
  @Delete('comments/:commentId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a comment' })
  @ApiResponse({ status: 200, description: 'Comment deleted successfully' })
  @ApiResponse({ status: 403, description: 'Cannot delete this comment' })
  @ApiResponse({ status: 404, description: 'Comment not found' })
  async deleteComment(
    @Param('commentId', ParseIntPipe) commentId: number,
    @Req() req: any,
  ) {
    await this.socialFeedService.deleteComment(commentId, req.user.userId);
    return ApiResponseDto.success(null, 'Comment deleted successfully');
  }

  // ==================== Polls ====================

  /**
   * Vote on a poll
   */
  @Post(':postId/poll/vote')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Vote on a poll' })
  @ApiResponse({ status: 200, description: 'Vote recorded successfully' })
  @ApiResponse({
    status: 400,
    description: 'Poll has expired or invalid option',
  })
  @ApiResponse({ status: 404, description: 'Poll not found' })
  @ApiResponse({ status: 409, description: 'Already voted on this poll' })
  async votePoll(
    @Param('postId', ParseIntPipe) postId: number,
    @Body() dto: VotePollDto,
    @Req() req: any,
  ) {
    const poll = await this.socialFeedService.votePoll(
      postId,
      req.user.userId,
      dto,
    );
    return ApiResponseDto.success(poll, 'Vote recorded successfully');
  }
}
