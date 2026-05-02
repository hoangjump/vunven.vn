import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
} from 'typeorm';
import { Poll } from './poll.entity';
import { PollOption } from './poll-option.entity';
import { User } from '@modules/users/entities/user.entity';

/**
 * Poll Vote Entity
 * Stores user votes for polls (1 user 1 vote per poll)
 */
@Entity('poll_votes')
@Unique(['pollId', 'userId'])
export class PollVote {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ name: 'poll_id' })
  pollId: number;

  @Index()
  @Column({ name: 'option_id' })
  optionId: number;

  @Index()
  @Column({ name: 'user_id' })
  userId: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relations
  @ManyToOne(() => Poll, (poll) => poll.votes, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'poll_id' })
  poll: Poll;

  @ManyToOne(() => PollOption, (option) => option.votes, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'option_id' })
  option: PollOption;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
