import {
  IsString,
  IsOptional,
  IsEnum,
  IsBoolean,
  IsInt,
} from 'class-validator';

export class CreateAnnouncementDto {
  @IsString()
  title: string;

  @IsString()
  content: string;

  @IsOptional()
  @IsEnum(['info', 'update', 'promo', 'warning', 'maintenance'])
  type?: 'info' | 'update' | 'promo' | 'warning' | 'maintenance';

  @IsOptional()
  @IsString()
  icon?: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsBoolean()
  isPinned?: boolean;

  @IsOptional()
  @IsString()
  source?: string;
}

export class UpdateAnnouncementDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsEnum(['info', 'update', 'promo', 'warning', 'maintenance'])
  type?: 'info' | 'update' | 'promo' | 'warning' | 'maintenance';

  @IsOptional()
  @IsString()
  icon?: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsBoolean()
  isPinned?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  source?: string;
}

export class CreateCommentDto {
  @IsString()
  content: string;

  @IsOptional()
  @IsInt()
  parentId?: number;
}
