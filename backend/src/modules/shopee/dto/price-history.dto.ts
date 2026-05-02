import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class PriceHistoryDto {
  @ApiProperty({ description: 'URL sản phẩm Shopee/Lazada/Tiki' })
  @IsString()
  @IsNotEmpty()
  url: string;
}
