import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  DailyCheckin,
  DailyCheckinClick,
  CheckinClickStatus,
} from './entities';
import { CoinsService } from '../coins/coins.service';
import { CoinTransactionType } from '../coins/entities';
import { ShopeeService } from '../shopee/shopee.service';
import { NotificationsService } from '../notifications/notifications.service';
import { User } from '@modules/users/entities/user.entity';
import { shouldRunSchedulers } from '@common/utils/runtime-flags';

/** Streak milestones: ngày → bonus hạt gạo */
const STREAK_BONUSES: Record<number, number> = {
  3: 5,
  7: 15,
  14: 30,
  30: 100,
};

/** hạt gạo nhận mỗi lần nhiệm vụ */
const MISSION_XU = 5;

/** Số lần nhiệm vụ tối đa mỗi ngày */
const MAX_DAILY_MISSIONS = 8;

/** Thời gian chấp nhận chênh lệch giữa subId3 và Shopee click_time (giây) */
const CLICK_TIME_TOLERANCE_SECONDS = 600; // 10 phút

/** Shopee flash sale URL */
const SHOPEE_FLASH_SALE_URL = 'https://shopee.vn/flash_sale';

@Injectable()
export class DailyCheckinService {
  private readonly logger = new Logger(DailyCheckinService.name);

  constructor(
    @InjectRepository(DailyCheckin)
    private readonly checkinRepo: Repository<DailyCheckin>,
    @InjectRepository(DailyCheckinClick)
    private readonly clickRepo: Repository<DailyCheckinClick>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly coinsService: CoinsService,
    private readonly shopeeService: ShopeeService,
    private readonly notificationsService: NotificationsService,
  ) {}

  // ═══════════════════════════════════════════════
  // STEP 1: Generate Shopee affiliate link for checkin
  // ═══════════════════════════════════════════════

  async generateCheckinLink(userId: number): Promise<{
    success: boolean;
    affiliateLink?: string;
    subId3?: string;
    alreadyCheckedIn?: boolean;
    alreadyGenerated?: boolean;
    existingLink?: string;
    missionNumber?: number;
    completedToday?: number;
    maxMissions?: number;
    message: string;
  }> {
    userId = Number(userId);
    const today = this.getToday();

    // Đếm missions hôm nay (confirmed/approved)
    const todayClicks = await this.clickRepo.find({
      where: { userId, checkinDate: today },
      order: { missionNumber: 'ASC' },
    });

    const confirmedCount = todayClicks.filter((c) =>
      [
        CheckinClickStatus.PENDING_APPROVAL,
        CheckinClickStatus.APPROVED,
      ].includes(c.status),
    ).length;

    // Đã đạt max
    if (confirmedCount >= MAX_DAILY_MISSIONS) {
      return {
        success: false,
        alreadyCheckedIn: true,
        completedToday: confirmedCount,
        maxMissions: MAX_DAILY_MISSIONS,
        message: `Bạn đã hoàn thành ${MAX_DAILY_MISSIONS}/${MAX_DAILY_MISSIONS} nhiệm vụ hôm nay!`,
      };
    }

    // Có link PENDING chưa xác nhận → trả link đó
    const pendingClick = todayClicks.find(
      (c) => c.status === CheckinClickStatus.PENDING,
    );
    if (pendingClick) {
      return {
        success: true,
        alreadyGenerated: true,
        affiliateLink: pendingClick.affiliateLink,
        subId3: pendingClick.subId3,
        existingLink: pendingClick.affiliateLink,
        missionNumber: pendingClick.missionNumber,
        completedToday: confirmedCount,
        maxMissions: MAX_DAILY_MISSIONS,
        message: 'Bạn đã có link, hãy click vào link và quay lại xác nhận!',
      };
    }

    const nextMission = confirmedCount + 1;

    // Lấy user refcode
    const user = await this.userRepo.findOne({ where: { userId } });
    const refCode = user?.referralCode || `U${userId}`;

    // Tạo subId3 = epoch seconds hiện tại
    const subId3 = Math.floor(Date.now() / 1000).toString();

    // Generate Shopee affiliate link
    const linkResult = await this.shopeeService.generateAffiliateLink(
      'vn',
      SHOPEE_FLASH_SALE_URL,
      refCode,
      'VunVen', // subId1
      subId3, // subId3 = timestamp
    );

    if (!linkResult.success || !linkResult.shortLink) {
      this.logger.error(
        `Failed to generate checkin link for user ${userId}: ${linkResult.message}`,
      );
      return {
        success: false,
        message:
          linkResult.message || 'Không thể tạo link. Vui lòng thử lại sau.',
      };
    }

    // Lưu click record
    const click = this.clickRepo.create({
      userId,
      checkinDate: today,
      missionNumber: nextMission,
      affiliateLink: linkResult.shortLink,
      subId1: 'VunVen',
      subId2: refCode,
      subId3,
      generatedAt: new Date(),
      status: CheckinClickStatus.PENDING,
    });
    await this.clickRepo.save(click);

    this.logger.log(
      `Generated checkin link: userId=${userId}, mission=${nextMission}/${MAX_DAILY_MISSIONS}, subId3=${subId3}`,
    );

    return {
      success: true,
      affiliateLink: linkResult.shortLink,
      subId3,
      missionNumber: nextMission,
      completedToday: confirmedCount,
      maxMissions: MAX_DAILY_MISSIONS,
      message: `Nhiệm vụ ${nextMission}/${MAX_DAILY_MISSIONS} — Hãy click link rồi quay lại xác nhận!`,
    };
  }

