import {
  IsString,
  IsOptional,
  IsEnum,
  IsArray,
  ValidateNested,
  IsDateString,
  ArrayMinSize,
  ArrayMaxSize,
  MaxLength,
  Matches,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PostType } from '../entities/post.entity';

/**
 * Poll Option DTO for creating polls
 */
export class PollOptionDto {
  @ApiProperty({ description: 'Option text', example: 'Option A' })
  @IsString()
  optionText: string;
}

/**
 * Create Post DTO
 * Only employees and bots can create posts
 */
export class CreatePostDto {
  @ApiPropertyOptional({ description: 'Text content of the post' })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  content?: string;

  @ApiPropertyOptional({ description: 'Image URL' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  @Matches(/^https?:\/\//i, { message: 'imageUrl must be a valid HTTP(S) URL' })
  imageUrl?: string;

  @ApiPropertyOptional({ description: 'Image gallery URLs', type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(9)
  @IsString({ each: true })
  mediaUrls?: string[];

  @ApiPropertyOptional({ description: 'Video URL' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  @Matches(/^https?:\/\//i, { message: 'videoUrl must be a valid HTTP(S) URL' })
  videoUrl?: string;

  @ApiProperty({
    description: 'Type of post',
    enum: ['text', 'image', 'video', 'poll'],
  })
  @IsEnum(['text', 'image', 'video', 'poll'])
  postType: PostType;

  @ApiPropertyOptional({
    description: 'Tags/categories',
    example: ['hot', 'bach-hoa'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional({ description: 'Post source marker' })
  @IsOptional()
  @IsString()
  source?: string;

  @ApiPropertyOptional({ description: 'Classified product name for dedupe' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  productName?: string;

  @ApiPropertyOptional({ description: 'Normalized product key for dedupe' })
  @IsOptional()
  @IsString()
  @MaxLength(180)
  productKey?: string;

  // Poll fields (required when postType = 'poll')
  @ApiPropertyOptional({
    description: 'Poll question (required for poll type)',
  })
  @IsOptional()
  @IsString()
  pollQuestion?: string;

  @ApiPropertyOptional({
    description: 'Poll options (2-6 options)',
    type: [PollOptionDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PollOptionDto)
  @ArrayMinSize(2)
  @ArrayMaxSize(6)
  pollOptions?: PollOptionDto[];

  @ApiPropertyOptional({ description: 'Poll expiration date (ISO string)' })
  @IsOptional()
  @IsDateString()
  pollExpiresAt?: string;
}
