import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { GameEvent } from './event.entity';
import { Minigame } from './minigame.entity';
import { User } from '@modules/users/entities/user.entity';

/**
 * Trạng thái lượt chơi
 */
export enum GamePlayStatus {
  STARTED = 'started', // Đã bắt đầu (chờ kết quả)
  COMPLETED = 'completed', // Hoàn thành
  EXPIRED = 'expired', // Hết thời gian
  INVALID = 'invalid', // Phát hiện gian lận
}

/**
 * Game Play Entity
 * Lịch sử mỗi lượt chơi minigame
 *
 * Anti-cheat: Kết quả được tính server-side.
 * Client gửi action → Server trả kết quả → Client hiển thị animation.
 */
@Entity({ name: 'game_plays' })
export class GamePlay {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id' })
  userId: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'event_id' })
  eventId: number;

  @ManyToOne(() => GameEvent)
  @JoinColumn({ name: 'event_id' })
  event: GameEvent;

  @Column({ name: 'minigame_id' })
  minigameId: number;

  @ManyToOne(() => Minigame)
  @JoinColumn({ name: 'minigame_id' })
  minigame: Minigame;

  /** Trạng thái lượt chơi */
  @Column({ type: 'varchar', length: 20, default: GamePlayStatus.STARTED })
  status: GamePlayStatus;

  /** hạt gạo thưởng (0 = không trúng) */
  @Column({ name: 'xu_reward', type: 'bigint', default: 0 })
  xuReward: number;

  /** hạt gạo chi phí lượt chơi */
  @Column({ name: 'xu_cost', type: 'bigint', default: 0 })
  xuCost: number;

  /** Tên giải thưởng (nếu có) */
  @Column({ name: 'prize_label', type: 'varchar', length: 200, nullable: true })
  prizeLabel: string | null;

  /** Điểm đạt được (cho game có hạt gạo) */
  @Column({ type: 'int', default: 0 })
  score: number;

  /**
   * Server seed — dùng cho anti-cheat
   * Hash(serverSeed + playId) → deterministic result
   */
  @Column({ name: 'server_seed', type: 'varchar', length: 64 })
  serverSeed: string;

  /** Client seed (optional, cho provably fair) */
  @Column({ name: 'client_seed', type: 'varchar', length: 64, nullable: true })
  clientSeed: string | null;

  /** Kết quả chi tiết (JSON) */
  @Column({ name: 'result_data', type: 'jsonb', nullable: true })
  resultData: Record<string, unknown> | null;

  /** IP address */
  @Column({ name: 'ip_address', type: 'varchar', length: 45, nullable: true })
  ipAddress: string | null;

  /** User agent */
  @Column({ name: 'user_agent', type: 'varchar', length: 500, nullable: true })
  userAgent: string | null;

  /** Thời gian chơi (ms) */
  @Column({ name: 'play_duration_ms', type: 'int', nullable: true })
  playDurationMs: number | null;

  /** Coin transaction ID (liên kết với bảng coin_transactions) */
  @Column({ name: 'coin_transaction_id', type: 'int', nullable: true })
  coinTransactionId: number | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
