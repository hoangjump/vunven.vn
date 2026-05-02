import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

/**
 * DTO for creating a price alert
 */
export class CreatePriceAlertDto {
  @ApiProperty({ description: 'Product URL (Shopee)' })
  @IsNotEmpty()
  @IsString()
  productUrl: string;

  @ApiProperty({ description: 'Target price to trigger alert' })
  @IsNotEmpty()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  targetPrice: number;

  @ApiPropertyOptional({ description: 'Product name (auto-filled if omitted)' })
  @IsOptional()
  @IsString()
  productName?: string;

  @ApiPropertyOptional({ description: 'Product image URL' })
  @IsOptional()
  @IsString()
  productImage?: string;

  @ApiPropertyOptional({ description: 'Current price at time of creation' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  currentPrice?: number;

  @ApiPropertyOptional({ description: 'Platform', default: 'shopee' })
  @IsOptional()
  @IsString()
  platform?: string;
}

/**
 * DTO for updating a price alert
 */
export class UpdatePriceAlertDto {
  @ApiPropertyOptional({ description: 'New target price' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  targetPrice?: number;

  @ApiPropertyOptional({ description: 'Activate/deactivate alert' })
  @IsOptional()
  isActive?: boolean;
}
