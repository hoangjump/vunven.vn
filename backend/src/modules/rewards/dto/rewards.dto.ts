import {
  IsString,
  IsNumber,
  IsOptional,
  IsBoolean,
  IsIn,
  Min,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';

/**
 * DTO for creating a new reward
 */
export class CreateRewardDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  @IsIn([
    'voucher_shopee',
    'voucher_lazada',
    'voucher_tiki',
    'voucher_grab',
    'phone_card',
    'gift',
    'lucky_draw',
  ])
  type: string;

  @IsNumber()
  @Min(1)
  coinCost: number;

  @IsNumber()
  @Min(0)
  vndValue: number;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsNumber()
  stock?: number;

  @IsOptional()
  @IsNumber()
  limitPerUser?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @IsOptional()
  @Type(() => Date)
  validFrom?: Date;

  @IsOptional()
  @Type(() => Date)
  validUntil?: Date;
}

/**
 * DTO for updating a reward
 */
export class UpdateRewardDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  @IsIn([
    'voucher_shopee',
    'voucher_lazada',
    'voucher_tiki',
    'voucher_grab',
    'phone_card',
    'gift',
    'lucky_draw',
  ])
  type?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  coinCost?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  vndValue?: number;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsNumber()
  stock?: number;

  @IsOptional()
  @IsNumber()
  limitPerUser?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @IsOptional()
  @Type(() => Date)
  validFrom?: Date;

  @IsOptional()
  @Type(() => Date)
  validUntil?: Date;
}

/**
 * DTO for redeeming a reward
 */
export class RedeemRewardDto {
  @IsNumber()
  rewardId: number;

  @IsOptional()
  metadata?: Record<string, any>;
}

/**
 * DTO for querying rewards
 */
export class RewardQueryDto {
  @IsOptional()
  @IsString()
  @IsIn([
    'voucher_shopee',
    'voucher_lazada',
    'voucher_tiki',
    'voucher_grab',
    'phone_card',
    'gift',
    'lucky_draw',
  ])
  type?: string;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  activeOnly?: boolean;

  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  @Min(1)
  page?: number;

  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  @Min(1)
  limit?: number;
}

/**
 * DTO for querying redemptions
 */
export class RedemptionQueryDto {
  @IsOptional()
  @IsString()
  @IsIn(['pending', 'processing', 'delivered', 'cancelled', 'expired'])
  status?: string;

  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  @Min(1)
  page?: number;

  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  @Min(1)
  limit?: number;
}
