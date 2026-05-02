import { IsOptional, IsString, IsNumber, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

/**
 * DTO for querying price history
 */
export class QueryPriceHistoryDto {
  @ApiPropertyOptional({ description: 'Product URL to look up' })
  @IsOptional()
  @IsString()
  url?: string;

  @ApiPropertyOptional({ description: 'Platform filter', default: 'shopee' })
  @IsOptional()
  @IsString()
  platform?: string;

  @ApiPropertyOptional({ description: 'Shop ID' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  shopId?: number;

  @ApiPropertyOptional({ description: 'Item ID' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  itemId?: number;
}

/**
 * DTO for trending/popular products query
 */
export class TrendingProductsDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(50)
  limit?: number = 20;
}
