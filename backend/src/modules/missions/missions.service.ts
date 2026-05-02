import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Repository,
  LessThanOrEqual,
  MoreThanOrEqual,
  IsNull,
  Or,
} from 'typeorm';
import { Mission } from './entities/mission.entity';
import { MissionSubmission } from './entities/mission-submission.entity';
import { MissionBannedUser } from './entities/mission-banned-user.entity';
import { CoinsService } from '@modules/coins/coins.service';
import { NotificationsService } from '@modules/notifications/notifications.service';
import { NotificationType } from '@common/interfaces';
import {
  CreateMissionDto,
  UpdateMissionDto,
  SubmitMissionDto,
  ReviewSubmissionDto,
} from './dto';

@Injectable()
export class MissionsService {
  private readonly logger = new Logger(MissionsService.name);

  constructor(
    @InjectRepository(Mission)
    private readonly missionRepo: Repository<Mission>,
    @InjectRepository(MissionSubmission)
    private readonly submissionRepo: Repository<MissionSubmission>,
    @InjectRepository(MissionBannedUser)
    private readonly bannedRepo: Repository<MissionBannedUser>,
    private readonly coinsService: CoinsService,
    private readonly notificationsService: NotificationsService,
  ) {}

  // ─── Admin ─────────────────────────────────────────────

  async createMission(
    dto: CreateMissionDto,
    createdBy: number,
  ): Promise<Mission> {
    const mission = this.missionRepo.create({
      ...dto,
      startsAt: dto.startsAt ? new Date(dto.startsAt) : new Date(),
      expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      createdBy,
    });
    return this.missionRepo.save(mission);
  }

  async updateMission(
    missionId: number,
    dto: UpdateMissionDto,
  ): Promise<Mission> {
    const mission = await this.missionRepo.findOne({ where: { missionId } });
    if (!mission) throw new NotFoundException('Nhiệm vụ không tồn tại');

    if (dto.startsAt)
      dto.startsAt = new Date(dto.startsAt) as unknown as string;
    if (dto.expiresAt)
      dto.expiresAt = new Date(dto.expiresAt) as unknown as string;

    Object.assign(mission, dto);
    return this.missionRepo.save(mission);
  }

  async deleteMission(missionId: number): Promise<void> {
    const mission = await this.missionRepo.findOne({ where: { missionId } });
    if (!mission) throw new NotFoundException('Nhiệm vụ không tồn tại');

    // Soft: deactivate mission, keep submissions history
    const submissionCount = await this.submissionRepo.count({
      where: { missionId },
    });
    if (submissionCount > 0) {
      // Has history — just deactivate, don't hard delete
      mission.isActive = false;
      await this.missionRepo.save(mission);
      return;
    }

    // No submissions — safe to hard delete
    await this.missionRepo.remove(mission);
  }

  async getAllMissions(): Promise<Mission[]> {
    return this.missionRepo.find({
      order: { priority: 'DESC', createdAt: 'DESC' },
    });
  }

  // ─── User ──────────────────────────────────────────────

  async getActiveMissions(
    userId: number,
  ): Promise<Array<Mission & { userSubmissions: number; userStatus: string }>> {
    const now = new Date();
    const missions = await this.missionRepo.find({
      where: {
        isActive: true,
        startsAt: LessThanOrEqual(now),
        expiresAt: Or(MoreThanOrEqual(now), IsNull()),
      },
      order: { priority: 'DESC', createdAt: 'DESC' },
    });

    // Get user's submission counts and latest status per mission
    const result = [];
    for (const mission of missions) {
      const submissions = await this.submissionRepo.find({
        where: { missionId: mission.missionId, userId },
        order: { createdAt: 'DESC' },
      });

      const approvedCount = submissions.filter(
        (s) => s.status === 'approved',
      ).length;
      const pendingCount = submissions.filter(
        (s) => s.status === 'pending',
      ).length;

      let userStatus = 'available';
      if (pendingCount > 0) userStatus = 'pending';
      if (mission.maxPerUser && approvedCount >= mission.maxPerUser)
        userStatus = 'completed';
      if (mission.maxTotal && mission.completedCount >= mission.maxTotal)
        userStatus = 'full';

      result.push({
        ...mission,
        userSubmissions: submissions.length,
        userStatus,
      });
    }

    return result;
  }

  async isUserBanned(userId: number): Promise<boolean> {
    const banned = await this.bannedRepo.findOne({ where: { userId } });
    return !!banned;
  }

