import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Req,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { GsheetsService } from './gsheets.service';
import { GetSheetDto } from './dto/get-sheet.dto';
import { SubmitSheetDto, SubmitSheetPublicDto } from './dto/submit-sheet.dto';
import { ApiResponseDto } from '@common/dto/api-response.dto';

@ApiTags('gsheets')
@Controller('gsheets')
export class GsheetsController {
  private readonly logger = new Logger(GsheetsController.name);

  constructor(private readonly gsheetsService: GsheetsService) {}

  @Get('data')
  @ApiOperation({
    summary: 'Đọc dữ liệu từ Google Sheet (token = API token VunVen)',
  })
  async getData(@Query() query: GetSheetDto) {
    const result = await this.gsheetsService.getData(
      query.scriptUrl,
      query.token,
      query.sheetName,
      query.limit || 100,
    );
    return ApiResponseDto.success({
      ...result,
      meta: {
        total: result.total,
        cachedAt: result.cachedAt,
        stale: result.stale || false,
      },
    });
  }

  @Get('data-public')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({
    summary: 'Đọc dữ liệu từ Google Sheet (public, 30 req/phút)',
  })
  async getDataPublic(@Query() query: GetSheetDto) {
    const result = await this.gsheetsService.getDataPublic(
      query.scriptUrl,
      query.token,
      query.sheetName,
      query.limit || 100,
    );
    return ApiResponseDto.success({
      ...result,
      meta: {
        total: result.total,
        cachedAt: result.cachedAt,
        stale: result.stale || false,
      },
    });
  }

  @Post('submit')
  @ApiOperation({
    summary: 'Ghi dữ liệu vào Google Sheet (token = API token VunVen)',
  })
  async submit(@Body() dto: SubmitSheetDto) {
    const result = await this.gsheetsService.submit(
      dto.scriptUrl,
      dto.token,
      dto.fields,
      dto.sheetName,
    );
    return ApiResponseDto.success(result, 'Ghi dữ liệu thành công');
  }

  @Post('submit-public')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary: 'Ghi dữ liệu (public form, 10 req/phút, token = API token VunVen)',
  })
  async submitPublic(@Body() dto: SubmitSheetPublicDto, @Req() req: any) {
    const ip = req.ip || req.headers['x-forwarded-for'] || '';
    this.logger.log(`GSheets public submit: formId=${dto.formId}, ip=${ip}`);
    const result = await this.gsheetsService.submitPublic(
      dto.scriptUrl,
      dto.token,
      dto.fields,
      dto.sheetName,
    );
    return ApiResponseDto.success(result, 'Ghi dữ liệu thành công');
  }
}
