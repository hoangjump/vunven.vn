import { IsString, IsNumber, IsPositive, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO for merchant webhook (order confirmation)
 */
export class WebhookOrderDto {
  @ApiProperty({
    description: 'Tracking token from click',
    example: 'abc123xyz',
  })
  @IsString()
  trackingToken: string;

  @ApiProperty({
    description: 'Merchant order ID',
    example: 'ORD-2026-001',
  })
  @IsString()
  orderId: string;

  @ApiProperty({
    description: 'Order amount',
    example: 500000,
  })
  @IsNumber()
  @IsPositive()
  orderAmount: number;

  @ApiPropertyOptional({
    description: 'Purchase date (ISO string)',
    example: '2026-01-27T10:00:00.000Z',
  })
  @IsOptional()
  @IsString()
  purchaseDate?: string;

  @ApiPropertyOptional({
    description: 'Merchant secret key for verification',
    example: 'merchant_secret_key',
  })
  @IsOptional()
  @IsString()
  secretKey?: string;
}
