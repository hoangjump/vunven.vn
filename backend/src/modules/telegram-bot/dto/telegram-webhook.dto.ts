import { IsBoolean, IsString, IsNumber, IsNotEmpty } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Telegram User DTO
 */
class TelegramUser {
  @ApiProperty()
  id: number;

  @ApiPropertyOptional()
  is_bot?: boolean;

  @ApiPropertyOptional()
  first_name?: string;

  @ApiPropertyOptional()
  last_name?: string;

  @ApiPropertyOptional()
  username?: string;

  @ApiPropertyOptional()
  language_code?: string;
}

/**
 * Telegram Chat DTO
 */
class TelegramChat {
  @ApiProperty()
  id: number;

  @ApiProperty()
  type: 'private' | 'group' | 'supergroup' | 'channel';

  @ApiPropertyOptional()
  title?: string;

  @ApiPropertyOptional()
  username?: string;

  @ApiPropertyOptional()
  first_name?: string;

  @ApiPropertyOptional()
  last_name?: string;
}

/**
 * Telegram Message DTO
 */
class TelegramMessage {
  @ApiProperty()
  message_id: number;

  @ApiProperty()
  from: TelegramUser;

  @ApiProperty()
  chat: TelegramChat;

  @ApiProperty()
  date: number;

  @ApiPropertyOptional()
  text?: string;

  @ApiPropertyOptional()
  entities?: any[];
}

/**
 * Telegram Callback Query DTO
 */
class TelegramCallbackQuery {
  @ApiProperty()
  id: string;

  @ApiProperty()
  from: TelegramUser;

  @ApiPropertyOptional()
  message?: TelegramMessage;

  @ApiPropertyOptional()
  inline_message_id?: string;

  @ApiProperty()
  chat_instance: string;

  @ApiPropertyOptional()
  data?: string;
}

/**
 * Telegram Webhook Update DTO
 */
export class TelegramWebhookDto {
  @ApiProperty()
  @IsNumber()
  update_id: number;

  @ApiPropertyOptional()
  message?: TelegramMessage;

  @ApiPropertyOptional()
  edited_message?: TelegramMessage;

  @ApiPropertyOptional()
  callback_query?: TelegramCallbackQuery;
}

/**
 * Verify Telegram Code DTO
 */
export class VerifyTelegramCodeDto {
  @ApiProperty({ description: 'The link code from Telegram bot' })
  @IsString()
  @IsNotEmpty({ message: 'Mã liên kết không được để trống' })
  code: string;
}

export class UpdateWithdrawalOtpSettingsDto {
  @ApiProperty({ description: 'Enable or disable withdrawal OTP requirement' })
  @IsBoolean()
  enabled: boolean;
}
