import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { SocialFeedService } from '@modules/social-feed/social-feed.service';
import { AnnouncementsService } from '@modules/announcements/announcements.service';
import { AdminAuditService } from '@modules/admin/admin-audit.service';
import { StaffPermission, STAFF_MODULES } from '@modules/users/entities/staff-permission.entity';
import { User } from '@modules/users/entities/user.entity';
import { UserDevice } from '@modules/user-devices/entities/user-device.entity';
import { UserNotification } from '@modules/notifications/entities/notification.entity';
import { NotificationType } from '@common/interfaces';
import { ApnsPushService } from './apns-push.service';
import {
  TelegramOpsDraft,
  TelegramOpsDraftMedia,
  TelegramOpsStaffLink,
} from './entities';

type InlineButton = { text: string; callback_data: string };
type TelegramOpsStaff = {
  link: TelegramOpsStaffLink;
  user: User;
};

const ANNOUNCEMENT_TYPES = ['info', 'update', 'promo', 'warning', 'maintenance'] as const;
const DRAFT_TTL_MINUTES = 15;
const MAX_IMAGES_PER_POST = 9;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

@Injectable()
export class TelegramOpsService {
  private readonly logger = new Logger(TelegramOpsService.name);
  private readonly botToken: string;
  private readonly apiUrl: string;
  private readonly siteUrl: string;
  private readonly albumPreviewTimers = new Map<number, NodeJS.Timeout>();

  constructor(
    private readonly configService: ConfigService,
    private readonly socialFeedService: SocialFeedService,
    private readonly announcementsService: AnnouncementsService,
    private readonly adminAuditService: AdminAuditService,
    private readonly apnsPushService: ApnsPushService,
    @InjectRepository(TelegramOpsStaffLink)
    private readonly staffLinkRepo: Repository<TelegramOpsStaffLink>,
    @InjectRepository(TelegramOpsDraft)
    private readonly draftRepo: Repository<TelegramOpsDraft>,
    @InjectRepository(TelegramOpsDraftMedia)
    private readonly draftMediaRepo: Repository<TelegramOpsDraftMedia>,
    @InjectRepository(StaffPermission)
    private readonly permissionRepo: Repository<StaffPermission>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(UserDevice)
    private readonly userDeviceRepo: Repository<UserDevice>,
    @InjectRepository(UserNotification)
    private readonly notificationRepo: Repository<UserNotification>,
  ) {
    this.botToken = this.configService.get<string>('TELEGRAM_BOT_TOKEN') || '';
    this.apiUrl = `https://api.telegram.org/bot${this.botToken}`;
    this.siteUrl = this.configService.get<string>('FRONTEND_URL', 'https://vunven.vn');
  }

  async handleUpdate(update: any): Promise<boolean> {
    const message = update?.message;
    const callback = update?.callback_query;

    if (callback?.data?.startsWith('ops:')) {
      try {
        await this.handleCallback(callback);
      } catch (error) {
        this.logger.warn(`Telegram ops callback failed: ${error.message}`);
        const chatId = callback.message?.chat?.id?.toString();
        if (chatId) await this.sendMessage(chatId, error.message || 'Không xử lý được thao tác.');
      }
      return true;
    }

    if (!message || message.chat?.type !== 'private') {
      return false;
    }

    const text = message.text?.trim();
    const telegramUserId = message.from?.id?.toString();
    const chatId = message.chat.id.toString();
    const command = text?.split(/\s+/)[0]?.split('@')[0]?.toLowerCase();

    if (!telegramUserId) return false;

    if (command === '/whoami') {
      await this.sendMessage(chatId, [
        `Telegram ID: ${telegramUserId}`,
        message.from?.username ? `Username: @${message.from.username}` : 'Username: chưa có',
      ].join('\n'));
      return true;
    }

    if (command === '/ops') {
      const staff = await this.getAuthorizedStaff(telegramUserId, message.from?.username);
      if (!staff) {
        await this.sendMessage(
          chatId,
          'Tài khoản Telegram này chưa được liên kết staff hoặc đang bị tắt quyền Ops.',
        );
        return true;
      }
      await this.assertPermission(staff.user, STAFF_MODULES.TELEGRAM_OPS, 'read');
      await this.sendOpsMenu(chatId);
      return true;
    }

    const activeDraft = await this.getActiveDraft(telegramUserId);
    if (!activeDraft) return false;

    const staff = await this.getAuthorizedStaff(telegramUserId, message.from?.username);
    if (!staff) {
      await this.sendMessage(chatId, 'Staff link không còn hợp lệ. Draft đã bị hủy.');
      await this.cancelDraft(activeDraft, null);
      return true;
    }

    try {
      await this.handleDraftMessage(activeDraft, staff, message);
    } catch (error) {
      this.logger.warn(`Telegram ops draft message failed: ${error.message}`);
      await this.sendMessage(chatId, error.message || 'Không xử lý được draft.');
    }
    return true;
  }

