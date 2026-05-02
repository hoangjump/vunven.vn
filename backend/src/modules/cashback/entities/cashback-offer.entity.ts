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
import { Merchant } from '@modules/merchants/entities/merchant.entity';
import { CashbackType } from '@common/interfaces';

/**
 * Cashback Offer Entity
 * Represents a cashback offer from a merchant
 */
@Entity('cashback_offers')
export class CashbackOffer {
  @PrimaryGeneratedColumn({ name: 'offer_id' })
  offerId: number;

  @Column({ name: 'merchant_id', type: 'int' })
  merchantId: number;

  @ManyToOne(() => Merchant)
  @JoinColumn({ name: 'merchant_id' })
  merchant: Merchant;

  @Column({ name: 'offer_title', type: 'varchar', length: 255 })
  offerTitle: string;

  @Column({
    name: 'cashback_rate',
    type: 'decimal',
    precision: 5,
    scale: 2,
  })
  cashbackRate: number;

  @Column({
    name: 'cashback_type',
    type: 'enum',
    enum: CashbackType,
    default: CashbackType.PERCENTAGE,
  })
  cashbackType: CashbackType;

  @Column({
    name: 'max_cashback',
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: true,
  })
  maxCashback: number | null;

  @Column({ name: 'start_date', type: 'timestamp' })
  startDate: Date;

  @Column({ name: 'end_date', type: 'timestamp' })
  endDate: Date;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  @Index()
  isActive: boolean;

  @Column({ name: 'terms_conditions', type: 'text', nullable: true })
  termsConditions: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
