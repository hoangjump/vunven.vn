import {
  IsOptional,
  IsString,
  IsEnum,
  IsInt,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UploadFileDto {
  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'File to upload',
  })
  file: Express.Multer.File;

  @ApiProperty({
    enum: ['avatar', 'blog', 'merchant', 'banner', 'general'],
    description: 'Type of media for optimized processing',
  })
  @IsEnum(['avatar', 'blog', 'merchant', 'banner', 'general'])
  type: 'avatar' | 'blog' | 'merchant' | 'banner' | 'general';

  @ApiPropertyOptional({
    description: 'Entity type (user, post, merchant, etc.)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  entityType?: string;

  @ApiPropertyOptional({ description: 'Entity ID' })
  @IsOptional()
  @IsInt()
  entityId?: number;

  @ApiPropertyOptional({ description: 'Alt text for accessibility' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  alt?: string;

  @ApiPropertyOptional({ description: 'Caption for the image' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  caption?: string;
}

export class UploadAvatarDto {
  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'Avatar image file',
  })
  file: Express.Multer.File;
}

export class UploadBlogImageDto {
  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'Blog image file',
  })
  file: Express.Multer.File;

  @ApiPropertyOptional({ description: 'Post ID to associate with' })
  @IsOptional()
  @IsInt()
  postId?: number;

  @ApiPropertyOptional({ description: 'Alt text for accessibility' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  alt?: string;

  @ApiPropertyOptional({ description: 'Caption for the image' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  caption?: string;
}
