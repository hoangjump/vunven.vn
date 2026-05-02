import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsBoolean,
  IsOptional,
  IsNumber,
  IsObject,
  IsEnum,
  MaxLength,
  Min,
  Max,
} from 'class-validator';

export class CreatePlatformConfigDto {
  @ApiProperty({ example: 'shopee', description: 'Platform identifier' })
  @IsString()
  @MaxLength(50)
  platform: string;

  @ApiProperty({ example: 'Shopee Vietnam', description: 'Display name' })
  @IsString()
  @MaxLength(100)
  displayName: string;

  @ApiPropertyOptional({ example: true, description: 'Platform active status' })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'API Key' })
  @IsString()
  @IsOptional()
  apiKey?: string;

  @ApiPropertyOptional({ description: 'API Secret' })
  @IsString()
  @IsOptional()
  apiSecret?: string;

  @ApiPropertyOptional({ description: 'Access Token' })
  @IsString()
  @IsOptional()
  accessToken?: string;

  @ApiPropertyOptional({ description: 'Refresh Token' })
  @IsString()
  @IsOptional()
  refreshToken?: string;

  @ApiPropertyOptional({
    description: 'Platform cookies (JSON format)',
    example: { SPC_EC: 'xxx', SPC_F: 'yyy' },
  })
  @IsObject()
  @IsOptional()
  cookies?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Additional configuration (JSON format)',
    example: { webhookUrl: 'https://example.com/webhook' },
  })
  @IsObject()
  @IsOptional()
  extraConfig?: Record<string, any>;

  @ApiPropertyOptional({
    example: 10.5,
    description: 'Platform commission rate (%)',
  })
  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  commissionRate?: number;

  @ApiPropertyOptional({
    example: 8.0,
    description: 'User cashback rate (%)',
  })
  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  cashbackRate?: number;

  @ApiPropertyOptional({ description: 'Token expiry date' })
  @IsOptional()
  tokenExpiresAt?: Date;

  @ApiPropertyOptional({ description: 'Cookie expiry date' })
  @IsOptional()
  cookieExpiresAt?: Date;
}
