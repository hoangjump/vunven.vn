import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { EventsRepository } from './events.repository';
import { GameEvent } from './entities/event.entity';
import { Minigame } from './entities/minigame.entity';
import { GamePlay } from './entities/game-play.entity';
import { EventPrize } from './entities/event-prize.entity';
import { CoinsModule } from '../coins/coins.module';
import { UsersModule } from '../users/users.module';
import { MinigamesController } from './minigames.controller';
import { MinigamesService } from './minigames.service';

/**
 * Events Module
 * Quản lý sự kiện, minigame, và tích hợp hệ thống hạt gạo
 *
 * Features:
 * - CRUD sự kiện (admin)
 * - Quản lý minigames (Lucky Wheel, Scratch Card, Quiz, Flip Card, ...)
 * - Anti-cheat: server-side result calculation
 * - Leaderboard & history
 * - Tích hợp Coins module để cộng/trừ hạt gạo
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([GameEvent, Minigame, GamePlay, EventPrize]),
    forwardRef(() => CoinsModule),
    forwardRef(() => UsersModule),
  ],
  controllers: [EventsController, MinigamesController],
  providers: [EventsService, MinigamesService, EventsRepository],
  exports: [EventsService, MinigamesService],
})
export class EventsModule {}
