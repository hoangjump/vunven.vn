import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

export class GenerateTikiLinkDto {
  @ApiProperty({
    example: 'https://tiki.vn/san-pham-p123.html?spid=456',
    description: 'Link Tiki gốc do người dùng nhập',
  })
  @IsString()
  @Matches(/^https?:\/\/([^/]+\.)?tiki\.vn(\/|$)/i, {
    message: 'Link phải là URL tiki.vn hợp lệ',
  })
  originalLink: string;
}
