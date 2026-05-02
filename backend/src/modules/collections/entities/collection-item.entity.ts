import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Collection } from './collection.entity';
import { SavedProduct } from './saved-product.entity';

@Entity({ name: 'collection_items' })
export class CollectionItem {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'collection_id' })
  collectionId: number;

  @Column({ name: 'saved_product_id' })
  savedProductId: number;

  @Column({ name: 'sort_order', default: 0 })
  sortOrder: number;

  @Column({ name: 'note', type: 'text', nullable: true })
  note: string;

  @Column({ name: 'affiliate_url', type: 'text', nullable: true })
  affiliateUrl: string;

  @Column({ name: 'short_url', type: 'varchar', length: 500, nullable: true })
  shortUrl: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => Collection, (c) => c.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'collection_id' })
  collection: Collection;

  @ManyToOne(() => SavedProduct, (sp) => sp.collectionItems, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'saved_product_id' })
  savedProduct: SavedProduct;
}
