import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '@modules/users/entities/user.entity';

export enum OrderClaimStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

@Entity({ name: 'order_claims' })
export class OrderClaim {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id' })
  userId: number;

  @Column({ name: 'brand', type: 'varchar', length: 32, default: 'vunven' })
  brand: string;

  @Column({ name: 'source_app', type: 'varchar', length: 32, default: 'vunven' })
  sourceApp: string;

  @Column({ name: 'order_sn', type: 'varchar', length: 100 })
  orderSn: string;

  @Column({
    name: 'status',
    type: 'varchar',
    length: 20,
    default: OrderClaimStatus.PENDING,
  })
  status: OrderClaimStatus;

  @Column({
    name: 'order_amount',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  orderAmount: number;

  @Column({
    name: 'cashback_amount',
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
  })
  cashbackAmount: number;

  @Column({ name: 'xu_earned', type: 'int', default: 0 })
  xuEarned: number;

  @Column({ name: 'platform', type: 'varchar', length: 20, default: 'shopee' })
  platform: string;

  @Column({ name: 'source', type: 'varchar', length: 50, default: 'facebook' })
  source: string;

  @Column({ name: 'sub_id1', type: 'varchar', length: 100, default: 'VunVen' })
  subId1: string;

  @Column({ name: 'sub_id2', type: 'varchar', length: 100, default: 'FBGr' })
  subId2: string;

  @Column({ name: 'platform_data', type: 'jsonb', nullable: true })
  platformData: Record<string, unknown> | null;

  @Column({ name: 'fail_reason', type: 'varchar', length: 500, nullable: true })
  failReason: string | null;

  @Column({ name: 'verified_at', type: 'timestamp', nullable: true })
  verifiedAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;
}
