import {
  IsString,
  IsOptional,
  IsEnum,
  IsInt,
  IsBoolean,
  IsObject,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { MinigameType } from '../entities';

export class CreateMinigameDto {
  @IsInt()
  eventId: number;

  @IsString()
  @MaxLength(200)
  name: string;

  @IsEnum(MinigameType)
  gameType: MinigameType;

  @IsOptional()
  @IsString()
  instructions?: string;

  @IsOptional()
  @IsString()
  thumbnailUrl?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsObject()
  gameConfig?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  prizeConfig?: Record<string, unknown>;

  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

export class UpdateMinigameDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  name?: string;

  @IsOptional()
  @IsString()
  instructions?: string;

  @IsOptional()
  @IsString()
  thumbnailUrl?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsObject()
  gameConfig?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  prizeConfig?: Record<string, unknown>;

  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

export class PlayGameDto {
  @IsInt()
  minigameId: number;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  clientSeed?: string;
}

export class SubmitScoreDto {
  @IsInt()
  playId: number;

  @IsInt()
  @Min(0)
  score: number;

  /** Game-specific data (moves, time, etc.) */
  @IsOptional()
  @IsObject()
  gameData?: Record<string, unknown>;
}

export class LeaderboardQueryDto {
  @IsOptional()
  @IsInt()
  @Type(() => Number)
  eventId?: number;

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  minigameId?: number;

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  @Min(1)
  limit?: number = 20;

  @IsOptional()
  @IsString()
  period?: 'today' | 'week' | 'month' | 'all';
}
