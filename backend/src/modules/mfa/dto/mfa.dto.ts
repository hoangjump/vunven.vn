import { IsString, IsEnum, IsInt, IsOptional, IsArray } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SetupMfaDto {
  @ApiProperty({
    description: 'MFA type',
    enum: ['totp', 'telegram'],
  })
  @IsEnum(['totp', 'telegram'])
  mfaType: 'totp' | 'telegram';
}

export class VerifyMfaDto {
  @ApiProperty({ description: 'Verification code (6 digits)' })
  @IsString()
  code: string;
}

export class EnableMfaDto {
  @ApiProperty({ description: 'Verification code to confirm enable' })
  @IsString()
  code: string;

  @ApiPropertyOptional({ description: 'MFA type' })
  @IsOptional()
  @IsEnum(['totp', 'telegram'])
  mfaType?: 'totp' | 'telegram';

  @ApiPropertyOptional({ description: 'Backup codes (if regenerating)' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  backupCodes?: string[];
}

export class DisableMfaDto {
  @ApiProperty({ description: 'Verification code to confirm disable' })
  @IsString()
  code: string;
}

export class ValidateMfaDto {
  @ApiProperty({ description: 'User ID' })
  @IsInt()
  userId: number;

  @ApiProperty({ description: 'MFA code' })
  @IsString()
  code: string;

  @ApiPropertyOptional({ description: 'Backup code (if using backup)' })
  @IsOptional()
  @IsString()
  backupCode?: string;
}

export class RegenerateBackupCodesDto {
  @ApiProperty({ description: 'Verification code' })
  @IsString()
  code: string;
}

export class MfaSetupResponseDto {
  @ApiProperty({ description: 'Secret key (for TOTP)' })
  secret: string;

  @ApiProperty({ description: 'QR Code URL (for TOTP)' })
  qrCodeUrl: string;

  @ApiProperty({ description: 'Backup codes' })
  backupCodes: string[];

  @ApiProperty({ description: 'MFA type' })
  mfaType: 'totp' | 'telegram';
}

export class MfaStatusDto {
  @ApiProperty({ description: 'MFA enabled status' })
  isEnabled: boolean;

  @ApiProperty({ description: 'MFA type' })
  mfaType?: 'totp' | 'telegram';

  @ApiProperty({ description: 'Has backup codes' })
  hasBackupCodes: boolean;

  @ApiProperty({ description: 'Verified at' })
  verifiedAt?: Date;
}
