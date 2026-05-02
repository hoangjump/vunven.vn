import { IsString, IsBoolean, IsOptional, MaxLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO for updating an existing bank account
 */
export class UpdateBankAccountDto {
  @ApiPropertyOptional({
    description: 'Bank code from VietQR (e.g., VCB, TCB, MB)',
    example: 'TCB',
  })
  @IsString()
  @IsOptional()
  @MaxLength(20)
  bankCode?: string;

  @ApiPropertyOptional({
    description: 'Full bank name',
    example: 'Ngân hàng TMCP Kỹ thương Việt Nam',
  })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  bankName?: string;

  @ApiPropertyOptional({
    description: 'Short bank name',
    example: 'Techcombank',
  })
  @IsString()
  @IsOptional()
  @MaxLength(50)
  bankShortName?: string;

  @ApiPropertyOptional({
    description: 'Bank logo URL',
    example: 'https://cdn.vietqr.io/img/TCB.png',
  })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  bankLogo?: string;

  @ApiPropertyOptional({ description: 'Account number', example: '9339996927' })
  @IsString()
  @IsOptional()
  @MaxLength(50)
  accountNumber?: string;

  @ApiPropertyOptional({
    description: 'Account holder name (uppercase)',
    example: 'VU VAN HOANG',
  })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  accountHolderName?: string;

  @ApiPropertyOptional({ description: 'Set as default account' })
  @IsBoolean()
  @IsOptional()
  isDefault?: boolean;
}
