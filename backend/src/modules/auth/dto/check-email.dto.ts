import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty } from 'class-validator';

/**
 * DTO for checking if email exists
 */
export class CheckEmailDto {
  @ApiProperty({ description: 'Email to check', example: 'user@example.com' })
  @IsEmail({}, { message: 'Invalid email format' })
  @IsNotEmpty({ message: 'Email is required' })
  email: string;
}

/**
 * Response for check email endpoint
 * SECURITY (C6): Only expose minimal info — no userId, no provider details
 */
export class CheckEmailResponseDto {
  @ApiProperty({ description: 'Whether the email exists in the system' })
  exists: boolean;

  @ApiProperty({
    description: 'Whether the account has a password set',
    required: false,
  })
  hasPassword?: boolean;
}
