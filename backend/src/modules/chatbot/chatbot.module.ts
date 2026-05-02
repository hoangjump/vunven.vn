import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChatbotSession } from './entities/chatbot-session.entity';
import { ChatbotService } from './chatbot.service';
import { ChatbotRepository } from './chatbot.repository';
import { UsersModule } from '@modules/users/users.module';
import { MerchantsModule } from '@modules/merchants/merchants.module';
import { ReferralModule } from '@modules/referral/referral.module';
import { CoinsModule } from '@modules/coins/coins.module';

/**
 * Chatbot Module
 * Shared module for Messenger and Telegram bots
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([ChatbotSession]),
    forwardRef(() => UsersModule),
    forwardRef(() => MerchantsModule),
    forwardRef(() => ReferralModule),
    forwardRef(() => CoinsModule),
  ],
  providers: [ChatbotService, ChatbotRepository],
  exports: [ChatbotService, ChatbotRepository],
})
export class ChatbotModule {}
