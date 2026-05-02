import { IsString, IsIn, IsOptional, IsUrl } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SubscribeDto {
  @ApiProperty({
    description: 'Gói đăng ký',
    enum: ['pro', 'ultra'],
    example: 'pro',
  })
  @IsString()
  @IsIn(['pro', 'ultra'])
  tier: 'pro' | 'ultra';

  @ApiPropertyOptional({
    description: 'URL trả về sau khi thanh toán thành công',
  })
  @IsOptional()
  @IsUrl()
  returnUrl?: string;

  @ApiPropertyOptional({ description: 'URL trả về sau khi hủy thanh toán' })
  @IsOptional()
  @IsUrl()
  cancelUrl?: string;

  @ApiPropertyOptional({ description: 'Mã giảm giá' })
  @IsOptional()
  @IsString()
  voucherCode?: string;
}
