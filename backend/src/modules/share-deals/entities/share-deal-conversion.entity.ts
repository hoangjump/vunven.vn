import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '@modules/users/entities/user.entity';
import { ShareDeal } from './share-deal.entity';

/**
 * Fraud flags enum
 */
export type FraudFlag =
  | 'SAME_IP'
  | 'SAME_SUBNET_24'
  | 'SAME_SUBNET_16'
  | 'SAME_UA'
  | 'SAME_FINGERPRINT'
  | 'SIMILAR_FINGERPRINT'
  | 'SAME_CITY_COUNTRY'
  | 'NEAR_LOCATION'
  | 'QUICK_CLICK'
  | 'NO_REFERRER'
  | 'ITEM_MISMATCH'
  | 'SHOP_MISMATCH'
  | 'SELF_PURCHASE';

/**
 * Conversion status enum
 */
export type ConversionStatus = 'pending' | 'approved' | 'rejected' | 'flagged';

/**
 * ShareDealConversion Entity
 * Records successful conversions from share links
 */
@Entity('share_deal_conversions')
export class ShareDealConversion {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'share_deal_id', type: 'int' })
  @Index()
  shareDealId: number;

  // Order info
  @Column({ name: 'checkout_id', type: 'varchar', length: 50, nullable: true })
  checkoutId: string | null;

  @Column({ name: 'order_id', type: 'varchar', length: 50, nullable: true })
  @Index()
  orderId: string | null;

  @Column({ name: 'order_sn', type: 'varchar', length: 50, nullable: true })
  orderSn: string | null;

  @Column({
    name: 'order_platform',
    type: 'varchar',
    length: 20,
    default: 'shopee',
  })
  orderPlatform: string;

  // Item info
  @Column({ name: 'order_item_id', type: 'bigint', nullable: true })
  orderItemId: number | null;

  @Column({ name: 'order_shop_id', type: 'bigint', nullable: true })
  orderShopId: number | null;

  @Column({ name: 'order_model_id', type: 'bigint', nullable: true })
  orderModelId: number | null;

  @Column({ name: 'item_name', type: 'varchar', length: 500, nullable: true })
  itemName: string | null;

  @Column({
    name: 'item_price',
    type: 'decimal',
    precision: 15,
    scale: 2,
    nullable: true,
  })
  itemPrice: number | null;

  @Column({
    name: 'actual_amount',
    type: 'decimal',
    precision: 15,
    scale: 2,
    nullable: true,
  })
  actualAmount: number | null;

  @Column({ type: 'int', default: 1 })
  quantity: number;

  // Commission
  @Column({
    name: 'item_commission',
    type: 'decimal',
    precision: 15,
    scale: 2,
    nullable: true,
  })
  itemCommission: number | null;

  // Cashback & Bonus
  @Column({ name: 'buyer_user_id', type: 'int', nullable: true })
  buyerUserId: number | null;

  @Column({
    name: 'buyer_cashback_vnd',
    type: 'decimal',
    precision: 15,
    scale: 2,
    nullable: true,
  })
  buyerCashbackVnd: number | null;

  @Column({
    name: 'sharer_bonus_vnd',
    type: 'decimal',
    precision: 15,
    scale: 2,
    nullable: true,
  })
  sharerBonusVnd: number | null;

  @Column({ name: 'sharer_bonus_xu', type: 'int', nullable: true })
  sharerBonusXu: number | null;

  @Column({
    name: 'bonus_rate',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 10.0,
  })
  bonusRate: number;

  // Fraud check
  @Column({ name: 'fraud_score', type: 'int', default: 0 })
  @Index()
  fraudScore: number;

  @Column({ name: 'fraud_flags', type: 'text', array: true, nullable: true })
  fraudFlags: FraudFlag[] | null;

  @Column({ name: 'fraud_details', type: 'jsonb', nullable: true })
  fraudDetails: Record<string, any> | null;

  // Click info
  @Column({ name: 'matched_click_id', type: 'int', nullable: true })
  matchedClickId: number | null;

  @Column({ name: 'click_ip', type: 'varchar', length: 45, nullable: true })
  clickIp: string | null;

  @Column({ name: 'click_country', type: 'varchar', length: 5, nullable: true })
  clickCountry: string | null;

  @Column({ name: 'click_city', type: 'varchar', length: 100, nullable: true })
  clickCity: string | null;

  @Column({ name: 'click_ua', type: 'text', nullable: true })
  clickUa: string | null;

  @Column({
    name: 'click_fingerprint',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  @Index()
  clickFingerprint: string | null;

  @Column({ name: 'click_fp_confidence', type: 'int', default: 0 })
  clickFpConfidence: number;

  @Column({ name: 'click_time', type: 'timestamp', nullable: true })
  clickTime: Date | null;

  // Status
  @Column({ type: 'varchar', length: 20, default: 'pending' })
  @Index()
  status: ConversionStatus;

  @Column({ name: 'status_reason', type: 'text', nullable: true })
  statusReason: string | null;

  @Column({ name: 'reviewed_by', type: 'int', nullable: true })
  reviewedBy: number | null;

  @Column({ name: 'reviewed_at', type: 'timestamp', nullable: true })
  reviewedAt: Date | null;

  // Timestamps
  @Column({ name: 'order_time', type: 'timestamp', nullable: true })
  orderTime: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => ShareDeal, (shareDeal) => shareDeal.conversions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'share_deal_id' })
  shareDeal: ShareDeal;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'buyer_user_id' })
  buyer: User;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'reviewed_by' })
  reviewer: User;
}
