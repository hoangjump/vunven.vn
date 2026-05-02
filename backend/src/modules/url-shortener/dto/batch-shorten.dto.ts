import {
  IsString,
  IsArray,
  IsOptional,
  IsUrl,
  ValidateNested,
  IsNotEmpty,
  ArrayMaxSize,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

/**
 * Advanced link parameters (optional)
 */
export class AdvancedLinkParams {
  @ApiPropertyOptional({ description: 'Custom UTM source' })
  @IsOptional()
  @IsString()
  utmSource?: string;

  @ApiPropertyOptional({ description: 'Custom UTM medium' })
  @IsOptional()
  @IsString()
  utmMedium?: string;

  @ApiPropertyOptional({ description: 'Custom UTM campaign' })
  @IsOptional()
  @IsString()
  utmCampaign?: string;

  @ApiPropertyOptional({ description: 'SubID for tracking' })
  @IsOptional()
  @IsString()
  subId?: string;
}

/**
 * Single link parameter for batch request
 */
export class LinkParam {
  @ApiProperty({
    description: 'Original URL to shorten',
    example: 'https://shopee.vn/product/123456',
  })
  @IsString()
  @IsNotEmpty({ message: 'originalLink is required' })
  @IsUrl({}, { message: 'Invalid URL format' })
  originalLink: string;

  @ApiPropertyOptional({
    description: 'Custom short code (optional)',
    example: 'mycode1',
  })
  @IsOptional()
  @IsString()
  customCode?: string;

  @ApiPropertyOptional({
    description: 'Title for the link',
  })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({
    description: 'Advanced parameters',
    type: AdvancedLinkParams,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => AdvancedLinkParams)
  advancedLinkParams?: AdvancedLinkParams;
}

/**
 * Batch shorten request DTO - Shopee-like format
 */
export class BatchShortenDto {
  @ApiProperty({
    description: 'Array of links to shorten (max 100)',
    type: [LinkParam],
    example: [
      { originalLink: 'https://shopee.vn/product/123' },
      { originalLink: 'https://lazada.vn/product/456' },
    ],
  })
  @IsArray()
  @ArrayMaxSize(100, { message: 'Maximum 100 links per batch' })
  @ValidateNested({ each: true })
  @Type(() => LinkParam)
  linkParams: LinkParam[];

  @ApiPropertyOptional({
    description: 'Source caller identifier',
    example: 'CUSTOM_LINK_CALLER',
  })
  @IsOptional()
  @IsString()
  sourceCaller?: string;
}

/**
 * Single link result in batch response
 */
export class BatchLinkResult {
  @ApiProperty({ description: 'Shortened URL' })
  shortLink: string;

  @ApiProperty({ description: 'Original URL' })
  longLink: string;

  @ApiProperty({ description: 'Short code' })
  shortCode: string;

  @ApiPropertyOptional({ description: 'Error code if failed' })
  failCode?: string;

  @ApiPropertyOptional({ description: 'Error message if failed' })
  failMessage?: string;
}

/**
 * Batch shorten response DTO
 */
export class BatchShortenResponseDto {
  @ApiProperty({ type: [BatchLinkResult] })
  batchCustomLink: BatchLinkResult[];

  @ApiProperty({ description: 'Total successful' })
  successCount: number;

  @ApiProperty({ description: 'Total failed' })
  failCount: number;
}

/**
 * Single shorten request DTO for public API
 */
export class PublicShortenDto {
  @ApiProperty({
    description: 'URL to shorten',
    example: 'https://shopee.vn/product/123456',
  })
  @IsString()
  @IsNotEmpty({ message: 'url is required' })
  @IsUrl({}, { message: 'Invalid URL format' })
  url: string;

  @ApiPropertyOptional({
    description: 'Custom short code',
    example: 'mycode1',
  })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiPropertyOptional({
    description: 'Title for the link',
  })
  @IsOptional()
  @IsString()
  title?: string;
}
