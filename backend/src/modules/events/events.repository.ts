import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThanOrEqual, MoreThanOrEqual, Between } from 'typeorm';
import { GameEvent, EventStatus } from './entities/event.entity';
import { Minigame } from './entities/minigame.entity';
import { GamePlay, GamePlayStatus } from './entities/game-play.entity';
import { EventPrize } from './entities/event-prize.entity';

@Injectable()
export class EventsRepository {
  constructor(
    @InjectRepository(GameEvent)
    private readonly eventRepo: Repository<GameEvent>,
    @InjectRepository(Minigame)
    private readonly minigameRepo: Repository<Minigame>,
    @InjectRepository(GamePlay)
    private readonly gamePlayRepo: Repository<GamePlay>,
    @InjectRepository(EventPrize)
    private readonly eventPrizeRepo: Repository<EventPrize>,
  ) {}

  // ─── Events ──────────────────────────────────────────

  async findEvents(options: {
    status?: EventStatus;
    type?: string;
    isFeatured?: boolean;
    page: number;
    limit: number;
  }): Promise<{ data: GameEvent[]; total: number }> {
    const where: Record<string, unknown> = {};
    if (options.status) where.status = options.status;
    if (options.type) where.type = options.type;
    if (options.isFeatured !== undefined) where.isFeatured = options.isFeatured;

    const [data, total] = await this.eventRepo.findAndCount({
      where,
      order: { sortOrder: 'ASC', startDate: 'DESC' },
      skip: (options.page - 1) * options.limit,
      take: options.limit,
      relations: ['minigames'],
    });

    return { data, total };
  }

  async findActiveEvents(): Promise<GameEvent[]> {
    const now = new Date();
    return this.eventRepo.find({
      where: {
        status: EventStatus.ACTIVE,
        startDate: LessThanOrEqual(now),
        endDate: MoreThanOrEqual(now),
      },
      order: { sortOrder: 'ASC' },
      relations: ['minigames', 'prizes'],
    });
  }

  async findEventById(id: number): Promise<GameEvent | null> {
    return this.eventRepo.findOne({
      where: { id },
      relations: ['minigames', 'prizes'],
    });
  }

  async findEventBySlug(slug: string): Promise<GameEvent | null> {
    return this.eventRepo.findOne({
      where: { slug },
      relations: ['minigames', 'prizes'],
    });
  }

  async createEvent(data: Partial<GameEvent>): Promise<GameEvent> {
    const event = this.eventRepo.create(data);
    return this.eventRepo.save(event);
  }

  async updateEvent(id: number, data: Partial<GameEvent>): Promise<GameEvent> {
    await this.eventRepo.update(id, data);
    return this.findEventById(id) as Promise<GameEvent>;
  }

  async deleteEvent(id: number): Promise<void> {
    await this.eventRepo.delete(id);
  }

  // ─── Minigames ───────────────────────────────────────

  async findMinigameById(id: number): Promise<Minigame | null> {
    return this.minigameRepo.findOne({
      where: { id },
      relations: ['event'],
    });
  }

  async findMinigamesByEvent(eventId: number): Promise<Minigame[]> {
    return this.minigameRepo.find({
      where: { eventId },
      order: { sortOrder: 'ASC' },
    });
  }

  async createMinigame(data: Partial<Minigame>): Promise<Minigame> {
    const minigame = this.minigameRepo.create(data);
    return this.minigameRepo.save(minigame);
  }

  async updateMinigame(id: number, data: Partial<Minigame>): Promise<Minigame> {
    await this.minigameRepo.update(id, data);
    return this.findMinigameById(id) as Promise<Minigame>;
  }

  async deleteMinigame(id: number): Promise<void> {
    await this.minigameRepo.delete(id);
  }

  // ─── Game Plays ──────────────────────────────────────

  async createGamePlay(data: Partial<GamePlay>): Promise<GamePlay> {
    const play = this.gamePlayRepo.create(data);
    return this.gamePlayRepo.save(play);
  }

  async updateGamePlay(id: number, data: Partial<GamePlay>): Promise<GamePlay> {
    await this.gamePlayRepo.update(id, data);
    return this.gamePlayRepo.findOneOrFail({ where: { id } });
  }

  async findGamePlayById(id: number): Promise<GamePlay | null> {
    return this.gamePlayRepo.findOne({
      where: { id },
      relations: ['minigame', 'event'],
    });
  }

  async countUserPlaysToday(userId: number, eventId: number): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    return this.gamePlayRepo.count({
      where: {
        userId,
        eventId,
        createdAt: Between(today, tomorrow),
        status: GamePlayStatus.COMPLETED,
      },
    });
  }

  async getUserPlayHistory(
    userId: number,
    page: number,
    limit: number,
  ): Promise<{
    data: GamePlay[];
    total: number;
  }> {
    const [data, total] = await this.gamePlayRepo.findAndCount({
      where: { userId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
      relations: ['minigame', 'event'],
    });
    return { data, total };
  }

  async getLeaderboard(options: {
    eventId?: number;
    minigameId?: number;
    limit: number;
    startDate?: Date;
  }): Promise<Array<{ userId: number; totalXu: number; totalPlays: number }>> {
    const qb = this.gamePlayRepo
      .createQueryBuilder('gp')
      .select('gp.user_id', 'userId')
      .addSelect('COALESCE(SUM(gp.xu_reward), 0)', 'totalXu')
      .addSelect('COUNT(gp.id)', 'totalPlays')
      .where('gp.status = :status', { status: GamePlayStatus.COMPLETED })
      .andWhere('gp.xu_reward > 0');

    if (options.eventId) {
      qb.andWhere('gp.event_id = :eventId', { eventId: options.eventId });
    }
    if (options.minigameId) {
      qb.andWhere('gp.minigame_id = :minigameId', {
        minigameId: options.minigameId,
      });
    }
    if (options.startDate) {
      qb.andWhere('gp.created_at >= :startDate', {
        startDate: options.startDate,
      });
    }

    return qb
      .groupBy('gp.user_id')
      .orderBy('"totalXu"', 'DESC')
      .limit(options.limit)
      .getRawMany();
  }

  // ─── Event Prizes ────────────────────────────────────

  async findPrizesByEvent(eventId: number): Promise<EventPrize[]> {
    return this.eventPrizeRepo.find({
      where: { eventId, isActive: true },
      order: { sortOrder: 'ASC' },
    });
  }

  async createPrize(data: Partial<EventPrize>): Promise<EventPrize> {
    const prize = this.eventPrizeRepo.create(data);
    return this.eventPrizeRepo.save(prize);
  }

  async updatePrize(
    id: number,
    data: Partial<EventPrize>,
  ): Promise<EventPrize> {
    await this.eventPrizeRepo.update(id, data);
    return this.eventPrizeRepo.findOneOrFail({ where: { id } });
  }

  async incrementPrizeWins(prizeId: number): Promise<void> {
    await this.eventPrizeRepo.increment({ id: prizeId }, 'currentWins', 1);
  }

  async incrementEventStats(
    eventId: number,
    isNewParticipant: boolean,
  ): Promise<void> {
    await this.eventRepo.increment({ id: eventId }, 'totalPlays', 1);
    if (isNewParticipant) {
      await this.eventRepo.increment({ id: eventId }, 'totalParticipants', 1);
    }
  }

  async incrementEventSpentXu(eventId: number, amount: number): Promise<void> {
    await this.eventRepo.increment({ id: eventId }, 'spentXu', amount);
  }
}
