import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { Repository } from 'typeorm';
import { NotificationType } from '@common/interfaces';
import { PlatformConfigService } from '@modules/platform-config/platform-config.service';
import { User } from '@modules/users/entities/user.entity';
import { UserDevice } from '@modules/user-devices/entities/user-device.entity';
import { UserNotification } from '@modules/notifications/entities/notification.entity';
import { ApnsPushService } from '@modules/telegram-bot/apns-push.service';
import { Post } from './entities';

type AiSocialPushConfig = {
  enabled: boolean;
  provider: string;
  apiKey: string;
  model: string;
  timeoutMs: number;
  riskThreshold: number;
};

type AiSocialPushDecision = {
  shouldPush: boolean;
  title: string;
  body: string;
  riskScore: number;
  reason?: string;
};

@Injectable()
export class AiSocialPushService {
  private readonly logger = new Logger(AiSocialPushService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly platformConfigService: PlatformConfigService,
    private readonly apnsPushService: ApnsPushService,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(UserDevice)
    private readonly userDeviceRepo: Repository<UserDevice>,
    @InjectRepository(UserNotification)
    private readonly notificationRepo: Repository<UserNotification>,
  ) {}

  async evaluateAndPush(post: Post) {
    const config = await this.getConfig();
    if (!config.enabled) {
      this.logger.debug('AI social push skipped: disabled');
      return null;
    }
    if (config.provider !== 'gemini') {
      this.logger.warn(`AI social push skipped: unsupported provider ${config.provider}`);
      return null;
    }
    if (!config.apiKey) {
      this.logger.warn('AI social push skipped: missing Gemini API key');
      return null;
    }

    const decision = await this.generateDecision(post, config);
    if (!decision) return null;

    if (!decision.shouldPush) {
      this.logger.log(
        `AI social push skipped post=${post.id}: shouldPush=false risk=${decision.riskScore} reason=${decision.reason || 'n/a'}`,
      );
      return decision;
    }

    if (decision.riskScore > config.riskThreshold) {
      this.logger.warn(
        `AI social push blocked post=${post.id}: risk=${decision.riskScore} threshold=${config.riskThreshold}`,
      );
      return decision;
    }

    await this.createCommunityPush(post, decision);
    return decision;
  }

  private async getConfig(): Promise<AiSocialPushConfig> {
    const sqlConfig =
      await this.platformConfigService.findByPlatformInternal('ai_social_push');
    const extra = sqlConfig?.extraConfig || {};

    return {
      enabled: this.toBool(
        extra.enabled ?? extra.aiSocialPushEnabled,
        this.configService.get<string>('AI_SOCIAL_PUSH_ENABLED', 'false'),
      ),
      provider:
        String(extra.provider || '') ||
        this.configService.get<string>('AI_PUSH_PROVIDER', 'gemini'),
      apiKey:
        sqlConfig?.apiKey ||
        String(extra.apiKey || '') ||
        this.configService.get<string>('GEMINI_API_KEY', ''),
      model:
        String(extra.model || '') ||
        this.configService.get<string>(
          'GEMINI_MODEL',
          'gemini-2.5-flash-lite',
        ),
      timeoutMs: this.toNumber(
        extra.timeoutMs ?? extra.aiPushTimeoutMs,
        this.configService.get<number>('AI_PUSH_TIMEOUT_MS', 5000),
      ),
      riskThreshold: this.toNumber(
        extra.riskThreshold ?? extra.aiPushRiskThreshold,
        this.configService.get<number>('AI_PUSH_RISK_THRESHOLD', 60),
      ),
    };
  }

