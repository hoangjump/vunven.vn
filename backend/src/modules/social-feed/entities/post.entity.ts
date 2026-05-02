import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '@modules/users/entities/user.entity';
import { Poll } from './poll.entity';
import { PostLike } from './post-like.entity';
import { PostComment } from './post-comment.entity';
import { PostMedia } from './post-media.entity';

export type PostType = 'text' | 'image' | 'video' | 'poll';

/**
 * Post Entity
 * Stores posts created by employees/bots
 */
@Entity('posts')
export class Post {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ name: 'user_id' })
  userId: number;

  @Column({ type: 'text', nullable: true })
  content: string;

  @Column({ name: 'image_url', type: 'text', nullable: true })
  imageUrl: string;

  @Column({ name: 'video_url', type: 'text', nullable: true })
  videoUrl: string;

  @Column({ name: 'post_type', type: 'varchar', length: 20 })
  postType: PostType;

  @Column({ name: 'is_published', default: true })
  isPublished: boolean;

  @Column({ name: 'is_pinned', default: false })
  isPinned: boolean;

  @Column({ type: 'varchar', length: 50, nullable: true })
  source: string | null;

  @Column({ name: 'product_name', type: 'text', nullable: true })
  productName: string | null;

  @Index()
  @Column({ name: 'product_key', type: 'varchar', length: 180, nullable: true })
  productKey: string | null;

  @Column({ name: 'tags', type: 'jsonb', default: '[]' })
  tags: string[];

  @Column({ name: 'share_payload_url', type: 'text', nullable: true })
  sharePayloadUrl: string | null;

  @Column({ name: 'share_page_url', type: 'text', nullable: true })
  sharePageUrl: string | null;

  @Column({ name: 'share_generated_at', type: 'timestamp', nullable: true })
  shareGeneratedAt: Date | null;

  @Index()
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @OneToOne(() => Poll, (poll) => poll.post)
  poll: Poll;

  @OneToMany(() => PostLike, (like) => like.post)
  likes: PostLike[];

  @OneToMany(() => PostComment, (comment) => comment.post)
  comments: PostComment[];

  @OneToMany(() => PostMedia, (media) => media.post)
  media: PostMedia[];

  // Virtual fields (populated by service)
  likesCount?: number;
  commentsCount?: number;
  isLiked?: boolean;
}
