import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { EventsRepository } from './events.repository';
import { EventsService } from './events.service';
import { CoinsService } from '../coins/coins.service';
import { Minigame, MinigameType, GamePlayStatus, EventPrize } from './entities';
import {
  CreateMinigameDto,
  UpdateMinigameDto,
  PlayGameDto,
  SubmitScoreDto,
  LeaderboardQueryDto,
} from './dto/minigame.dto';

/**
 * Minigames Service
 *
 * Anti-cheat strategy:
 * 1. Client request "play" → server tạo GamePlay + serverSeed
 * 2. Server tính kết quả (dựa trên probability config)
 * 3. Trả kết quả cho client → client chỉ hiển thị animation
 * 4. Với Phaser games (score-based): server validate score hợp lệ
 */
@Injectable()
export class MinigamesService {
  private readonly logger = new Logger(MinigamesService.name);

  constructor(
    private readonly repo: EventsRepository,
    private readonly eventsService: EventsService,
    @Inject(forwardRef(() => CoinsService))
    private readonly coinsService: CoinsService,
  ) {}

  // ─── CRUD (Admin) ────────────────────────────────────

  async createMinigame(dto: CreateMinigameDto): Promise<Minigame> {
    // Verify event exists
    await this.eventsService.getEventById(dto.eventId);

    const minigame = await this.repo.createMinigame({
      ...dto,
    });

    this.logger.log(
      `Minigame created: ${minigame.name} (${minigame.gameType})`,
    );
    return minigame;
  }

  async updateMinigame(id: number, dto: UpdateMinigameDto): Promise<Minigame> {
    const minigame = await this.repo.findMinigameById(id);
    if (!minigame) throw new NotFoundException('Minigame không tồn tại');

    const updated = await this.repo.updateMinigame(id, dto);
    this.logger.log(`Minigame updated: ${updated.name}`);
    return updated;
  }

  async deleteMinigame(id: number): Promise<void> {
    const minigame = await this.repo.findMinigameById(id);
    if (!minigame) throw new NotFoundException('Minigame không tồn tại');
    await this.repo.deleteMinigame(id);
  }

  // ─── Gameplay ────────────────────────────────────────

  /**
   * Bắt đầu lượt chơi
   * 1. Validate điều kiện
   * 2. Trừ hạt gạo chi phí (nếu có)
   * 3. Tạo GamePlay record
   * 4. Tính kết quả server-side (cho luck-based games)
   * 5. Trả về kết quả cho client animate
   */
  async startPlay(userId: number, dto: PlayGameDto, ip?: string, ua?: string) {
    const minigame = await this.repo.findMinigameById(dto.minigameId);
    if (!minigame) throw new NotFoundException('Minigame không tồn tại');
    if (!minigame.isActive)
      throw new BadRequestException('Minigame không khả dụng');

    const event = await this.eventsService.getEventById(minigame.eventId);

    // Validate participation
    const validation = await this.eventsService.validateParticipation(
      event,
      userId,
    );
    if (!validation.canPlay) {
      throw new ForbiddenException(validation.reason);
    }

    // Trừ hạt gạo chi phí nếu có
    if (event.playCostXu > 0) {
      const balance = await this.coinsService.getBalance(userId);
      if (balance < event.playCostXu) {
        throw new BadRequestException(
          `Không đủ hạt gạo. Cần ${event.playCostXu} hạt gạo để chơi`,
        );
      }

      await this.coinsService.deductCoins(userId, {
        coins: event.playCostXu,
        reason: `Chi phí chơi: ${minigame.name}`,
      });
    }

    // Generate server seed for fairness
    const serverSeed = crypto.randomBytes(32).toString('hex');

    // Kiểm tra đây là user mới hay cũ
    const previousPlays = await this.repo.countUserPlaysToday(userId, event.id);
    const isNewParticipant = previousPlays === 0;

    // Tính kết quả cho luck-based games
    const result = this.isLuckBasedGame(minigame.gameType)
      ? await this.calculateLuckResult(minigame, event.id, serverSeed)
      : null;

    // Tạo game play record
    const play = await this.repo.createGamePlay({
      userId,
      eventId: event.id,
      minigameId: minigame.id,
      status: result ? GamePlayStatus.COMPLETED : GamePlayStatus.STARTED,
      xuReward: result?.xuAmount ?? 0,
      xuCost: event.playCostXu,
      prizeLabel: result?.label ?? null,
      serverSeed,
      clientSeed: dto.clientSeed ?? null,
      resultData: result?.resultData ?? null,
      ipAddress: ip ?? null,
      userAgent: ua?.substring(0, 500) ?? null,
    });

    // Cộng hạt gạo nếu thắng (luck-based)
    if (result && result.xuAmount > 0) {
      const coinTx = await this.coinsService.addCoins(userId, {
        coins: result.xuAmount,
        type: 'bonus',
        description: `Thưởng minigame: ${result.label} - ${minigame.name}`,
        referenceType: 'event_reward',
        referenceId: `play_${play.id}`,
      });

      await this.repo.updateGamePlay(play.id, {
        coinTransactionId: coinTx.transaction.id,
      });

      // Update event stats
      await this.repo.incrementEventSpentXu(event.id, result.xuAmount);
    }

    // Update event stats
    await this.repo.incrementEventStats(event.id, isNewParticipant);

    // Prize win tracking
    if (result?.prizeId) {
      await this.repo.incrementPrizeWins(result.prizeId);
    }

    return {
      playId: play.id,
      status: play.status,
      result: result
        ? {
            won: result.xuAmount > 0,
            xuAmount: result.xuAmount,
            prizeLabel: result.label,
            resultData: result.resultData,
          }
        : {
            gameType: minigame.gameType,
            message: 'Game started, submit score when done',
          },
      gameConfig: this.isLuckBasedGame(minigame.gameType)
        ? undefined
        : minigame.gameConfig,
    };
  }