  async banUser(
    userId: number,
    reason: string,
    bannedBy: number,
  ): Promise<MissionBannedUser> {
    const existing = await this.bannedRepo.findOne({ where: { userId } });
    if (existing) throw new BadRequestException('User đã bị chặn');
    return this.bannedRepo.save({ userId, reason, bannedBy });
  }

  async unbanUser(userId: number): Promise<void> {
    await this.bannedRepo.delete({ userId });
  }

  async getBannedUsers(): Promise<MissionBannedUser[]> {
    return this.bannedRepo.find({ order: { bannedAt: 'DESC' } });
  }

  async submitMission(
    userId: number,
    dto: SubmitMissionDto,
  ): Promise<MissionSubmission> {
    // Check banned
    if (await this.isUserBanned(userId)) {
      throw new ForbiddenException('Bạn đã bị chặn khỏi hệ thống nhiệm vụ');
    }

    const mission = await this.missionRepo.findOne({
      where: { missionId: dto.missionId },
    });
    if (!mission) throw new NotFoundException('Nhiệm vụ không tồn tại');

    // Check budget
    if (mission.budget > 0 && mission.budgetUsed >= mission.budget) {
      throw new BadRequestException('Nhiệm vụ đã hết ngân sách');
    }

    // Check active
    const now = new Date();
    if (!mission.isActive) throw new BadRequestException('Nhiệm vụ đã tắt');
    if (mission.startsAt && now < mission.startsAt)
      throw new BadRequestException('Nhiệm vụ chưa bắt đầu');
    if (mission.expiresAt && now > mission.expiresAt)
      throw new BadRequestException('Nhiệm vụ đã hết hạn');

    // Check max total
    if (mission.maxTotal && mission.completedCount >= mission.maxTotal) {
      throw new BadRequestException('Nhiệm vụ đã đạt giới hạn');
    }

    // Check max per user
    if (mission.maxPerUser) {
      const userApproved = await this.submissionRepo.count({
        where: { missionId: dto.missionId, userId, status: 'approved' },
      });
      if (userApproved >= mission.maxPerUser) {
        throw new BadRequestException('Bạn đã hoàn thành nhiệm vụ này');
      }
    }

    // Check no pending submission
    const pending = await this.submissionRepo.findOne({
      where: { missionId: dto.missionId, userId, status: 'pending' },
    });
    if (pending)
      throw new BadRequestException('Bạn đã gửi minh chứng, đang chờ duyệt');

    // Require proof
    if (mission.requiresProof && !dto.proofImageUrl && !dto.proofLink) {
      throw new BadRequestException('Vui lòng gửi minh chứng');
    }

    const submission = this.submissionRepo.create({
      missionId: dto.missionId,
      userId,
      proofImageUrl: dto.proofImageUrl,
      proofLink: dto.proofLink,
      note: dto.note,
      status: 'pending',
    });

    const saved = await this.submissionRepo.save(submission);
    this.logger.log(
      `Mission submission: userId=${userId}, missionId=${dto.missionId}`,
    );
    return saved;
  }

