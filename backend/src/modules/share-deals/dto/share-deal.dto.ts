import { IsString, IsNotEmpty, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO for creating a share deal link
 */
export class CreateShareDealDto {
  @ApiProperty({
    description: 'URL of the product to share (Shopee link)',
    example: 'https://shopee.vn/product/123/456',
  })
  @IsString()
  @IsNotEmpty()
  originalUrl: string;

  @ApiPropertyOptional({
    description: 'Platform (defaults to shopee)',
    example: 'shopee',
    enum: ['shopee', 'lazada'],
  })
  @IsOptional()
  @IsEnum(['shopee', 'lazada'])
  platform?: string;
}

/**
 * Response DTO for created share deal
 */
export class ShareDealResponseDto {
  @ApiProperty({ description: 'Share deal ID' })
  id: number;

  @ApiProperty({ description: 'Unique share code (stored in subId3)' })
  shareCode: string;

  @ApiProperty({ description: 'Shortened URL to share' })
  shareUrl: string;

  @ApiProperty({ description: 'Short code from URL' })
  shortCode: string;

  @ApiProperty({ description: 'Original product URL' })
  originalUrl: string;

  @ApiProperty({ description: 'Platform' })
  platform: string;

  @ApiPropertyOptional({ description: 'Product item ID' })
  itemId?: number;

  @ApiPropertyOptional({ description: 'Shop ID' })
  shopId?: number;

  @ApiProperty({ description: 'Expiration date' })
  expiresAt: Date;

  @ApiProperty({ description: 'Creation date' })
  createdAt: Date;
}

/**
 * DTO for listing share deals
 */
export class ShareDealListItemDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  shareCode: string;

  @ApiProperty()
  shareUrl: string;

  @ApiProperty()
  shortCode: string;

  @ApiProperty()
  originalUrl: string;

  @ApiProperty()
  platform: string;

  @ApiProperty()
  itemId: number | null;

  @ApiProperty()
  shopId: number | null;

  @ApiProperty()
  clickCount: number;

  @ApiProperty()
  conversionCount: number;

  @ApiProperty()
  totalBonusVnd: number;

  @ApiProperty()
  totalBonusXu: number;

  @ApiProperty()
  status: string;

  @ApiProperty()
  expiresAt: Date;

  @ApiProperty()
  createdAt: Date;
}

/**
 * DTO for share deal stats
 */
export class ShareDealStatsDto {
  @ApiProperty({ description: 'Total share links created' })
  totalShares: number;

  @ApiProperty({ description: 'Total clicks on share links' })
  totalClicks: number;

  @ApiProperty({ description: 'Total successful conversions' })
  totalConversions: number;

  @ApiProperty({ description: 'Total bonus earned (VND)' })
  totalBonusVnd: number;

  @ApiProperty({ description: 'Total bonus earned (hạt gạo)' })
  totalBonusXu: number;

  @ApiProperty({ description: 'Conversion rate (%)' })
  conversionRate: number;

  @ApiProperty({ description: 'Active share links' })
  activeLinks: number;
}
