import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNumber,
  IsBoolean,
  IsOptional,
  Min,
  Max,
  IsArray,
  ValidateNested,
  IsIn,
} from 'class-validator';
import { Type } from 'class-transformer';

export class AccessTradePlatformMappingDto {
  @ApiProperty({ example: 'lazada', enum: ['lazada', 'tiktokshop', 'tiki'] })
  @IsString()
  @IsIn(['lazada', 'tiktokshop', 'tiki'])
  platformCode: 'lazada' | 'tiktokshop' | 'tiki';

  @ApiProperty({ example: 'Lazada' })
  @IsString()
  displayName: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ example: '123456789' })
  @IsOptional()
  @IsString()
  defaultCampaignId?: string;

  @ApiPropertyOptional({ example: 'vn' })
  @IsOptional()
  @IsString()
  defaultRegionCode?: string;
}

export class CreateAccessTradeConfigDto {
  @ApiProperty({ example: 'vn' })
  @IsString()
  region: string;

  @ApiProperty({ example: 'AccessTrade Vietnam' })
  @IsString()
  displayName: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  accessKey?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  secretKey?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  publisherId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  websiteId?: string;

  @ApiPropertyOptional({ example: 'user_id' })
  @IsOptional()
  @IsString()
  subId1Label?: string;

  @ApiPropertyOptional({ example: 'campaign' })
  @IsOptional()
  @IsString()
  subId2Label?: string;

  @ApiPropertyOptional({ example: 'source' })
  @IsOptional()
  @IsString()
  subId3Label?: string;

  @ApiProperty({ example: 5 })
  @IsNumber()
  @Min(0)
  @Max(100)
  defaultCommissionRate: number;

  // ===== Weighted Random Cashback =====
  @ApiProperty({ example: 40, description: 'Minimum cashback percentage' })
  @IsNumber()
  @Min(0)
  @Max(100)
  cashbackMinPercentage: number;

  @ApiProperty({ example: 70, description: 'Maximum cashback percentage' })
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

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  autoSyncEnabled?: boolean;

  @ApiPropertyOptional({ example: 60 })
  @IsOptional()
  @IsNumber()
  @Min(15)
  syncIntervalMinutes?: number;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ type: [AccessTradePlatformMappingDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AccessTradePlatformMappingDto)
  platformMappings?: AccessTradePlatformMappingDto[];
}