  // ═══════════════════════════════════════════════
  // STEP 2: User xác nhận đã click → hạt gạo chờ duyệt
  // Shopee API cần 24-48h → duyệt sau bằng background job
  // ═══════════════════════════════════════════════

  async confirmCheckin(userId: number): Promise<{
    success: boolean;
    confirmed: boolean;
    pendingXu?: number;
    bonusXu?: number;
    streakCount?: number;
    streakBonus?: { day: number; xu: number } | null;
    clickStatus?: string;
    missionNumber?: number;
    completedToday?: number;
    maxMissions?: number;
    message: string;
  }> {
    userId = Number(userId);
    const today = this.getToday();

    // Tìm click record PENDING (đã tạo link nhưng chưa xác nhận)
    const click = await this.clickRepo.findOne({
      where: { userId, checkinDate: today, status: CheckinClickStatus.PENDING },
    });
    if (!click) {
      // Không có pending → check đã đạt max chưa
      const confirmedCount = await this.clickRepo.count({
        where: [
          {
            userId,
            checkinDate: today,
            status: CheckinClickStatus.PENDING_APPROVAL,
          },
          { userId, checkinDate: today, status: CheckinClickStatus.APPROVED },
        ],
      });
      if (confirmedCount >= MAX_DAILY_MISSIONS) {
        return {
          success: true,
          confirmed: true,
          completedToday: confirmedCount,
          maxMissions: MAX_DAILY_MISSIONS,
          message: `Đã hoàn thành ${confirmedCount}/${MAX_DAILY_MISSIONS} nhiệm vụ hôm nay!`,
        };
      }
      return {
        success: false,
        confirmed: false,
        completedToday: confirmedCount,
        maxMissions: MAX_DAILY_MISSIONS,
        message: 'Chưa tạo link nhiệm vụ. Hãy bấm "Lướt Shopee" trước!',
      };
    }

    // ✅ Mark as pending_approval (hạt gạo chờ duyệt)
    click.status = CheckinClickStatus.PENDING_APPROVAL;
    click.lastVerifyAt = new Date();
    await this.clickRepo.save(click);

    // Đếm confirmed sau khi mark
    const confirmedCount = await this.clickRepo.count({
      where: [
        {
          userId,
          checkinDate: today,
          status: CheckinClickStatus.PENDING_APPROVAL,
        },
        { userId, checkinDate: today, status: CheckinClickStatus.APPROVED },
      ],
    });

    // Daily checkin record cho streak
    let checkin = await this.checkinRepo.findOne({
      where: { userId, checkinDate: today },
    });
    let bonusXu = 0;
    let streakCount = 1;

    if (!checkin) {
      // Lần đầu hôm nay → tạo mới + tính streak
      const yesterday = this.getDateString(-1);
      const yesterdayCheckin = await this.checkinRepo.findOne({
        where: { userId, checkinDate: yesterday },
      });
      streakCount = yesterdayCheckin ? yesterdayCheckin.streakCount + 1 : 1;
      bonusXu = STREAK_BONUSES[streakCount] || 0;

      checkin = this.checkinRepo.create({
        userId,
        checkinDate: today,
        xuEarned: MISSION_XU,
        streakCount,
        bonusXu,
      });
      await this.checkinRepo.save(checkin);
    } else {
      // Lần tiếp → cộng thêm xu_earned
      streakCount = checkin.streakCount;
      bonusXu = 0; // bonus chỉ tính 1 lần
      checkin.xuEarned += MISSION_XU;
      await this.checkinRepo.save(checkin);
    }

    this.logger.log(
      `Mission confirmed: userId=${userId}, mission=${click.missionNumber}/${MAX_DAILY_MISSIONS}, streak=${streakCount}`,
    );

    // 🔔 Gửi thông báo hạt gạo chờ duyệt
    const isFirst = confirmedCount === 1;
    const pendingTotal = confirmedCount * MISSION_XU;
    const streakMsg =
      isFirst && bonusXu > 0
        ? `\n🔥 Streak ${streakCount} ngày → +${bonusXu} hạt gạo bonus khi duyệt`
        : '';
    const notifMsg = `⏳ *Nhiệm vụ #${click.missionNumber} hoàn thành!*\n+${MISSION_XU} hạt gạo chờ duyệt (${confirmedCount}/${MAX_DAILY_MISSIONS})\n💰 Tổng chờ duyệt hôm nay: ${pendingTotal} hạt gạo${streakMsg}\n\n_Shopee sẽ xác nhận trong 24-48h_`;

    this.notificationsService
      .sendPushNotification(userId, notifMsg, 'Markdown')
      .catch((err) => {
        this.logger.warn(
          `Failed to send checkin pending notification: ${err.message}`,
        );
      });

    return {
      success: true,
      confirmed: true,
      pendingXu: MISSION_XU,
      bonusXu: isFirst ? bonusXu : 0,
      streakCount,
      streakBonus:
        isFirst && bonusXu > 0 ? { day: streakCount, xu: bonusXu } : null,
      clickStatus: CheckinClickStatus.PENDING_APPROVAL,
      missionNumber: click.missionNumber,
      completedToday: confirmedCount,
      maxMissions: MAX_DAILY_MISSIONS,
      message: `+${MISSION_XU} hạt gạo chờ duyệt (${confirmedCount}/${MAX_DAILY_MISSIONS})`,
    };
  }

