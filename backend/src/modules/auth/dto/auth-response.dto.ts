import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO for authentication response
 */
export class AuthResponseDto {
  @ApiProperty({
    description: 'Access token',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  accessToken: string;

  @ApiProperty({
    description: 'Refresh token',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  refreshToken: string;

  @ApiProperty({
    description: 'Token expiry in seconds',
    example: 604800,
  })
  expiresIn: number;

  @ApiProperty({
    description: 'User information',
  })
  user: {
    userId: number;
    email: string;
    fullName: string;
    balance: number;
    isVerified: boolean;
    referralCode?: string;
    role?: string;
  };
}
