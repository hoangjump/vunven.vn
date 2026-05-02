import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('mission_banned_users')
export class MissionBannedUser {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'int', unique: true })
  userId: number;

  @Column({ name: 'reason', type: 'text', nullable: true })
  reason: string;

  @Column({ name: 'banned_by', type: 'int', nullable: true })
  bannedBy: number;

  @CreateDateColumn({ name: 'banned_at' })
  bannedAt: Date;
}
