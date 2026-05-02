import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { GameEvent } from './event.entity';

/**
 * Loại minigame
 */
export enum MinigameType {
  LUCKY_WHEEL = 'lucky_wheel', // Vòng quay may mắn
  SCRATCH_CARD = 'scratch_card', // Cào thẻ
  FLIP_CARD = 'flip_card', // Lật thẻ
  QUIZ = 'quiz', // Trắc nghiệm
  SHAKE = 'shake', // Lắc hạt gạo (mobile)
  SLOT_MACHINE = 'slot_machine', // Slot machine
  CATCH_GAME = 'catch_game', // Hứng hạt gạo rơi (Phaser)
  MEMORY_MATCH = 'memory_match', // Trí nhớ ghép đôi (Phaser)
  BUBBLE_POP = 'bubble_pop', // Bắn bóng (Phaser)
  CUSTOM = 'custom', // Custom Phaser game
}

/**
 * Minigame Entity
 * Cấu hình minigame trong sự kiện
 */
@Entity({ name: 'minigames' })
export class Minigame {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'event_id' })
  eventId: number;

  @ManyToOne(() => GameEvent, (e) => e.minigames)
  @JoinColumn({ name: 'event_id' })
  event: GameEvent;

  /** Tên minigame */
  @Column({ type: 'varchar', length: 200 })
  name: string;

  /** Loại game */
  @Column({ name: 'game_type', type: 'varchar', length: 30 })
  gameType: MinigameType;

  /** Mô tả / hướng dẫn chơi */
  @Column({ type: 'text', nullable: true })
  instructions: string | null;

  /** Ảnh thumbnail */
  @Column({
    name: 'thumbnail_url',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  thumbnailUrl: string | null;

  /** Đang active */
  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  /**
   * Cấu hình game (JSONB)
   * Tùy theo gameType mà cấu trúc khác nhau.
   *
   * lucky_wheel: { segments: [{ label, xuReward, probability, color }] }
   * scratch_card: { prizes: [{ label, xuReward, probability, imageUrl }] }
   * quiz: { questions: [{ question, options, correctIndex, xuReward }], timeLimit }
   * catch_game: { duration, fallSpeed, xuPerCoin, bonusItems }
   * memory_match: { gridSize, timeLimit, xuReward, bonusForPerfect }
   * bubble_pop: { levels, xuPerPop, timeLimit }
   */
  @Column({ name: 'game_config', type: 'jsonb', default: {} })
  gameConfig: Record<string, unknown>;

  /**
   * Prize distribution config
   * Xác suất trúng giải (server-side, anti-cheat)
   * { prizes: [{ id, xuAmount, probability, maxWins, currentWins }] }
   */
  @Column({ name: 'prize_config', type: 'jsonb', default: {} })
  prizeConfig: Record<string, unknown>;

  /** Thứ tự hiển thị */
  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
