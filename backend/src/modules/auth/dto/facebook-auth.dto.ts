import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

/**
 * DTO for Facebook Auth Token
 */
export class FacebookAuthDto {
  @ApiProperty({
    description: 'Facebook Access Token from frontend',
    example: 'EAAxxxxxxx...',
  })
  @IsString()
  @IsNotEmpty()
  accessToken: string;
}
