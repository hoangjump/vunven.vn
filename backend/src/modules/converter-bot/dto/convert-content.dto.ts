import { IsString, IsNotEmpty, IsOptional, IsNumber } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ConvertContentDto {
  @ApiProperty({ description: 'Nội dung chứa link Shopee cần chuyển đổi' })
  @IsString()
  @IsNotEmpty({ message: 'content không được để trống' })
  content: string;

  @ApiPropertyOptional({
    description: 'User ID để track KPI (mặc định = 2 admin)',
  })
  @IsOptional()
  @IsNumber()
  userId?: number;
}
