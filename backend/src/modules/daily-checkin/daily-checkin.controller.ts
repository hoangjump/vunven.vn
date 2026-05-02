import { Controller, Post, Get, UseGuards, Request } from '@nestjs/common';
import { DailyCheckinService } from './daily-checkin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('daily-checkin')
@UseGuards(JwtAuthGuard)
export class DailyCheckinController {
  constructor(private readonly checkinService: DailyCheckinService) {}

  /**
   * POST /api/v1/daily-checkin/generate-link
   * Tạo Shopee affiliate link cho nhiệm vụ hàng ngày
   */
  @Post('generate-link')
  async generateLink(@Request() req: any) {
    const result = await this.checkinService.generateCheckinLink(
      req.user.userId,
    );
    return {
      success: result.success,
      message: result.message,
      data: result.success
        ? {
            affiliateLink: result.affiliateLink,
            subId3: result.subId3,
            alreadyGenerated: result.alreadyGenerated || false,
            missionNumber: result.missionNumber,
            completedToday: result.completedToday,
            maxMissions: result.maxMissions,
          }
        : {
            alreadyCheckedIn: result.alreadyCheckedIn || false,
            completedToday: result.completedToday,
            maxMissions: result.maxMissions,
          },
    };
  }

  /**
   * POST /api/v1/daily-checkin/verify
   * User xác nhận đã click Shopee → hạt gạo chờ duyệt
   */
  @Post('verify')
  async verify(@Request() req: any) {
    const result = await this.checkinService.confirmCheckin(req.user.userId);
    return {
      success: result.success,
      message: result.message,
      data: {
        confirmed: result.confirmed,
        pendingXu: result.pendingXu,
        bonusXu: result.bonusXu,
        streakCount: result.streakCount,
        streakBonus: result.streakBonus,
        clickStatus: result.clickStatus,
        missionNumber: result.missionNumber,
        completedToday: result.completedToday,
        maxMissions: result.maxMissions,
      },
    };
  }

  /**
   * POST /api/v1/daily-checkin  (legacy — giữ backward compat)
   * Redirect to generate-link flow
   */
  @Post()
  async checkin(@Request() req: any) {
    // Legacy: try generate link first
    const genResult = await this.checkinService.generateCheckinLink(
      req.user.userId,
    );
    if (genResult.alreadyCheckedIn) {
      return {
        success: false,
        message: 'Bạn đã hoàn thành nhiệm vụ hôm nay rồi!',
      };
    }
    return {
      success: genResult.success,
      message: genResult.message,
      data: genResult.success
        ? {
            affiliateLink: genResult.affiliateLink,
            subId3: genResult.subId3,
          }
        : undefined,
    };
  }

  /**
   * GET /api/v1/daily-checkin/status
   * Trạng thái check-in tuần này + streak + click status
   */
  @Get('status')
  async getStatus(@Request() req: any) {
    const status = await this.checkinService.getWeeklyStatus(req.user.userId);
    return { success: true, data: status };
  }

  /**
   * GET /api/v1/daily-checkin/history
   * Lịch sử 30 ngày
   */
  @Get('history')
  async getHistory(@Request() req: any) {
    const history = await this.checkinService.getHistory(req.user.userId);
    return { success: true, data: history };
  }

  /**
   * POST /api/v1/daily-checkin/admin/process-verifications
   * Admin: Duyệt hạt gạo chờ — gọi Shopee click report API batch
   * Chạy sau 24-48h để verify tất cả pending clicks
   */
  @Post('admin/process-verifications')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  async processVerifications() {
    const result = await this.checkinService.processVerifications();
    return { success: true, data: result };
  }
}
