import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiResponseDto } from '@common/dto/api-response.dto';
import { Roles } from '@modules/auth/decorators/roles.decorator';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import {
  AdminModerationReportsQueryDto,
  AdminUpdateModerationReportDto,
  AdminUserBlocksQueryDto,
} from './dto/admin-moderation.dto';
import { ModerationService } from './moderation.service';

@ApiTags('Admin - Moderation')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin', 'staff', 'support')
@Controller('admin/moderation')
export class AdminModerationController {
  constructor(private readonly moderationService: ModerationService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Get moderation queue stats' })
  async getStats() {
    return ApiResponseDto.success(await this.moderationService.getAdminStats());
  }

  @Get('reports')
  @ApiOperation({ summary: 'List UGC reports for moderation queue' })
  async getReports(@Query() query: AdminModerationReportsQueryDto) {
    return ApiResponseDto.success(
      await this.moderationService.getAdminReports(query),
    );
  }

  @Put('reports/:id')
  @ApiOperation({ summary: 'Update moderation report status' })
  async updateReport(
    @Param('id', ParseIntPipe) reportId: number,
    @Body() dto: AdminUpdateModerationReportDto,
    @Req() req: any,
  ) {
    const report = await this.moderationService.updateAdminReport(
      reportId,
      dto,
      req.user.userId,
    );
    return ApiResponseDto.success(report, 'Đã cập nhật báo cáo');
  }

  @Get('blocks')
  @ApiOperation({ summary: 'List user blocks across the platform' })
  async getBlocks(@Query() query: AdminUserBlocksQueryDto) {
    return ApiResponseDto.success(
      await this.moderationService.getAdminUserBlocks(query),
    );
  }

  @Delete('blocks/:id')
  @ApiOperation({ summary: 'Remove a user block by block id' })
  async removeBlock(@Param('id', ParseIntPipe) blockId: number) {
    await this.moderationService.removeAdminUserBlock(blockId);
    return ApiResponseDto.success(null, 'Đã xoá block');
  }
}
