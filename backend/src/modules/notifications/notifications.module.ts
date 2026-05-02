import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { NotificationPreferencesService } from './notification-preferences.service';
import { UserNotification } from './entities/notification.entity';
import { NotificationPreference } from './entities/notification-preference.entity';
import { ChatbotSession } from '@modules/chatbot/entities/chatbot-session.entity';

/**
 * Notifications Module
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserNotification,
      NotificationPreference,
      ChatbotSession,
    ]),
  ],
  controllers: [NotificationsController],
  providers: [NotificationsService, NotificationPreferencesService],
  exports: [NotificationsService, NotificationPreferencesService],
})
export class NotificationsModule {}
