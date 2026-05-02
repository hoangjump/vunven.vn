import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsIn,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateMissionDto {
  @ApiProperty({ example: 'Đăng bài lên Facebook' })
  @IsString()
  title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  instructions?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  missionCode?: string;

  @ApiProperty({ example: 100 })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  rewardXu: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  rewardDescription?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  budget?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  uploadNotes?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  maxPerUser?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  maxTotal?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  requiresProof?: boolean;

  @ApiPropertyOptional({ enum: ['screenshot', 'link', 'text'] })
  @IsOptional()
  @IsIn(['screenshot', 'link', 'text'])
  proofType?: string;

  @ApiPropertyOptional({ enum: ['social', 'shopping', 'referral', 'other'] })
  @IsOptional()
  @IsIn(['social', 'shopping', 'referral', 'other'])
  category?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  priority?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  startsAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  expiresAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateMissionDto {
  @IsOptional() @IsString() title?: string;
  @IsOptional() @IsString() missionCode?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() instructions?: string;
  @IsOptional() @IsString() imageUrl?: string;
  @IsOptional() @IsNumber() @Type(() => Number) rewardXu?: number;
  @IsOptional() @IsString() rewardDescription?: string;
  @IsOptional() @IsNumber() @Type(() => Number) budget?: number;
  @IsOptional() @IsString() notes?: string;
  @IsOptional() @IsString() uploadNotes?: string;
  @IsOptional() @IsNumber() @Type(() => Number) maxPerUser?: number;
  @IsOptional() @IsNumber() @Type(() => Number) maxTotal?: number;
  @IsOptional() @IsBoolean() requiresProof?: boolean;
  @IsOptional() @IsIn(['screenshot', 'link', 'text']) proofType?: string;
  @IsOptional()
  @IsIn(['social', 'shopping', 'referral', 'other'])
  category?: string;
  @IsOptional() @IsNumber() @Type(() => Number) priority?: number;
  @IsOptional() @IsString() startsAt?: string;
  @IsOptional() @IsString() expiresAt?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
}

export class SubmitMissionDto {
  @ApiProperty()
  @IsNumber()
  @Type(() => Number)
  missionId: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  proofImageUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  proofLink?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}

export class ReviewSubmissionDto {
  @ApiProperty({ enum: ['approved', 'rejected'] })
  @IsIn(['approved', 'rejected'])
  status: 'approved' | 'rejected';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  rejectReason?: string;

  @ApiPropertyOptional({ description: 'Override reward hạt gạo' })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  rewardXu?: number;
}
