import { IsString, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Messenger Webhook Entry DTO
 */
class MessengerSender {
  @ApiProperty()
  id: string;
}

class MessengerRecipient {
  @ApiProperty()
  id: string;
}

class MessengerMessage {
  @ApiPropertyOptional()
  mid?: string;

  @ApiPropertyOptional()
  text?: string;

  @ApiPropertyOptional()
  quick_reply?: {
    payload: string;
  };

  @ApiPropertyOptional()
  attachments?: any[];
}

class MessengerPostback {
  @ApiProperty()
  payload: string;

  @ApiPropertyOptional()
  title?: string;
}

class MessengerAccountLinking {
  @ApiProperty()
  status: 'linked' | 'unlinked';

  @ApiPropertyOptional()
  authorization_code?: string;
}

export class MessagingEvent {
  @ApiProperty()
  sender: MessengerSender;

  @ApiProperty()
  recipient: MessengerRecipient;

  @ApiPropertyOptional()
  timestamp?: number;

  @ApiPropertyOptional()
  message?: MessengerMessage;

  @ApiPropertyOptional()
  postback?: MessengerPostback;

  @ApiPropertyOptional()
  account_linking?: MessengerAccountLinking;

  @ApiPropertyOptional()
  optin?: any;

  @ApiPropertyOptional()
  referral?: any;
}

class MessengerEntry {
  @ApiProperty()
  id: string;

  @ApiProperty()
  time: number;

  @ApiProperty({ type: [MessagingEvent] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MessagingEvent)
  messaging: MessagingEvent[];
}

/**
 * Messenger Webhook DTO
 */
export class MessengerWebhookDto {
  @ApiProperty()
  @IsString()
  object: string;

  @ApiProperty({ type: [MessengerEntry] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MessengerEntry)
  entry: MessengerEntry[];
}

/**
 * Messenger Verify Webhook DTO
 */
export class MessengerVerifyWebhookDto {
  @ApiProperty({ name: 'hub.mode' })
  @IsString()
  'hub.mode': string;

  @ApiProperty({ name: 'hub.verify_token' })
  @IsString()
  'hub.verify_token': string;

  @ApiProperty({ name: 'hub.challenge' })
  @IsString()
  'hub.challenge': string;
}
