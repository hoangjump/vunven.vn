import { IsString, IsOptional, IsArray, Matches } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class GenerateAffiliateLinkDto {
  @ApiProperty({
    example: 'https://shopee.vn/product/123456',
    description: 'Link Shopee gốc (product, shop, campaign)',
  })
  @IsString()
  @Matches(/shopee|shp\.ee/i, {
    message: 'Link phải chứa shopee hoặc shp.ee',
  })
  originalLink: string;

  @ApiPropertyOptional({
    example: 'vn',
    default: 'vn',
    description: 'Region code',
  })
  @IsOptional()
  @IsString()
  region?: string;

  @ApiPropertyOptional({
    example: 'VVWeb',
    description: 'SubId3/source tracking label',
  })
  @IsOptional()
  @IsString()
  subId3?: string;
}

export class GenerateAffiliateLinksBatchDto {
  @ApiProperty({
    example: ['https://shopee.vn/product/1', 'https://shopee.vn/product/2'],
    description: 'Danh sách links Shopee gốc',
  })
  @IsArray()
  @IsString({ each: true })
  links: string[];

  @ApiPropertyOptional({
    example: 'vn',
    default: 'vn',
  })
  @IsOptional()
  @IsString()
  region?: string;
}
