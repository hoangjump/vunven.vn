import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiResponseDto } from '@common/dto/api-response.dto';
import { Roles } from '@modules/auth/decorators/roles.decorator';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { OpsService } from './ops.service';

@ApiTags('Admin - Ops')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin', 'admin', 'staff', 'support', 'moderator')
@Controller('admin/ops')
export class OpsController {
  constructor(private readonly opsService: OpsService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Get operations overview queues and risk counters' })
  async getOverview(@Req() req: any) {
    await this.opsService.assertPermission(req.user, [
      'moderation',
      'support_tickets',
      'user_risk',
      'security_read',
      'privacy_read',
    ]);
    return ApiResponseDto.success(await this.opsService.getOverview());
  }

  @Get('data-inventory')
  @ApiOperation({ summary: 'Get user lifecycle data inventory' })
  async getDataInventory(@Req() req: any) {
    await this.opsService.assertPermission(req.user, ['privacy_read']);
    return ApiResponseDto.success(this.opsService.getDataInventory());
  }

  @Get('risk/users')
  @ApiOperation({ summary: 'Get risky users queue' })
  async getRiskUsers(@Query('limit') limit: string | undefined, @Req() req: any) {
    await this.opsService.assertPermission(req.user, ['user_risk']);
    return ApiResponseDto.success(
      await this.opsService.getRiskUsers(limit ? Number(limit) : 50),
    );
  }

  @Get('security-queue')
  @ApiOperation({ summary: 'Get unresolved security queue for ops triage' })
  async getSecurityQueue(@Query('limit') limit: string | undefined, @Req() req: any) {
    await this.opsService.assertPermission(req.user, ['security_read']);
    return ApiResponseDto.success(
      await this.opsService.getSecurityQueue(limit ? Number(limit) : 20),
    );
  }

  @Post('users/:id/revoke-sessions')
  @ApiOperation({ summary: 'Revoke all active sessions for a user from Ops Center' })
  async revokeUserSessions(
    @Param('id', ParseIntPipe) id: number,
    @Body('reason') reason: string | undefined,
    @Req() req: any,
  ) {
    await this.opsService.assertPermission(req.user, ['user_risk', 'security_write']);
    return ApiResponseDto.success(
      await this.opsService.revokeUserSessions(id, req.user, reason, {
        ipAddress: req.ip,
        userAgent: req.headers?.['user-agent'],
      }),
      'Đã thu hồi phiên đăng nhập của user',
    );
  }

  @Get('users/:id/summary')
  @ApiOperation({ summary: 'Get User 360 operational summary' })
  async getUserSummary(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    await this.opsService.assertPermission(req.user, ['user_risk']);
    return ApiResponseDto.success(
      await this.opsService.getUserSummary(id, req.user?.role),
    );
  }

  @Get('users/:id/timeline')
  @ApiOperation({ summary: 'Get User 360 operational timeline' })
  async getUserTimeline(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    await this.opsService.assertPermission(req.user, ['user_risk']);
    return ApiResponseDto.success(await this.opsService.getUserTimeline(id));
  }
}
