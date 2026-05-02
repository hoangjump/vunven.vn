import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SocialChannelsController } from './social-channels.controller';
import { SocialChannelsService } from './social-channels.service';
import { SocialChannel } from './entities/social-channel.entity';

@Module({
  imports: [TypeOrmModule.forFeature([SocialChannel])],
  controllers: [SocialChannelsController],
  providers: [SocialChannelsService],
  exports: [SocialChannelsService],
})
export class SocialChannelsModule {}
