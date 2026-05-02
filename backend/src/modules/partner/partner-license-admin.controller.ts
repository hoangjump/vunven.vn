import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { PartnerLicenseService } from './partner-license.service';
import {
  GenerateLicensesDto,
  ExtendLicenseDto,
  RevokeLicenseDto,
} from './dto/generate-licenses.dto';

@ApiTags('Admin - Partner Extension')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin')
@Controller('admin/partner/extension')
export class PartnerLicenseAdminController {
  constructor(private readonly licenseService: PartnerLicenseService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Extension license dashboard stats' })
  async getDashboard() {
    const stats = await this.licenseService.getDashboardStats();
    return { success: true, data: stats };
  }

  @Get('plans')
  @ApiOperation({ summary: 'List all plans' })
  async getPlans() {
    const plans = await this.licenseService.getPlans();
    return { success: true, data: plans };
  }

  @Get('keys')
  @ApiOperation({ summary: 'List license keys' })
  async getKeys(
    @Query('status') status?: string,
    @Query('tier') tier?: string,
    @Query('batchId') batchId?: string,
    @Query('userId') userId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const result = await this.licenseService.getKeys({
      status,
      tier,
      batchId,
      userId: userId ? Number(userId) : undefined,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
    });
    return { success: true, data: result };
  }

  @Post('keys/generate')
  @ApiOperation({ summary: 'Generate batch of license keys' })
  async generateKeys(
    @CurrentUser() user: User,
    @Body() dto: GenerateLicensesDto,
  ) {
    const keys = await this.licenseService.generateKeys(
      dto.tier,
      dto.count,
      user.userId,
      dto.billingCycle || 'monthly',
      dto.notes,
    );
    return {
      success: true,
      data: { keys, count: keys.length },
      message: `Đã tạo ${keys.length} key`,
    };
  }

  @Put('keys/:id/revoke')
  @ApiOperation({ summary: 'Revoke a license key' })
  async revokeKey(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RevokeLicenseDto,
  ) {
    const result = await this.licenseService.revokeKey(id, dto.reason);
    return { success: true, data: result, message: 'Đã thu hồi key' };
  }

  @Put('keys/:id/extend')
  @ApiOperation({ summary: 'Extend license expiry' })
  async extendKey(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ExtendLicenseDto,
  ) {
    const result = await this.licenseService.extendKey(id, dto.days);
    return {
      success: true,
      data: result,
      message: `Đã gia hạn ${dto.days} ngày`,
    };
  }

  @Post('users/:userId/activate')
  @ApiOperation({
    summary: 'Auto-activate plan for user (after payment or manual)',
  })
  async autoActivate(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() body: { planCode: string; billingCycle?: string },
  ) {
    const result = await this.licenseService.autoActivateForUser(
      userId,
      body.planCode,
      body.billingCycle || 'monthly',
    );
    return {
      success: true,
      data: result,
      message: result.extended
        ? `Đã gia hạn ${result.displayName} cho user ${userId}`
        : `Đã kích hoạt ${result.displayName} cho user ${userId}`,
    };
  }

  @Get('usage')
  @ApiOperation({ summary: 'Extension usage analytics' })
  async getUsage(
    @Query('userId') userId?: string,
    @Query('action') action?: string,
    @Query('days') days?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const result = await this.licenseService.getUsageStats({
      userId: userId ? Number(userId) : undefined,
      action,
      days: days ? Number(days) : 7,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 50,
    });
    return { success: true, data: result };
  }
}
