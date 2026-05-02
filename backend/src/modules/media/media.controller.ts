import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  UploadedFiles,
  ParseIntPipe,
  HttpStatus,
  HttpCode,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiConsumes,
  ApiBody,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';
import { CurrentUser } from '@modules/auth/decorators/current-user.decorator';
import { MediaService } from './media.service';
import { R2StorageService } from './r2-storage.service';
import { UploadFileDto, UploadAvatarDto, UploadBlogImageDto } from './dto';

@ApiTags('Media')
@Controller('media')
export class MediaController {
  constructor(
    private readonly mediaService: MediaService,
    private readonly r2Storage: R2StorageService,
  ) {}

  /**
   * Upload user avatar
   */
  @Post('avatar')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload user avatar' })
  @ApiBody({ type: UploadAvatarDto })
  @ApiResponse({ status: 201, description: 'Avatar uploaded successfully' })
  @ApiResponse({ status: 400, description: 'Invalid file' })
  async uploadAvatar(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: any,
  ) {
    const media = await this.mediaService.uploadAvatar(file, user.userId);

    return {
      success: true,
      message: 'Avatar uploaded successfully',
      data: {
        mediaId: media.mediaId,
        url: media.originalUrl,
        variants: media.variants,
      },
    };
  }

  /**
   * Upload blog image
   */
  @Post('blog')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload blog image' })
  @ApiBody({ type: UploadBlogImageDto })
  @ApiResponse({ status: 201, description: 'Blog image uploaded successfully' })
  @ApiResponse({ status: 400, description: 'Invalid file' })
  async uploadBlogImage(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: any,
    @Body('postId') postId?: string,
    @Body('alt') alt?: string,
    @Body('caption') caption?: string,
  ) {
    const media = await this.mediaService.uploadBlogImage(file, {
      userId: user.userId,
      postId: postId ? parseInt(postId, 10) : undefined,
      alt,
      caption,
    });

    return {
      success: true,
      message: 'Blog image uploaded successfully',
      data: {
        mediaId: media.mediaId,
        url: media.originalUrl,
        variants: media.variants,
        // CKEditor format
        urls: {
          default: media.originalUrl,
          '800': media.variants?.medium?.url || media.originalUrl,
          '1200': media.variants?.large?.url || media.originalUrl,
        },
      },
    };
  }

  /**
   * Upload general image
   */
  @Post('upload')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload general image' })
  @ApiBody({ type: UploadFileDto })
  @ApiResponse({ status: 201, description: 'Image uploaded successfully' })
  @ApiResponse({ status: 400, description: 'Invalid file' })
  async uploadImage(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: any,
    @Body('type')
    type: 'avatar' | 'blog' | 'merchant' | 'banner' | 'general' = 'general',
    @Body('entityType') entityType?: string,
    @Body('entityId') entityId?: string,
    @Body('alt') alt?: string,
    @Body('caption') caption?: string,
  ) {
    const media = await this.mediaService.uploadImage(file, {
      type,
      userId: user.userId,
      entityType,
      entityId: entityId ? parseInt(entityId, 10) : undefined,
      alt,
      caption,
    });

    return {
      success: true,
      message: 'Image uploaded successfully',
      data: {
        mediaId: media.mediaId,
        url: media.originalUrl,
        variants: media.variants,
      },
    };
  }

  /**
   * Upload game file (HTML/JS/CSS) — for minigame custom games
   * Admin only. Uploads raw file to R2 (no image processing).
   * Returns CDN URL to use as gameConfig.gameUrl
   */
  @Post('game')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth()
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload game file (HTML/JS/CSS) for minigame' })
  @ApiResponse({ status: 201, description: 'Game file uploaded' })
  @ApiResponse({ status: 400, description: 'Invalid file' })
  async uploadGameFile(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: unknown,
    @Body('gameName') gameName?: string,
  ) {
    if (!file) {
      throw new BadRequestException('File is required');
    }

    const allowedMimes = [
      'text/html',
      'application/javascript',
      'text/javascript',
      'text/css',
      'application/json',
      'application/zip',
      'application/x-zip-compressed',
    ];

    if (!allowedMimes.includes(file.mimetype)) {
      throw new BadRequestException(
        `Invalid file type: ${file.mimetype}. Allowed: HTML, JS, CSS, JSON, ZIP`,
      );
    }

    if (file.size > 50 * 1024 * 1024) {
      throw new BadRequestException('File too large. Max 50MB');
    }

    // Generate R2 key: games/{gameName or timestamp}/{filename}
    const folder = gameName
      ? gameName.replace(/[^a-zA-Z0-9-_]/g, '-').toLowerCase()
      : `game-${Date.now()}`;
    const sanitizedName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '-');
    const key = `games/${folder}/${sanitizedName}`;

    // Upload raw file to R2 (no image processing)
    const result = await this.r2Storage.upload({
      key,
      body: file.buffer,
      contentType: file.mimetype,
    });

