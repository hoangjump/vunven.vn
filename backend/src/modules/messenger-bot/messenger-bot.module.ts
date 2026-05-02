import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { MessengerBotController } from './messenger-bot.controller';
import { MessengerBotService } from './messenger-bot.service';
import { MessengerBotRepository } from './messenger-bot.repository';
import { MessengerLinkToken } from './entities/messenger-link-token.entity';
import { ChatbotModule } from '@modules/chatbot/chatbot.module';
import { FacebookAuthModule } from '@modules/facebook-auth/facebook-auth.module';
import { UsersModule } from '@modules/users/users.module';
import { AuthModule } from '@modules/auth/auth.module';
import { ShopeeModule } from '@modules/shopee/shopee.module';
import { UrlShortenerModule } from '@modules/url-shortener/url-shortener.module';

/**
 * Messenger Bot Module
 * Handles Facebook Messenger chatbot functionality
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([MessengerLinkToken]),
    JwtModule.register({}),
    ChatbotModule,
    forwardRef(() => FacebookAuthModule),
    forwardRef(() => AuthModule),
    UsersModule,
    ShopeeModule,
    UrlShortenerModule,
  ],
  controllers: [MessengerBotController],
  providers: [MessengerBotService, MessengerBotRepository],
  exports: [MessengerBotService],
})
export class MessengerBotModule {}
