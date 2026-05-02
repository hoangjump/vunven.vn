import { IsOptional, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Message History Query DTO
 * Cursor-based pagination for chat history
 */
export class MessageHistoryQueryDto {
  @ApiPropertyOptional({
    description: 'Number of messages per page',
    default: 50,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  limit?: number = 50;

  @ApiPropertyOptional({
    description: 'Cursor (last message ID from previous page)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  cursor?: number;
}
