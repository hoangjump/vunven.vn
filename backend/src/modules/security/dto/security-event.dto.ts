import { IsString, IsOptional, IsEnum, IsInt, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@common/dto';

export class CreateSecurityEventDto {
  @ApiProperty({ description: 'Type of security event' })
  @IsString()
  eventType: string;

  @ApiProperty({
    description: 'Severity level',
    enum: ['low', 'medium', 'high', 'critical'],
  })
  @IsEnum(['low', 'medium', 'high', 'critical'])
  severity: 'low' | 'medium' | 'high' | 'critical';

  @ApiPropertyOptional({ description: 'User ID (if applicable)' })
  @IsOptional()
  @IsInt()
  userId?: number;

  @ApiPropertyOptional({ description: 'IP address' })
  @IsOptional()
  @IsString()
  ipAddress?: string;

  @ApiPropertyOptional({ description: 'User agent' })
  @IsOptional()
  @IsString()
  userAgent?: string;

  @ApiPropertyOptional({ description: 'Additional details' })
  @IsOptional()
  @IsObject()
  details?: Record<string, unknown>;

  @ApiPropertyOptional({ description: 'Action taken' })
  @IsOptional()
  @IsString()
  actionTaken?: string;
}

export class GetSecurityEventsDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Filter by event type' })
  @IsOptional()
  @IsString()
  eventType?: string;

  @ApiPropertyOptional({
    description: 'Filter by severity',
    enum: ['low', 'medium', 'high', 'critical'],
  })
  @IsOptional()
  @IsEnum(['low', 'medium', 'high', 'critical'])
  severity?: string;

  @ApiPropertyOptional({ description: 'Filter by user ID' })
  @IsOptional()
  @IsInt()
  userId?: number;

  @ApiPropertyOptional({ description: 'Filter by IP address' })
  @IsOptional()
  @IsString()
  ipAddress?: string;

  @ApiPropertyOptional({ description: 'Show only unresolved events' })
  @IsOptional()
  resolved?: boolean;
}

export class ResolveSecurityEventDto {
  @ApiProperty({ description: 'Event ID to resolve' })
  @IsInt()
  eventId: number;

  @ApiPropertyOptional({ description: 'Resolution note' })
  @IsOptional()
  @IsString()
  note?: string;
}
