import { IsString, IsOptional, IsNumber } from 'class-validator';

export class CreateSavedProductDto {
  @IsString()
  platform: string;

  @IsString()
  productUrl: string;

  @IsOptional()
  @IsString()
  affiliateUrl?: string;

  @IsOptional()
  @IsString()
  shortUrl?: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsNumber()
  price?: number;

  @IsOptional()
  @IsString()
  shopName?: string;

  @IsOptional()
  @IsString()
  productId?: string;
}
