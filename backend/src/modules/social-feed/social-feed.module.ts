import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SocialFeedController } from './social-feed.controller';
import { AdminSocialFeedController } from './admin-social-feed.controller';
import { WebhookSocialFeedController } from './webhook-social-feed.controller';
import { SocialFeedService } from './social-feed.service';
import { SocialFeedRepository } from './social-feed.repository';
import { SocialFeedGateway } from './social-feed.gateway';
import {
  Post,
  Poll,
  PollOption,
  PollVote,
  PostLike,
  PostComment,
  PostMedia,
} from './entities';
import { UsersModule } from '@modules/users/users.module';
import { AuthModule } from '@modules/auth/auth.module';
import { ContentLinkModule } from '@common/services/content-link.module';
import { SocialShareModule } from '@modules/social-share/social-share.module';
import { ModerationModule } from '@modules/moderation/moderation.module';
import { PlatformConfigModule } from '@modules/platform-config/platform-config.module';
import { User } from '@modules/users/entities/user.entity';
import { UserDevice } from '@modules/user-devices/entities/user-device.entity';
import { UserNotification } from '@modules/notifications/entities/notification.entity';
import { AiSocialPushService } from './ai-social-push.service';
import { ApnsPushService } from '@modules/telegram-bot/apns-push.service';
import { SocialPostClassifierService } from './social-post-classifier.service';

/**
 * Social Feed Module
 * Handles social feed functionality including posts, likes, comments, and polls
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      Post,
      Poll,
      PollOption,
      PollVote,
      PostLike,
      PostComment,
      PostMedia,
      User,
      UserDevice,
      UserNotification,
    ]),
    UsersModule,
    AuthModule,
    ContentLinkModule,
    SocialShareModule,
    ModerationModule,
    PlatformConfigModule,
  ],
  controllers: [
    SocialFeedController,
    AdminSocialFeedController,
    WebhookSocialFeedController,
  ],
  providers: [
    SocialFeedService,
    SocialFeedRepository,
    SocialFeedGateway,
    AiSocialPushService,
    ApnsPushService,
    SocialPostClassifierService,
  ],
  exports: [
    SocialFeedService,
    SocialFeedRepository,
    AiSocialPushService,
    SocialPostClassifierService,
  ],
})
export class SocialFeedModule {}
