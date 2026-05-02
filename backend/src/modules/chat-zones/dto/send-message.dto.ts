import {
  IsString,
  MinLength,
  MaxLength,
  IsOptional,
  IsUrl,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Send Message DTO
 */
export class SendMessageDto {
  @ApiProperty({ description: 'Room ID' })
  roomId: number;

  @ApiPropertyOptional({
    description: 'Message content',
    minLength: 1,
    maxLength: 2000,
  })
  @IsString()
  @IsOptional()
  @MaxLength(2000)
  content?: string;

  @ApiPropertyOptional({ description: 'Image URL' })
  @IsString()
  @IsOptional()
  imageUrl?: string;
}
