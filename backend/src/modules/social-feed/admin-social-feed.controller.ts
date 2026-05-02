import {
  Controller,
  Get,
  Post,
  Delete,
  Patch,
  Param,
  Query,
  Body,
  UseGuards,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean } from 'class-validator';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { CurrentUser } from '@modules/auth/decorators/current-user.decorator';
import { SocialFeedRepository } from './social-feed.repository';
import { SocialFeedService } from './social-feed.service';
import { ApiResponseDto } from '@common/dto';

class CreateAnnouncementDto {
  @IsString()
  content: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsBoolean()
  isPinned?: boolean;
}

@ApiTags('Admin - Social Feed')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('admin/social-feed')
export class AdminSocialFeedController {
  constructor(
    private readonly socialFeedRepository: SocialFeedRepository,
    private readonly socialFeedService: SocialFeedService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get all posts for admin' })
  @ApiQuery({
    name: 'filter',
    required: false,
    enum: ['all', 'hidden', 'reported'],
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getAllPosts(
    @Query('filter') filter: 'all' | 'hidden' | 'reported' = 'all',
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '50',
  ): Promise<ApiResponseDto<any>> {
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 50;
    const posts = await this.socialFeedRepository.findAllForAdmin(
      filter,
      pageNum,
      limitNum,
    );
    return ApiResponseDto.success(posts);
  }

  @Post('announcement')
  @ApiOperation({ summary: 'Create an announcement post (from admin/staff)' })
  async createAnnouncement(
    @CurrentUser() user: any,
    @Body() dto: CreateAnnouncementDto,
  ): Promise<ApiResponseDto<any>> {
    // Use service to create post - this will also emit WebSocket event
    const post = await this.socialFeedService.createPost(user.userId, {
      content: dto.content,
      imageUrl: dto.imageUrl,
      postType: dto.imageUrl ? 'image' : 'text',
    });
    return ApiResponseDto.success(post, 'Announcement created successfully');
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a post' })
  async deletePost(
    @Param('id', ParseIntPipe) postId: number,
  ): Promise<ApiResponseDto<any>> {
    await this.socialFeedRepository.deletePost(postId);
    return ApiResponseDto.success(null, 'Post deleted successfully');
  }

  @Patch(':id/toggle-visibility')
  @ApiOperation({ summary: 'Toggle post visibility' })
  async toggleVisibility(
    @Param('id', ParseIntPipe) postId: number,
  ): Promise<ApiResponseDto<any>> {
    const post = await this.socialFeedRepository.togglePostVisibility(postId);
    return ApiResponseDto.success(post, 'Post visibility toggled');
  }
}
