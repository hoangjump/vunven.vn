import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Mission } from './entities/mission.entity';
import { MissionSubmission } from './entities/mission-submission.entity';
import { MissionBannedUser } from './entities/mission-banned-user.entity';
import { MissionsService } from './missions.service';
import { MissionsController } from './missions.controller';
import { CoinsModule } from '@modules/coins/coins.module';
import { NotificationsModule } from '@modules/notifications/notifications.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Mission, MissionSubmission, MissionBannedUser]),
    CoinsModule,
    NotificationsModule,
  ],
  controllers: [MissionsController],
  providers: [MissionsService],
  exports: [MissionsService],
})
export class MissionsModule {}
