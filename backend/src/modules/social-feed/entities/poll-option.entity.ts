import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { Poll } from './poll.entity';
import { PollVote } from './poll-vote.entity';

/**
 * Poll Option Entity
 * Stores options for a poll
 */
@Entity('poll_options')
export class PollOption {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ name: 'poll_id' })
  pollId: number;

  @Column({ name: 'option_text', type: 'varchar', length: 255 })
  optionText: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relations
  @ManyToOne(() => Poll, (poll) => poll.options, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'poll_id' })
  poll: Poll;

  @OneToMany(() => PollVote, (vote) => vote.option)
  votes: PollVote[];

  // Virtual fields
  votesCount?: number;
  percentage?: number;
}
