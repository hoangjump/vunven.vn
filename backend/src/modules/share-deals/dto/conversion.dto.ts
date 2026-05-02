import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  FraudFlag,
  ConversionStatus,
} from '../entities/share-deal-conversion.entity';

/**
 * DTO for conversion list item
 */
export class ConversionListItemDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  shareDealId: number;

  @ApiProperty()
  shareCode: string;

  @ApiPropertyOptional()
  orderId?: string;

  @ApiPropertyOptional()
  orderSn?: string;

  @ApiPropertyOptional()
  itemName?: string;

  @ApiPropertyOptional()
  itemPrice?: number;

  @ApiPropertyOptional()
  actualAmount?: number;

  @ApiProperty()
  quantity: number;

  @ApiPropertyOptional()
  buyerCashbackVnd?: number;

  @ApiPropertyOptional()
  sharerBonusVnd?: number;

  @ApiPropertyOptional()
  sharerBonusXu?: number;

  @ApiProperty()
  fraudScore: number;

  @ApiPropertyOptional()
  fraudFlags?: FraudFlag[];

  @ApiProperty()
  status: ConversionStatus;

  @ApiPropertyOptional()
  statusReason?: string;

  @ApiPropertyOptional()
  orderTime?: Date;

  @ApiProperty()
  createdAt: Date;
}

/**
 * DTO for earnings history
 */
export class EarningsHistoryDto {
  @ApiProperty({ description: 'List of approved conversions' })
  earnings: ConversionListItemDto[];

  @ApiProperty({ description: 'Total earned this month (VND)' })
  thisMonthVnd: number;

  @ApiProperty({ description: 'Total earned this month (hạt gạo)' })
  thisMonthXu: number;

  @ApiProperty({ description: 'Total earned all time (VND)' })
  allTimeVnd: number;

  @ApiProperty({ description: 'Total earned all time (hạt gạo)' })
  allTimeXu: number;

  @ApiProperty({ description: 'Pending conversions count' })
  pendingCount: number;

  @ApiProperty({ description: 'Pending amount (VND)' })
  pendingVnd: number;
}

/**
 * DTO for admin conversion review
 */
export class AdminConversionDto extends ConversionListItemDto {
  @ApiProperty({ description: 'Sharer user info' })
  sharer: {
    userId: number;
    name: string;
    email: string;
    refCode: string;
  };

  @ApiPropertyOptional({ description: 'Buyer user info (if registered)' })
  buyer?: {
    userId: number;
    name: string;
    email: string;
  };

  @ApiProperty({ description: 'Fraud check details' })
  fraudDetails: {
    sharerIp: string;
    sharerCountry: string;
    sharerCity: string;
    clickIp: string;
    clickCountry: string;
    clickCity: string;
    timeDiffSeconds: number;
    isSameIp: boolean;
    isSameSubnet: boolean;
    isSameCity: boolean;
  };

  @ApiPropertyOptional()
  reviewedBy?: number;

  @ApiPropertyOptional()
  reviewedAt?: Date;
}
