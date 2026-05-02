import {
  IsString,
  MinLength,
  MaxLength,
  Matches,
  IsOptional,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePartnerDto {
  @ApiProperty({
    description: 'Nickname (chỉ chữ thường, số, gạch ngang, gạch dưới)',
    example: 'my-shop',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(50)
  @Matches(/^[a-z0-9_-]+$/, {
    message: 'Nickname chỉ được chứa chữ thường, số, gạch ngang và gạch dưới',
  })
  nickname: string;

  @ApiProperty({ description: 'Tên hiển thị', example: 'My Shop' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  displayName: string;

  @ApiPropertyOptional({
    description: 'Mô tả',
    example: 'Shop cashback uy tín',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}
