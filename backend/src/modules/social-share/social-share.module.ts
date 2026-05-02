import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MediaModule } from '@modules/media/media.module';
import { Post } from '@modules/social-feed/entities/post.entity';
import { SocialShareService } from './social-share.service';

@Module({
  imports: [TypeOrmModule.forFeature([Post]), MediaModule],
  providers: [SocialShareService],
  exports: [SocialShareService],
})
export class SocialShareModule {}