  // ═══════════════════════════════════════════════
  // Query Shopee click report API
  // ═══════════════════════════════════════════════

  private async queryShopeeClickReport(click: DailyCheckinClick): Promise<{
    found: boolean;
    valid: boolean;
    message?: string;
    failReason?: string;
  }> {
    try {
      const config = await this.shopeeService.findByRegionInternal('vn');
      if (!config || !config.cookies) {
        this.logger.error('No Shopee config/cookies found for click report');
        return {
          found: false,
          valid: false,
          message: 'Hệ thống đang bảo trì, thử lại sau.',
        };
      }

      const subId3Epoch = parseInt(click.subId3, 10);
      // Search window: subId3 - 10 phút → subId3 + 30 phút (Shopee delay)
      const clickTimeStart = subId3Epoch - 600;
      const clickTimeEnd = subId3Epoch + 1800;

      // Shopee gộp subId thành: "VunVen-{REFCODE}-{timestamp}"
      // Filter sub_id = "VunVen-{REFCODE}" → chỉ lấy clicks của user này
      // Sau đó match timestamp (subId3) locally
      const subIdFilter = `${click.subId1 || 'VunVen'}-${click.subId2}`;
      const url = `${config.affiliateBaseUrl || 'https://affiliate.shopee.vn'}/api/v1/click_report/list?click_time_s=${clickTimeStart}&click_time_e=${clickTimeEnd}&page_num=1&page_size=50&sub_id=${subIdFilter}`;

      this.logger.log(
        `Querying Shopee click report: sub_id=${subIdFilter}, subId3=${click.subId3}, window=[${clickTimeStart}, ${clickTimeEnd}]`,
      );

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Cookie: config.cookies,
          accept: 'application/json, text/plain, */*',
          'affiliate-program-type': '1',
          'user-agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36',
          referer: 'https://affiliate.shopee.vn/report/click_report',
        },
      });

      if (!response.ok) {
        this.logger.error(`Shopee click report API error: ${response.status}`);
        return {
          found: false,
          valid: false,
          message: 'Không thể kết nối Shopee. Thử lại sau.',
        };
      }

      const data = await response.json();
      click.shopeeRawResponse = data;

      if (data.code !== 0 || !data.data?.list) {
        this.logger.warn(
          `Shopee click report returned code ${data.code}: ${data.msg}`,
        );
        return {
          found: false,
          valid: false,
          message: 'Shopee API lỗi. Thử lại sau.',
        };
      }

      const clicks = data.data.list as Array<{
        click_id: string;
        click_time: number;
        click_region: string;
        sub_id: string;
      }>;

      if (clicks.length === 0) {
        return {
          found: false,
          valid: false,
          message:
            'Chưa tìm thấy click. Hãy click vào link rồi quay lại xác nhận!',
        };
      }

      this.logger.log(
        `Click report returned ${clicks.length} clicks in time window`,
      );

      // Tìm click phù hợp — subId3 (epoch timestamp) là key chính
      for (const shopeeClick of clicks) {
        const subIdStr = shopeeClick.sub_id || '';

        // Shopee sub_id formats có thể là:
        // - "VunVen_refCode_timestamp" (underscore)
        // - "VunVen-refCode-timestamp" (dash)
        // - "VunVenrefCodetimestamp" (no separator)
        // Key: subId3 (epoch) là unique → match bằng subId3
        const containsSubId3 = subIdStr.includes(click.subId3);
        const containsSubId1 = subIdStr.includes(click.subId1 || 'VunVen');

        if (!containsSubId3) {
          continue;
        }

        // Double check: phải chứa VunVen (subId1) để tránh trùng timestamp ngẫu nhiên
        if (!containsSubId1) {
          this.logger.warn(
            `Click has matching subId3 but wrong subId1: ${subIdStr}`,
          );
          continue;
        }

        // ✅ Found matching click
        click.shopeeClickId = shopeeClick.click_id;
        click.shopeeClickTime = shopeeClick.click_time;
        click.shopeeClickRegion = shopeeClick.click_region;
        click.shopeeSubId = shopeeClick.sub_id;

        // Check region: PHẢI là Viet Nam
        if (shopeeClick.click_region !== 'Viet Nam') {
          click.failReason = `Region: ${shopeeClick.click_region}`;
          this.logger.warn(
            `Checkin rejected: region=${shopeeClick.click_region}, userId=${click.userId}`,
          );
          return {
            found: true,
            valid: false,
            failReason: click.failReason,
            message: 'Click phải từ Việt Nam. Vui lòng tắt VPN và thử lại.',
          };
        }

        // Check time tolerance
        const timeDiff = Math.abs(shopeeClick.click_time - subId3Epoch);
        if (timeDiff > CLICK_TIME_TOLERANCE_SECONDS) {
          click.failReason = `Time diff: ${timeDiff}s (max ${CLICK_TIME_TOLERANCE_SECONDS}s)`;
          this.logger.warn(
            `Checkin rejected: timeDiff=${timeDiff}s, userId=${click.userId}`,
          );
          return {
            found: true,
            valid: false,
            failReason: click.failReason,
            message: 'Thời gian click không khớp. Hãy tạo link mới và thử lại.',
          };
        }

        this.logger.log(
          `Checkin verified: userId=${click.userId}, clickId=${shopeeClick.click_id}, timeDiff=${timeDiff}s`,
        );
        return { found: true, valid: true };
      }

      return {
        found: false,
        valid: false,
        message: 'Chưa tìm thấy click phù hợp. Hãy thử lại sau 1-5 phút!',
      };
    } catch (error) {
      this.logger.error(`Shopee click report error: ${error.message}`);
      return {
        found: false,
        valid: false,
        message: 'Lỗi hệ thống. Thử lại sau.',
      };
    }
  }

  // ═══════════════════════════════════════════════
  // Add hạt gạo khi click được duyệt (background job)
  // ═══════════════════════════════════════════════

  private async addCheckinCoinsForClick(
    click: DailyCheckinClick,
  ): Promise<void> {
    const checkin = await this.checkinRepo.findOne({
      where: { userId: click.userId, checkinDate: click.checkinDate },
    });

    // hạt gạo per mission = MISSION_XU, bonus chỉ cộng lần đầu (mission 1)
    const bonusXu = click.missionNumber === 1 && checkin ? checkin.bonusXu : 0;
    const totalXu = MISSION_XU + bonusXu;

    await this.coinsService.addCoins(click.userId, {
      coins: totalXu,
      type: CoinTransactionType.BONUS,
      referenceType: 'daily_checkin',
      referenceId:
        `checkin_${click.checkinDate}_${click.userId}_m${click.missionNumber}`.substring(
          0,
          100,
        ),
      description:
        bonusXu > 0
          ? `NV #${click.missionNumber}: +${MISSION_XU} hạt gạo + ${bonusXu} hạt gạo bonus streak`
          : `Nhiệm vụ #${click.missionNumber}: +${MISSION_XU} hạt gạo`,
    });

    // 🔔 Gửi thông báo Telegram + Messenger
    const notifMsg =
      bonusXu > 0
        ? `🎉 *Nhiệm vụ #${click.missionNumber} được duyệt!*\n+${MISSION_XU} hạt gạo + ${bonusXu} hạt gạo bonus streak = *${totalXu} hạt gạo*\n📅 Ngày: ${click.checkinDate}`
        : `✅ *Nhiệm vụ #${click.missionNumber} được duyệt!*\n+${MISSION_XU} hạt gạo đã cộng vào tài khoản\n📅 Ngày: ${click.checkinDate}`;

    this.notificationsService
      .sendPushNotification(click.userId, notifMsg, 'Markdown')
      .catch((err) => {
        this.logger.warn(`Failed to send checkin notification: ${err.message}`);
      });

    this.logger.log(
      `Coins added: userId=${click.userId}, date=${click.checkinDate}, mission=${click.missionNumber}, total=${totalXu}`,
    );
  }

  // ═══════════════════════════════════════════════
  // Cron: Tự động duyệt hạt gạo chờ mỗi 6 tiếng
  // Shopee cần 24-48h để có click data
  // ═══════════════════════════════════════════════

  @Cron('0 */6 * * *') // Mỗi 6 tiếng: 00:00, 06:00, 12:00, 18:00
  async handleAutoVerify() {
    if (!shouldRunSchedulers()) {
      return;
    }

    this.logger.log('⏰ [Cron] Bắt đầu duyệt hạt gạo chờ...');
    try {
      const result = await this.processVerifications();
      this.logger.log(
        `✅ [Cron] Duyệt hạt gạo chờ xong: approved=${result.approved}, rejected=${result.rejected}, pending=${result.pending}`,
      );
    } catch (error) {
      this.logger.error(`❌ [Cron] Lỗi duyệt hạt gạo chờ: ${error.message}`);
    }
  }

  async processVerifications(): Promise<{
    processed: number;
    approved: number;
    rejected: number;
    pending: number;
    details: Array<{
      userId: number;
      checkinDate: string;
      status: string;
      reason?: string;
    }>;
  }> {
    const pendingClicks = await this.clickRepo.find({
      where: { status: CheckinClickStatus.PENDING_APPROVAL },
      order: { generatedAt: 'ASC' },
    });

    let approved = 0;
    let rejected = 0;
    let pending = 0;
    const details: Array<{
      userId: number;
      checkinDate: string;
      status: string;
      reason?: string;
    }> = [];

    for (const click of pendingClicks) {
      const ageHours =
        (Date.now() - click.generatedAt.getTime()) / (1000 * 60 * 60);

      // Bỏ qua nếu < 24h (Shopee chưa có data)
      if (ageHours < 24) {
        pending++;
        details.push({
          userId: click.userId,
          checkinDate: click.checkinDate,
          status: 'too_early',
          reason: `${ageHours.toFixed(1)}h`,
        });
        continue;
      }

      // Gọi Shopee click report API
      const result = await this.queryShopeeClickReport(click);
      click.verifyAttempts += 1;
      click.lastVerifyAt = new Date();

      if (result.found && result.valid) {
        // ✅ Duyệt — cộng hạt gạo
        click.status = CheckinClickStatus.APPROVED;
        click.verifiedAt = new Date();
        await this.clickRepo.save(click);
        await this.addCheckinCoinsForClick(click);
        approved++;
        details.push({
          userId: click.userId,
          checkinDate: click.checkinDate,
          status: 'approved',
        });
        this.logger.log(
          `Checkin approved: userId=${click.userId}, date=${click.checkinDate}`,
        );
      } else if (ageHours > 72) {
        // ❌ Từ chối sau 72h
        click.status = CheckinClickStatus.REJECTED;
        click.failReason =
          result.failReason || 'Không tìm thấy click hợp lệ sau 72h';
        await this.clickRepo.save(click);
        rejected++;
        details.push({
          userId: click.userId,
          checkinDate: click.checkinDate,
          status: 'rejected',
          reason: click.failReason || undefined,
        });
        this.logger.warn(
          `Checkin rejected: userId=${click.userId}, date=${click.checkinDate}`,
        );
      } else {
        // ⏳ Chờ tiếp (24-72h)
        await this.clickRepo.save(click);
        pending++;
        details.push({
          userId: click.userId,
          checkinDate: click.checkinDate,
          status: 'pending',
          reason: `${ageHours.toFixed(1)}h, retry later`,
        });
      }
    }

    this.logger.log(
      `ProcessVerifications: total=${pendingClicks.length}, approved=${approved}, rejected=${rejected}, pending=${pending}`,
    );
    return {
      processed: pendingClicks.length,
      approved,
      rejected,
      pending,
      details,
    };
  }

  // ═══════════════════════════════════════════════
  // Status & History
  // ═══════════════════════════════════════════════

  async getWeeklyStatus(inputUserId: number) {
    const userId = Number(inputUserId);
    const today = this.getToday();

    const now = new Date();
    const dayOfWeek = now.getDay();
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(now);
    monday.setDate(now.getDate() + mondayOffset);

    const weekDates: string[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      weekDates.push(this.formatDate(d));
    }

    const checkins = await this.checkinRepo
      .createQueryBuilder('c')
      .where('c.user_id = :userId', { userId })
      .andWhere('c.checkin_date >= :start', { start: weekDates[0] })
      .andWhere('c.checkin_date <= :end', { end: weekDates[6] })
      .getMany();

    const checkinMap = new Map(checkins.map((c) => [c.checkinDate, c]));

    const dayLabels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
    const weekDays = weekDates.map((date, i) => {
      const c = checkinMap.get(date);
      return {
        date,
        dayLabel: dayLabels[i],
        checked: !!c,
        isToday: date === today,
        xu: c?.xuEarned || 0,
        bonusXu: c?.bonusXu || 0,
      };
    });

    const todayCheckin = checkinMap.get(today);
    let currentStreak = 0;
    if (todayCheckin) {
      currentStreak = todayCheckin.streakCount;
    } else {
      const yesterday = this.getDateString(-1);
      const yesterdayCheckin = await this.checkinRepo.findOne({
        where: { userId, checkinDate: yesterday },
      });
      currentStreak = yesterdayCheckin ? yesterdayCheckin.streakCount : 0;
    }

    const milestones = Object.keys(STREAK_BONUSES)
      .map(Number)
      .sort((a, b) => a - b);
    const potentialStreak = todayCheckin ? currentStreak : currentStreak + 1;
    const nextMilestone = milestones.find((m) => m > potentialStreak);

    // Today's clicks
    const todayClicks = await this.clickRepo.find({
      where: { userId, checkinDate: today },
      order: { missionNumber: 'ASC' },
    });

    const completedToday = todayClicks.filter((c) =>
      [
        CheckinClickStatus.PENDING_APPROVAL,
        CheckinClickStatus.APPROVED,
      ].includes(c.status),
    ).length;

    // Pending click (chưa xác nhận) — nếu có
    const pendingClick = todayClicks.find(
      (c) => c.status === CheckinClickStatus.PENDING,
    );

    // Tổng hạt gạo pending hôm nay
    const pendingApprovalXu = todayCheckin
      ? todayCheckin.xuEarned + todayCheckin.bonusXu
      : 0;

    return {
      today,
      checkedInToday: !!todayCheckin,
      currentStreak,
      clickStatus: pendingClick
        ? ('pending' as string)
        : completedToday > 0
          ? ('pending_approval' as string)
          : null,
      clickLink: pendingClick?.affiliateLink || null,
      completedToday,
      maxMissions: MAX_DAILY_MISSIONS,
      missionXu: MISSION_XU,
      pendingXu: pendingApprovalXu,
      weekDays,
      nextMilestone: nextMilestone
        ? { day: nextMilestone, xu: STREAK_BONUSES[nextMilestone] }
        : null,
      streakBonuses: STREAK_BONUSES,
    };
  }

  async getHistory(userId: number, days = 30): Promise<DailyCheckin[]> {
    const startDate = this.getDateString(-days);
    return this.checkinRepo
      .createQueryBuilder('c')
      .where('c.user_id = :userId', { userId })
      .andWhere('c.checkin_date >= :start', { start: startDate })
      .orderBy('c.checkin_date', 'DESC')
      .getMany();
  }

  // ─── Helpers ───

  private getToday(): string {
    return this.formatDate(new Date());
  }

  private getDateString(offsetDays: number): string {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return this.formatDate(d);
  }

  private formatDate(d: Date): string {
    return d.toISOString().split('T')[0];
  }
}
