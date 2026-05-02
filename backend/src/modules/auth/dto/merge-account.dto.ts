import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Length } from 'class-validator';

/**
 * Response for generate merge code endpoint
 */
export class GenerateMergeCodeResponseDto {
  @ApiProperty({
    description: 'The merge code (6 characters)',
    example: 'ABC123',
  })
  code: string;

  @ApiProperty({ description: 'Expiration time in seconds', example: 600 })
  expiresIn: number;
}

/**
 * DTO for verifying merge code and merging accounts
 */
export class VerifyMergeCodeDto {
  @ApiProperty({
    description: 'The merge code from the target account',
    example: 'ABC123',
  })
  @IsString()
  @IsNotEmpty({ message: 'Merge code is required' })
  @Length(6, 6, { message: 'Merge code must be 6 characters' })
  code: string;

  @ApiProperty({ description: 'User ID of the target account to merge into' })
  @IsNotEmpty({ message: 'Target user ID is required' })
  targetUserId: number;
}

/**
 * Response for merge accounts endpoint
 */
export class MergeAccountResponseDto {
  @ApiProperty({ description: 'Whether the merge was successful' })
  success: boolean;

  @ApiProperty({ description: 'The merged user email' })
  email: string;

  @ApiProperty({ description: 'Message describing the result' })
  message: string;
}
