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
  NotFoundException,
  ParseIntPipe,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AnnouncementsService } from './announcements.service';
import { AnnouncementImageService } from './announcement-image.service';
import {
  CreateAnnouncementDto,
  UpdateAnnouncementDto,
  CreateCommentDto,
} from './dto/announcement.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';

@Controller('announcements')
export class AnnouncementsController {
  constructor(
    private readonly announcementsService: AnnouncementsService,
    private readonly announcementImageService: AnnouncementImageService,
  ) {}

  /**
   * Public: Get active announcements (with optional isLiked if logged in)
   */
  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  async getAnnouncements(
    @Query('limit') limit?: string,
    @Query('page') page?: string,
    @Request() req?: any,
  ) {
    const userId = req?.user?.userId;
    return this.announcementsService.getAnnouncements(
      limit ? parseInt(limit) : 10,
      page ? parseInt(page) : 1,
      userId,
    );
  }

  /**
   * Admin: Get all announcements (must be before :id route)
   */
  @Get('admin/all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  async getAllAdmin(
    @Query('limit') limit?: string,
    @Query('page') page?: string,
  ) {
    return this.announcementsService.getAllAdmin(
      limit ? parseInt(limit) : 20,
      page ? parseInt(page) : 1,
    );
  }

  /**
   * Admin: Upload announcement image to Catbox after compression
   */
  @Post('admin/upload-image')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @UseInterceptors(FileInterceptor('file'))
  async uploadImage(@UploadedFile() file: Express.Multer.File) {
    return this.announcementImageService.uploadImage(file);
  }

  /**
   * Public: Get single announcement
   */
  @Get(':id')
  async getAnnouncementById(@Param('id') id: string) {
    const announcement = await this.announcementsService.getAnnouncementById(
      parseInt(id),
    );
    if (!announcement) {
      throw new NotFoundException('Không tìm thấy thông báo');
    }
    return announcement;
  }

  /**
   * Admin: Create announcement
   */
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  async create(@Body() dto: CreateAnnouncementDto, @Request() req: any) {
    return this.announcementsService.create(dto, req.user.userId);
  }

  /**
   * Admin: Update announcement
   */
  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  async update(@Param('id') id: string, @Body() dto: UpdateAnnouncementDto) {
    return this.announcementsService.update(parseInt(id), dto);
  }

  /**
   * Admin: Delete (soft) announcement
   */
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  async delete(@Param('id') id: string) {
    return this.announcementsService.delete(parseInt(id));
  }

  // ==================== LIKES ====================

  /**
   * Toggle like (auth required)
   */
  @Post(':id/like')
  @UseGuards(JwtAuthGuard)
  async toggleLike(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    return this.announcementsService.toggleLike(id, req.user.userId);
  }

  // ==================== COMMENTS ====================

  /**
   * Get comments for announcement
   */
  @Get(':id/comments')
  async getComments(
    @Param('id', ParseIntPipe) id: number,
    @Query('limit') limit?: string,
    @Query('page') page?: string,
  ) {
    return this.announcementsService.getComments(
      id,
      limit ? parseInt(limit) : 20,
      page ? parseInt(page) : 1,
    );
  }

  /**
   * Create comment (auth required)
   */
  @Post(':id/comments')
  @UseGuards(JwtAuthGuard)
  async createComment(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateCommentDto,
    @Request() req: any,
  ) {
    return this.announcementsService.createComment(id, req.user.userId, dto);
  }

  /**
   * Delete comment (auth required, owner or admin)
   */
  @Delete('comments/:commentId')
  @UseGuards(JwtAuthGuard)
  async deleteComment(
    @Param('commentId', ParseIntPipe) commentId: number,
    @Request() req: any,
  ) {
    const isAdmin = req.user.role === 'super_admin';
    return this.announcementsService.deleteComment(
      commentId,
      req.user.userId,
      isAdmin,
    );
  }
}
