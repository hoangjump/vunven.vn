import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNumber,
  IsOptional,
  IsString,
  Min,
  Max,
  IsEnum,
} from 'class-validator';
import { Type } from 'class-transformer';

/**
 * DTO: Rút hạt gạo ra tiền
 */
export class WithdrawCoinsDto {
  @ApiProperty({ description: 'Số hạt gạo muốn rút', example: 2500 })
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  coins: number;

  @ApiProperty({ description: 'Phương thức rút', enum: ['bank', 'momo'] })
  @IsEnum(['bank', 'momo'], {
    message: 'Phương thức rút chỉ chấp nhận: bank, momo',
  })
  method: 'bank' | 'momo';

  @ApiPropertyOptional({
    description: 'ID tài khoản ngân hàng (nếu method = bank)',
  })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  bankAccountId?: number;

  @ApiPropertyOptional({
    description: 'Số điện thoại MoMo (nếu method = momo)',
  })
  @IsOptional()
  @IsString()
  momoPhone?: string;

  @ApiPropertyOptional({
    description: 'Tên tài khoản MoMo (nếu method = momo)',
  })
  @IsOptional()
  @IsString()
  momoName?: string;
}

/**
 * DTO: Cộng hạt gạo cho user (admin/system)
 */
export class AddCoinsDto {
  @ApiProperty({ description: 'Số hạt gạo cộng thêm', example: 100 })
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  coins: number;

  @ApiProperty({
    description: 'Loại giao dịch',
    enum: ['bonus', 'adjustment', 'referral', 'referee'],
  })
  @IsEnum(['bonus', 'adjustment', 'referral', 'referee'])
  type: 'bonus' | 'adjustment' | 'referral' | 'referee';

  @ApiPropertyOptional({ description: 'Mô tả' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    description: 'Loại tham chiếu (cashback, referral_earning...)',
  })
  @IsOptional()
  @IsString()
  referenceType?: string;

  @ApiPropertyOptional({ description: 'ID tham chiếu' })
  @IsOptional()
  @IsString()
  referenceId?: string;
}

/**
 * DTO: Trừ hạt gạo từ user (admin)
 */
export class DeductCoinsDto {
  @ApiProperty({ description: 'Số hạt gạo trừ', example: 100 })
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  coins: number;

  @ApiProperty({ description: 'Lý do trừ' })
  @IsString()
  reason: string;
}

/**
 * DTO: Chuyển đổi cashback VND sang hạt gạo
 */
export class ConvertCashbackDto {
  @ApiProperty({ description: 'Số tiền VND từ cashback', example: 12800 })
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  vndAmount: number;

  @ApiProperty({ description: 'ID giao dịch cashback gốc' })
  @IsString()
  transactionId: string;

  @ApiPropertyOptional({ description: 'Mô tả' })
  @IsOptional()
  @IsString()
  description?: string;
}

/**
 * DTO: Cập nhật config tỷ giá (Admin)
 */
export class UpdateCoinConfigDto {
  @ApiPropertyOptional({ description: 'Tỷ giá nhận hạt gạo từ cashback' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  cashbackRate?: number;

  @ApiPropertyOptional({ description: 'Tỷ giá rút hạt gạo → Tiền' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  withdrawRate?: number;

  @ApiPropertyOptional({ description: 'Tỷ giá đổi hạt gạo → Voucher' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  voucherRate?: number;

  @ApiPropertyOptional({ description: 'Số hạt gạo tối thiểu để rút' })
  @IsOptional()
  @IsNumber()
  @Min(100)
  @Type(() => Number)
  minWithdrawCoins?: number;

  @ApiPropertyOptional({ description: '% hoa hồng cho platform (0-100)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  @Type(() => Number)
  platformCommissionPercent?: number;

  @ApiPropertyOptional({ description: '% hoa hồng cho user (0-100)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  @Type(() => Number)
  userCommissionPercent?: number;

  @ApiPropertyOptional({ description: 'hạt gạo thưởng khi giới thiệu' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  referralBonusCoins?: number;

  @ApiPropertyOptional({ description: 'hạt gạo thưởng cho người được giới thiệu' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  refereeBonusCoins?: number;
}

/**
 * DTO: Query lịch sử giao dịch hạt gạo
 */
export class CoinTransactionQueryDto {
  @ApiPropertyOptional({ description: 'Loại giao dịch' })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiPropertyOptional({ description: 'Số trang', default: 1 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Số lượng/trang', default: 20 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  @Type(() => Number)
  limit?: number = 20;
}