  /**
   * Submit score cho Phaser games (score-based)
   * Server validate: score hợp lý, thời gian chơi hợp lý
   */
  async submitScore(userId: number, dto: SubmitScoreDto) {
    const play = await this.repo.findGamePlayById(dto.playId);
    if (!play) throw new NotFoundException('Lượt chơi không tồn tại');
    if (play.userId !== userId)
      throw new ForbiddenException('Không phải lượt chơi của bạn');
    if (play.status !== GamePlayStatus.STARTED) {
      throw new BadRequestException('Lượt chơi đã kết thúc');
    }

    const minigame =
      play.minigame ?? (await this.repo.findMinigameById(play.minigameId));
    if (!minigame) throw new NotFoundException('Minigame not found');

    // Anti-cheat: validate score
    const maxPossibleScore =
      (minigame.gameConfig as Record<string, number>)?.maxScore ?? 10000;
    if (dto.score > maxPossibleScore) {
      await this.repo.updateGamePlay(play.id, {
        status: GamePlayStatus.INVALID,
        score: dto.score,
        resultData: {
          reason: 'Score exceeds maximum',
          submitted: dto.gameData,
        },
      });
      this.logger.warn(
        `Anti-cheat: User ${userId} submitted impossible score ${dto.score} for play ${play.id}`,
      );
      throw new BadRequestException('Điểm không hợp lệ');
    }

    // Anti-cheat: thời gian chơi quá ngắn
    const playDuration = Date.now() - play.createdAt.getTime();
    const minDuration =
      (minigame.gameConfig as Record<string, number>)?.minPlayDurationMs ??
      3000;
    if (playDuration < minDuration) {
      await this.repo.updateGamePlay(play.id, {
        status: GamePlayStatus.INVALID,
        score: dto.score,
        playDurationMs: playDuration,
        resultData: { reason: 'Play duration too short' },
      });
      this.logger.warn(
        `Anti-cheat: User ${userId} played too fast (${playDuration}ms) for play ${play.id}`,
      );
      throw new BadRequestException('Thời gian chơi quá ngắn');
    }

    // Tính hạt gạo thưởng dựa trên score
    const xuReward = this.calculateScoreReward(minigame, dto.score);

    // Cập nhật game play
    const updateData: Record<string, unknown> = {
      status: GamePlayStatus.COMPLETED,
      score: dto.score,
      xuReward,
      playDurationMs: playDuration,
      resultData: dto.gameData ?? null,
    };

    // Cộng hạt gạo nếu có
    if (xuReward > 0) {
      const coinTx = await this.coinsService.addCoins(userId, {
        coins: xuReward,
        type: 'bonus',
        description: `Thưởng minigame (${dto.score} hạt gạo): ${minigame.name}`,
        referenceType: 'event_reward',
        referenceId: `play_${play.id}`,
      });
      updateData.coinTransactionId = coinTx.transaction.id;

      const event = await this.eventsService.getEventById(play.eventId);
      await this.repo.incrementEventSpentXu(event.id, xuReward);
    }

    await this.repo.updateGamePlay(play.id, updateData);

    return {
      playId: play.id,
      score: dto.score,
      xuReward,
      message:
        xuReward > 0 ? `Bạn nhận được ${xuReward} hạt gạo!` : 'Cảm ơn bạn đã chơi!',
    };
  }

