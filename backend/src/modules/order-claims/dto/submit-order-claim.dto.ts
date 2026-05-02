import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsIn,
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';
import { Transform } from 'class-transformer';

/** Regex per platform — case-insensitive */
const ORDER_SN_PATTERNS: Record<string, RegExp> = {
  shopee: /^[A-Z0-9]{10,30}$/i,
  lazada: /^[A-Z0-9\-]{5,50}$/i,
  tiktok: /^[A-Za-z0-9]{10,50}$/i,
};

@ValidatorConstraint({ name: 'orderSnByPlatform', async: false })
export class OrderSnByPlatformValidator implements ValidatorConstraintInterface {
  validate(orderSn: string, args: ValidationArguments) {
    const dto = args.object as SubmitOrderClaimDto;
    const platform = dto.platform || 'shopee';
    const pattern = ORDER_SN_PATTERNS[platform] || ORDER_SN_PATTERNS.shopee;
    return pattern.test(orderSn);
  }

  defaultMessage(args: ValidationArguments) {
    const dto = args.object as SubmitOrderClaimDto;
    const platform = dto.platform || 'shopee';
    return `Mã đơn hàng không hợp lệ cho ${platform}`;
  }
}

export class SubmitOrderClaimDto {
  @IsString()
  @IsNotEmpty({ message: 'Mã đơn hàng không được để trống' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @Validate(OrderSnByPlatformValidator)
  orderSn: string;

  @IsString()
  @IsOptional()
  @IsIn(['shopee', 'lazada', 'tiktok'], {
    message: 'Platform phải là shopee, lazada hoặc tiktok',
  })
  platform?: 'shopee' | 'lazada' | 'tiktok';

  @IsString()
  @IsOptional()
  source?: string;
}
