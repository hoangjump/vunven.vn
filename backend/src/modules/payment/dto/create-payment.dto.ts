import {
  IsInt,
  IsString,
  IsOptional,
  IsEnum,
  Min,
  IsNotEmpty,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePaymentDto {
  @ApiProperty({ description: 'Số tiền thanh toán (VNĐ)', example: 100000 })
  @IsInt()
  @Min(1000)
  amount: number;

  @ApiProperty({
    description: 'Mô tả giao dịch',
    example: 'Nạp 100.000đ vào tài khoản',
  })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiPropertyOptional({
    description: 'Loại thanh toán',
    enum: ['NAP_TIEN', 'MUA_XU', 'DICH_VU', 'PARTNER_SUB'],
    default: 'NAP_TIEN',
  })
  @IsEnum(['NAP_TIEN', 'MUA_XU', 'DICH_VU', 'PARTNER_SUB'])
  @IsOptional()
  paymentType?: 'NAP_TIEN' | 'MUA_XU' | 'DICH_VU' | 'PARTNER_SUB';

  @ApiPropertyOptional({ description: 'ID tham chiếu (nếu có)', example: 123 })
  @IsInt()
  @IsOptional()
  referenceId?: number;

  @ApiPropertyOptional({
    description: 'Loại tham chiếu',
    example: 'withdrawal',
  })
  @IsString()
  @IsOptional()
  referenceType?: string;

  @ApiPropertyOptional({
    description: 'URL trả về sau khi thanh toán thành công',
  })
  @IsString()
  @IsOptional()
  returnUrl?: string;

  @ApiPropertyOptional({ description: 'URL trả về sau khi hủy thanh toán' })
  @IsString()
  @IsOptional()
  cancelUrl?: string;
}

export class WebhookDto {
  @ApiProperty({ description: 'Mã giao dịch từ PayOS' })
  orderCode: string;

  @ApiProperty({ description: 'Số tiền', example: 100000 })
  amount: number;

  @ApiProperty({ description: 'Trạng thái thanh toán' })
  status: string;

  @ApiProperty({ description: 'Mã giao dịch ngân hàng' })
  transactionCode: string;

  @ApiProperty({ description: 'Chữ ký xác thực' })
  signature: string;

  @ApiProperty({ description: 'Dữ liệu bổ sung' })
  data?: Record<string, unknown>;
}
