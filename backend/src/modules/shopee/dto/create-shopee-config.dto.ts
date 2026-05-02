import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsArray,
  ValidateNested,
  Min,
  Max,
  IsIn,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

class CategoryRateDto {
  @ApiProperty()
  @IsString()
  categoryId: string;

  @ApiProperty()
  @IsString()
  categoryName: string;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  @Max(100)
  cashbackPercentage: number;
}

export class CreateShopeeConfigDto {
  @ApiProperty({
    example: 'vn',
    description: 'Region code: vn, th, id, my, sg, ph, tw, br',
  })
  @IsString()
  region: string;

  @ApiProperty({ example: 'Shopee Vietnam' })
  @IsString()
  displayName: string;

  // ===== Integration Method =====
  @ApiProperty({
    example: 'cookie',
    enum: ['cookie', 'oauth'],
    description: 'Integration method: cookie hoặc oauth',
  })
  @IsString()
  @IsIn(['cookie', 'oauth'])
  integrationMethod: string;

  // ===== Cookie Method =====
  @ApiPropertyOptional({
    description: 'Shopee Dashboard cookies (JSON string hoặc object)',
  })
  @IsOptional()
  @IsString()
  cookies?: string;

  // ===== OAuth Method =====
  @ApiPropertyOptional({
    description: 'Shopee Partner ID / App ID (cho OAuth)',
  })
  @IsOptional()
  @IsString()
  appId?: string;

  @ApiPropertyOptional({
    description: 'Shopee Partner Key / App Secret (cho OAuth)',
  })
  @IsOptional()
  @IsString()
  appSecret?: string;

  @ApiPropertyOptional({ description: 'OAuth Access Token' })
  @IsOptional()
  @IsString()
  accessToken?: string;

  @ApiPropertyOptional({ description: 'OAuth Refresh Token' })
  @IsOptional()
  @IsString()
  refreshToken?: string;

  // ===== Affiliate Settings =====
  @ApiPropertyOptional({ description: 'Shopee Affiliate ID' })
  @IsOptional()
  @IsString()
  affiliateId?: string;

  // ===== Weighted Random Cashback Settings =====
  @ApiProperty({
    example: 40,
    description: 'Minimum cashback percentage (% từ commission trả cho user)',
  })
  @IsNumber()
  @Min(0)
  @Max(100)
  cashbackMinPercentage: number;

  @ApiProperty({
    example: 70,
    description: 'Maximum cashback percentage (% từ commission trả cho user)',
  })
  @IsNumber()
  @Min(0)
  @Max(100)
  cashbackMaxPercentage: number;

  @ApiProperty({
    example: 0.7,
    description: 'Weight factor (0-1), cao = nghiêng về min',
  })
  @IsNumber()
  @Min(0)
  @Max(1)
  cashbackWeightFactor: number;

  @ApiPropertyOptional({ description: 'Category-specific cashback rates' })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CategoryRateDto)
  categoryRates?: CategoryRateDto[];

  // ===== Sync Settings =====
  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  autoSyncEnabled?: boolean;

  @ApiPropertyOptional({ example: 30 })
  @IsOptional()
  @IsNumber()
  @Min(15)
  syncIntervalMinutes?: number;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
