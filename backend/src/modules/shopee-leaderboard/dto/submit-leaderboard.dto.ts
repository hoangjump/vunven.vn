import {
  IsString,
  IsArray,
  IsOptional,
  IsObject,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class SubmitLeaderboardDto {
  @ApiProperty({ example: 'BestSelling' })
  @IsString()
  leaderboardType: string;

  @ApiProperty({ example: '30Day' })
  @IsString()
  timeWindow: string;

  @ApiPropertyOptional({ example: 'All' })
  @IsOptional()
  @IsString()
  channel?: string;

  @ApiPropertyOptional({ example: '100630' })
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional({ example: 'Thời Trang Nữ' })
  @IsOptional()
  @IsString()
  categoryName?: string;

  @ApiProperty({ description: 'Parsed offers array from extension' })
  @IsArray()
  offers: Record<string, unknown>[];

  @ApiPropertyOptional({ description: 'Timestamp khi crawl' })
  @IsOptional()
  @IsString()
  crawledAt?: string;
}
