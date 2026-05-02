import { IsString, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class WhitelistIpDto {
  @ApiProperty({ description: 'IP address to whitelist' })
  @IsString()
  ipAddress: string;

  @ApiProperty({ description: 'CIDR range (optional)', required: false })
  @IsOptional()
  @IsString()
  cidr?: string;

  @ApiProperty({ description: 'Description', required: false })
  @IsOptional()
  @IsString()
  description?: string;
}

export class RemoveWhitelistIpDto {
  @ApiProperty({ description: 'IP address to remove from whitelist' })
  @IsString()
  ipAddress: string;
}
