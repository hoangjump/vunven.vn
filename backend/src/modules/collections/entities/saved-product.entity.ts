import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { CollectionItem } from './collection-item.entity';

@Entity({ name: 'saved_products' })
export class SavedProduct {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id' })
  userId: number;

  @Column({ name: 'name', nullable: true })
  name: string;

  @Column({ name: 'platform' })
  platform: string;

  @Column({ name: 'product_url', type: 'text' })
  productUrl: string;

  @Column({ name: 'affiliate_url', type: 'text', nullable: true })
  affiliateUrl: string;

  @Column({ name: 'short_url', nullable: true })
  shortUrl: string;

  @Column({ name: 'image_url', type: 'text', nullable: true })
  imageUrl: string;

  @Column({
    name: 'price',
    type: 'decimal',
    precision: 15,
    scale: 2,
    nullable: true,
  })
  price: number;

  @Column({ name: 'shop_name', nullable: true })
  shopName: string;

  @Column({ name: 'product_id', nullable: true })
  productId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => CollectionItem, (item) => item.savedProduct)
  collectionItems: CollectionItem[];
}
