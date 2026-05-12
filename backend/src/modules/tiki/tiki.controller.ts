import { Body, Controller, Post, Request, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { GenerateTikiLinkDto } from './dto/generate-tiki-link.dto';
import { TikiService } from './tiki.service';

@ApiTags('Tiki')
@ApiBearerAuth()
@Controller('tiki')
@UseGuards(JwtAuthGuard)
export class TikiController {
  constructor(private readonly tikiService: TikiService) {}

  @Post('generate-link')
  @ApiOperation({
    summary: 'Tạo link hoàn tiền Tiki',
    description:
      'User nhập link Tiki gốc, hệ thống tạo Tiki tracking link rồi rút gọn qua VunVen',
  })
  @ApiResponse({
    status: 200,
    description: 'Tạo link Tiki thành công',
    schema: {
      example: {
        success: true,
        shortLink: 'https://vunven.vn/s/abc123',
        trackingLink: 'https://tiki.vn/product?utm_source=tiki-aff',
        originalLink: 'https://tiki.vn/product-p123.html',
        code: 'VUNVENREF123451',
        sequence: 1,
        message: 'Tạo link Tiki hoàn tiền thành công!',
      },
    },
  })
  async generateLink(@Request() req, @Body() dto: GenerateTikiLinkDto) {
    return this.tikiService.generateLink(req.user, dto.originalLink);
  }
}
