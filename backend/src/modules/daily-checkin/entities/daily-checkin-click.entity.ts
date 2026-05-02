import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '@modules/users/entities/user.entity';

export enum CheckinClickStatus {
  PENDING = 'pending', // Link tạo xong, chưa xác nhận
  PENDING_APPROVAL = 'pending_approval', // User xác nhận đã click, hạt gạo chờ duyệt
  APPROVED = 'approved', // Shopee verified, hạt gạo đã cộng
  REJECTED = 'rejected', // Shopee ko khớp, hạt gạo bị huỷ
  EXPIRED = 'expired', // Hết hạn
}

@Entity('daily_checkin_clicks')
export class DailyCheckinClick {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id' })
  userId: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'checkin_date', type: 'date' })
  checkinDate: string;

  @Column({ name: 'mission_number', type: 'int', default: 1 })
  missionNumber: number;

  // ─── Link generation info ───

  @Column({ name: 'affiliate_link', type: 'text' })
  affiliateLink: string;

  @Column({ name: 'sub_id1', type: 'varchar', length: 50, default: 'VunVen' })
  subId1: string;

  @Column({ name: 'sub_id2', type: 'varchar', length: 50, nullable: true })
  subId2: string | null;

  @Column({ name: 'sub_id3', type: 'varchar', length: 50 })
  subId3: string;

  @Column({ name: 'generated_at', type: 'timestamp' })
  generatedAt: Date;

  // ─── Shopee verification ───

  @Column({
    name: 'status',
    type: 'varchar',
    length: 20,
    default: CheckinClickStatus.PENDING,
  })
  status: CheckinClickStatus;

  @Column({
    name: 'shopee_click_id',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  shopeeClickId: string | null;

  @Column({ name: 'shopee_click_time', type: 'int', nullable: true })
  shopeeClickTime: number | null;

  @Column({
    name: 'shopee_click_region',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  shopeeClickRegion: string | null;

  @Column({
    name: 'shopee_sub_id',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  shopeeSubId: string | null;

  @Column({ name: 'shopee_raw_response', type: 'jsonb', nullable: true })
  shopeeRawResponse: Record<string, unknown> | null;

  @Column({ name: 'verified_at', type: 'timestamp', nullable: true })
  verifiedAt: Date | null;

  @Column({ name: 'verify_attempts', type: 'int', default: 0 })
  verifyAttempts: number;

  @Column({ name: 'last_verify_at', type: 'timestamp', nullable: true })
  lastVerifyAt: Date | null;

  @Column({ name: 'fail_reason', type: 'varchar', length: 200, nullable: true })
  failReason: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
