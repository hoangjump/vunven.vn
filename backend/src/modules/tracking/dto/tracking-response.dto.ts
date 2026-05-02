import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO for tracking response
 */
export class TrackingResponseDto {
  @ApiProperty({
    description: 'Tracking token',
    example: 'abc123xyz',
  })
  trackingToken: string;

  @ApiProperty({
    description: 'Redirect URL',
    example: 'https://merchant.com?ref=abc123xyz',
  })
  redirectUrl: string;

  @ApiProperty({
    description: 'Expiry date',
    example: '2026-02-27T00:00:00.000Z',
  })
  expiresAt: Date;
}
