import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsInt,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

// ══════════════════════════════════════════════════════════
// Admin DTOs
// ══════════════════════════════════════════════════════════

export class CreateReferralTierDto {
  @IsString()
  @MaxLength(100)
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsInt()
  @Min(0)
  minReferrals: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  minTotalEarnings?: number;

  @IsNumber()
  @Min(0)
  commissionRate: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  bonusXu?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  validityDays?: number;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  icon?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  color?: string;

  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateReferralTierDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  minReferrals?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  minTotalEarnings?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  commissionRate?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  bonusXu?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  validityDays?: number;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  icon?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  color?: string;

  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
