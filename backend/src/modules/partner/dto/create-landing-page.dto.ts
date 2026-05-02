import {
  IsString,
  MinLength,
  MaxLength,
  Matches,
  IsOptional,
  IsObject,
  IsUrl,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateLandingPageDto {
  @ApiProperty({
    description: 'Slug trang (chỉ chữ thường, số, gạch ngang, gạch dưới)',
    example: 'khuyen-mai-tet',
  })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  @Matches(/^[a-z0-9_-]+$/, {
    message: 'Slug chỉ được chứa chữ thường, số, gạch ngang và gạch dưới',
  })
  slug: string;

  @ApiProperty({ description: 'Tiêu đề trang', example: 'Khuyến mãi Tết 2026' })
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  title: string;

  @ApiPropertyOptional({ description: 'Nội dung trang (JSON)' })
  @IsOptional()
  @IsObject()
  contentJson?: Record<string, unknown>;

  @ApiPropertyOptional({ description: 'Tiêu đề SEO' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  seoTitle?: string;

  @ApiPropertyOptional({ description: 'Mô tả SEO' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  seoDescription?: string;

  @ApiPropertyOptional({ description: 'URL ảnh OG' })
  @IsOptional()
  @IsUrl()
  @MaxLength(500)
  ogImage?: string;
}
