import { IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO for Facebook OAuth callback
 */
export class FacebookCallbackDto {
  @ApiProperty({ description: 'Facebook authorization code' })
  @IsString()
  code: string;

  @ApiPropertyOptional({ description: 'State parameter for CSRF protection' })
  @IsOptional()
  @IsString()
  state?: string;
}

/**
 * DTO for Facebook profile data from Graph API
 */
export class FacebookProfileDto {
  @ApiProperty({ description: 'Facebook user ID' })
  id: string;

  @ApiPropertyOptional({ description: 'User email from Facebook' })
  email?: string;

  @ApiPropertyOptional({ description: 'User name from Facebook' })
  name?: string;

  @ApiPropertyOptional({ description: 'User avatar URL from Facebook' })
  picture?: {
    data: {
      url: string;
    };
  };
}

/**
 * DTO for linking Facebook to existing account
 */
export class LinkFacebookDto {
  @ApiProperty({ description: 'Facebook access token' })
  @IsString()
  accessToken: string;
}