  async listStaffLinks() {
    return this.staffLinkRepo.find({
      relations: ['staffUser'],
      order: { updatedAt: 'DESC' },
    });
  }

  async createStaffLink(dto: {
    telegramUserId: string;
    telegramUsername?: string;
    staffUserId: number;
    createdByAdminId: number;
  }) {
    const staffUser = await this.userRepo.findOne({
      where: { userId: dto.staffUserId },
    });
    if (!staffUser || !['staff', 'employee', 'super_admin'].includes(staffUser.role)) {
      throw new BadRequestException('staffUserId không hợp lệ');
    }

    const existing = await this.staffLinkRepo.findOne({
      where: { telegramUserId: dto.telegramUserId },
    });
    const link = existing || this.staffLinkRepo.create({ telegramUserId: dto.telegramUserId });
    link.telegramUsername = dto.telegramUsername || link.telegramUsername || null;
    link.staffUserId = dto.staffUserId;
    link.createdByAdminId = dto.createdByAdminId;
    link.isActive = true;
    const saved = await this.staffLinkRepo.save(link);

    await this.adminAuditService.log({
      adminUserId: dto.createdByAdminId,
      action: existing ? 'telegram_ops_staff_link_update' : 'telegram_ops_staff_link_create',
      targetType: 'telegram_ops_staff_link',
      targetId: saved.id.toString(),
      details: {
        telegramUserId: dto.telegramUserId,
        telegramUsername: dto.telegramUsername || null,
        staffUserId: dto.staffUserId,
      },
    });

    return saved;
  }

  async updateStaffLink(
    id: number,
    dto: { telegramUsername?: string; staffUserId?: number; isActive?: boolean },
    adminUserId: number,
  ) {
    const link = await this.staffLinkRepo.findOne({ where: { id } });
    if (!link) throw new NotFoundException('Không tìm thấy Telegram staff link');

    if (dto.telegramUsername !== undefined) link.telegramUsername = dto.telegramUsername || null;
    if (dto.staffUserId !== undefined) link.staffUserId = dto.staffUserId;
    if (dto.isActive !== undefined) link.isActive = dto.isActive;

    const saved = await this.staffLinkRepo.save(link);
    await this.adminAuditService.log({
      adminUserId,
      action: 'telegram_ops_staff_link_update',
      targetType: 'telegram_ops_staff_link',
      targetId: saved.id.toString(),
      details: dto,
    });
    return saved;
  }

  async deleteStaffLink(id: number, adminUserId: number) {
    const link = await this.staffLinkRepo.findOne({ where: { id } });
    if (!link) throw new NotFoundException('Không tìm thấy Telegram staff link');
    await this.staffLinkRepo.delete(id);
    await this.adminAuditService.log({
      adminUserId,
      action: 'telegram_ops_staff_link_delete',
      targetType: 'telegram_ops_staff_link',
      targetId: id.toString(),
      details: { telegramUserId: link.telegramUserId, staffUserId: link.staffUserId },
    });
    return { success: true };
  }

