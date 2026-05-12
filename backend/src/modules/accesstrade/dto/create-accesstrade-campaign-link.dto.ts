import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateAccessTradeCampaignLinkDto {
  @ApiProperty({ example: 'highlands' })
  @IsString()
  @MaxLength(100)
  slug: string;

  @ApiProperty({ example: 'Highlands Coffee' })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: '6709203674879803188' })
  @IsString()
  @MaxLength(100)
  campaignId: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  configId?: number;

  @ApiPropertyOptional({ example: 'lazada', enum: ['lazada', 'tiktokshop', 'tiki'] })
  @IsOptional()
  @IsString()
  @IsIn(['lazada', 'tiktokshop', 'tiki'])
  platformCode?: 'lazada' | 'tiktokshop' | 'tiki';

  @ApiProperty({
    example: 'https://zalo.me/s/327411629127312067/games/affiliate',
  })
  @IsString()
  @IsUrl({ require_protocol: true })
  targetUrl: string;

  @ApiPropertyOptional({ example: 'https://bom.so/wRToNp' })
  @IsOptional()
  @IsString()
  @IsUrl({ require_protocol: true })
  fallbackUrl?: string;

  @ApiProperty({ example: 'https://cdn.example.com/highlands-cover.jpg' })
  @IsString()
  @IsUrl({ require_protocol: true })
  coverImageUrl: string;

  @ApiPropertyOptional({ example: 'food-drink' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  categorySlug?: string;

  @ApiPropertyOptional({ example: 'An uong' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  categoryName?: string;

  @ApiPropertyOptional({ example: '🍰' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  categoryEmoji?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(0)
  categorySortOrder?: number;

  @ApiProperty({ example: 'Hoan 5%' })
  @IsString()
  @MaxLength(100)
  cashbackLabel: string;

  @ApiPropertyOptional({ example: 'highlands' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  utmCampaign?: string;

  @ApiPropertyOptional({ example: 'banner' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  utmContent?: string;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  showOnWebHomepage?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  showOnIosDashboard?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  showOnIosPage?: boolean;
}
