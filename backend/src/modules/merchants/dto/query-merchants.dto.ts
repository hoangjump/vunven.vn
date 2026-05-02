import { IsOptional, IsString, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@common/dto';

/**
 * DTO for querying merchants
 */
export class QueryMerchantsDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Filter by category ID',
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  categoryId?: number;

  @ApiPropertyOptional({
    description: 'Search by merchant name',
    example: 'shopee',
  })
  @IsOptional()
  @IsString()
  search?: string;
}
