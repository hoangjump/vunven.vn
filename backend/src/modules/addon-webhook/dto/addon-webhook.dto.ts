import {
  IsString,
  IsNumber,
  IsObject,
  IsOptional,
  IsArray,
  IsBoolean,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class AddonLinkDto {
  @IsString()
  original: string;

  @IsString()
  expanded: string;

  @IsString()
  platform: string;
}

export class AddonPriceDto {
  @IsNumber()
  originalPrice: number;

  @IsOptional()
  @IsNumber()
  salePrice?: number;

  @IsNumber()
  discountPercent: number;

  @IsString()
  rawText: string;
}

export class AddonMediaDto {
  @IsString()
  type: string;

  @IsOptional()
  @IsString()
  fileId?: string;

  @IsOptional()
  @IsString()
  url?: string;

  @IsOptional()
  @IsString()
  mimeType?: string;

  @IsOptional()
  @IsBoolean()
  hasProduct?: boolean;
}

export class AddonMessageDataDto {
  @IsString()
  channelUsername: string;

  @IsNumber()
  messageId: number;

  @IsOptional()
  @IsString()
  text?: string;

  @IsOptional()
  @IsString()
  processedText?: string;

  @IsNumber()
  sentAt: number;

  @IsOptional()
  @IsNumber()
  capturedAt?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AddonLinkDto)
  links?: AddonLinkDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AddonPriceDto)
  prices?: AddonPriceDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AddonMediaDto)
  media?: AddonMediaDto[];

  @IsOptional()
  @IsBoolean()
  hasAffiliateLink?: boolean;

  @IsOptional()
  @IsBoolean()
  hasPriceInfo?: boolean;

  @IsOptional()
  @IsBoolean()
  hasMedia?: boolean;
}

export class AddonWebhookDto {
  @IsString()
  source: string;

  @IsString()
  type: string;

  @IsObject()
  @ValidateNested()
  @Type(() => AddonMessageDataDto)
  data: AddonMessageDataDto;

  @IsNumber()
  timestamp: number;
}
