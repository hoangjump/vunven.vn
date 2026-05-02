import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

export class CreateShopeeTables1706400000000 implements MigrationInterface {
  name = 'CreateShopeeTables1706400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create shopee_configs table
    await queryRunner.createTable(
      new Table({
        name: 'shopee_configs',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'region',
            type: 'varchar',
            length: '50',
            isUnique: true,
          },
          {
            name: 'display_name',
            type: 'varchar',
            length: '100',
          },
          {
            name: 'app_id',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'app_secret',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'access_token',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'refresh_token',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'token_expires_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'affiliate_id',
            type: 'varchar',
            length: '100',
            isNullable: true,
          },
          {
            name: 'tracking_sub_id',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'default_commission_rate',
            type: 'decimal',
            precision: 5,
            scale: 2,
            default: 0,
          },
          {
            name: 'cashback_rate',
            type: 'decimal',
            precision: 5,
            scale: 2,
            default: 0,
          },
          {
            name: 'category_rates',
            type: 'jsonb',
            isNullable: true,
          },
          {
            name: 'api_base_url',
            type: 'varchar',
            length: '255',
            default: "'https://partner.shopeemobile.com'",
          },
          {
            name: 'affiliate_base_url',
            type: 'varchar',
            length: '255',
            default: "'https://affiliate.shopee.vn'",
          },
          {
            name: 'auto_sync_enabled',
            type: 'boolean',
            default: false,
          },
          {
            name: 'sync_interval_minutes',
            type: 'int',
            default: 30,
          },
          {
            name: 'last_sync_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'last_sync_status',
            type: 'varchar',
            length: '50',
            isNullable: true,
          },
          {
            name: 'last_sync_error',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'is_active',
            type: 'boolean',
            default: true,
          },
          {
            name: 'verification_status',
            type: 'varchar',
            length: '20',
            default: "'pending'",
          },
          {
            name: 'verified_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    // Create shopee_orders table
    await queryRunner.createTable(
      new Table({
        name: 'shopee_orders',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'region',
            type: 'varchar',
            length: '50',
          },
          {
            name: 'order_id',
            type: 'varchar',
            length: '100',
          },
          {
            name: 'order_sn',
            type: 'varchar',
            length: '100',
            isNullable: true,
          },
          {
            name: 'tracking_id',
            type: 'varchar',
            length: '100',
            isNullable: true,
          },
          {
            name: 'sub_id',
            type: 'varchar',
            length: '100',
            isNullable: true,
          },
          {
            name: 'item_id',
            type: 'bigint',
            isNullable: true,
          },
          {
            name: 'item_name',
            type: 'varchar',
            length: '500',
            isNullable: true,
          },
          {
            name: 'shop_id',
            type: 'bigint',
            isNullable: true,
          },
          {
            name: 'shop_name',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'quantity',
            type: 'int',
            default: 1,
          },
          {
            name: 'item_price',
            type: 'decimal',
            precision: 15,
            scale: 2,
            default: 0,
          },
          {
            name: 'order_amount',
            type: 'decimal',
            precision: 15,
            scale: 2,
            default: 0,
          },
          {
            name: 'currency',
            type: 'varchar',
            length: '10',
            default: "'VND'",
          },
          {
            name: 'commission_rate',
            type: 'decimal',
            precision: 5,
            scale: 2,
            default: 0,
          },
          {
            name: 'estimated_commission',
            type: 'decimal',
            precision: 15,
            scale: 2,
            default: 0,
          },
          {
            name: 'actual_commission',
            type: 'decimal',
            precision: 15,
            scale: 2,
            default: 0,
          },
          {
            name: 'cashback_rate',
            type: 'decimal',
            precision: 5,
            scale: 2,
            default: 0,
          },
          {
            name: 'cashback_amount',
            type: 'decimal',
            precision: 15,
            scale: 2,
            default: 0,
          },
          {
            name: 'shopee_status',
            type: 'varchar',
            length: '50',
          },
          {
            name: 'internal_status',
            type: 'varchar',
            length: '50',
            default: "'pending'",
          },
          {
            name: 'order_time',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'completed_time',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'approved_time',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'category_id',
            type: 'varchar',
            length: '100',
            isNullable: true,
          },
          {
            name: 'category_name',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'user_id',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'transaction_id',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'raw_data',
            type: 'jsonb',
            isNullable: true,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'synced_at',
            type: 'timestamp',
            isNullable: true,
          },
        ],
      }),
      true,
    );

    // Create indexes
    await queryRunner.createIndex(
      'shopee_orders',
      new TableIndex({
        name: 'IDX_shopee_orders_region',
        columnNames: ['region'],
      }),
    );

    await queryRunner.createIndex(
      'shopee_orders',
      new TableIndex({
        name: 'IDX_shopee_orders_order_id',
        columnNames: ['order_id'],
      }),
    );

    await queryRunner.createIndex(
      'shopee_orders',
      new TableIndex({
        name: 'IDX_shopee_orders_tracking_id',
        columnNames: ['tracking_id'],
      }),
    );

    await queryRunner.createIndex(
      'shopee_orders',
      new TableIndex({
        name: 'IDX_shopee_orders_user_id',
        columnNames: ['user_id'],
      }),
    );

    // Insert default Vietnam config
    await queryRunner.query(`
      INSERT INTO shopee_configs (region, display_name, default_commission_rate, cashback_rate, affiliate_base_url)
      VALUES ('vn', 'Shopee Vietnam', 10.00, 8.00, 'https://affiliate.shopee.vn')
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('shopee_orders');
    await queryRunner.dropTable('shopee_configs');
  }
}