  private async handleCallback(callback: any) {
    const callbackId = callback.id;
    const data = callback.data as string;
    const chatId = callback.message?.chat?.id?.toString();
    const telegramUserId = callback.from?.id?.toString();
    const username = callback.from?.username;

    await this.answerCallback(callbackId);
    if (!chatId || !telegramUserId) return;

    const staff = await this.getAuthorizedStaff(telegramUserId, username);
    if (!staff) {
      await this.sendMessage(chatId, 'Bạn chưa được cấp quyền Telegram Ops.');
      return;
    }

    const parts = data.split(':');
    const action = parts[1];
    const draftId = Number(parts[2]);

    if (action === 'start') {
      await this.startFlow(chatId, staff, parts[2] as 'community' | 'announcement');
      return;
    }

    if (!draftId) {
      await this.sendMessage(chatId, 'Callback không hợp lệ.');
      return;
    }

    const draft = await this.draftRepo.findOne({
      where: { id: draftId },
      relations: ['media'],
    });
    if (!draft || draft.telegramUserId !== telegramUserId) {
      await this.sendMessage(chatId, 'Draft không tồn tại hoặc không thuộc về bạn.');
      return;
    }
    if (draft.expiresAt < new Date()) {
      draft.status = 'expired';
      await this.draftRepo.save(draft);
      await this.sendMessage(chatId, 'Preview đã hết hạn. Vui lòng tạo draft mới bằng /ops.');
      return;
    }

    if (action === 'cancel') {
      await this.cancelDraft(draft, staff.user.userId);
      await this.sendMessage(chatId, 'Đã hủy draft và xóa dữ liệu tạm.');
      return;
    }

    if (action === 'preview') {
      await this.sendPreview(chatId, draft);
      return;
    }

    if (action === 'annType') {
      const type = parts[3] as TelegramOpsDraft['announcementType'];
      if (!ANNOUNCEMENT_TYPES.includes(type as any)) {
        await this.sendMessage(chatId, 'Loại thông báo không hợp lệ.');
        return;
      }
      draft.announcementType = type;
      draft.icon = this.iconForAnnouncementType(type);
      draft.step = 'announcement_pinned';
      await this.draftRepo.save(draft);
      await this.sendMessage(chatId, 'Có ghim thông báo này không?', [
        [
          { text: 'Không ghim', callback_data: `ops:pin:${draft.id}:0` },
          { text: 'Ghim', callback_data: `ops:pin:${draft.id}:1` },
        ],
      ]);
      return;
    }

    if (action === 'pin') {
      draft.isPinned = parts[3] === '1';
      draft.step = 'preview';
      draft.status = 'preview';
      await this.draftRepo.save(draft);
      await this.sendPreview(chatId, draft);
      return;
    }

    if (action === 'publish' || action === 'push') {
      if (draft.status === 'published') {
        const targetId =
          draft.kind === 'community_post'
            ? draft.publishedPostId
            : draft.publishedAnnouncementId;
        await this.sendMessage(
          chatId,
          `Draft này đã được đăng rồi. ID: ${targetId || 'n/a'}`,
        );
        return;
      }

      if (['cancelled', 'expired', 'publishing'].includes(draft.status)) {
        await this.sendMessage(chatId, 'Draft này không còn ở trạng thái có thể đăng.');
        return;
      }

      draft.status = 'publishing';
      await this.draftRepo.save(draft);

      try {
        await this.publishDraft(chatId, draft, staff, action === 'push');
      } catch (error) {
        draft.status = 'preview';
        await this.draftRepo.save(draft);
        throw error;
      }
    }
  }

  private async handleDraftMessage(
    draft: TelegramOpsDraft,
    staff: TelegramOpsStaff,
    message: any,
  ) {
    const chatId = message.chat.id.toString();
    const text = message.text?.trim();

    if (text === '/cancel') {
      await this.cancelDraft(draft, staff.user.userId);
      await this.sendMessage(chatId, 'Đã hủy draft.');
      return;
    }

    if (draft.kind === 'community_post') {
      await this.handleCommunityMessage(draft, staff, message);
      return;
    }

    await this.handleAnnouncementMessage(draft, staff, message);
  }

