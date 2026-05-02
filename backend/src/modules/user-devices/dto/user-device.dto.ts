import {
  IsString,
  IsOptional,
  IsEnum,
  IsBoolean,
  MaxLength,
} from 'class-validator';

export enum DeviceType {
  MOBILE = 'mobile',
  DESKTOP = 'desktop',
  TABLET = 'tablet',
  EXTENSION = 'extension',
  UNKNOWN = 'unknown',
}

export enum DevicePlatform {
  IOS = 'ios',
  ANDROID = 'android',
  WEB = 'web',
  CHROME_EXTENSION = 'chrome_extension',
}

export enum PushProvider {
  FCM = 'fcm',
  APNS = 'apns',
  TELEGRAM = 'telegram',
  WEB_PUSH = 'web_push',
}

/** Register or update a device */
export class RegisterDeviceDto {
  @IsString()
  @MaxLength(255)
  deviceId: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  deviceName?: string;

  @IsOptional()
  @IsEnum(DeviceType)
  deviceType?: DeviceType;

  @IsOptional()
  @IsEnum(DevicePlatform)
  platform?: DevicePlatform;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  browser?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  os?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  appVersion?: string;

  @IsOptional()
  @IsString()
  pushToken?: string;

  @IsOptional()
  @IsEnum(PushProvider)
  pushProvider?: PushProvider;
}

/** Update push token only */
export class UpdatePushTokenDto {
  @IsString()
  pushToken: string;

  @IsEnum(PushProvider)
  pushProvider: PushProvider;
}
