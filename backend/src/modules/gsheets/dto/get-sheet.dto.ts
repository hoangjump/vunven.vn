import {
  IsUrl,
  IsOptional,
  IsString,
  IsNumber,
  Matches,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class GetSheetDto {
  @ApiProperty({ description: 'Google Apps Script Web App URL' })
  @IsUrl()
  @Matches(/^https:\/\/script\.google\.com\//, {
    message: 'URL phải bắt đầu bằng https://script.google.com/',
  })
  scriptUrl: string;

  @ApiProperty({ description: 'API token VunVen' })
  @IsString()
  token: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sheetName?: string;

  @ApiPropertyOptional({ default: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number;
}