  private async handleCommunityMessage(
    draft: TelegramOpsDraft,
    staff: TelegramOpsStaff,
    message: any,
  ) {
    const chatId = message.chat.id.toString();
    const text = message.text?.trim();

    await this.assertPermission(staff.user, STAFF_MODULES.COMMUNITY_POST, 'create');

    if (draft.step === 'community_content') {
      if (!text) {
        await this.sendMessage(chatId, 'Gửi nội dung bài đăng dạng text trước.');
        return;
      }
      draft.content = text;
      draft.step = 'community_media';
      await this.draftRepo.save(draft);
      await this.sendMessage(
        chatId,
        'Đã nhận nội dung. Gửi tối đa 9 ảnh nếu cần, hoặc bấm Preview để xem trước.',
        [[{ text: 'Preview', callback_data: `ops:preview:${draft.id}` }]],
      );
      return;
    }

    if (text === '/preview' || text?.toLowerCase() === 'preview') {
      draft.status = 'preview';
      draft.step = 'preview';
      await this.draftRepo.save(draft);
      await this.sendPreview(chatId, draft);
      return;
    }

    if (message.photo?.length) {
      await this.handleCommunityPhoto(draft, message);
      await this.sendMessage(chatId, 'Đã nhận ảnh. Có thể gửi thêm ảnh hoặc bấm Preview.', [
        [{ text: 'Preview', callback_data: `ops:preview:${draft.id}` }],
      ]);
      this.scheduleAlbumPreview(draft.id, chatId);
      return;
    }

    await this.sendMessage(chatId, 'Gửi ảnh, /preview để xem trước, hoặc /cancel để hủy.');
  }

  private async handleAnnouncementMessage(
    draft: TelegramOpsDraft,
    staff: TelegramOpsStaff,
    message: any,
  ) {
    const chatId = message.chat.id.toString();
    const text = message.text?.trim();
    await this.assertPermission(staff.user, STAFF_MODULES.ANNOUNCEMENT, 'create');

    if (!text) {
      await this.sendMessage(chatId, 'Luồng thông báo chỉ nhận text trong V1.');
      return;
    }

    if (draft.step === 'announcement_title') {
      draft.title = text.slice(0, 500);
      draft.step = 'announcement_content';
      await this.draftRepo.save(draft);
      await this.sendMessage(chatId, 'Gửi nội dung thông báo.');
      return;
    }

    if (draft.step === 'announcement_content') {
      draft.content = text;
      draft.step = 'announcement_type';
      await this.draftRepo.save(draft);
      await this.sendMessage(chatId, 'Chọn loại thông báo:', [
        [
          { text: 'Info', callback_data: `ops:annType:${draft.id}:info` },
          { text: 'Update', callback_data: `ops:annType:${draft.id}:update` },
          { text: 'Promo', callback_data: `ops:annType:${draft.id}:promo` },
        ],
        [
          { text: 'Warning', callback_data: `ops:annType:${draft.id}:warning` },
          { text: 'Maintenance', callback_data: `ops:annType:${draft.id}:maintenance` },
        ],
      ]);
      return;
    }

    await this.sendMessage(chatId, 'Chọn tiếp bằng nút trong bot hoặc /cancel để hủy.');
  }

  private async startFlow(
    chatId: string,
    staff: TelegramOpsStaff,
    kind: 'community' | 'announcement',
  ) {
    await this.assertPermission(staff.user, STAFF_MODULES.TELEGRAM_OPS, 'read');
    await this.enforceDailyLimit(staff.user.userId, 'draft');

    const draft = this.draftRepo.create({
      kind: kind === 'community' ? 'community_post' : 'announcement',
      status: 'composing',
      step: kind === 'community' ? 'community_content' : 'announcement_title',
      createdByStaffUserId: staff.user.userId,
      telegramUserId: staff.link.telegramUserId,
      telegramChatId: chatId,
      expiresAt: new Date(Date.now() + DRAFT_TTL_MINUTES * 60 * 1000),
      announcementType: kind === 'announcement' ? 'info' : null,
      icon: kind === 'announcement' ? '📢' : null,
      isPinned: false,
    });
    const saved = await this.draftRepo.save(draft);

    await this.adminAuditService.log({
      adminUserId: staff.user.userId,
      action: 'telegram_ops_draft_create',
      targetType: 'telegram_ops_draft',
      targetId: saved.id.toString(),
      details: { kind: saved.kind },
    });

    await this.sendMessage(
      chatId,
      kind === 'community'
        ? 'Gửi nội dung bài đăng cộng đồng.'
        : 'Gửi tiêu đề thông báo hệ thống.',
    );
  }

