import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { ChatMessage } from '@modules/chat-zones/entities';
import { Post, PostComment } from '@modules/social-feed/entities';
import { User } from '@modules/users/entities/user.entity';
import { CreateModerationReportDto } from './dto';
import {
  AdminModerationReportsQueryDto,
  AdminUpdateModerationReportDto,
  AdminUserBlocksQueryDto,
} from './dto/admin-moderation.dto';
import {
  ModerationReport,
  ModerationReportStatus,
  ModerationTargetType,
  UserBlock,
} from './entities';

@Injectable()
export class ModerationService {
  private readonly blockedUgcTerms = [
    'porn',
    'porno',
    'xxx',
    'sex',
    'sex clip',
    'nude',
    'nsfw',
    'onlyfans',
    'child porn',
    'cp',
    'rape',
    'kill yourself',
    'terrorist',
    'khieu dam',
    'doi truy',
    'au dam',
    'hiep dam',
    'loan luan',
    'khung bo',
    'tu sat',
    'giet nguoi',
    'ma tuy',
    'khiêu dâm',
    'đồi trụy',
    'ấu dâm',
    'hiếp dâm',
    'loạn luân',
    'khủng bố',
    'tự sát',
    'giết người',
    'ma túy',
    'địt',
    'đụ',
    'lồn',
    'cặc',
    'buồi',
  ];