    return {
      success: true,
      message: 'Game file uploaded successfully',
      data: {
        url: result.url,
        key: result.key,
        size: result.size,
        filename: file.originalname,
        contentType: file.mimetype,
      },
    };
  }

  /**
   * Upload multiple game files at once (for multi-file games)
   */
  @Post('game/batch')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth()
  @UseInterceptors(FilesInterceptor('files', 20))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload multiple game files' })
  async uploadGameFiles(
    @UploadedFiles() files: Express.Multer.File[],
    @CurrentUser() user: unknown,
    @Body('gameName') gameName?: string,
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('At least one file is required');
    }

    const folder = gameName
      ? gameName.replace(/[^a-zA-Z0-9-_]/g, '-').toLowerCase()
      : `game-${Date.now()}`;

    const results = [];
    let indexUrl = '';

    for (const file of files) {
      if (file.size > 50 * 1024 * 1024) continue;

      const sanitizedName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '-');
      const key = `games/${folder}/${sanitizedName}`;

      const result = await this.r2Storage.upload({
        key,
        body: file.buffer,
        contentType: file.mimetype || 'application/octet-stream',
      });

      results.push({
        url: result.url,
        key: result.key,
        filename: file.originalname,
      });

      // Auto-detect index.html as the game URL
      if (file.originalname.toLowerCase() === 'index.html') {
        indexUrl = result.url;
      }
    }

    return {
      success: true,
      message: `Uploaded ${results.length} files`,
      data: {
        files: results,
        gameUrl: indexUrl || results[0]?.url || '',
        folder: `games/${folder}`,
      },
    };
  }

  /**
   * Get media by ID
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get media by ID' })
  @ApiResponse({ status: 200, description: 'Media found' })
  @ApiResponse({ status: 404, description: 'Media not found' })
  async getMedia(@Param('id', ParseIntPipe) id: number) {
    const media = await this.mediaService.getMediaById(id);

    return {
      success: true,
      data: media,
    };
  }

  /**
   * Get user's media
   */
  @Get('user/:userId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user media list' })
  @ApiResponse({ status: 200, description: 'Media list' })
  async getUserMedia(
    @Param('userId', ParseIntPipe) userId: number,
    @Query('type') type?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const result = await this.mediaService.getMediaByUser(
      userId,
      type,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 20,
    );

    return {
      success: true,
      data: result.items,
      meta: {
        total: result.total,
        page: page ? parseInt(page, 10) : 1,
        limit: limit ? parseInt(limit, 10) : 20,
      },
    };
  }

  /**
   * Delete media (SECURITY C5: ownership check)
   */
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete media' })
  @ApiResponse({ status: 200, description: 'Media deleted' })
  @ApiResponse({ status: 404, description: 'Media not found' })
  async deleteMedia(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: any,
  ) {
    await this.mediaService.deleteMedia(id, user.userId, user.role);

    return {
      success: true,
      message: 'Media deleted successfully',
    };
  }

  /**
   * Try upload to Catbox.moe, returns URL or throws
   */
  private async tryUploadCatbox(file: Express.Multer.File): Promise<string> {
    const { Blob } = await import('buffer');

    const formData = new FormData();
    formData.set('reqtype', 'fileupload');
    formData.set(
      'fileToUpload',
      new Blob([file.buffer], { type: file.mimetype }) as any,
      file.originalname,
    );

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000); // 10s timeout

    try {
      const response = await fetch('https://catbox.moe/user/api.php', {
        method: 'POST',
        body: formData as any,
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Catbox HTTP ${response.status}`);
      }

      const url = await response.text();

      if (!url.startsWith('https://files.catbox.moe/')) {
        throw new Error(url || 'Invalid catbox response');
      }

      return url.trim();
    } finally {
      clearTimeout(timeout);
    }
  }

  /**
   * Try upload to ImgBB (fallback), returns URL or throws
   * API docs: https://api.imgbb.com/
   */
  private async tryUploadImgBB(file: Express.Multer.File): Promise<string> {
    const apiKey = process.env.IMGBB_API_KEY;
    if (!apiKey) {
      throw new Error('IMGBB_API_KEY not configured');
    }

    const base64Image = file.buffer.toString('base64');

    const formData = new FormData();
    formData.set('key', apiKey);
    formData.set('image', base64Image);
    formData.set('name', file.originalname.replace(/\.[^.]+$/, ''));

    const response = await fetch('https://api.imgbb.com/1/upload', {
      method: 'POST',
      body: formData as any,
    });

    if (!response.ok) {
      throw new Error(`ImgBB HTTP ${response.status}`);
    }

    const result = await response.json();

    if (!result.success || !result.data?.url) {
      throw new Error(result.error?.message || 'ImgBB upload failed');
    }

    return result.data.url;
  }

  /**
   * Proxy upload to Catbox.moe (bypass CORS)
   * Fallback to ImgBB if Catbox is down
   */
  @Post('catbox')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload image via proxy (Catbox → ImgBB fallback)' })
  @ApiResponse({ status: 201, description: 'File uploaded' })
  @ApiResponse({ status: 400, description: 'Upload failed' })
  async uploadToCatbox(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('File is required');
    }

    // Max 32MB (ImgBB limit, Catbox is 200MB but we use smaller limit)
    if (file.size > 32 * 1024 * 1024) {
      throw new BadRequestException('File quá lớn, tối đa 32MB');
    }

    // SECURITY (H14): Only allow image file types for catbox proxy
    const allowedCatboxMimes = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'image/avif',
      'image/svg+xml',
    ];
    if (!allowedCatboxMimes.includes(file.mimetype)) {
      throw new BadRequestException(
        `File type không được hỗ trợ: ${file.mimetype}. Chỉ chấp nhận: JPEG, PNG, GIF, WebP, AVIF`,
      );
    }

    // 1. Try Catbox first
    try {
      const url = await this.tryUploadCatbox(file);
      return {
        success: true,
        data: { url, provider: 'catbox' },
      };
    } catch (catboxError) {
      console.warn(
        'Catbox upload failed, falling back to ImgBB:',
        (catboxError as Error).message,
      );
    }

    // 2. Fallback to ImgBB
    try {
      const url = await this.tryUploadImgBB(file);
      return {
        success: true,
        data: { url, provider: 'imgbb' },
      };
    } catch (imgbbError) {
      throw new BadRequestException(
        'Upload failed on both Catbox and ImgBB: ' +
          (imgbbError as Error).message,
      );
    }
  }
}