  private async generateDecision(
    post: Post,
    config: AiSocialPushConfig,
  ): Promise<AiSocialPushDecision | null> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), config.timeoutMs);

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          config.model,
        )}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-goog-api-key': config.apiKey,
          },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [{ text: this.buildPrompt(post) }],
              },
            ],
            generationConfig: {
              temperature: 0.85,
              topP: 0.9,
              maxOutputTokens: 360,
              responseMimeType: 'application/json',
            },
          }),
        },
      );

      if (!response.ok) {
        const text = await response.text().catch(() => '');
        this.logger.warn(
          `Gemini decision failed post=${post.id}: HTTP ${response.status} ${text.slice(0, 180)}`,
        );
        return null;
      }

      const json = await response.json();
      const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      const parsed = this.parseDecision(rawText);
      if (!parsed) {
        this.logger.warn(`Gemini decision parse failed post=${post.id}`);
        return null;
      }
      return parsed;
    } catch (error) {
      this.logger.warn(
        `Gemini decision error post=${post.id}: ${error?.message || error}`,
      );
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }

  private buildPrompt(post: Post) {
    return [
      'Bạn là biên tập viên push notification cho app Vun Vén.',
      'Một bài đã được đăng lên cộng đồng. Hãy quyết định có nên gửi native push không.',
      'Chỉ push nếu nội dung có lợi ích rõ, khẩn cấp, voucher/deal/back mã/cảnh báo quan trọng hoặc thông báo cộng đồng đáng chú ý.',
      'Không push nếu nội dung quá chung chung, test, spam, thiếu ngữ cảnh, dễ gây phiền, nhạy cảm, không an toàn hoặc không có giá trị tức thời.',
      'Viết title/body tự nhiên kiểu nhân viên vận hành Việt Nam, ngắn, có chất deal, không dùng emoji quá đà, không nói như AI.',
      'Trả JSON hợp lệ duy nhất, không markdown, schema:',
      '{"shouldPush":boolean,"title":"max 52 ký tự","body":"max 150 ký tự","riskScore":0-100,"reason":"ngắn"}',
      '',
      `Post ID: ${post.id}`,
      `Loại: ${post.postType}`,
      `Tags: ${(post.tags || []).join(', ') || 'none'}`,
      `Có ảnh: ${post.imageUrl ? 'yes' : 'no'}`,
      'Nội dung:',
      post.content || '',
    ].join('\n');
  }

  private parseDecision(rawText: string | undefined): AiSocialPushDecision | null {
    if (!rawText) return null;
    try {
      const parsed = JSON.parse(rawText);
      return {
        shouldPush: Boolean(parsed.shouldPush),
        title: this.clampText(String(parsed.title || 'Bài mới từ Vun Vén'), 52),
        body: this.clampText(String(parsed.body || ''), 150),
        riskScore: Math.max(0, Math.min(100, Number(parsed.riskScore || 0))),
        reason: this.clampText(String(parsed.reason || ''), 140),
      };
    } catch {
      const match = rawText.match(/\{[\s\S]*\}/);
      if (!match) return null;
      try {
        const parsed = JSON.parse(match[0]);
        return {
          shouldPush: Boolean(parsed.shouldPush),
          title: this.clampText(String(parsed.title || 'Bài mới từ Vun Vén'), 52),
          body: this.clampText(String(parsed.body || ''), 150),
          riskScore: Math.max(0, Math.min(100, Number(parsed.riskScore || 0))),
          reason: this.clampText(String(parsed.reason || ''), 140),
        };
      } catch {
        return null;
      }
    }
  }

  private async createCommunityPush(post: Post, decision: AiSocialPushDecision) {
    const pushId = randomUUID();
    const title = decision.title || 'Bài mới từ Vun Vén';
    const body = decision.body || this.clampText(post.content || '', 150);
    const webUrl = `https://vunven.vn/s/post/${post.id}`;
    const metadata = {
      type: 'community_post',
      postId: String(post.id),
      deepLink: `vunven://community/posts/${post.id}`,
      webUrl,
      imageUrl: post.imageUrl || null,
      aiSocialPush: true,
      aiRiskScore: decision.riskScore,
      aiReason: decision.reason || null,
    };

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

    const nativePushResult = await this.apnsPushService.sendToDevices(
      pushDevices,
      { title, body, metadata },
    );

    if (rows.length > 0) {
      await this.notificationRepo.save(
        rows.map((row) =>
          this.notificationRepo.create({
            userId: Number(row.userId),
            brand: 'vunven',
            sourceApp: 'vunven-backend',
            title,
            message: body,
            type: NotificationType.SYSTEM,
            linkUrl: webUrl,
            metadata: {
              ...metadata,
              pushId,
              nativePushStatus: nativePushResult.status,
              nativePushSuccessCount: nativePushResult.successCount,
              nativePushFailureCount: nativePushResult.failureCount,
              nativePushDeviceCount: nativePushResult.totalDevices,
              nativePushFailureReasons: nativePushResult.failureReasons || [],
              nativePushAttemptedEnvironments:
                nativePushResult.attemptedEnvironments || [],
            },
          }),
        ),
      );
    }

    this.logger.log(
      `AI social push ${pushId}: post=${post.id}, in-app=${rows.length}, apns=${nativePushResult.status}, devices=${nativePushResult.totalDevices}, sent=${nativePushResult.successCount}, failed=${nativePushResult.failureCount}`,
    );
  }

  private toBool(value: unknown, fallback: unknown) {
    const raw = value ?? fallback;
    if (typeof raw === 'boolean') return raw;
    return ['1', 'true', 'yes', 'on'].includes(String(raw).toLowerCase());
  }

  private toNumber(value: unknown, fallback: unknown) {
    const parsed = Number(value ?? fallback);
    return Number.isFinite(parsed) ? parsed : Number(fallback || 0);
  }

  private clampText(value: string, max: number) {
    const trimmed = value.replace(/\s+/g, ' ').trim();
    return trimmed.length > max ? `${trimmed.slice(0, max - 1)}…` : trimmed;
  }
}
