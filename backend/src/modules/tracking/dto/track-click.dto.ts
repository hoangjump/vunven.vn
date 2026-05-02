import { IsInt, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO for tracking a click
 */
export class TrackClickDto {
  @ApiProperty({
    description: 'Offer ID',
    example: 1,
  })
  @IsInt()
  offerId: number;

  @ApiPropertyOptional({
    description: 'IP address (auto-detected)',
  })
  @IsOptional()
  @IsString()
  ipAddress?: string;

  @ApiPropertyOptional({
    description: 'User agent (auto-detected)',
  })
  @IsOptional()
  @IsString()
  userAgent?: string;
}
