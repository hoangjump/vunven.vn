import { IsString, IsOptional, IsUrl, IsNumber, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO để lấy lịch sử giá sản phẩm
 */
export class GetPriceHistoryDto {
  @ApiProperty({
    description: 'Product ID (Shopee itemId)',
    example: '123456789',
  })
  @IsString()
  productId: string;

  @ApiPropertyOptional({
    description: 'Shop ID (Shopee shopId)',
    example: '12345',
  })
  @IsString()
  @IsOptional()
  shopId?: string;

  @ApiPropertyOptional({
    description: 'Platform',
    example: 'shopee',
    default: 'shopee',
  })
  @IsString()
  @IsOptional()
  platform?: string;
}

/**
 * DTO để tạo affiliate link
 */
export class CreateAffiliateLinkDto {
  @ApiProperty({
    description: 'URL sản phẩm gốc',
    example: 'https://shopee.vn/product-i.123.456',
  })
  @IsUrl()
  productUrl: string;

  @ApiPropertyOptional({
    description: 'Platform (auto-detect if not provided)',
    example: 'shopee',
  })
  @IsString()
  @IsOptional()
  platform?: string;

  @ApiPropertyOptional({
    description: 'SubID2 for tracking (e.g., refCode)',
    example: 'REF123',
  })
  @IsString()
  @IsOptional()
  subid2?: string;
}

/**
 * DTO để đặt thông báo giá
 */
export class SetPriceAlertDto {
  @ApiProperty({ description: 'Product ID' })
  @IsString()
  productId: string;

  @ApiPropertyOptional({ description: 'Shop ID' })
  @IsString()
  @IsOptional()
  shopId?: string;

  @ApiProperty({ description: 'Target price to alert', example: 100000 })
  @IsNumber()
  @Min(0)
  targetPrice: number;

  @ApiProperty({ description: 'Product URL' })
  @IsUrl()
  productUrl: string;

  @ApiPropertyOptional({ description: 'Product name' })
  @IsString()
  @IsOptional()
  productName?: string;
}
