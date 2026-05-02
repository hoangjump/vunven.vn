import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * Coin Config Entity
 * Cấu hình tỷ giá hạt gạo của hệ thống
 */
@Entity('coin_config')
export class CoinConfig {
  @PrimaryGeneratedColumn()
  id: number;

  /** Tỷ giá nhận hạt gạo từ cashback (1 hạt gạo = X VND) */
  @Column({
    name: 'cashback_rate',
    type: 'decimal',
    precision: 10,
    scale: 4,
    default: 21.74,
  })
  cashbackRate: number;

  /** Tỷ giá rút hạt gạo → Tiền (1 hạt gạo = X VND) */
  @Column({
    name: 'withdraw_rate',
    type: 'decimal',
    precision: 10,
    scale: 4,
    default: 20.0,
  })
  withdrawRate: number;

  /** Tỷ giá đổi hạt gạo → Voucher (1 hạt gạo = X VND) */
  @Column({
    name: 'voucher_rate',
    type: 'decimal',
    precision: 10,
    scale: 4,
    default: 22.7,
  })
  voucherRate: number;

  /** Số hạt gạo tối thiểu để rút */
  @Column({ name: 'min_withdraw_coins', type: 'bigint', default: 2500 })
  minWithdrawCoins: number;

  /** Số hạt gạo tối đa để rút (null = unlimited) */
  @Column({ name: 'max_withdraw_coins', type: 'bigint', nullable: true })
  maxWithdrawCoins: number | null;

  /** % hoa hồng cho platform */
  @Column({ name: 'platform_commission_percent', type: 'int', default: 60 })
  platformCommissionPercent: number;

  /** % hoa hồng cho user */
  @Column({ name: 'user_commission_percent', type: 'int', default: 40 })
  userCommissionPercent: number;

  /** hạt gạo thưởng khi giới thiệu bạn bè */
  @Column({ name: 'referral_bonus_coins', type: 'bigint', default: 2300 })
  referralBonusCoins: number;

  /** hạt gạo thưởng cho người được giới thiệu */
  @Column({ name: 'referee_bonus_coins', type: 'bigint', default: 460 })
  refereeBonusCoins: number;

  /** Trạng thái active */
  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
