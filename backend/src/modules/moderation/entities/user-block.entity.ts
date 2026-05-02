import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

@Entity('user_blocks')
@Unique('uq_user_blocks_blocker_blocked', ['blockerUserId', 'blockedUserId'])
@Index('idx_user_blocks_blocker', ['blockerUserId'])
@Index('idx_user_blocks_blocked', ['blockedUserId'])
export class UserBlock {
  @PrimaryGeneratedColumn({ name: 'block_id' })
  blockId: number;

  @Column({ name: 'blocker_user_id', type: 'int' })
  blockerUserId: number;

  @Column({ name: 'blocked_user_id', type: 'int' })
  blockedUserId: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