  private async handleCommunityPhoto(draft: TelegramOpsDraft, message: any) {
    await this.enforceDailyLimit(draft.createdByStaffUserId, 'image');
    const existingCount = await this.draftMediaRepo.count({
      where: { draftId: draft.id },
    });
    if (existingCount >= MAX_IMAGES_PER_POST) {
      await this.sendMessage(draft.telegramChatId, 'Đã đủ 9 ảnh cho bài này.');
      return;
    }

    const photo = [...message.photo].sort((a, b) => (b.file_size || 0) - (a.file_size || 0))[0];
    if (photo.file_size && photo.file_size > MAX_IMAGE_BYTES) {
      await this.sendMessage(draft.telegramChatId, 'Ảnh vượt quá 10MB, vui lòng gửi ảnh nhỏ hơn.');
      return;
    }

    try {
      const uploaded = await this.uploadTelegramPhoto(photo.file_id);
      await this.draftMediaRepo.save(
        this.draftMediaRepo.create({
          draftId: draft.id,
          telegramFileId: photo.file_id,
          url: uploaded.url,
          deleteUrl: uploaded.deleteUrl,
          provider: 'imgbb',
          sortOrder: existingCount,
          mimeType: uploaded.mimeType,
          size: uploaded.size,
        }),
      );
    } catch (error) {
      this.logger.warn(`Telegram ops image upload failed: ${error.message}`);
      await this.sendMessage(draft.telegramChatId, 'Upload ảnh lỗi. Bạn có thể thử lại hoặc /preview với ảnh đã upload.');
    }
  }

  private scheduleAlbumPreview(draftId: number, chatId: string) {
    const current = this.albumPreviewTimers.get(draftId);
    if (current) clearTimeout(current);
    const timer = setTimeout(async () => {
      this.albumPreviewTimers.delete(draftId);
      const draft = await this.draftRepo.findOne({
        where: { id: draftId },
        relations: ['media'],
      });
      if (!draft || draft.status === 'published' || draft.status === 'cancelled') return;
      await this.sendPreview(chatId, draft);
    }, 2000);
    this.albumPreviewTimers.set(draftId, timer);
  }

  private async sendOpsMenu(chatId: string) {
    await this.sendMessage(chatId, 'Telegram Ops', [
      [
        { text: 'Đăng cộng đồng', callback_data: 'ops:start:community' },
        { text: 'Thông báo hệ thống', callback_data: 'ops:start:announcement' },
      ],
    ]);
  }

  private async sendPreview(chatId: string, draft: TelegramOpsDraft) {
    const media = draft.media || (await this.draftMediaRepo.find({
      where: { draftId: draft.id },
      order: { sortOrder: 'ASC' },
    }));
    const title = draft.kind === 'community_post' ? 'Preview bài cộng đồng' : 'Preview thông báo';
    const lines =
      draft.kind === 'community_post'
        ? [
            title,
            '',
            this.truncate(draft.content || '(trống)', 1200),
            '',
            `Ảnh: ${media.length}/${MAX_IMAGES_PER_POST}`,
          ]
        : [
            title,
            '',
            `Tiêu đề: ${draft.title || '(trống)'}`,
            `Loại: ${draft.announcementType || 'info'}`,
            `Ghim: ${draft.isPinned ? 'Có' : 'Không'}`,
            '',
            this.truncate(draft.content || '(trống)', 1200),
          ];

    draft.status = 'preview';
    draft.step = 'preview';
    await this.draftRepo.save(draft);

    await this.sendMessage(chatId, lines.join('\n'), [
      [
        { text: 'Hủy', callback_data: `ops:cancel:${draft.id}` },
        { text: draft.kind === 'community_post' ? 'Đăng cộng đồng' : 'Đăng thông báo', callback_data: `ops:publish:${draft.id}` },
        { text: 'Đăng + Push', callback_data: `ops:push:${draft.id}` },
      ],
    ]);
  }

