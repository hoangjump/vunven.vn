import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsNumber, IsEnum } from 'class-validator';

/**
 * Card theme options - matching Make a Wrapped style
 */
export enum WrappedCardTheme {
  SUNRISE = 'sunrise', // Vàng neon như hình mẫu
  BLACK = 'black', // Đen classic
  BLACK_NEW = 'black_new', // Đen mới 2025
  WHITE_NEW = 'white_new', // Trắng minimal
  PURPLE = 'purple', // Tím gradient
  PINK = 'pink', // Hồng
  VUNVEN = 'vunven', // VunVen orange brand
}

/**
 * Shopee Stats Response DTO
 */
export class ShopeeStatsDto {
  @ApiProperty({
    description: 'Tổng tiền đã chi tiêu trên Shopee',
    example: '15.500.000',
  })
  totalSpent: string;

  @ApiProperty({ description: 'Tổng số đơn hàng đã giao', example: 156 })
  totalOrders: number;

  @ApiProperty({ description: 'Tổng số sản phẩm đã mua', example: 423 })
  totalProducts: number;

  @ApiProperty({
    description: 'Tổng tiền tiết kiệm từ mã giảm giá',
    example: '2.350.000',
  })
  totalDiscountSaved: string;

  @ApiProperty({
    description: 'Tổng tiền tiết kiệm (discount + voucher)',
    example: '3.150.000',
  })
  totalSaved: string;

  @ApiProperty({
    description: 'Số tiền hạt gạo thưởng nếu mua qua VunVen (ước tính)',
    example: '1.550.000',
  })
  potentialCashback: string;

  @ApiProperty({
    description: 'Phần trăm hạt gạo thưởng trung bình',
    example: '10%',
  })
  avgCashbackPercent: string;
}

/**
 * Generate Wrapped Card Request DTO
 */
export class GenerateWrappedDto {
  @ApiProperty({ description: 'Tổng tiền đã chi tiêu', example: '15.500.000' })
  @IsString()
  totalSpent: string;

  @ApiProperty({ description: 'Số đơn hàng', example: 156 })
  @IsNumber()
  totalOrders: number;

  @ApiProperty({ description: 'Số sản phẩm', example: 423 })
  @IsNumber()
  totalProducts: number;

  @ApiProperty({
    description: 'Tiền tiết kiệm từ mã giảm giá',
    example: '2.350.000',
  })
  @IsString()
  totalDiscountSaved: string;

  @ApiProperty({ description: 'Tổng tiết kiệm', example: '3.150.000' })
  @IsString()
  totalSaved: string;

  @ApiProperty({
    description: 'Tiền hạt gạo thưởng tiềm năng qua VunVen',
    example: '1.550.000',
  })
  @IsString()
  potentialCashback: string;

  @ApiPropertyOptional({
    description: 'Theme của card',
    enum: WrappedCardTheme,
    default: WrappedCardTheme.SUNRISE,
  })
  @IsOptional()
  @IsEnum(WrappedCardTheme)
  theme?: WrappedCardTheme;

  @ApiPropertyOptional({ description: 'Tên platform', default: 'Shopee' })
  @IsOptional()
  @IsString()
  platform?: string;

  @ApiPropertyOptional({ description: 'Username để hiển thị' })
  @IsOptional()
  @IsString()
  username?: string;

  @ApiPropertyOptional({ description: 'Avatar URL của user' })
  @IsOptional()
  @IsString()
  avatarUrl?: string;
}

/**
 * Wrapped Card Response DTO
 */
export class WrappedCardResponseDto {
  @ApiProperty({ description: 'URL của card image đã generate' })
  imageUrl: string;

  @ApiProperty({ description: 'Base64 encoded image data' })
  imageBase64: string;

  @ApiProperty({ description: 'Theme đã sử dụng' })
  theme: WrappedCardTheme;

  @ApiProperty({
    description: 'HTML source của card (có thể dùng để render client-side)',
  })
  htmlSource: string;
}
