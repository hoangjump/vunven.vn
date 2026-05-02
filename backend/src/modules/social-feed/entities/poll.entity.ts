import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { Post } from './post.entity';
import { PollOption } from './poll-option.entity';
import { PollVote } from './poll-vote.entity';

/**
 * Poll Entity
 * Stores poll information (1:1 with posts when post_type = 'poll')
 */
@Entity('polls')
export class Poll {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ name: 'post_id', unique: true })
  postId: number;

  @Column({ type: 'text' })
  question: string;

  @Column({ name: 'expires_at', type: 'timestamp', nullable: true })
  expiresAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relations
  @OneToOne(() => Post, (post) => post.poll, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'post_id' })
  post: Post;

  @OneToMany(() => PollOption, (option) => option.poll)
  options: PollOption[];

  @OneToMany(() => PollVote, (vote) => vote.poll)
  votes: PollVote[];

  // Virtual fields
  totalVotes?: number;
  isExpired?: boolean;
  userVotedOptionId?: number;
}
