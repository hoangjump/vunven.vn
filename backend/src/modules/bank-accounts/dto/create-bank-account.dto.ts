import {
  IsString,
  IsNotEmpty,
  IsBoolean,
  IsOptional,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO for creating a new bank account
 */
export class CreateBankAccountDto {
  @ApiProperty({
    description: 'Bank code from VietQR (e.g., VCB, TCB, MB)',
    example: 'TCB',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  bankCode: string;

  @ApiProperty({
    description: 'Full bank name',
    example: 'Ngân hàng TMCP Kỹ thương Việt Nam',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  bankName: string;

  @ApiProperty({ description: 'Short bank name', example: 'Techcombank' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  bankShortName: string;

  @ApiPropertyOptional({
    description: 'Bank logo URL',
    example: 'https://cdn.vietqr.io/img/TCB.png',
  })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  bankLogo?: string;

  @ApiProperty({ description: 'Account number', example: '9339996927' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  accountNumber: string;

  @ApiProperty({
    description: 'Account holder name (uppercase)',
    example: 'VU VAN HOANG',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  accountHolderName: string;

  @ApiPropertyOptional({
    description: 'Set as default account',
    default: false,
  })
  @IsBoolean()
  @IsOptional()
  isDefault?: boolean;
}
