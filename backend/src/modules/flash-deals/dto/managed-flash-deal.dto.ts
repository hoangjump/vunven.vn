import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsNumber,
  IsBoolean,
  IsDateString,
  Min,
  Max,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

/**
 * DTO for creating a managed flash deal (admin)
 */
export class CreateManagedFlashDealDto {
  @ApiProperty({ description: 'Deal title' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  title: string;

  @ApiPropertyOptional({ description: 'Deal description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Merchant ID' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  merchantId?: number;

  @ApiPropertyOptional({ description: 'Merchant name' })
  @IsOptional()
  @IsString()
  merchantName?: string;

  @ApiPropertyOptional({ description: 'Product URL' })
  @IsOptional()
  @IsString()
  productUrl?: string;

  @ApiPropertyOptional({ description: 'Image URL' })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiPropertyOptional({ description: 'Original price before discount' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  originalPrice?: number;

  @ApiProperty({ description: 'Deal price' })
  @IsNotEmpty()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  dealPrice: number;

  @ApiPropertyOptional({ description: 'Discount percentage', default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  discountPercent?: number;

  @ApiPropertyOptional({ description: 'Cashback rate percentage', default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  cashbackRate?: number;

  @ApiPropertyOptional({ description: 'Extra cashback display text' })
  @IsOptional()
  @IsString()
  cashbackExtra?: string;

  @ApiPropertyOptional({ description: 'Stock quantity', default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  stock?: number;

  @ApiProperty({ description: 'Start time (ISO string)' })
  @IsNotEmpty()
  @IsDateString()
  startTime: string;

  @ApiProperty({ description: 'End time (ISO string)' })
  @IsNotEmpty()
  @IsDateString()
  endTime: string;

  @ApiPropertyOptional({ description: 'Featured deal', default: false })
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional({ description: 'Priority (higher = first)', default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  priority?: number;

  @ApiPropertyOptional({ description: 'Deal type', default: 'flash_sale' })
  @IsOptional()
  @IsString()
  dealType?: string;

  @ApiPropertyOptional({ description: 'Platform', default: 'shopee' })
  @IsOptional()
  @IsString()
  platform?: string;
}

/**
 * DTO for updating a managed flash deal (admin)
 */
export class UpdateManagedFlashDealDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  merchantId?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() merchantName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() productUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() imageUrl?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  originalPrice?: number;
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  dealPrice?: number;
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  discountPercent?: number;
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  cashbackRate?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() cashbackExtra?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  stock?: number;
  @ApiPropertyOptional() @IsOptional() @IsDateString() startTime?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() endTime?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isFeatured?: boolean;
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  priority?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() dealType?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() platform?: string;
}
