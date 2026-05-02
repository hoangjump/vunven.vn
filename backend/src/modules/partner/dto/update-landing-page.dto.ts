import { PartialType } from '@nestjs/swagger';
import { IsOptional, IsBoolean } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { CreateLandingPageDto } from './create-landing-page.dto';

export class UpdateLandingPageDto extends PartialType(CreateLandingPageDto) {
  @ApiPropertyOptional({ description: 'Trạng thái xuất bản' })
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}
