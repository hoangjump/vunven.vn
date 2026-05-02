import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { GameEvent } from './event.entity';

/**
 * Event Prize Entity
 * Cấu hình giải thưởng cho sự kiện
 */
@Entity({ name: 'event_prizes' })
export class EventPrize {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'event_id' })
  eventId: number;

  @ManyToOne(() => GameEvent, (e) => e.prizes)
  @JoinColumn({ name: 'event_id' })
  event: GameEvent;

  /** Tên giải */
  @Column({ type: 'varchar', length: 200 })
  label: string;

  /** Số hạt gạo thưởng */
  @Column({ name: 'xu_amount', type: 'bigint', default: 0 })
  xuAmount: number;

  /** Xác suất trúng (0-1, ví dụ 0.1 = 10%) */
  @Column({ type: 'decimal', precision: 8, scale: 6, default: 0 })
  probability: number;

  /** Số lần trúng tối đa (0 = unlimited) */
  @Column({ name: 'max_wins', type: 'int', default: 0 })
  maxWins: number;

  /** Số lần đã trúng */
  @Column({ name: 'current_wins', type: 'int', default: 0 })
  currentWins: number;

  /** Ảnh giải thưởng */
  @Column({ name: 'image_url', type: 'varchar', length: 500, nullable: true })
  imageUrl: string | null;

  /** Màu hiển thị (hex) */
  @Column({ type: 'varchar', length: 7, nullable: true })
  color: string | null;

  /** Loại giải */
  @Column({ type: 'varchar', length: 30, default: 'hạt gạo' })
  type: 'hạt gạo' | 'voucher' | 'physical' | 'nothing';

  /** Thứ tự trên vòng quay / UI */
  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  /** Active */
  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
