import {
  IsString,
  IsOptional,
  IsObject,
  IsUrl,
  IsArray,
  MaxLength,
  ValidateNested,
  IsNumber,
  Matches,
  IsIn,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

class FloatingIconDto {
  @IsIn(['zalo', 'messenger', 'phone', 'email', 'custom'])
  type: string;

  @IsString()
  @Matches(/^https?:\/\//, {
    message: 'URL phải bắt đầu bằng http:// hoặc https://',
  })
  url: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  label?: string;
}

class ThemeConfigDto {
  @IsOptional()
  @IsString()
  @Matches(/^#[0-9a-fA-F]{6}$/, {
    message: 'primaryColor phải là mã màu HEX hợp lệ (VD: #FF5733)',
  })
  primaryColor?: string;

  @IsOptional()
  @IsIn([
    'Inter',
    'Roboto',
    'Poppins',
    'Open Sans',
    'Montserrat',
    'Lato',
    'Nunito',
    'Raleway',
  ])
  fontFamily?: string;

  @IsOptional()
  @IsNumber()
  borderRadius?: number;
}

export class UpdatePartnerDto {
  @ApiPropertyOptional({ description: 'Tên hiển thị' })
  @IsOptional()
  @IsString()
  displayName?: string;

  @ApiPropertyOptional({ description: 'Mô tả' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Cấu hình giao diện' })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => ThemeConfigDto)
  themeConfig?: ThemeConfigDto;

  @ApiPropertyOptional({ description: 'URL logo' })
  @IsOptional()
  @IsUrl()
  logoUrl?: string;

  @ApiPropertyOptional({ description: 'URL favicon' })
  @IsOptional()
  @IsUrl()
  faviconUrl?: string;

  @ApiPropertyOptional({ description: 'Tiêu đề SEO' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  seoTitle?: string;

  @ApiPropertyOptional({ description: 'Mô tả SEO' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  seoDescription?: string;

  @ApiPropertyOptional({ description: 'URL ảnh OG (Open Graph)' })
  @IsOptional()
  @IsUrl()
  ogImageUrl?: string;

  @ApiPropertyOptional({ description: 'Danh sách floating icons' })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FloatingIconDto)
  floatingIcons?: FloatingIconDto[];

  @ApiPropertyOptional({ description: 'URL fanpage' })
  @IsOptional()
  @IsUrl()
  fanpageUrl?: string;

  @ApiPropertyOptional({ description: 'Shopee Affiliate ID' })
  @IsOptional()
  @IsString()
  shopeeAffiliateId?: string;

  @ApiPropertyOptional({ description: 'Lazada Affiliate ID' })
  @IsOptional()
  @IsString()
  lazadaAffiliateId?: string;

  @ApiPropertyOptional({ description: 'TikTok Affiliate ID' })
  @IsOptional()
  @IsString()
  tiktokAffiliateId?: string;

  @ApiPropertyOptional({ description: 'Accesstrade ID' })
  @IsOptional()
  @IsString()
  accesstradeId?: string;
}
