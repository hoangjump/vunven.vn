import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { CollectionItem } from './collection-item.entity';

@Entity({ name: 'collections' })
export class Collection {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id' })
  userId: number;

  @Column({ name: 'title' })
  title: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description: string;

  @Column({ name: 'slug', unique: true })
  slug: string;

  @Column({ name: 'cover_image', type: 'text', nullable: true })
  coverImage: string;

  @Column({ name: 'is_public', default: true })
  isPublic: boolean;

  @Column({ name: 'view_count', default: 0 })
  viewCount: number;

  @Column({ name: 'total_bonus_xu', default: 0 })
  totalBonusXu: number;

  @Column({ name: 'total_referral_orders', default: 0 })
  totalReferralOrders: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => CollectionItem, (item) => item.collection)
  items: CollectionItem[];
}
