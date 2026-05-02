import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  Matches,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateMobileExtensionDto {
  @ApiProperty({ example: 'facebook_offer' })
  @IsString()
  @MaxLength(100)
  moduleKey: string;

  @ApiProperty({ example: 'Facebook Offer' })
  @IsString()
  @MaxLength(150)
  displayName: string;

  @ApiProperty({ example: 'home.shortcuts' })
  @IsString()
  @MaxLength(100)
  placement: string;

  @ApiProperty({ example: 'shortcut_item' })
  @IsString()
  @MaxLength(50)
  renderType: string;

  @ApiPropertyOptional({ example: 'facebook_offer' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  icon?: string | null;

  @ApiPropertyOptional({ example: 'Facebook 22%' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  title?: string | null;

  @ApiPropertyOptional({ example: 'Ưu đãi MXH' })
  @IsOptional()
  @IsString()
  subtitle?: string | null;

  @ApiPropertyOptional({ example: 'Lối tắt native cho trang Facebook offer' })
  @IsOptional()
  @IsString()
  description?: string | null;

  @ApiProperty({
    example: 'native_module',
    enum: ['native_module', 'webview', 'deeplink', 'external_url'],
  })
  @IsString()
  @IsIn(['native_module', 'webview', 'deeplink', 'external_url'])
  actionType: string;

  @ApiPropertyOptional({ example: 'facebook_offer' })
  @IsOptional()
  @IsString()
  actionValue?: string | null;

  @ApiPropertyOptional({ example: ['ios'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  supportedPlatforms?: string[];

  @ApiPropertyOptional({
    example: {
      facebookPostUrl: 'https://www.facebook.com/share/p/187cEUCxJL/',
      supportText: 'Hỗ trợ link sản phẩm, shop, deal, voucher từ Shopee',
    },
  })
  @IsOptional()
  @IsObject()
  configJson?: Record<string, unknown>;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  startAt?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  endAt?: string | null;
}

export class UpdateMobileExtensionDto extends PartialType(
  CreateMobileExtensionDto,
) {}

export class QueryMobileExtensionsDto {
  @ApiPropertyOptional({ example: 'ios' })
  @IsOptional()
  @IsString()
  platform?: string;

  @ApiPropertyOptional({ example: 'home.shortcuts' })
  @IsOptional()
  @IsString()
  placement?: string;
}

export class GenerateFacebookOfferLinkDto {
  @ApiProperty({
    example: 'https://shopee.vn/product/123456/789',
    description: 'Link Shopee gốc',
  })
  @IsString()
  @Matches(/shopee/i, {
    message: 'originalLink must be a valid Shopee URL',
  })
  originalLink: string;

  @ApiPropertyOptional({ example: 'vn' })
  @IsOptional()
  @IsString()
  region?: string;

  @ApiPropertyOptional({
    example: 'VunVenFacebook',
    description: 'Nguồn tracking hiển thị trên link Facebook',
  })
  @IsOptional()
  @IsString()
  subId1?: string;
}
