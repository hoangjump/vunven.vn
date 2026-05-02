import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { R2StorageService } from '@modules/media/r2-storage.service';
import { Post } from '@modules/social-feed/entities/post.entity';

interface SocialShareAuthorSnapshot {
  id: number;
  name: string;
  avatar: string | null;
}

interface SocialSharePollSnapshot {
  id: number;
  question: string;
  expiresAt: string | null;
  options: Array<{
    id: number;
    optionText: string;
  }>;
}

export interface SocialPostShareSnapshot {
  entityType: 'social_post';
  entityId: number;
  title: string;
  description: string;
  content: string | null;
  postType: Post['postType'];
  imageUrl: string | null;
  videoUrl: string | null;
  tags: string[];
  author: SocialShareAuthorSnapshot;
  createdAt: string;
  sharePageUrl: string;
  sharePayloadUrl: string;
  deepLink: string;
  ogImageUrl: string;
  poll?: SocialSharePollSnapshot | null;
}

@Injectable()
export class SocialShareService {
  private readonly logger = new Logger(SocialShareService.name);
  private readonly frontendUrl: string;
  private readonly defaultOgImageUrl: string;

  constructor(
    private readonly r2StorageService: R2StorageService,
    private readonly configService: ConfigService,
    @InjectRepository(Post)
    private readonly postRepository: Repository<Post>,
  ) {
    this.frontendUrl = this.configService.get<string>(
      'FRONTEND_URL',
      'https://vunven.vn',
    );
    this.defaultOgImageUrl = `${this.frontendUrl}/og-image.jpg`;
  }

  async publishPostSnapshot(post: Post): Promise<void> {
    if (!post?.id) {
      return;
    }

    try {
      const snapshot = this.buildSnapshot(post);
      const key = this.getPayloadKey(post.id);
      const body = Buffer.from(JSON.stringify(snapshot, null, 2), 'utf-8');

      await this.r2StorageService.upload({
        key,
        body,
        contentType: 'application/json; charset=utf-8',
      });

      await this.postRepository.update(post.id, {
        sharePayloadUrl: snapshot.sharePayloadUrl,
        sharePageUrl: snapshot.sharePageUrl,
        shareGeneratedAt: new Date(),
      });

      this.logger.log(`Published social share snapshot for post ${post.id}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Failed to publish social share snapshot for post ${post?.id}: ${message}`,
      );
    }
  }

  private buildSnapshot(post: Post): SocialPostShareSnapshot {
    const normalizedContent = this.normalizeText(post.content);
    const titleSource =
      this.firstMeaningfulLine(normalizedContent) ||
      this.firstMeaningfulLine(post.poll?.question) ||
      'Bài viết từ cộng đồng Vun Vén';
    const title = this.limitText(titleSource, 120);
    const description = this.limitText(
      normalizedContent || post.poll?.question || title,
      180,
    );
    const sharePageUrl = `${this.frontendUrl}/s/post/${post.id}`;
    const sharePayloadUrl = this.r2StorageService.getPublicUrl(
      this.getPayloadKey(post.id),
    );

    return {
      entityType: 'social_post',
      entityId: post.id,
      title,
      description,
      content: normalizedContent,
      postType: post.postType,
      imageUrl: this.safeHttpUrl(post.imageUrl),
      videoUrl: this.safeHttpUrl(post.videoUrl),
      tags: Array.isArray(post.tags) ? post.tags : [],
      author: {
        id: post.userId,
        name: this.normalizeText(post.user?.fullName) || 'Cộng đồng Vun Vén',
        avatar: this.safeHttpUrl(post.user?.avatar),
      },
      createdAt: post.createdAt.toISOString(),
      sharePageUrl,
      sharePayloadUrl,
      deepLink: `vunven://social/post/${post.id}`,
      ogImageUrl:
        this.safeHttpUrl(post.imageUrl) ||
        this.safeHttpUrl(post.user?.avatar) ||
        this.defaultOgImageUrl,
      poll: post.poll
        ? {
            id: post.poll.id,
            question: post.poll.question,
            expiresAt: post.poll.expiresAt
              ? post.poll.expiresAt.toISOString()
              : null,
            options: Array.isArray(post.poll.options)
              ? post.poll.options.map((option) => ({
                  id: option.id,
                  optionText: option.optionText,
                }))
              : [],
          }
        : null,
    };
  }

  private getPayloadKey(postId: number): string {
    return `social-share/post/${postId}/payload.json`;
  }

  private normalizeText(value?: string | null): string | null {
    if (!value) return null;
    const normalized = value.replace(/\s+/g, ' ').trim();
    return normalized || null;
  }

  private firstMeaningfulLine(value?: string | null): string | null {
    if (!value) return null;
    const line = value
      .split('\n')
      .map((item) => item.trim())
      .find(Boolean);
    return line || null;
  }

  private limitText(value: string, maxLength: number): string {
    if (value.length <= maxLength) {
      return value;
    }
    return `${value.slice(0, maxLength - 1).trimEnd()}...`;
  }

  private safeHttpUrl(value?: string | null): string | null {
    if (!value) return null;
    try {
      const url = new URL(value);
      return ['http:', 'https:'].includes(url.protocol) ? value : null;
    } catch {
      return null;
    }
  }
}
