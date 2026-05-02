import {
  IsString,
  IsOptional,
  IsEnum,
  IsArray,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Webhook Post DTO
 * Cho phép bot bên ngoài gửi bài viết vào social feed
 */
export class WebhookPostDto {
  @ApiPropertyOptional({ description: 'Nội dung text của bài viết' })
  @IsOptional()
  @IsString()
  content?: string;

  @ApiPropertyOptional({ description: 'URL hình ảnh' })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiPropertyOptional({ description: 'URL video' })
  @IsOptional()
  @IsString()
  videoUrl?: string;

  @ApiProperty({
    description: 'Loại bài viết',
    enum: ['text', 'image', 'video'],
    default: 'text',
  })
  @IsOptional()
  @IsEnum(['text', 'image', 'video'])
  postType?: 'text' | 'image' | 'video';

  @ApiPropertyOptional({ description: 'Tags', example: ['hot', 'bach-hoa'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional({
    description:
      'Tên sản phẩm để chặn trùng trong 1 giờ. Nếu bỏ trống backend sẽ tự phân loại từ content.',
    example: 'Lingbao K87 pro WUKONG',
  })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  productName?: string;
}
