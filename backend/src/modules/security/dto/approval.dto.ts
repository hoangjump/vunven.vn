import { IsString, IsInt, IsEnum, IsOptional, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateApprovalRequestDto {
  @ApiProperty({ description: 'Type of workflow' })
  @IsString()
  workflowType: string;

  @ApiProperty({ description: 'Target entity ID' })
  @IsInt()
  targetId: number;

  @ApiProperty({ description: 'Target entity type' })
  @IsString()
  targetType: string;

  @ApiPropertyOptional({ description: 'Request data (JSON)' })
  @IsOptional()
  @IsObject()
  requestData?: Record<string, unknown>;

  @ApiPropertyOptional({ description: 'Reason for request' })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class RespondApprovalDto {
  @ApiProperty({
    description: 'Approval response',
    enum: ['approved', 'rejected'],
  })
  @IsEnum(['approved', 'rejected'])
  status: 'approved' | 'rejected';

  @ApiPropertyOptional({ description: 'Response note' })
  @IsOptional()
  @IsString()
  responseNote?: string;
}

export class GetApprovalsDto {
  @ApiPropertyOptional({
    description: 'Filter by status',
    enum: ['pending', 'approved', 'rejected', 'cancelled'],
  })
  @IsOptional()
  @IsEnum(['pending', 'approved', 'rejected', 'cancelled'])
  status?: string;

  @ApiPropertyOptional({ description: 'Page number' })
  @IsOptional()
  @IsInt()
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Items per page' })
  @IsOptional()
  @IsInt()
  limit?: number = 20;
}