  private async publishDraft(
    chatId: string,
    draft: TelegramOpsDraft,
    staff: TelegramOpsStaff,
    withPush: boolean,
  ) {
    if (draft.kind === 'community_post') {
      await this.assertPermission(staff.user, STAFF_MODULES.COMMUNITY_POST, 'create');
      if (withPush) await this.assertPermission(staff.user, STAFF_MODULES.COMMUNITY_POST_PUSH, 'create');
      await this.publishCommunityDraft(chatId, draft, staff, withPush);
      return;
    }

    await this.assertPermission(staff.user, STAFF_MODULES.ANNOUNCEMENT, 'create');
    if (withPush) await this.assertPermission(staff.user, STAFF_MODULES.ANNOUNCEMENT_PUSH, 'create');
    await this.publishAnnouncementDraft(chatId, draft, staff, withPush);
  }

  private async publishCommunityDraft(
    chatId: string,
    draft: TelegramOpsDraft,
    staff: TelegramOpsStaff,
    withPush: boolean,
  ) {
    const media = await this.draftMediaRepo.find({
      where: { draftId: draft.id },
      order: { sortOrder: 'ASC' },
    });
    if (!draft.content && media.length === 0) {
      throw new BadRequestException('Draft chưa có nội dung hoặc ảnh');
    }

    const post = await this.socialFeedService.createPost(staff.user.userId, {
      content: draft.content || '',
      imageUrl: media[0]?.url,
      mediaUrls: media.map((item) => item.url),
      postType: media.length > 0 ? 'image' : 'text',
      tags: ['telegram_ops'],
      source: 'telegram_ops',
    });

    draft.publishedPostId = post.id;
    draft.status = 'published';
    draft.step = 'preview';

    if (withPush) {
      const pushId = await this.createBroadcastNotification({
        title: 'Bài mới từ Vun Vén',
        body: this.truncate(draft.content || 'Có bài viết mới trong cộng đồng.', 180),
        linkUrl: `/s/post/${post.id}`,
        type: NotificationType.SYSTEM,
        metadata: {
          type: 'community_post',
          postId: String(post.id),
          deepLink: `vunven://community/posts/${post.id}`,
          webUrl: `${this.siteUrl}/s/post/${post.id}`,
          imageUrl: media[0]?.url || null,
        },
      });
      draft.pushNotificationId = pushId;
    }

    await this.draftRepo.save(draft);
    await this.adminAuditService.log({
      adminUserId: staff.user.userId,
      action: withPush ? 'telegram_ops_publish_community_push' : 'telegram_ops_publish_community',
      targetType: 'post',
      targetId: post.id.toString(),
      details: {
        draftId: draft.id,
        mediaCount: media.length,
        pushNotificationId: draft.pushNotificationId,
      },
    });

    await this.sendMessage(
      chatId,
      withPush
        ? `Đã đăng cộng đồng + tạo thông báo trong app. Post ID: ${post.id}`
        : `Đã đăng cộng đồng. Post ID: ${post.id}`,
    );
  }

  private async publishAnnouncementDraft(
    chatId: string,
    draft: TelegramOpsDraft,
    staff: TelegramOpsStaff,
    withPush: boolean,
  ) {
    if (!draft.title || !draft.content) {
      throw new BadRequestException('Draft thông báo chưa đủ tiêu đề/nội dung');
    }

    const announcement = await this.announcementsService.create(
      {
        title: draft.title,
        content: draft.content,
        type: draft.announcementType || 'info',
        icon: draft.icon || this.iconForAnnouncementType(draft.announcementType || 'info'),
        isPinned: draft.isPinned,
        source: 'telegram_ops',
      },
      staff.user.userId,
    );

    draft.publishedAnnouncementId = announcement.id;
    draft.status = 'published';
    draft.step = 'preview';

    if (withPush) {
      const pushId = await this.createBroadcastNotification({
        title: draft.title,
        body: this.truncate(draft.content, 180),
        linkUrl: '/announcements',
        type: NotificationType.SYSTEM,
        metadata: {
          type: 'announcement',
          announcementId: String(announcement.id),
          deepLink: `vunven://announcements/${announcement.id}`,
          webUrl: `${this.siteUrl}/announcements`,
        },
      });
      draft.pushNotificationId = pushId;
    }

    await this.draftRepo.save(draft);
    await this.adminAuditService.log({
      adminUserId: staff.user.userId,
      action: withPush ? 'telegram_ops_publish_announcement_push' : 'telegram_ops_publish_announcement',
      targetType: 'announcement',
      targetId: announcement.id.toString(),
      details: {
        draftId: draft.id,
        type: draft.announcementType,
        isPinned: draft.isPinned,
        pushNotificationId: draft.pushNotificationId,
      },
    });

    await this.sendMessage(
      chatId,
      withPush
        ? `Đã đăng thông báo + tạo thông báo trong app. Announcement ID: ${announcement.id}`
        : `Đã đăng thông báo. Announcement ID: ${announcement.id}`,
    );
  }

