import { IsInt } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Vote Poll DTO
 */
export class VotePollDto {
  @ApiProperty({ description: 'Option ID to vote for' })
  @IsInt()
  optionId: number;
}
