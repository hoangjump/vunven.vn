import {
  IsString,
  IsOptional,
  IsArray,
  ValidateNested,
  IsBoolean,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CampaignDto {
  @ApiProperty()
  @IsString()
  activityId: string;

  @ApiProperty()
  @IsString()
  productGroupId: string;

  @ApiProperty()
  @IsString()
  name: string;
}

export class CreateLazadaConfigDto {
  @ApiProperty({ description: 'Full cookie string from lazada.vn' })
  @IsString()
  cookie: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CampaignDto)
  campaigns?: CampaignDto[];
}

export class UpdateLazadaConfigDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  cookie?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CampaignDto)
  campaigns?: CampaignDto[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