  private async cancelDraft(draft: TelegramOpsDraft, adminUserId: number | null) {
    const media = await this.draftMediaRepo.find({ where: { draftId: draft.id } });
    await Promise.allSettled(
      media
        .filter((item) => item.deleteUrl)
        .map((item) => fetch(item.deleteUrl as string).catch(() => undefined)),
    );
    await this.draftMediaRepo.delete({ draftId: draft.id });
    draft.status = 'cancelled';
    await this.draftRepo.save(draft);
    if (adminUserId) {
      await this.adminAuditService.log({
        adminUserId,
        action: 'telegram_ops_draft_cancel',
        targetType: 'telegram_ops_draft',
        targetId: draft.id.toString(),
        details: { kind: draft.kind, mediaCount: media.length },
      });
    }
  }

  private async getAuthorizedStaff(
    telegramUserId: string,
    telegramUsername?: string,
  ): Promise<TelegramOpsStaff | null> {
    const link = await this.staffLinkRepo.findOne({
      where: { telegramUserId, isActive: true },
      relations: ['staffUser'],
    });
    if (!link || !link.staffUser) return null;
    link.telegramUsername = telegramUsername || link.telegramUsername;
    link.lastSeenAt = new Date();
    await this.staffLinkRepo.save(link);
    return { link, user: link.staffUser };
  }

  private async getActiveDraft(telegramUserId: string) {
    return this.draftRepo.findOne({
      where: [
        { telegramUserId, status: 'composing' },
        { telegramUserId, status: 'preview' },
      ],
      relations: ['media'],
      order: { createdAt: 'DESC' },
    });
  }

  private async assertPermission(
    user: User,
    module: string,
    action: 'read' | 'create',
  ) {
    if (['super_admin', 'admin'].includes(user.role)) return;
    const permission = await this.permissionRepo.findOne({
      where: { userId: user.userId, module },
    });
    const allowed = action === 'read' ? permission?.canRead : permission?.canCreate;
    if (!allowed) {
      throw new ForbiddenException(`Thiếu quyền: ${module}.${action}`);
    }
  }

  private async enforceDailyLimit(
    staffUserId: number,
    kind: 'draft' | 'image',
  ) {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    if (kind === 'draft') {
      const count = await this.draftRepo.count({
        where: { createdByStaffUserId: staffUserId, createdAt: MoreThan(since) },
      });
      if (count >= 20) throw new ForbiddenException('Vượt giới hạn 20 draft/ngày');
    } else if (kind === 'image') {
      const count = await this.draftMediaRepo
        .createQueryBuilder('media')
        .innerJoin('media.draft', 'draft')
        .where('draft.created_by_staff_user_id = :staffUserId', { staffUserId })
        .andWhere('media.created_at > :since', { since })
        .getCount();
      if (count >= 50) throw new ForbiddenException('Vượt giới hạn 50 ảnh/ngày');
    }
  }

  private async uploadTelegramPhoto(fileId: string) {
    const imgbbKey = this.configService.get<string>('IMGBB_API_KEY');
    if (!imgbbKey) throw new BadRequestException('IMGBB_API_KEY chưa cấu hình');

    const fileResp = await fetch(`${this.apiUrl}/getFile?file_id=${encodeURIComponent(fileId)}`);
    const fileJson = await fileResp.json();
    const filePath = fileJson?.result?.file_path;
    if (!fileJson?.ok || !filePath) throw new BadRequestException('Không lấy được Telegram file');

    const downloadResp = await fetch(`https://api.telegram.org/file/bot${this.botToken}/${filePath}`);
    const mimeType = downloadResp.headers.get('content-type') || 'application/octet-stream';
    const bytes = Buffer.from(await downloadResp.arrayBuffer());
    if (!ALLOWED_IMAGE_TYPES.has(mimeType)) {
      throw new BadRequestException('Định dạng ảnh không được hỗ trợ');
    }
    if (bytes.byteLength > MAX_IMAGE_BYTES) {
      throw new BadRequestException('Ảnh vượt quá 10MB');
    }

    const form = new URLSearchParams();
    form.set('key', imgbbKey);
    form.set('image', bytes.toString('base64'));
    form.set('name', `vunven-ops-${Date.now()}`);

    const uploadResp = await fetch('https://api.imgbb.com/1/upload', {
      method: 'POST',
      body: form,
    });
    const uploadJson = await uploadResp.json();
    const url = uploadJson?.data?.url;
    if (!uploadJson?.success || !url) {
      throw new BadRequestException('Upload ImgBB thất bại');
    }

    return {
      url,
      deleteUrl: uploadJson.data.delete_url || null,
      mimeType,
      size: bytes.byteLength,
    };
  }

