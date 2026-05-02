import {
  IsNumber,
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { WithdrawalMethod } from '@common/interfaces';

/**
 * Bank account details
 */
class BankAccountDetails {
  @ApiProperty({ example: 'Vietcombank' })
  @IsString()
  bankName: string;

  @ApiProperty({ example: '0123456789' })
  @IsString()
  bankAccount: string;

  @ApiProperty({ example: 'NGUYEN VAN A' })
  @IsString()
  accountHolder: string;
}

/**
 * PayPal account details
 */
class PaypalDetails {
  @ApiProperty({ example: 'user@example.com' })
  @IsString()
  paypalEmail: string;
}

/**
 * E-wallet details
 */
class EwalletDetails {
  @ApiProperty({ example: 'momo' })
  @IsString()
  ewalletType: string;

  @ApiProperty({ example: '0901234567' })
  @IsString()
  ewalletNumber: string;
}

/**
 * DTO for creating withdrawal request
 */
export class CreateWithdrawalDto {
  @ApiProperty({
    description: 'Withdrawal amount',
    example: 100000,
    minimum: 10000,
  })
  @IsNumber()
  @Min(10000, { message: 'Minimum withdrawal amount is 10,000 VND' })
  amount: number;

  @ApiProperty({
    description: 'Withdrawal method',
    enum: WithdrawalMethod,
    example: WithdrawalMethod.BANK_TRANSFER,
  })
  @IsEnum(WithdrawalMethod)
  method: WithdrawalMethod;

  @ApiProperty({
    description: 'Account details based on method',
  })
  @IsObject()
  accountDetails:
    | BankAccountDetails
    | PaypalDetails
    | EwalletDetails
    | Record<string, string>;

  @ApiPropertyOptional({
    description: 'OTP code for withdrawal confirmation',
    example: '123456',
  })
  @IsOptional()
  @IsString()
  otp?: string;

  @ApiPropertyOptional({
    description: 'OTP code from Telegram (required for withdrawal)',
    example: '123456',
  })
  @IsOptional()
  @IsString()
  otpCode?: string;

  @ApiPropertyOptional({
    description: 'Client-generated idempotency key for withdrawal request',
    example: 'ios-withdrawal-2f2e6bc4-9d40-4f3b-9d90-0c4cf3f63a26',
  })
  @IsOptional()
  @IsString()
  clientRequestId?: string;
}
