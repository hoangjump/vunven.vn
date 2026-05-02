import { IsOptional, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@common/dto';
import { WithdrawalStatus } from '@common/interfaces';

/**
 * DTO for querying withdrawal history
 */
export class QueryWithdrawalDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Filter by status',
    enum: WithdrawalStatus,
  })
  @IsOptional()
  @IsEnum(WithdrawalStatus)
  status?: WithdrawalStatus;
}