  // ─── Leaderboard ─────────────────────────────────────

  async getLeaderboard(query: LeaderboardQueryDto) {
    const startDate = this.getLeaderboardStartDate(query.period ?? 'all');

    const leaderboard = await this.repo.getLeaderboard({
      eventId: query.eventId,
      minigameId: query.minigameId,
      limit: query.limit ?? 20,
      startDate,
    });

    return leaderboard;
  }

  async getUserHistory(userId: number, page: number, limit: number) {
    return this.repo.getUserPlayHistory(userId, page, limit);
  }

  // ─── Private: Game Logic ─────────────────────────────

  private isLuckBasedGame(type: MinigameType): boolean {
    return [
      MinigameType.LUCKY_WHEEL,
      MinigameType.SCRATCH_CARD,
      MinigameType.FLIP_CARD,
      MinigameType.SHAKE,
      MinigameType.SLOT_MACHINE,
    ].includes(type);
  }

  /**
   * Tính kết quả cho luck-based games
   * Dùng weighted random dựa trên probability config
   */
  private async calculateLuckResult(
    minigame: Minigame,
    eventId: number,
    serverSeed: string,
  ): Promise<{
    xuAmount: number;
    label: string;
    prizeId?: number;
    resultData: Record<string, unknown>;
  }> {
    // Lấy prizes từ event
    const prizes = await this.repo.findPrizesByEvent(eventId);

    if (prizes.length === 0) {
      return {
        xuAmount: 0,
        label: 'Chúc bạn may mắn lần sau!',
        resultData: { index: 0 },
      };
    }

    // Weighted random selection
    const selectedPrize = this.weightedRandom(prizes, serverSeed);

    // Kiểm tra prize đã hết quota chưa
    if (
      selectedPrize.maxWins > 0 &&
      selectedPrize.currentWins >= selectedPrize.maxWins
    ) {
      return {
        xuAmount: 0,
        label: 'Chúc bạn may mắn lần sau!',
        resultData: { index: prizes.indexOf(selectedPrize), depleted: true },
      };
    }

    return {
      xuAmount: Number(selectedPrize.xuAmount),
      label: selectedPrize.label,
      prizeId: selectedPrize.id,
      resultData: {
        index: prizes.indexOf(selectedPrize),
        prizeId: selectedPrize.id,
        color: selectedPrize.color,
      },
    };
  }

  /**
   * Weighted random selection
   * Dùng crypto seed cho provably fair
   */
  private weightedRandom(prizes: EventPrize[], seed: string): EventPrize {
    // Tạo deterministic random từ seed
    const hash = crypto.createHash('sha256').update(seed).digest('hex');
    const roll = parseInt(hash.substring(0, 8), 16) / 0xffffffff; // 0-1

    let cumulative = 0;
    for (const prize of prizes) {
      cumulative += Number(prize.probability);
      if (roll <= cumulative) {
        return prize;
      }
    }

    // Fallback: trả prize cuối (thường là "không trúng")
    return prizes[prizes.length - 1];
  }

  /**
   * Tính hạt gạo thưởng dựa trên score cho Phaser games
   */
  private calculateScoreReward(minigame: Minigame, score: number): number {
    const config = minigame.gameConfig as Record<string, unknown>;
    const scoreThresholds =
      (config?.scoreThresholds as Array<{ minScore: number; xu: number }>) ??
      [];

    // Tìm tier cao nhất mà user đạt được
    let reward = 0;
    for (const tier of scoreThresholds) {
      if (score >= tier.minScore) {
        reward = tier.xu;
      }
    }

    return reward;
  }

  private getLeaderboardStartDate(period: string): Date | undefined {
    const now = new Date();
    switch (period) {
      case 'today':
        return new Date(now.getFullYear(), now.getMonth(), now.getDate());
      case 'week':
        const weekStart = new Date(now);
        weekStart.setDate(weekStart.getDate() - weekStart.getDay());
        weekStart.setHours(0, 0, 0, 0);
        return weekStart;
      case 'month':
        return new Date(now.getFullYear(), now.getMonth(), 1);
      default:
        return undefined;
    }
  }
}