  private async createBroadcastNotification(params: {
    title: string;
    body: string;
    linkUrl: string;
    type: NotificationType;
    metadata: Record<string, unknown>;
  }) {
    const pushId = randomUUID();
    const rows = await this.userRepo
      .createQueryBuilder('user')
      .select('user.userId', 'userId')
      .where("COALESCE(user.accountStatus, 'active') NOT IN (:...excluded)", {
        excluded: ['deleted', 'deletion_scheduled'],
      })
      .getRawMany<{ userId: number }>();
    const userIds = rows.map((row) => Number(row.userId));

    const pushDevices =
      userIds.length > 0
        ? await this.userDeviceRepo
            .createQueryBuilder('device')
            .where('device.user_id IN (:...userIds)', { userIds })
            .andWhere('device.brand = :brand', { brand: 'vunven' })
            .andWhere('device.push_token IS NOT NULL')
            .andWhere("device.push_token <> ''")
            .andWhere("LOWER(COALESCE(device.push_provider, '')) = 'apns'")
            .getMany()
        : [];

    const nativePushResult = await this.apnsPushService.sendToDevices(pushDevices, {
      title: params.title,
      body: params.body,
      metadata: params.metadata,
    });

    if (rows.length > 0) {
      await this.notificationRepo.save(
        rows.map((row) =>
          this.notificationRepo.create({
            userId: Number(row.userId),
            brand: 'vunven',
            sourceApp: 'vunven-backend',
            title: params.title,
            message: params.body,
            type: params.type,
            linkUrl: params.linkUrl,
            metadata: {
              ...params.metadata,
              pushId,
              nativePushStatus: nativePushResult.status,
              nativePushSuccessCount: nativePushResult.successCount,
              nativePushFailureCount: nativePushResult.failureCount,
              nativePushDeviceCount: nativePushResult.totalDevices,
              nativePushFailureReasons: nativePushResult.failureReasons || [],
              nativePushAttemptedEnvironments: nativePushResult.attemptedEnvironments || [],
            },
          }),
        ),
      );
    }

    this.logger.log(
      `Telegram ops notification ${pushId}: in-app recipients=${rows.length}, apns status=${nativePushResult.status}, devices=${nativePushResult.totalDevices}, sent=${nativePushResult.successCount}, failed=${nativePushResult.failureCount}`,
    );

    return pushId;
  }

  private iconForAnnouncementType(type: string) {
    switch (type) {
      case 'promo':
        return '🎁';
      case 'warning':
        return '⚠️';
      case 'maintenance':
        return '🛠️';
      case 'update':
        return '✨';
      default:
        return '📢';
    }
  }

  private truncate(value: string, max: number) {
    return value.length > max ? `${value.slice(0, max - 1)}…` : value;
  }

  private async sendMessage(chatId: string, text: string, keyboard?: InlineButton[][]) {
    if (!this.botToken) return;
    const payload: Record<string, unknown> = {
      chat_id: chatId,
      text,
      disable_web_page_preview: true,
    };
    if (keyboard) {
      payload.reply_markup = { inline_keyboard: keyboard };
    }
    await fetch(`${this.apiUrl}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }

  private async answerCallback(callbackId: string) {
    if (!this.botToken || !callbackId) return;
    await fetch(`${this.apiUrl}/answerCallbackQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ callback_query_id: callbackId }),
    }).catch(() => undefined);
  }
}
