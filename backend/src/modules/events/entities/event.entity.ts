import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { Minigame } from './minigame.entity';
import { EventPrize } from './event-prize.entity';

/**
 * Trạng thái sự kiện
 */
export enum EventStatus {
  DRAFT = 'draft', // Nháp, chưa công khai
  SCHEDULED = 'scheduled', // Đã lên lịch
  ACTIVE = 'active', // Đang diễn ra
  PAUSED = 'paused', // Tạm dừng
  ENDED = 'ended', // Kết thúc
  CANCELLED = 'cancelled', // Hủy bỏ
}

/**
 * Loại sự kiện
 */
export enum EventType {
  MINIGAME = 'minigame', // Minigame event
  CAMPAIGN = 'campaign', // Campaign thưởng hạt gạo
  CHECKIN = 'checkin', // Điểm danh hàng ngày
  FLASH_REWARD = 'flash_reward', // Thưởng flash (giới hạn thời gian)
  SEASONAL = 'seasonal', // Sự kiện theo mùa (Tết, Noel...)
}

/**
 * Game Event Entity
 * Quản lý sự kiện trên nền tảng
 */
@Entity({ name: 'events' })
export class GameEvent {
  @PrimaryGeneratedColumn()
  id: number;

  /** Tên sự kiện */
  @Column({ type: 'varchar', length: 200 })
  name: string;

  /** Slug URL-friendly */
  @Column({ type: 'varchar', length: 200, unique: true })
  slug: string;

  /** Mô tả ngắn */
  @Column({
    name: 'short_description',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  shortDescription: string | null;

  /** Mô tả chi tiết (HTML) */
  @Column({ type: 'text', nullable: true })
  description: string | null;

  /** Loại sự kiện */
  @Column({ type: 'varchar', length: 30 })
  type: EventType;

  /** Trạng thái */
  @Column({ type: 'varchar', length: 20, default: EventStatus.DRAFT })
  status: EventStatus;

  /** Ảnh banner */
  @Column({ name: 'banner_url', type: 'varchar', length: 500, nullable: true })
  bannerUrl: string | null;

  /** Ảnh thumbnail */
  @Column({
    name: 'thumbnail_url',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  thumbnailUrl: string | null;

  /** Thời gian bắt đầu */
  @Column({ name: 'start_date', type: 'timestamp' })
  startDate: Date;

  /** Thời gian kết thúc */
  @Column({ name: 'end_date', type: 'timestamp' })
  endDate: Date;

  /** Tổng ngân sách hạt gạo cho sự kiện */
  @Column({ name: 'total_budget_xu', type: 'bigint', default: 0 })
  totalBudgetXu: number;

  /** hạt gạo đã phát */
  @Column({ name: 'spent_xu', type: 'bigint', default: 0 })
  spentXu: number;

  /** Số lượt chơi tối đa / user / ngày (0 = unlimited) */
  @Column({ name: 'max_plays_per_day', type: 'int', default: 3 })
  maxPlaysPerDay: number;

  /** Chi phí mỗi lượt chơi (hạt gạo) — 0 = miễn phí */
  @Column({ name: 'play_cost_xu', type: 'bigint', default: 0 })
  playCostXu: number;

  /** Yêu cầu rank tối thiểu để tham gia */
  @Column({ name: 'min_rank', type: 'varchar', length: 30, nullable: true })
  minRank: string | null;

  /** Chỉ cho user đã verify */
  @Column({ name: 'require_verified', type: 'boolean', default: false })
  requireVerified: boolean;

  /** Hiển thị trên trang chủ */
  @Column({ name: 'is_featured', type: 'boolean', default: false })
  isFeatured: boolean;

  /** Thứ tự sắp xếp */
  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  /** Cấu hình bổ sung (JSON) */
  @Column({ type: 'jsonb', default: {} })
  config: Record<string, unknown>;

  /** Tổng lượt chơi */
  @Column({ name: 'total_plays', type: 'int', default: 0 })
  totalPlays: number;

  /** Tổng người tham gia */
  @Column({ name: 'total_participants', type: 'int', default: 0 })
  totalParticipants: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @OneToMany(() => Minigame, (m) => m.event)
  minigames: Minigame[];

  @OneToMany(() => EventPrize, (p) => p.event)
  prizes: EventPrize[];
}
