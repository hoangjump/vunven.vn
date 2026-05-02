import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, Matches, IsOptional } from 'class-validator';

export class ActivateLicenseDto {
  @ApiProperty({ description: 'License key', example: 'TVP-ABCD-EF12-GH34' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^TVP-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/, {
    message: 'Key phải có định dạng TVP-XXXX-XXXX-XXXX',
  })
  licenseKey: string;

  @ApiPropertyOptional({ description: 'Device fingerprint' })
  @IsOptional()
  @IsString()
  deviceId?: string;
}

export class DeactivateLicenseDto {
  @ApiProperty({ description: 'Device fingerprint' })
  @IsString()
  @IsNotEmpty()
  deviceId: string;
}

export class VerifyLicenseQueryDto {
  @ApiPropertyOptional({ description: 'Device fingerprint' })
  @IsOptional()
  @IsString()
  deviceId?: string;
}
