import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsIn, IsOptional, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class LogExtensionUsageDto {
  @ApiProperty({ description: 'Action type', example: 'search' })
  @IsString()
  @IsIn(['search', 'bulk_crawl', 'export', 'analytics_view'])
  action: string;

  @ApiPropertyOptional({ description: 'Search keyword' })
  @IsOptional()
  @IsString()
  keyword?: string;

  @ApiPropertyOptional({ description: 'Number of items returned', example: 50 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  itemsCount?: number;

  @ApiPropertyOptional({
    description: 'Number of keywords in this request',
    example: 1,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  keywords?: number;

  @ApiPropertyOptional({
    description: 'Max SP per keyword requested',
    example: 50,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  maxSP?: number;
}
