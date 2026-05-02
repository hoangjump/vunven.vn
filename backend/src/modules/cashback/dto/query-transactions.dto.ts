import { IsOptional, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@common/dto';
import { TransactionStatus } from '@common/interfaces';

/**
 * DTO for querying transactions
 */
export class QueryTransactionsDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Filter by status',
    enum: TransactionStatus,
  })
  @IsOptional()
  @IsEnum(TransactionStatus)
  status?: TransactionStatus;
}
