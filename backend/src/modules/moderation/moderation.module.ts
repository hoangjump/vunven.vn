import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChatMessage } from '@modules/chat-zones/entities';
import { Post, PostComment } from '@modules/social-feed/entities';
import { User } from '@modules/users/entities/user.entity';
import { AdminModerationController } from './admin-moderation.controller';
import { ModerationController } from './moderation.controller';
import { ModerationService } from './moderation.service';
import { ModerationReport, UserBlock } from './entities';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ModerationReport,
      UserBlock,
      User,
      Post,
      PostComment,
      ChatMessage,
    ]),
  ],
  controllers: [ModerationController, AdminModerationController],
  providers: [ModerationService],
  exports: [ModerationService],
})
export class ModerationModule {}