  constructor(
    @InjectRepository(ModerationReport)
    private readonly reportRepository: Repository<ModerationReport>,
    @InjectRepository(UserBlock)
    private readonly userBlockRepository: Repository<UserBlock>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Post)
    private readonly postRepository: Repository<Post>,
    @InjectRepository(PostComment)
    private readonly commentRepository: Repository<PostComment>,
    @InjectRepository(ChatMessage)
    private readonly chatMessageRepository: Repository<ChatMessage>,
  ) {}

  assertContentAllowed(content?: string | null): void {
    const normalized = this.normalizeModerationText(content);
    if (!normalized) return;

    const tokens = new Set(normalized.split(' '));
    const hasBlockedTerm = this.blockedUgcTerms.some((term) =>
      term.length <= 3 ? tokens.has(term) : normalized.includes(term),
    );
    if (hasBlockedTerm) {
      throw new BadRequestException(
        'Nội dung không phù hợp với tiêu chuẩn cộng đồng.',
      );
    }
  }

  private normalizeModerationText(content?: string | null): string {
    return (content || '')
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  async report(
    reporterUserId: number,
    dto: CreateModerationReportDto,
  ): Promise<ModerationReport> {
    await this.assertReportTargetExists(dto.targetType, dto.targetId);

    const existing = await this.reportRepository.findOne({
      where: {
        reporterUserId,
        targetType: dto.targetType,
        targetId: dto.targetId,
      },
    });

    if (existing) {
      if (dto.note !== undefined || dto.reason !== existing.reason) {
        existing.reason = dto.reason;
        existing.note = dto.note?.trim() || existing.note;
        return this.reportRepository.save(existing);
      }
      return existing;
    }

    const report = this.reportRepository.create({
      reporterUserId,
      targetType: dto.targetType,
      targetId: dto.targetId,
      reason: dto.reason,
      note: dto.note?.trim() || null,
    });

    return this.reportRepository.save(report);
  }

  async blockUser(blockerUserId: number, blockedUserId: number): Promise<void> {
    if (blockerUserId === blockedUserId) {
      throw new BadRequestException('Cannot block yourself');
    }

    const user = await this.userRepository.findOne({
      where: { userId: blockedUserId },
      select: ['userId'],
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const existing = await this.userBlockRepository.findOne({
      where: { blockerUserId, blockedUserId },
    });
    if (existing) return;

    await this.userBlockRepository.save(
      this.userBlockRepository.create({ blockerUserId, blockedUserId }),
    );
  }

  async unblockUser(
    blockerUserId: number,
    blockedUserId: number,
  ): Promise<void> {
    await this.userBlockRepository.delete({ blockerUserId, blockedUserId });
  }

  async listBlockedUsers(blockerUserId: number): Promise<
    Array<{
      userId: number;
      fullName: string;
      avatar: string | null;
      blockedAt: Date;
    }>
  > {
    const blocks = await this.userBlockRepository.find({
      where: { blockerUserId },
      order: { createdAt: 'DESC' },
    });
    const blockedIds = blocks.map((block) => block.blockedUserId);
    if (blockedIds.length === 0) return [];

    const users = await this.userRepository.find({
      where: { userId: In(blockedIds) },
      select: ['userId', 'fullName', 'avatar'],
    });
    const blockedAtByUserId = new Map(
      blocks.map((block) => [block.blockedUserId, block.createdAt]),
    );

    return users.map((user) => ({
      userId: user.userId,
      fullName: user.fullName,
      avatar: user.avatar,
      blockedAt: blockedAtByUserId.get(user.userId)!,
    }));
  }

  async getBlockedUserIds(blockerUserId?: number): Promise<number[]> {
    if (!blockerUserId) return [];

    const blocks = await this.userBlockRepository.find({
      where: { blockerUserId },
      select: ['blockedUserId'],
    });

    return blocks.map((block) => block.blockedUserId);
  }

  async getAdminStats(): Promise<{
    reports: Record<string, number>;
    openReports: number;
    totalBlocks: number;
  }> {
    const [reportRows, totalBlocks] = await Promise.all([
      this.reportRepository
        .createQueryBuilder('report')
        .select('report.status', 'status')
        .addSelect('COUNT(*)', 'count')
        .groupBy('report.status')
        .getRawMany<{ status: string; count: string }>(),
      this.userBlockRepository.count(),
    ]);

    const reports = reportRows.reduce<Record<string, number>>((acc, row) => {
      acc[row.status] = Number(row.count);
      return acc;
    }, {});

    return {
      reports,
      openReports: reports[ModerationReportStatus.PENDING] || 0,
      totalBlocks,
    };
  }

  async getAdminReports(query: AdminModerationReportsQueryDto): Promise<{
    reports: Array<ModerationReport & { reporter?: Partial<User> | null }>;
    total: number;
    page: number;
    limit: number;
  }> {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 20, 100);
    const qb = this.reportRepository
      .createQueryBuilder('report')
      .leftJoin(User, 'reporter', 'reporter.user_id = report.reporter_user_id')
      .addSelect([
        'reporter.user_id',
        'reporter.email',
        'reporter.full_name',
        'reporter.avatar',
        'reporter.role',
      ])
      .orderBy('report.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (query.status) {
      qb.andWhere('report.status = :status', { status: query.status });
    }
    if (query.targetType) {
      qb.andWhere('report.target_type = :targetType', {
        targetType: query.targetType,
      });
    }
    if (query.reason) {
      qb.andWhere('report.reason = :reason', { reason: query.reason });
    }
    if (query.reporterUserId) {
      qb.andWhere('report.reporter_user_id = :reporterUserId', {
        reporterUserId: query.reporterUserId,
      });
    }

    const { entities, raw } = await qb.getRawAndEntities();
    const reports = entities.map((report, index) => ({
      ...report,
      reporter: raw[index]?.reporter_user_id
        ? {
            userId: raw[index].reporter_user_id,
            email: raw[index].reporter_email,
            fullName: raw[index].reporter_full_name,
            avatar: raw[index].reporter_avatar,
            role: raw[index].reporter_role,
          }
        : null,
    }));
    const total = await qb.getCount();

    return { reports, total, page, limit };
  }

  async updateAdminReport(
    reportId: number,
    dto: AdminUpdateModerationReportDto,
    adminUserId: number,
  ): Promise<ModerationReport> {
    const report = await this.reportRepository.findOne({ where: { reportId } });
    if (!report) {
      throw new NotFoundException('Report not found');
    }

    report.status = dto.status;
    report.adminNote = dto.adminNote?.trim() || report.adminNote;
    report.reviewedBy = adminUserId;
    report.reviewedAt = new Date();
    return this.reportRepository.save(report);
  }

  async getAdminUserBlocks(query: AdminUserBlocksQueryDto): Promise<{
    blocks: Array<
      UserBlock & {
        blocker?: Partial<User> | null;
        blocked?: Partial<User> | null;
      }
    >;
    total: number;
    page: number;
    limit: number;
  }> {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 20, 100);
    const qb = this.userBlockRepository
      .createQueryBuilder('block')
      .leftJoin(User, 'blocker', 'blocker.user_id = block.blocker_user_id')
      .leftJoin(User, 'blocked', 'blocked.user_id = block.blocked_user_id')
      .addSelect([
        'blocker.user_id',
        'blocker.email',
        'blocker.full_name',
        'blocker.avatar',
        'blocker.role',
        'blocked.user_id',
        'blocked.email',
        'blocked.full_name',
        'blocked.avatar',
        'blocked.role',
      ])
      .orderBy('block.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (query.blockerUserId) {
      qb.andWhere('block.blocker_user_id = :blockerUserId', {
        blockerUserId: query.blockerUserId,
      });
    }
    if (query.blockedUserId) {
      qb.andWhere('block.blocked_user_id = :blockedUserId', {
        blockedUserId: query.blockedUserId,
      });
    }

    const { entities, raw } = await qb.getRawAndEntities();
    const blocks = entities.map((block, index) => ({
      ...block,
      blocker: raw[index]?.blocker_user_id
        ? {
            userId: raw[index].blocker_user_id,
            email: raw[index].blocker_email,
            fullName: raw[index].blocker_full_name,
            avatar: raw[index].blocker_avatar,
            role: raw[index].blocker_role,
          }
        : null,
      blocked: raw[index]?.blocked_user_id
        ? {
            userId: raw[index].blocked_user_id,
            email: raw[index].blocked_email,
            fullName: raw[index].blocked_full_name,
            avatar: raw[index].blocked_avatar,
            role: raw[index].blocked_role,
          }
        : null,
    }));
    const total = await qb.getCount();

    return { blocks, total, page, limit };
  }

  async removeAdminUserBlock(blockId: number): Promise<void> {
    const result = await this.userBlockRepository.delete({ blockId });
    if (!result.affected) {
      throw new NotFoundException('Block not found');
    }
  }

  private async assertReportTargetExists(
    targetType: ModerationTargetType,
    targetId: number,
  ): Promise<void> {
    const exists =
      targetType === ModerationTargetType.POST
        ? await this.postRepository.exist({ where: { id: targetId } })
        : targetType === ModerationTargetType.COMMENT
          ? await this.commentRepository.exist({ where: { id: targetId } })
          : await this.chatMessageRepository.exist({ where: { id: targetId } });

    if (!exists) {
      throw new NotFoundException('Report target not found');
    }
  }
}
