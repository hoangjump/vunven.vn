import { IsNotEmpty, IsString, IsOptional, IsArray } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO for generating affiliate link via Shortcut API
 */
export class GenerateLinkDto {
  @ApiProperty({
    description: 'Original Shopee link to convert',
    example: 'https://shopee.vn/product-i.123.456',
  })
  @IsString()
  @IsNotEmpty()
  url: string;

  @ApiPropertyOptional({
    description: 'Region code (default: vn)',
    example: 'vn',
  })
  @IsString()
  @IsOptional()
  region?: string;
}

/**
 * DTO for generating multiple affiliate links
 */
export class GenerateLinksBatchDto {
  @ApiProperty({
    description: 'Array of original links to convert',
    example: [
      'https://shopee.vn/product-i.123.456',
      'https://shopee.vn/product-i.789.012',
    ],
  })
  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty()
  urls: string[];

  @ApiPropertyOptional({
    description: 'Region code (default: vn)',
    example: 'vn',
  })
  @IsString()
  @IsOptional()
  region?: string;
}
