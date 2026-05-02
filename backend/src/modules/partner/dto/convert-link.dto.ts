import { IsUrl, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ConvertLinkDto {
  @ApiProperty({
    description: 'URL sản phẩm cần chuyển đổi',
    example: 'https://shopee.vn/product/123',
  })
  @IsUrl()
  url: string;

  @ApiPropertyOptional({
    description: 'Ghi đè platform (tự động nhận diện nếu bỏ trống)',
    example: 'shopee',
  })
  @IsOptional()
  @IsString()
  platform?: string;

  @ApiPropertyOptional({
    description: 'Sub ID 1 — tracking tag',
    example: 'campaign1',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  subId1?: string;

  @ApiPropertyOptional({
    description: 'Sub ID 2 — tracking tag',
    example: 'source1',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  subId2?: string;

  @ApiPropertyOptional({
    description: 'Sub ID 3 — tracking tag',
    example: 'medium1',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  subId3?: string;

  @ApiPropertyOptional({
    description: 'Sub ID 4 — tracking tag',
    example: 'content1',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  subId4?: string;

  @ApiPropertyOptional({
    description: 'Sub ID 5 — tracking tag',
    example: 'term1',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  subId5?: string;
}
