import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnnouncementsController } from './announcements.controller';
import { AnnouncementsService } from './announcements.service';
import { AnnouncementImageService } from './announcement-image.service';
import { Announcement } from './entities/announcement.entity';
import { AnnouncementLike } from './entities/announcement-like.entity';
import { AnnouncementComment } from './entities/announcement-comment.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Announcement,
      AnnouncementLike,
      AnnouncementComment,
    ]),
  ],
  controllers: [AnnouncementsController],
  providers: [AnnouncementsService, AnnouncementImageService],
  exports: [AnnouncementsService],
})
export class AnnouncementsModule {}
