import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional } from 'class-validator';

export class QueryPlatformConfigDto {
  @ApiPropertyOptional({ example: 'shopee', description: 'Filter by platform' })
  @IsString()
  @IsOptional()
  platform?: string;

  @ApiPropertyOptional({
    example: 'true',
    description: 'Filter by active status',
  })
  @IsOptional()
  isActive?: string;

  @ApiPropertyOptional({
    example: 'verified',
    description: 'Filter by verification status',
  })
  @IsString()
  @IsOptional()
  verificationStatus?: 'pending' | 'verified' | 'failed' | 'expired';
}
