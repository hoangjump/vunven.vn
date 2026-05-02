import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, Min, Max, IsOptional, IsString, IsIn } from 'class-validator';
import { Type } from 'class-transformer';

export class GenerateLicensesDto {
  @ApiProperty({ description: 'Tier code', example: 'pro' })
  @IsString()
  @IsIn(['free', 'pro', 'ultra'])
  tier: string;

  @ApiProperty({ description: 'Number of keys to generate', example: 10 })
  @IsInt()
  @Min(1)
  @Max(100)
  @Type(() => Number)
  count: number;

  @ApiPropertyOptional({ description: 'Billing cycle', example: 'monthly' })
  @IsOptional()
  @IsString()
  @IsIn(['monthly', 'yearly'])
  billingCycle?: string;

  @ApiPropertyOptional({ description: 'Admin notes' })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class ExtendLicenseDto {
  @ApiProperty({ description: 'Additional days', example: 30 })
  @IsInt()
  @Min(1)
  @Max(365)
  @Type(() => Number)
  days: number;
}

export class RevokeLicenseDto {
  @ApiPropertyOptional({ description: 'Reason for revocation' })
  @IsOptional()
  @IsString()
  reason?: string;
}