  async getMySubmissions(userId: number): Promise<MissionSubmission[]> {
    return this.submissionRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  // ─── Staff Review ──────────────────────────────────────

  async getPendingSubmissions(
    status?: string,
  ): Promise<
    Array<MissionSubmission & { missionTitle?: string; userName?: string }>
  > {
    const queryBuilder = this.submissionRepo
      .createQueryBuilder('s')
      .leftJoin('missions', 'm', 'm.mission_id = s.mission_id')
      .leftJoin('users', 'u', 'u.user_id = s.user_id')
      .select([
        's.*',
        'm.title AS "missionTitle"',
        'm.reward_xu AS "missionRewardXu"',
        'u.full_name AS "userName"',
        'u.email AS "userEmail"',
      ])
      .orderBy('s.created_at', 'DESC');

    if (status && status !== 'all') {
      queryBuilder.where('s.status = :status', { status });
    }

    return queryBuilder.getRawMany();
  }

  async reviewSubmission(
    submissionId: number,
    dto: ReviewSubmissionDto,
    reviewedBy: number,
  ): Promise<MissionSubmission> {
    const submission = await this.submissionRepo.findOne({
      where: { submissionId },
    });
    if (!submission) throw new NotFoundException('Submission không tồn tại');
    if (submission.status !== 'pending')
      throw new BadRequestException('Đã được duyệt/từ chối rồi');

    const mission = await this.missionRepo.findOne({
      where: { missionId: submission.missionId },
    });
    if (!mission) throw new NotFoundException('Nhiệm vụ không tồn tại');

    submission.status = dto.status;
    submission.reviewedBy = reviewedBy;
    submission.reviewedAt = new Date();

    if (dto.status === 'approved') {
      const rewardXu = dto.rewardXu ?? mission.rewardXu;
      submission.rewardXu = rewardXu;

      // Credit coins
      if (rewardXu > 0) {
        await this.coinsService.addCoins(submission.userId, {
          coins: rewardXu,
          type: 'bonus',
          referenceType: 'mission',
          referenceId: `mission_${mission.missionId}_sub_${submissionId}`,
          description: `Nhiệm vụ: ${mission.title} (+${rewardXu} hạt gạo)`,
        });
      }

      // Increment completed count + budget used
      await this.missionRepo.increment(
        { missionId: mission.missionId },
        'completedCount',
        1,
      );
      if (rewardXu > 0) {
        await this.missionRepo.increment(
          { missionId: mission.missionId },
          'budgetUsed',
          rewardXu,
        );
      }

      this.logger.log(
        `Mission approved: submissionId=${submissionId}, userId=${submission.userId}, hạt gạo=${rewardXu}`,
      );
    } else {
      submission.rejectReason = dto.rejectReason || null;
      this.logger.log(
        `Mission rejected: submissionId=${submissionId}, reason=${dto.rejectReason}`,
      );
    }

    const saved = await this.submissionRepo.save(submission);

    await this.notifyMissionReviewResult(saved, mission).catch((error) => {
      this.logger.warn(
        `Mission notification failed: submissionId=${submissionId}, error=${error?.message ?? error}`,
      );
    });

    return saved;
  }

  private async notifyMissionReviewResult(
    submission: MissionSubmission,
    mission: Mission,
  ): Promise<void> {
    if (submission.status === 'approved') {
      await this.notifyMissionApproved(
        submission.userId,
        mission.title,
        submission.rewardXu ?? mission.rewardXu,
      );
      return;
    }

    if (submission.status === 'rejected') {
      await this.notifyMissionRejected(
        submission.userId,
        mission.title,
        submission.rejectReason,
      );
    }
  }

  private async notifyMissionApproved(
    userId: number,
    missionTitle: string,
    rewardXu: number,
  ): Promise<void> {
    const title = 'Nhiệm vụ đã được duyệt';
    const message =
      rewardXu > 0
        ? `Bài nộp "${missionTitle}" đã được duyệt. Chúng tôi đã cộng +${rewardXu} hạt gạo vào tài khoản của bạn.`
        : `Bài nộp "${missionTitle}" đã được duyệt. Nhiệm vụ đã hoàn thành.`;
    const pushMessage =
      rewardXu > 0
        ? `🎉 *Nhiệm vụ đã được duyệt!*\n✅ ${missionTitle}\n🪙 Đã cộng +${rewardXu} hạt gạo vào tài khoản.`
        : `🎉 *Nhiệm vụ đã được duyệt!*\n✅ ${missionTitle}\nNhiệm vụ đã hoàn thành.`;

    await this.notificationsService.create(
      userId,
      title,
      message,
      NotificationType.SYSTEM,
      '/missions',
    );
    await this.notificationsService.sendPushNotification(
      userId,
      pushMessage,
      'Markdown',
      NotificationType.SYSTEM,
    );
  }

  private async notifyMissionRejected(
    userId: number,
    missionTitle: string,
    rejectReason?: string | null,
  ): Promise<void> {
    const title = 'Bài nộp nhiệm vụ chưa được duyệt';
    const reason = rejectReason?.trim();
    const message = reason
      ? `Bài nộp "${missionTitle}" chưa được duyệt. Lý do: ${reason}`
      : `Bài nộp "${missionTitle}" chưa được duyệt. Vui lòng kiểm tra lại minh chứng và gửi lại.`;
    const pushMessage = reason
      ? `⚠️ *Bài nộp nhiệm vụ chưa được duyệt*\n${missionTitle}\nLý do: ${reason}`
      : `⚠️ *Bài nộp nhiệm vụ chưa được duyệt*\n${missionTitle}\nVui lòng kiểm tra lại minh chứng và gửi lại.`;

    await this.notificationsService.create(
      userId,
      title,
      message,
      NotificationType.SYSTEM,
      '/missions',
    );
    await this.notificationsService.sendPushNotification(
      userId,
      pushMessage,
      'Markdown',
      NotificationType.SYSTEM,
    );
  }
}
