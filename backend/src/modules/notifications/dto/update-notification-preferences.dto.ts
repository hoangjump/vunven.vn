import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Single preference item in the update request
 */
export class UpdatePreferenceItemDto {
  @ApiPropertyOptional({ description: 'Enable in-app notifications' })
  @IsOptional()
  @IsBoolean()
  inAppEnabled?: boolean;

  @ApiPropertyOptional({ description: 'Enable Telegram notifications' })
  @IsOptional()
  @IsBoolean()
  telegramEnabled?: boolean;

  @ApiPropertyOptional({ description: 'Enable Messenger notifications' })
  @IsOptional()
  @IsBoolean()
  messengerEnabled?: boolean;
}

/**
 * DTO for updating notification preferences
 * Keys: cashback | withdrawal | system | promotion
 */
export class UpdateNotificationPreferencesDto {
  @ApiPropertyOptional({ type: UpdatePreferenceItemDto })
  @IsOptional()
  cashback?: UpdatePreferenceItemDto;

  @ApiPropertyOptional({ type: UpdatePreferenceItemDto })
  @IsOptional()
  withdrawal?: UpdatePreferenceItemDto;

  @ApiPropertyOptional({ type: UpdatePreferenceItemDto })
  @IsOptional()
  system?: UpdatePreferenceItemDto;

  @ApiPropertyOptional({ type: UpdatePreferenceItemDto })
  @IsOptional()
  promotion?: UpdatePreferenceItemDto;
}
