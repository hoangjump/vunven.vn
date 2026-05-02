import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, IsString, MaxLength } from 'class-validator';
import {
  ModerationReason,
  ModerationTargetType,
} from '../entities/moderation-report.entity';

export class CreateModerationReportDto {
  @ApiProperty({ enum: ModerationTargetType })
  @IsEnum(ModerationTargetType)
  targetType: ModerationTargetType;

  @ApiProperty({ example: 123 })
  @IsInt()
  targetId: number;

  @ApiProperty({ enum: ModerationReason })
  @IsEnum(ModerationReason)
  reason: ModerationReason;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}
