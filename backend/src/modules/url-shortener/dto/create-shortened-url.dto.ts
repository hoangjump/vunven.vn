import {
  IsString,
  IsUrl,
  IsOptional,
  MaxLength,
  IsNotEmpty,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO for creating a shortened URL
 */
export class CreateShortenedUrlDto {
  @ApiProperty({
    description: 'Original URL to shorten',
    example: 'https://shopee.vn/product/123456?ref=vunven',
  })
  @IsString()
  @IsNotEmpty({ message: 'URL is required' })
  @IsUrl({}, { message: 'Invalid URL format' })
  originalUrl: string;

  @ApiPropertyOptional({
    description: 'Optional title for the shortened URL',
    example: 'Shopee Flash Sale',
    maxLength: 255,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string;

  @ApiPropertyOptional({
    description:
      'Custom short code (optional, will auto-generate if not provided)',
    example: 'mycode1',
    maxLength: 10,
  })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  customCode?: string;
}
