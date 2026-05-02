import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  UseGuards,
  Req,
  ParseIntPipe,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';
import { UserDevicesService } from './user-devices.service';
import { RegisterDeviceDto, UpdatePushTokenDto } from './dto/user-device.dto';

@Controller('user-devices')
export class UserDevicesController {
  constructor(private readonly service: UserDevicesService) {}

  private getCurrentUserId(req: any): number {
    const rawUserId = req.user?.userId ?? req.user?.sub ?? req.user?.id;
    const userId = Number(rawUserId);
    if (!Number.isFinite(userId) || userId <= 0) {
      throw new UnauthorizedException('Không xác định được người dùng');
    }
    return userId;
  }

  // ══════════════════════════════════════════════════════════
  // USER ENDPOINTS
  // ══════════════════════════════════════════════════════════

  /**
   * POST /user-devices/register — Register or update a device
   */
  @Post('register')
  @UseGuards(JwtAuthGuard)
  async registerDevice(@Req() req: any, @Body() dto: RegisterDeviceDto) {
    const ip = req.ip || req.connection?.remoteAddress;
    const device = await this.service.registerDevice(this.getCurrentUserId(req), dto, ip);
    return { success: true, data: device };
  }

  /**
   * GET /user-devices/my — Get all my devices
   */
  @Get('my')
  @UseGuards(JwtAuthGuard)
  async getMyDevices(@Req() req: any) {
    const devices = await this.service.getUserDevices(this.getCurrentUserId(req));
    return { success: true, data: devices };
  }

  /**
   * PUT /user-devices/:deviceId/push-token — Update push token
   */
  @Put(':deviceId/push-token')
  @UseGuards(JwtAuthGuard)
  async updatePushToken(
    @Req() req: any,
    @Param('deviceId') deviceId: string,
    @Body() dto: UpdatePushTokenDto,
  ) {
    await this.service.updatePushToken(this.getCurrentUserId(req), deviceId, dto);
    return { success: true, message: 'Đã cập nhật push token' };
  }

  /**
   * PUT /user-devices/:deviceId/trust — Trust a device
   */
  @Put(':deviceId/trust')
  @UseGuards(JwtAuthGuard)
  async trustDevice(@Req() req: any, @Param('deviceId') deviceId: string) {
    await this.service.trustDevice(this.getCurrentUserId(req), deviceId);
    return { success: true, message: 'Đã tin tưởng thiết bị' };
  }

  /**
   * Put /user-devices/:deviceId/untrust — Revoke trust
   */
  @Put(':deviceId/untrust')
  @UseGuards(JwtAuthGuard)
  async untrustDevice(@Req() req: any, @Param('deviceId') deviceId: string) {
    await this.service.untrustDevice(this.getCurrentUserId(req), deviceId);
    return { success: true, message: 'Đã huỷ tin tưởng thiết bị' };
  }

  /**
   * DELETE /user-devices/:deviceId — Remove a device
   */
  @Delete(':deviceId')
  @UseGuards(JwtAuthGuard)
  async removeDevice(@Req() req: any, @Param('deviceId') deviceId: string) {
    await this.service.removeDevice(this.getCurrentUserId(req), deviceId);
    return { success: true, message: 'Đã xoá thiết bị' };
  }

  /**
   * POST /user-devices/:deviceId/logout — Clear push token on logout
   */
  @Post(':deviceId/logout')
  @UseGuards(JwtAuthGuard)
  async logoutDevice(@Req() req: any, @Param('deviceId') deviceId: string) {
    await this.service.clearPushToken(this.getCurrentUserId(req), deviceId);
    return { success: true, message: 'Đã đăng xuất thiết bị' };
  }

  // ══════════════════════════════════════════════════════════
  // ADMIN ENDPOINTS
  // ══════════════════════════════════════════════════════════

  /**
   * GET /user-devices/admin/stats — Device stats
   */
  @Get('admin/stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'support')
  async getStats() {
    const stats = await this.service.getStats();
    return { success: true, data: stats };
  }

  @Get('admin/users/:userId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'support')
  async getAdminUserDevices(@Param('userId', ParseIntPipe) userId: number) {
    const devices = await this.service.getAdminUserDevices(userId);
    return {
      success: true,
      data: devices.map((device) => ({
        id: device.id,
        userId: device.userId,
        brand: device.brand,
        sourceApp: device.sourceApp,
        deviceId: device.deviceId,
        deviceName: device.deviceName,
        deviceType: device.deviceType,
        platform: device.platform,
        browser: device.browser,
        os: device.os,
        appVersion: device.appVersion,
        hasPushToken: !!device.pushToken,
        pushProvider: device.pushProvider,
        isTrusted: device.isTrusted,
        trustedAt: device.trustedAt,
        lastIp: device.lastIp,
        lastActiveAt: device.lastActiveAt,
        createdAt: device.createdAt,
        updatedAt: device.updatedAt,
      })),
    };
  }

  @Put('admin/:id/trust')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'support')
  async adminTrustDevice(@Param('id', ParseIntPipe) id: number) {
    await this.service.adminTrustDevice(id);
    return { success: true, message: 'Đã tin tưởng thiết bị' };
  }

  @Put('admin/:id/untrust')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'support')
  async adminUntrustDevice(@Param('id', ParseIntPipe) id: number) {
    await this.service.adminUntrustDevice(id);
    return { success: true, message: 'Đã huỷ tin tưởng thiết bị' };
  }

  @Delete('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'support')
  async adminRemoveDevice(@Param('id', ParseIntPipe) id: number) {
    await this.service.adminRemoveDevice(id);
    return { success: true, message: 'Đã xoá thiết bị' };
  }

  @Post('admin/users/:userId/revoke-all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'support')
  async adminRevokeUserDevices(@Param('userId', ParseIntPipe) userId: number) {
    const count = await this.service.adminRevokeUserDevices(userId);
    return {
      success: true,
      message: 'Đã thu hồi push token/trust của thiết bị',
      data: { count },
    };
  }
}
