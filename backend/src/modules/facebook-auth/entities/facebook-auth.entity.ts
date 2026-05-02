import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '@modules/users/entities/user.entity';

/**
 * Facebook Auth Entity
 * Stores Facebook OAuth credentials linked to user accounts
 */
@Entity('facebook_auth')
export class FacebookAuth {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ name: 'user_id', unique: true })
  userId: number;

  @Index()
  @Column({ name: 'facebook_id', type: 'varchar', length: 255, unique: true })
  facebookId: string;

  @Column({
    name: 'facebook_email',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  facebookEmail: string | null;

  @Column({
    name: 'facebook_name',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  facebookName: string | null;

  @Column({ name: 'facebook_avatar_url', type: 'text', nullable: true })
  facebookAvatarUrl: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
