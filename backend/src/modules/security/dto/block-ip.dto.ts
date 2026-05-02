import { IsString, IsOptional, IsEnum, IsInt } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class BlockIpDto {
  @ApiProperty({ description: 'IP address to block' })
  @IsString()
  ipAddress: string;

  @ApiProperty({ description: 'Reason for blocking', required: false })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiProperty({
    description: 'Type of threat',
    enum: ['brute_force', 'sql_injection', 'xss', 'malware', 'other'],
    required: false,
  })
  @IsOptional()
  @IsEnum(['brute_force', 'sql_injection', 'xss', 'malware', 'other'])
  threatType?: string;

  @ApiProperty({
    description: 'Expiration time (optional, leave empty for permanent)',
    required: false,
  })
  @IsOptional()
  expiresAt?: Date;
}

export class UnblockIpDto {
  @ApiProperty({ description: 'IP address to unblock' })
  @IsString()
  ipAddress: string;
}
