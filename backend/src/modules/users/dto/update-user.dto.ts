import {
  IsString,
  IsOptional,
  MaxLength,
  Matches,
  ValidateIf,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

// Allowed CDN domains for avatar URLs
const ALLOWED_AVATAR_DOMAINS = [
  'cdn.vunven.vn',
  'lh3.googleusercontent.com', // Google profile pictures
  'www.gravatar.com',
  'gravatar.com',
];

/**
 * Custom validator to check if URL is from allowed domains
 */
function isAllowedAvatarUrl(url: string): boolean {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    return ALLOWED_AVATAR_DOMAINS.some(
      (domain) =>
        parsed.hostname === domain || parsed.hostname.endsWith('.' + domain),
    );
  } catch {
    return false;
  }
}

/**
 * DTO for updating user profile
 */
export class UpdateUserDto {
  @ApiPropertyOptional({
    description: 'Full name',
    example: 'Nguyen Van A',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  fullName?: string;

  @ApiPropertyOptional({
    description: 'Avatar URL (only from cdn.vunven.vn allowed)',
    example: 'https://cdn.vunven.vn/avatar/123/avatar.webp',
  })
  @IsOptional()
  @ValidateIf((o) => o.avatar !== '' && o.avatar !== null)
  @IsString()
  @Matches(
    /^https:\/\/(cdn\.vunven\.vn|lh3\.googleusercontent\.com|www\.gravatar\.com|gravatar\.com)\//,
    {
      message: 'Avatar URL must be from cdn.vunven.vn or trusted sources only',
    },
  )
  @MaxLength(500)
  avatar?: string;

  @ApiPropertyOptional({
    description: 'Phone number',
    example: '0901234567',
  })
  @IsOptional()
  @ValidateIf((o) => o.phone !== '' && o.phone !== null)
  @IsString()
  @Matches(/^[0-9]{10,11}$/, { message: 'Invalid phone number format' })
  phone?: string;

  // M9: Bank fields removed — use /bank-accounts endpoints instead
}
