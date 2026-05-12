import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('accesstrade_order_products')
@Index(['region', 'orderId', 'merchant', 'productLineId'], { unique: true })
export class AccessTradeOrderProduct {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'region', type: 'varchar', length: 50 })
  region: string;

  @Column({ name: 'order_id', type: 'varchar', length: 100 })
  orderId: string;

  @Column({ name: 'merchant', type: 'varchar', length: 100 })
  merchant: string;

  @Column({ name: 'product_line_id', type: 'varchar', length: 255 })
  productLineId: string;

  @Column({ name: 'campaign_id', type: 'varchar', length: 100, nullable: true })
  campaignId: string | null;

  @Column({ name: 'goods_id', type: 'varchar', length: 255, nullable: true })
  goodsId: string | null;

  @Column({ name: 'result_id', type: 'varchar', length: 100, nullable: true })
  resultId: string | null;

  @Column({ name: 'seq_no', type: 'varchar', length: 100, nullable: true })
  seqNo: string | null;

  @Column({ name: 'vn_click_id', type: 'varchar', length: 255, nullable: true })
  vnClickId: string | null;

  @Column({ name: 'billing_approved', type: 'decimal', precision: 15, scale: 2, default: 0 })
  billingApproved: number;

  @Column({ name: 'billing_pending', type: 'decimal', precision: 15, scale: 2, default: 0 })
  billingPending: number;

  @Column({ name: 'billing_reject', type: 'decimal', precision: 15, scale: 2, default: 0 })
  billingReject: number;

  @Column({ name: 'commission_approved', type: 'decimal', precision: 15, scale: 2, default: 0 })
  commissionApproved: number;

  @Column({ name: 'commission_pending', type: 'decimal', precision: 15, scale: 2, default: 0 })
  commissionPending: number;

  @Column({ name: 'commission_reject', type: 'decimal', precision: 15, scale: 2, default: 0 })
  commissionReject: number;

  @Column({ name: 'quantity_approved', type: 'int', default: 0 })
  quantityApproved: number;

  @Column({ name: 'quantity_pending', type: 'int', default: 0 })
  quantityPending: number;

  @Column({ name: 'quantity_reject', type: 'int', default: 0 })
  quantityReject: number;

  @Column({ name: 'product_price', type: 'decimal', precision: 15, scale: 2, default: 0 })
  productPrice: number;

  @Column({ name: 'product_quantity', type: 'int', default: 0 })
  productQuantity: number;

  @Column({ name: 'status', type: 'varchar', length: 50, default: 'pending' })
  status: string;

  @Column({ name: 'reason_rejected', type: 'text', nullable: true })
  reasonRejected: string | null;

  @Column({ name: 'click_time', type: 'timestamp', nullable: true })
  clickTime: Date | null;

  @Column({ name: 'sales_time', type: 'timestamp', nullable: true })
  salesTime: Date | null;

  @Column({ name: 'confirmed_time', type: 'timestamp', nullable: true })
  confirmedTime: Date | null;

  @Column({ name: 'utm_source', type: 'varchar', length: 255, nullable: true })
  utmSource: string | null;

  @Column({ name: 'utm_campaign', type: 'varchar', length: 255, nullable: true })
  utmCampaign: string | null;

  @Column({ name: 'utm_tool', type: 'varchar', length: 100, nullable: true })
  utmTool: string | null;

  @Column({ name: 'raw_data', type: 'jsonb', nullable: true })
  rawData: Record<string, unknown> | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
