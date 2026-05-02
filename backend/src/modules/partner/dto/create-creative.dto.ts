import { IsString, IsOptional, IsUrl, MaxLength, IsIn } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCreativeDto {
  @ApiPropertyOptional({ description: 'Tiêu đề creative' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @ApiProperty({ description: 'URL media (ảnh/video)' })
  @IsUrl()
  mediaUrl: string;

  @ApiPropertyOptional({ description: 'Loại media', enum: ['image', 'video'] })
  @IsOptional()
  @IsIn(['image', 'video'])
  mediaType?: string;

  @ApiPropertyOptional({ description: 'URL thumbnail' })
  @IsOptional()
  @IsUrl()
  thumbnailUrl?: string;

  @ApiPropertyOptional({ description: 'Link affiliate gắn kèm' })
  @IsOptional()
  @IsUrl()
  affiliateUrl?: string;

  @ApiPropertyOptional({ description: 'Link sản phẩm gốc' })
  @IsOptional()
  @IsUrl()
  productUrl?: string;
}
