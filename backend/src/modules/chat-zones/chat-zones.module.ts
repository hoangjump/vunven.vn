import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ChatZonesController } from './chat-zones.controller';
import { AdminChatZonesController } from './admin-chat-zones.controller';
import { ChatZonesService } from './chat-zones.service';
import { ChatZonesRepository } from './chat-zones.repository';
import { ChatZonesGateway } from './chat-zones.gateway';
import { ChatRoom, ChatMessage } from './entities';
import { ContentLinkModule } from '@common/services/content-link.module';
import { UsersModule } from '@modules/users/users.module';
import { ModerationModule } from '@modules/moderation/moderation.module';

/**
 * Chat Zones Module
 * Handles real-time chat functionality
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([ChatRoom, ChatMessage]),
    ContentLinkModule,
    UsersModule,
    ModerationModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: configService.get<string>('JWT_EXPIRES_IN', '7d'),
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [ChatZonesController, AdminChatZonesController],
  providers: [ChatZonesService, ChatZonesRepository, ChatZonesGateway],
  exports: [ChatZonesService, ChatZonesRepository],
})
export class ChatZonesModule {}
