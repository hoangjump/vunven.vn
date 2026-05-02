import {
  IsArray,
  ArrayMaxSize,
  IsUrl,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class BatchConvertDto {
  @ApiProperty({
    description: 'Danh sách URL cần chuyển đổi (tối đa 50)',
    example: ['https://shopee.vn/product/123', 'https://lazada.vn/product/456'],
  })
  @IsArray()
  @ArrayMaxSize(50)
  @IsUrl({}, { each: true })
  urls: string[];

  @ApiPropertyOptional({
    description: 'Sub ID 1 (áp dụng cho tất cả URL)',
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  subId1?: string;

  @ApiPropertyOptional({ description: 'Sub ID 2', maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  subId2?: string;

  @ApiPropertyOptional({ description: 'Sub ID 3', maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  subId3?: string;
}
