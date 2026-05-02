import {
  IsUrl,
  IsOptional,
  IsString,
  IsObject,
  Matches,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SubmitSheetDto {
  @ApiProperty({ description: 'Google Apps Script Web App URL' })
  @IsUrl()
  @Matches(/^https:\/\/script\.google\.com\//, {
    message: 'URL phải bắt đầu bằng https://script.google.com/',
  })
  scriptUrl: string;

  @ApiProperty({
    description: 'API token VunVen (dùng làm secret cho Apps Script)',
  })
  @IsString()
  token: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sheetName?: string;

  @ApiProperty({ description: 'Data fields to write' })
  @IsObject()
  fields: Record<string, unknown>;
}

export class SubmitSheetPublicDto extends SubmitSheetDto {
  @ApiProperty({ description: 'Form identifier for rate limit tracking' })
  @IsString()
  formId: string;
}
