# Remote Database Schema Inventory

Source: `100.124.203.91:5432/cashback_platform` via Tailscale
Generated: 2026-05-02

Total base tables: **114**

Total views: **4**

Total relations: **118**
Total functions: **28**
Total enum types: **0**

## Functions

- `calculate_weighted_cashback_percent(p_min_percent numeric, p_max_percent numeric, p_weight_low numeric, p_weight_high numeric, p_weight_factor numeric)` → `numeric` [plpgsql]
- `check_fingerprint_fraud(p_share_deal_id integer, p_click_fingerprint character varying)` → `TABLE(is_fraud boolean, fraud_score integer, fraud_reason text)` [plpgsql]
- `create_security_alert()` → `trigger` [plpgsql]
- `ensure_single_default_bank_account()` → `trigger` [plpgsql]
- `find_share_deal_buyer(p_short_url_id integer, p_order_time timestamp without time zone, p_time_window_hours integer DEFAULT 24)` → `TABLE(user_id integer, referral_code character varying, click_time timestamp without time zone, click_ip character varying, click_fingerprint character varying, confidence integer)` [plpgsql]
- `get_user_rank(p_total_orders integer)` → `character varying` [plpgsql]
- `is_ip_blocked(p_ip_address character varying)` → `boolean` [plpgsql]
- `is_ip_whitelisted(p_ip_address character varying)` → `boolean` [plpgsql]
- `migrate_balance_to_coins(p_cashback_rate numeric DEFAULT 21.74)` → `TABLE(user_id integer, old_balance numeric, new_coins bigint)` [plpgsql]
- `trigger_update_user_rank()` → `trigger` [plpgsql]
- `update_click_count()` → `trigger` [plpgsql]
- `update_cms_timestamp()` → `trigger` [plpgsql]
- `update_coin_balance(p_user_id integer, p_amount bigint, p_type character varying, p_rate numeric, p_vnd_equivalent numeric, p_reference_type character varying DEFAULT NULL::character varying, p_reference_id character varying DEFAULT NULL::character varying, p_description text DEFAULT NULL::text)` → `TABLE(new_balance bigint, transaction_id integer)` [plpgsql]
- `update_media_updated_at()` → `trigger` [plpgsql]
- `update_rank_configs_updated_at()` → `trigger` [plpgsql]
- `update_share_deal_stats()` → `trigger` [plpgsql]
- `update_share_deals_timestamp()` → `trigger` [plpgsql]
- `update_user_rank(p_user_id integer)` → `character varying` [plpgsql]
- `uuid_generate_v1()` → `uuid` [c]
- `uuid_generate_v1mc()` → `uuid` [c]
- `uuid_generate_v3(namespace uuid, name text)` → `uuid` [c]
- `uuid_generate_v4()` → `uuid` [c]
- `uuid_generate_v5(namespace uuid, name text)` → `uuid` [c]
- `uuid_nil()` → `uuid` [c]
- `uuid_ns_dns()` → `uuid` [c]
- `uuid_ns_oid()` → `uuid` [c]
- `uuid_ns_url()` → `uuid` [c]
- `uuid_ns_x500()` → `uuid` [c]

## Tables

### `accesstrade_campaign_links`
- Relation type: BASE TABLE
- Comment: Catalog of AccessTrade campaign links for web and iOS surfaces
- Columns: 21
- Constraints: 19
- Indexes: 9

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('accesstrade_campaign_links_id_seq'::regclass)` |
| 2 | `slug` | `character varying(100)` | NO | `` |
| 3 | `name` | `character varying(255)` | NO | `` |
| 4 | `campaign_id` | `character varying(100)` | NO | `` |
| 5 | `target_url` | `text` | NO | `` |
| 6 | `fallback_url` | `text` | YES | `` |
| 7 | `cover_image_url` | `text` | NO | `` |
| 8 | `cashback_label` | `character varying(100)` | NO | `` |
| 9 | `utm_campaign` | `character varying(100)` | YES | `` |
| 10 | `utm_content` | `character varying(100)` | YES | `` |
| 11 | `sort_order` | `integer(32,0)` | NO | `0` |
| 12 | `is_active` | `boolean` | NO | `true` |
| 13 | `show_on_web_homepage` | `boolean` | NO | `false` |
| 14 | `show_on_ios_dashboard` | `boolean` | NO | `false` |
| 15 | `show_on_ios_page` | `boolean` | NO | `false` |
| 16 | `created_at` | `timestamp without time zone` | NO | `CURRENT_TIMESTAMP` |
| 17 | `updated_at` | `timestamp without time zone` | NO | `CURRENT_TIMESTAMP` |
| 18 | `category_slug` | `character varying(100)` | NO | `'uncategorized'::character varying` |
| 19 | `category_name` | `character varying(255)` | NO | `'Khac'::character varying` |
| 20 | `category_emoji` | `character varying(50)` | YES | `` |
| 21 | `category_sort_order` | `integer(32,0)` | NO | `999` |

Constraints:
- `2200_112100_11_not_null` (CHECK): ``
- `2200_112100_12_not_null` (CHECK): ``
- `2200_112100_13_not_null` (CHECK): ``
- `2200_112100_14_not_null` (CHECK): ``
- `2200_112100_15_not_null` (CHECK): ``
- `2200_112100_16_not_null` (CHECK): ``
- `2200_112100_17_not_null` (CHECK): ``
- `2200_112100_18_not_null` (CHECK): ``
- `2200_112100_19_not_null` (CHECK): ``
- `2200_112100_1_not_null` (CHECK): ``
- `2200_112100_21_not_null` (CHECK): ``
- `2200_112100_2_not_null` (CHECK): ``
- `2200_112100_3_not_null` (CHECK): ``
- `2200_112100_4_not_null` (CHECK): ``
- `2200_112100_5_not_null` (CHECK): ``
- `2200_112100_7_not_null` (CHECK): ``
- `2200_112100_8_not_null` (CHECK): ``
- `accesstrade_campaign_links_pkey` (PRIMARY KEY): `id` → `accesstrade_campaign_links.id`
- `accesstrade_campaign_links_slug_key` (UNIQUE): `slug` → `accesstrade_campaign_links.slug`

Indexes:
- `accesstrade_campaign_links_pkey`: `CREATE UNIQUE INDEX accesstrade_campaign_links_pkey ON public.accesstrade_campaign_links USING btree (id)`
- `accesstrade_campaign_links_slug_key`: `CREATE UNIQUE INDEX accesstrade_campaign_links_slug_key ON public.accesstrade_campaign_links USING btree (slug)`
- `idx_accesstrade_campaign_links_active_sort`: `CREATE INDEX idx_accesstrade_campaign_links_active_sort ON public.accesstrade_campaign_links USING btree (is_active, sort_order, id)`
- `idx_accesstrade_campaign_links_category_sort`: `CREATE INDEX idx_accesstrade_campaign_links_category_sort ON public.accesstrade_campaign_links USING btree (category_sort_order, sort_order, id)`
- `idx_accesstrade_campaign_links_ios_dashboard`: `CREATE INDEX idx_accesstrade_campaign_links_ios_dashboard ON public.accesstrade_campaign_links USING btree (show_on_ios_dashboard, is_active, sort_order, id)`
- `idx_accesstrade_campaign_links_ios_dashboard_category_sort`: `CREATE INDEX idx_accesstrade_campaign_links_ios_dashboard_category_sort ON public.accesstrade_campaign_links USING btree (show_on_ios_dashboard, is_active, category_sort_order, sort_order, id)`
- `idx_accesstrade_campaign_links_ios_page`: `CREATE INDEX idx_accesstrade_campaign_links_ios_page ON public.accesstrade_campaign_links USING btree (show_on_ios_page, is_active, sort_order, id)`
- `idx_accesstrade_campaign_links_ios_page_category_sort`: `CREATE INDEX idx_accesstrade_campaign_links_ios_page_category_sort ON public.accesstrade_campaign_links USING btree (show_on_ios_page, is_active, category_sort_order, sort_order, id)`
- `idx_accesstrade_campaign_links_web_homepage`: `CREATE INDEX idx_accesstrade_campaign_links_web_homepage ON public.accesstrade_campaign_links USING btree (show_on_web_homepage, is_active, sort_order, id)`

### `accesstrade_configs`
- Relation type: BASE TABLE
- Comment: AccessTrade affiliate platform configurations
- Columns: 28
- Constraints: 5
- Indexes: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('accesstrade_configs_id_seq'::regclass)` |
| 2 | `region` | `character varying(50)` | NO | `` |
| 3 | `displayName` | `character varying(100)` | NO | `` |
| 4 | `accessKey` | `character varying(255)` | YES | `` |
| 5 | `secretKey` | `character varying(255)` | YES | `` |
| 6 | `publisherId` | `character varying(100)` | YES | `` |
| 7 | `websiteId` | `character varying(100)` | YES | `` |
| 8 | `subId1Label` | `character varying(100)` | YES | `` |
| 9 | `subId2Label` | `character varying(100)` | YES | `` |
| 10 | `subId3Label` | `character varying(100)` | YES | `` |
| 11 | `defaultCommissionRate` | `numeric(5,2)` | YES | `0` |
| 12 | `merchantRates` | `jsonb` | YES | `` |
| 13 | `apiBaseUrl` | `character varying(255)` | YES | `'https://api.accesstrade.vn'::character varying` |
| 14 | `dashboardUrl` | `character varying(255)` | YES | `'https://pub.accesstrade.vn'::character varying` |
| 15 | `autoSyncEnabled` | `boolean` | YES | `false` |
| 16 | `syncIntervalMinutes` | `integer(32,0)` | YES | `60` |
| 17 | `lastSyncAt` | `timestamp without time zone` | YES | `` |
| 18 | `lastSyncStatus` | `character varying(50)` | YES | `` |
| 19 | `lastSyncError` | `text` | YES | `` |
| 20 | `lastSyncCount` | `integer(32,0)` | YES | `0` |
| 21 | `isActive` | `boolean` | YES | `true` |
| 22 | `verificationStatus` | `character varying(50)` | YES | `'pending'::character varying` |
| 23 | `verifiedAt` | `timestamp without time zone` | YES | `` |
| 24 | `createdAt` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 25 | `updatedAt` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 26 | `cashbackMinPercentage` | `numeric(5,2)` | YES | `40` |
| 27 | `cashbackMaxPercentage` | `numeric(5,2)` | YES | `70` |
| 28 | `cashbackWeightFactor` | `numeric(3,2)` | YES | `0.70` |

Constraints:
- `2200_16400_1_not_null` (CHECK): ``
- `2200_16400_2_not_null` (CHECK): ``
- `2200_16400_3_not_null` (CHECK): ``
- `accesstrade_configs_pkey` (PRIMARY KEY): `id` → `accesstrade_configs.id`
- `accesstrade_configs_region_key` (UNIQUE): `region` → `accesstrade_configs.region`

Indexes:
- `accesstrade_configs_pkey`: `CREATE UNIQUE INDEX accesstrade_configs_pkey ON public.accesstrade_configs USING btree (id)`
- `accesstrade_configs_region_key`: `CREATE UNIQUE INDEX accesstrade_configs_region_key ON public.accesstrade_configs USING btree (region)`
- `idx_accesstrade_configs_region`: `CREATE INDEX idx_accesstrade_configs_region ON public.accesstrade_configs USING btree (region)`

### `accesstrade_conversions`
- Relation type: BASE TABLE
- Comment: Conversions tracked from AccessTrade affiliate
- Columns: 36
- Constraints: 6
- Indexes: 6

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('accesstrade_conversions_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | YES | `` |
| 3 | `region` | `character varying(50)` | NO | `` |
| 4 | `conversion_id` | `character varying(255)` | NO | `` |
| 5 | `merchant_id` | `character varying(255)` | YES | `` |
| 6 | `merchant_name` | `character varying(255)` | YES | `` |
| 7 | `transaction_id` | `character varying(255)` | YES | `` |
| 8 | `sale_amount` | `numeric(15,2)` | YES | `0` |
| 9 | `commission_rate` | `numeric(5,2)` | YES | `0` |
| 10 | `commission` | `numeric(15,2)` | YES | `0` |
| 11 | `cashback_amount` | `numeric(15,2)` | YES | `0` |
| 12 | `accesstrade_status` | `character varying(50)` | YES | `'pending'::character varying` |
| 13 | `status` | `character varying(50)` | YES | `'pending'::character varying` |
| 14 | `conversion_time` | `timestamp without time zone` | YES | `` |
| 15 | `approved_at` | `timestamp without time zone` | YES | `` |
| 16 | `rejected_time` | `timestamp without time zone` | YES | `` |
| 17 | `click_id` | `character varying(255)` | YES | `` |
| 18 | `sub_id1` | `character varying(255)` | YES | `` |
| 19 | `sub_id2` | `character varying(255)` | YES | `` |
| 20 | `sub_id3` | `character varying(255)` | YES | `` |
| 21 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 22 | `updated_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 23 | `coins_credited` | `boolean` | YES | `false` |
| 24 | `coins_credited_at` | `timestamp without time zone` | YES | `` |
| 25 | `click_time` | `timestamp without time zone` | YES | `` |
| 26 | `paid_at` | `timestamp without time zone` | YES | `` |
| 27 | `cashback_rate` | `numeric(5,2)` | YES | `0` |
| 28 | `campaign_id` | `character varying(100)` | YES | `` |
| 29 | `campaign_name` | `character varying(255)` | YES | `` |
| 30 | `product_name` | `character varying(500)` | YES | `` |
| 31 | `product_category` | `character varying(100)` | YES | `` |
| 32 | `quantity` | `integer(32,0)` | YES | `1` |
| 33 | `currency` | `character varying(10)` | YES | `'VND'::character varying` |
| 34 | `cashback_transaction_id` | `integer(32,0)` | YES | `` |
| 35 | `is_processed` | `boolean` | YES | `false` |
| 36 | `estimated_approve_date` | `timestamp without time zone` | YES | `` |

Constraints:
- `2200_16419_1_not_null` (CHECK): ``
- `2200_16419_3_not_null` (CHECK): ``
- `2200_16419_4_not_null` (CHECK): ``
- `accesstrade_conversions_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `accesstrade_conversions_pkey` (PRIMARY KEY): `id` → `accesstrade_conversions.id`
- `accesstrade_conversions_conversion_id_key` (UNIQUE): `conversion_id` → `accesstrade_conversions.conversion_id`

Indexes:
- `accesstrade_conversions_conversion_id_key`: `CREATE UNIQUE INDEX accesstrade_conversions_conversion_id_key ON public.accesstrade_conversions USING btree (conversion_id)`
- `accesstrade_conversions_pkey`: `CREATE UNIQUE INDEX accesstrade_conversions_pkey ON public.accesstrade_conversions USING btree (id)`
- `idx_accesstrade_conversions_region`: `CREATE INDEX idx_accesstrade_conversions_region ON public.accesstrade_conversions USING btree (region)`
- `idx_accesstrade_conversions_status`: `CREATE INDEX idx_accesstrade_conversions_status ON public.accesstrade_conversions USING btree (accesstrade_status)`
- `idx_accesstrade_conversions_user_id`: `CREATE INDEX idx_accesstrade_conversions_user_id ON public.accesstrade_conversions USING btree (user_id)`
- `idx_accesstrade_pending_coin_credit`: `CREATE INDEX idx_accesstrade_pending_coin_credit ON public.accesstrade_conversions USING btree (status, coins_credited) WHERE (((status)::text = 'approved'::text) AND (coins_credited = false))`

### `addon_messages`
- Relation type: BASE TABLE
- Columns: 15
- Constraints: 5
- Indexes: 4

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('addon_messages_id_seq'::regclass)` |
| 2 | `source` | `character varying(50)` | NO | `'telegram-monitor'::character varying` |
| 3 | `channel_username` | `character varying(100)` | NO | `` |
| 4 | `message_id` | `integer(32,0)` | NO | `` |
| 5 | `text` | `text` | YES | `` |
| 6 | `processed_text` | `text` | YES | `` |
| 7 | `links` | `jsonb` | YES | `'[]'::jsonb` |
| 8 | `prices` | `jsonb` | YES | `'[]'::jsonb` |
| 9 | `media` | `jsonb` | YES | `'[]'::jsonb` |
| 10 | `has_affiliate_link` | `boolean` | YES | `false` |
| 11 | `has_price_info` | `boolean` | YES | `false` |
| 12 | `has_media` | `boolean` | YES | `false` |
| 13 | `sent_at` | `timestamp without time zone` | YES | `` |
| 14 | `captured_at` | `timestamp without time zone` | YES | `` |
| 15 | `created_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_71774_1_not_null` (CHECK): ``
- `2200_71774_2_not_null` (CHECK): ``
- `2200_71774_3_not_null` (CHECK): ``
- `2200_71774_4_not_null` (CHECK): ``
- `addon_messages_pkey` (PRIMARY KEY): `id` → `addon_messages.id`

Indexes:
- `addon_messages_pkey`: `CREATE UNIQUE INDEX addon_messages_pkey ON public.addon_messages USING btree (id)`
- `idx_addon_messages_affiliate`: `CREATE INDEX idx_addon_messages_affiliate ON public.addon_messages USING btree (has_affiliate_link, created_at DESC)`
- `idx_addon_messages_channel`: `CREATE INDEX idx_addon_messages_channel ON public.addon_messages USING btree (channel_username)`
- `idx_addon_messages_channel_msg`: `CREATE UNIQUE INDEX idx_addon_messages_channel_msg ON public.addon_messages USING btree (channel_username, message_id)`

### `admin_audit_logs`
- Relation type: BASE TABLE
- Columns: 9
- Constraints: 5
- Indexes: 5

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('admin_audit_logs_id_seq'::regclass)` |
| 2 | `admin_user_id` | `integer(32,0)` | NO | `` |
| 3 | `action` | `character varying(100)` | NO | `` |
| 4 | `target_type` | `character varying(50)` | YES | `` |
| 5 | `target_id` | `character varying(100)` | YES | `` |
| 6 | `details` | `jsonb` | YES | `'{}'::jsonb` |
| 7 | `ip_address` | `character varying(45)` | YES | `` |
| 8 | `user_agent` | `text` | YES | `` |
| 9 | `created_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_18161_1_not_null` (CHECK): ``
- `2200_18161_2_not_null` (CHECK): ``
- `2200_18161_3_not_null` (CHECK): ``
- `admin_audit_logs_admin_user_id_fkey` (FOREIGN KEY): `admin_user_id` → `users.user_id`
- `admin_audit_logs_pkey` (PRIMARY KEY): `id` → `admin_audit_logs.id`

Indexes:
- `admin_audit_logs_pkey`: `CREATE UNIQUE INDEX admin_audit_logs_pkey ON public.admin_audit_logs USING btree (id)`
- `idx_audit_logs_action`: `CREATE INDEX idx_audit_logs_action ON public.admin_audit_logs USING btree (action)`
- `idx_audit_logs_admin_user_id`: `CREATE INDEX idx_audit_logs_admin_user_id ON public.admin_audit_logs USING btree (admin_user_id)`
- `idx_audit_logs_created_at`: `CREATE INDEX idx_audit_logs_created_at ON public.admin_audit_logs USING btree (created_at)`
- `idx_audit_logs_target`: `CREATE INDEX idx_audit_logs_target ON public.admin_audit_logs USING btree (target_type, target_id)`

### `admins`
- Relation type: BASE TABLE
- Columns: 8
- Constraints: 8
- Indexes: 2

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `admin_id` | `integer(32,0)` | NO | `nextval('admins_admin_id_seq'::regclass)` |
| 2 | `username` | `character varying(50)` | NO | `` |
| 3 | `password_hash` | `character varying(255)` | NO | `` |
| 4 | `full_name` | `character varying(100)` | NO | `` |
| 5 | `email` | `character varying(255)` | NO | `` |
| 6 | `role` | `character varying(20)` | YES | `'support'::character varying` |
| 7 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 8 | `last_login` | `timestamp without time zone` | YES | `` |

Constraints:
- `2200_16438_1_not_null` (CHECK): ``
- `2200_16438_2_not_null` (CHECK): ``
- `2200_16438_3_not_null` (CHECK): ``
- `2200_16438_4_not_null` (CHECK): ``
- `2200_16438_5_not_null` (CHECK): ``
- `admins_role_check` (CHECK): `` → `admins.role`
- `admins_pkey` (PRIMARY KEY): `admin_id` → `admins.admin_id`
- `admins_username_key` (UNIQUE): `username` → `admins.username`

Indexes:
- `admins_pkey`: `CREATE UNIQUE INDEX admins_pkey ON public.admins USING btree (admin_id)`
- `admins_username_key`: `CREATE UNIQUE INDEX admins_username_key ON public.admins USING btree (username)`

### `announcement_comments`
- Relation type: BASE TABLE
- Columns: 7
- Constraints: 8
- Indexes: 5

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('announcement_comments_id_seq'::regclass)` |
| 2 | `announcement_id` | `integer(32,0)` | NO | `` |
| 3 | `user_id` | `integer(32,0)` | NO | `` |
| 4 | `parent_id` | `integer(32,0)` | YES | `` |
| 5 | `content` | `text` | NO | `` |
| 6 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 7 | `updated_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_16447_1_not_null` (CHECK): ``
- `2200_16447_2_not_null` (CHECK): ``
- `2200_16447_3_not_null` (CHECK): ``
- `2200_16447_5_not_null` (CHECK): ``
- `announcement_comments_announcement_id_fkey` (FOREIGN KEY): `announcement_id` → `announcements.id`
- `announcement_comments_parent_id_fkey` (FOREIGN KEY): `parent_id` → `announcement_comments.id`
- `announcement_comments_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `announcement_comments_pkey` (PRIMARY KEY): `id` → `announcement_comments.id`

Indexes:
- `announcement_comments_pkey`: `CREATE UNIQUE INDEX announcement_comments_pkey ON public.announcement_comments USING btree (id)`
- `idx_announcement_comments_announcement`: `CREATE INDEX idx_announcement_comments_announcement ON public.announcement_comments USING btree (announcement_id)`
- `idx_announcement_comments_created`: `CREATE INDEX idx_announcement_comments_created ON public.announcement_comments USING btree (created_at)`
- `idx_announcement_comments_parent`: `CREATE INDEX idx_announcement_comments_parent ON public.announcement_comments USING btree (parent_id)`
- `idx_announcement_comments_user`: `CREATE INDEX idx_announcement_comments_user ON public.announcement_comments USING btree (user_id)`

### `announcement_likes`
- Relation type: BASE TABLE
- Columns: 4
- Constraints: 8
- Indexes: 4

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('announcement_likes_id_seq'::regclass)` |
| 2 | `announcement_id` | `integer(32,0)` | NO | `` |
| 3 | `user_id` | `integer(32,0)` | NO | `` |
| 4 | `created_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_16455_1_not_null` (CHECK): ``
- `2200_16455_2_not_null` (CHECK): ``
- `2200_16455_3_not_null` (CHECK): ``
- `announcement_likes_announcement_id_fkey` (FOREIGN KEY): `announcement_id` → `announcements.id`
- `announcement_likes_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `announcement_likes_pkey` (PRIMARY KEY): `id` → `announcement_likes.id`
- `announcement_likes_announcement_id_user_id_key` (UNIQUE): `announcement_id, user_id` → `announcement_likes.announcement_id`
- `announcement_likes_announcement_id_user_id_key` (UNIQUE): `announcement_id, user_id` → `announcement_likes.user_id`

Indexes:
- `announcement_likes_announcement_id_user_id_key`: `CREATE UNIQUE INDEX announcement_likes_announcement_id_user_id_key ON public.announcement_likes USING btree (announcement_id, user_id)`
- `announcement_likes_pkey`: `CREATE UNIQUE INDEX announcement_likes_pkey ON public.announcement_likes USING btree (id)`
- `idx_announcement_likes_announcement`: `CREATE INDEX idx_announcement_likes_announcement ON public.announcement_likes USING btree (announcement_id)`
- `idx_announcement_likes_user`: `CREATE INDEX idx_announcement_likes_user ON public.announcement_likes USING btree (user_id)`

### `announcements`
- Relation type: BASE TABLE
- Columns: 14
- Constraints: 5
- Indexes: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('announcements_id_seq'::regclass)` |
| 2 | `title` | `character varying(500)` | NO | `` |
| 3 | `content` | `text` | NO | `` |
| 4 | `type` | `character varying(20)` | YES | `'info'::character varying` |
| 5 | `icon` | `character varying(10)` | YES | `'📢'::character varying` |
| 6 | `is_pinned` | `boolean` | YES | `false` |
| 7 | `is_active` | `boolean` | YES | `true` |
| 8 | `author_id` | `integer(32,0)` | YES | `` |
| 9 | `published_at` | `timestamp without time zone` | YES | `now()` |
| 10 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 11 | `updated_at` | `timestamp without time zone` | YES | `now()` |
| 12 | `like_count` | `integer(32,0)` | YES | `0` |
| 13 | `comment_count` | `integer(32,0)` | YES | `0` |
| 14 | `source` | `character varying(50)` | YES | `` |

Constraints:
- `2200_16460_1_not_null` (CHECK): ``
- `2200_16460_2_not_null` (CHECK): ``
- `2200_16460_3_not_null` (CHECK): ``
- `announcements_author_id_fkey` (FOREIGN KEY): `author_id` → `users.user_id`
- `announcements_pkey` (PRIMARY KEY): `id` → `announcements.id`

Indexes:
- `announcements_pkey`: `CREATE UNIQUE INDEX announcements_pkey ON public.announcements USING btree (id)`
- `idx_announcements_active`: `CREATE INDEX idx_announcements_active ON public.announcements USING btree (is_active, published_at DESC)`
- `idx_announcements_pinned`: `CREATE INDEX idx_announcements_pinned ON public.announcements USING btree (is_pinned, published_at DESC)`

### `approval_workflows`
- Relation type: BASE TABLE
- Columns: 12
- Constraints: 8
- Indexes: 4

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('approval_workflows_id_seq'::regclass)` |
| 2 | `workflow_type` | `character varying(50)` | NO | `` |
| 3 | `target_id` | `integer(32,0)` | NO | `` |
| 4 | `target_type` | `character varying(50)` | NO | `` |
| 5 | `requester_id` | `integer(32,0)` | NO | `` |
| 6 | `approver_id` | `integer(32,0)` | YES | `` |
| 7 | `status` | `character varying(20)` | YES | `'pending'::character varying` |
| 8 | `request_data` | `jsonb` | YES | `'{}'::jsonb` |
| 9 | `reason` | `text` | YES | `` |
| 10 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 11 | `approved_at` | `timestamp without time zone` | YES | `` |
| 12 | `response_note` | `text` | YES | `` |

Constraints:
- `2200_28110_1_not_null` (CHECK): ``
- `2200_28110_2_not_null` (CHECK): ``
- `2200_28110_3_not_null` (CHECK): ``
- `2200_28110_4_not_null` (CHECK): ``
- `2200_28110_5_not_null` (CHECK): ``
- `approval_workflows_approver_id_fkey` (FOREIGN KEY): `approver_id` → `users.user_id`
- `approval_workflows_requester_id_fkey` (FOREIGN KEY): `requester_id` → `users.user_id`
- `approval_workflows_pkey` (PRIMARY KEY): `id` → `approval_workflows.id`

Indexes:
- `approval_workflows_pkey`: `CREATE UNIQUE INDEX approval_workflows_pkey ON public.approval_workflows USING btree (id)`
- `idx_approval_workflows_requester`: `CREATE INDEX idx_approval_workflows_requester ON public.approval_workflows USING btree (requester_id, created_at DESC)`
- `idx_approval_workflows_status`: `CREATE INDEX idx_approval_workflows_status ON public.approval_workflows USING btree (status, created_at DESC)`
- `idx_approval_workflows_target`: `CREATE INDEX idx_approval_workflows_target ON public.approval_workflows USING btree (target_type, target_id)`

### `bank_accounts`
- Relation type: BASE TABLE
- Comment: User bank accounts for withdrawal
- Columns: 12
- Constraints: 12
- Indexes: 4
- Triggers: 2

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `bank_account_id` | `integer(32,0)` | NO | `nextval('bank_accounts_bank_account_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `bank_code` | `character varying(20)` | NO | `` |
| 4 | `bank_name` | `character varying(100)` | NO | `` |
| 5 | `bank_short_name` | `character varying(50)` | NO | `` |
| 6 | `bank_logo` | `character varying(255)` | YES | `` |
| 7 | `account_number` | `character varying(50)` | NO | `` |
| 8 | `account_holder_name` | `character varying(100)` | NO | `` |
| 9 | `is_default` | `boolean` | YES | `false` |
| 10 | `is_verified` | `boolean` | YES | `false` |
| 11 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 12 | `updated_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |

Constraints:
- `2200_16475_1_not_null` (CHECK): ``
- `2200_16475_2_not_null` (CHECK): ``
- `2200_16475_3_not_null` (CHECK): ``
- `2200_16475_4_not_null` (CHECK): ``
- `2200_16475_5_not_null` (CHECK): ``
- `2200_16475_7_not_null` (CHECK): ``
- `2200_16475_8_not_null` (CHECK): ``
- `bank_accounts_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `bank_accounts_pkey` (PRIMARY KEY): `bank_account_id` → `bank_accounts.bank_account_id`
- `unique_user_bank_account` (UNIQUE): `user_id, bank_code, account_number` → `bank_accounts.account_number`
- `unique_user_bank_account` (UNIQUE): `user_id, bank_code, account_number` → `bank_accounts.bank_code`
- `unique_user_bank_account` (UNIQUE): `user_id, bank_code, account_number` → `bank_accounts.user_id`

Indexes:
- `bank_accounts_pkey`: `CREATE UNIQUE INDEX bank_accounts_pkey ON public.bank_accounts USING btree (bank_account_id)`
- `idx_bank_accounts_is_default`: `CREATE INDEX idx_bank_accounts_is_default ON public.bank_accounts USING btree (user_id, is_default) WHERE (is_default = true)`
- `idx_bank_accounts_user_id`: `CREATE INDEX idx_bank_accounts_user_id ON public.bank_accounts USING btree (user_id)`
- `unique_user_bank_account`: `CREATE UNIQUE INDEX unique_user_bank_account ON public.bank_accounts USING btree (user_id, bank_code, account_number)`

Triggers:
- `trigger_single_default_bank_account`: AFTER INSERT — `EXECUTE FUNCTION ensure_single_default_bank_account()`
- `trigger_single_default_bank_account`: AFTER UPDATE — `EXECUTE FUNCTION ensure_single_default_bank_account()`

### `banners`
- Relation type: BASE TABLE
- Columns: 15
- Constraints: 4
- Indexes: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `banner_id` | `integer(32,0)` | NO | `nextval('banners_banner_id_seq'::regclass)` |
| 2 | `title` | `character varying(200)` | NO | `` |
| 3 | `image_url` | `character varying(500)` | NO | `` |
| 4 | `link_url` | `character varying(500)` | YES | `` |
| 5 | `link_type` | `character varying(20)` | YES | `'web'::character varying` |
| 6 | `target_id` | `integer(32,0)` | YES | `` |
| 7 | `platform` | `character varying(20)` | YES | `'all'::character varying` |
| 8 | `sort_order` | `integer(32,0)` | YES | `0` |
| 9 | `is_active` | `boolean` | YES | `true` |
| 10 | `starts_at` | `timestamp with time zone` | YES | `` |
| 11 | `expires_at` | `timestamp with time zone` | YES | `` |
| 12 | `click_count` | `integer(32,0)` | YES | `0` |
| 13 | `created_by` | `integer(32,0)` | YES | `` |
| 14 | `created_at` | `timestamp with time zone` | YES | `now()` |
| 15 | `updated_at` | `timestamp with time zone` | YES | `now()` |

Constraints:
- `2200_86808_1_not_null` (CHECK): ``
- `2200_86808_2_not_null` (CHECK): ``
- `2200_86808_3_not_null` (CHECK): ``
- `banners_pkey` (PRIMARY KEY): `banner_id` → `banners.banner_id`

Indexes:
- `banners_pkey`: `CREATE UNIQUE INDEX banners_pkey ON public.banners USING btree (banner_id)`
- `idx_banners_active`: `CREATE INDEX idx_banners_active ON public.banners USING btree (is_active, sort_order) WHERE (is_active = true)`
- `idx_banners_platform`: `CREATE INDEX idx_banners_platform ON public.banners USING btree (platform) WHERE (is_active = true)`

### `cashback_offers`
- Relation type: BASE TABLE
- Columns: 12
- Constraints: 9
- Indexes: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `offer_id` | `integer(32,0)` | NO | `nextval('cashback_offers_offer_id_seq'::regclass)` |
| 2 | `merchant_id` | `integer(32,0)` | NO | `` |
| 3 | `offer_title` | `character varying(255)` | NO | `` |
| 4 | `cashback_rate` | `numeric(5,2)` | NO | `` |
| 5 | `cashback_type` | `character varying(20)` | YES | `'percentage'::character varying` |
| 6 | `max_cashback` | `numeric(10,2)` | YES | `` |
| 7 | `start_date` | `timestamp without time zone` | NO | `` |
| 8 | `end_date` | `timestamp without time zone` | NO | `` |
| 9 | `is_active` | `boolean` | YES | `true` |
| 10 | `terms_conditions` | `text` | YES | `` |
| 11 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 12 | `updated_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |

Constraints:
- `2200_16485_1_not_null` (CHECK): ``
- `2200_16485_2_not_null` (CHECK): ``
- `2200_16485_3_not_null` (CHECK): ``
- `2200_16485_4_not_null` (CHECK): ``
- `2200_16485_7_not_null` (CHECK): ``
- `2200_16485_8_not_null` (CHECK): ``
- `cashback_offers_cashback_type_check` (CHECK): `` → `cashback_offers.cashback_type`
- `cashback_offers_merchant_id_fkey` (FOREIGN KEY): `merchant_id` → `merchants.merchant_id`
- `cashback_offers_pkey` (PRIMARY KEY): `offer_id` → `cashback_offers.offer_id`

Indexes:
- `cashback_offers_pkey`: `CREATE UNIQUE INDEX cashback_offers_pkey ON public.cashback_offers USING btree (offer_id)`
- `idx_offers_active`: `CREATE INDEX idx_offers_active ON public.cashback_offers USING btree (is_active, start_date, end_date)`
- `idx_offers_merchant`: `CREATE INDEX idx_offers_merchant ON public.cashback_offers USING btree (merchant_id)`

### `cashback_transactions`
- Relation type: BASE TABLE
- Columns: 18
- Constraints: 12
- Indexes: 3
- Triggers: 2

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `transaction_id` | `integer(32,0)` | NO | `nextval('cashback_transactions_transaction_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `merchant_id` | `integer(32,0)` | NO | `` |
| 4 | `click_id` | `integer(32,0)` | YES | `` |
| 5 | `order_id` | `character varying(100)` | NO | `` |
| 6 | `order_amount` | `numeric(12,2)` | NO | `` |
| 7 | `cashback_amount` | `numeric(10,2)` | NO | `` |
| 8 | `status` | `character varying(20)` | YES | `'pending'::character varying` |
| 9 | `purchase_date` | `timestamp without time zone` | NO | `` |
| 10 | `confirmed_date` | `timestamp without time zone` | YES | `` |
| 11 | `approved_date` | `timestamp without time zone` | YES | `` |
| 12 | `rejected_date` | `timestamp without time zone` | YES | `` |
| 13 | `rejection_reason` | `text` | YES | `` |
| 14 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 15 | `updated_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 16 | `item_name` | `character varying(500)` | YES | `` |
| 17 | `cashback_rate` | `numeric(5,2)` | YES | `0` |
| 18 | `estimated_approve_date` | `timestamp without time zone` | YES | `` |

Constraints:
- `2200_16496_1_not_null` (CHECK): ``
- `2200_16496_2_not_null` (CHECK): ``
- `2200_16496_3_not_null` (CHECK): ``
- `2200_16496_5_not_null` (CHECK): ``
- `2200_16496_6_not_null` (CHECK): ``
- `2200_16496_7_not_null` (CHECK): ``
- `2200_16496_9_not_null` (CHECK): ``
- `cashback_transactions_status_check` (CHECK): `` → `cashback_transactions.status`
- `cashback_transactions_click_id_fkey` (FOREIGN KEY): `click_id` → `click_tracking.click_id`
- `cashback_transactions_merchant_id_fkey` (FOREIGN KEY): `merchant_id` → `merchants.merchant_id`
- `cashback_transactions_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `cashback_transactions_pkey` (PRIMARY KEY): `transaction_id` → `cashback_transactions.transaction_id`

Indexes:
- `cashback_transactions_pkey`: `CREATE UNIQUE INDEX cashback_transactions_pkey ON public.cashback_transactions USING btree (transaction_id)`
- `idx_transactions_merchant`: `CREATE INDEX idx_transactions_merchant ON public.cashback_transactions USING btree (merchant_id, purchase_date)`
- `idx_transactions_user_status`: `CREATE INDEX idx_transactions_user_status ON public.cashback_transactions USING btree (user_id, status)`

Triggers:
- `trg_update_user_rank`: AFTER INSERT — `EXECUTE FUNCTION trigger_update_user_rank()`
- `trg_update_user_rank`: AFTER UPDATE — `EXECUTE FUNCTION trigger_update_user_rank()`

### `categories`
- Relation type: BASE TABLE
- Columns: 7
- Constraints: 5
- Indexes: 2

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `category_id` | `integer(32,0)` | NO | `nextval('categories_category_id_seq'::regclass)` |
| 2 | `category_name` | `character varying(100)` | NO | `` |
| 3 | `slug` | `character varying(100)` | NO | `` |
| 4 | `icon_url` | `character varying(255)` | YES | `` |
| 5 | `display_order` | `integer(32,0)` | YES | `0` |
| 6 | `is_active` | `boolean` | YES | `true` |
| 7 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |

Constraints:
- `2200_16507_1_not_null` (CHECK): ``
- `2200_16507_2_not_null` (CHECK): ``
- `2200_16507_3_not_null` (CHECK): ``
- `categories_pkey` (PRIMARY KEY): `category_id` → `categories.category_id`
- `categories_slug_key` (UNIQUE): `slug` → `categories.slug`

Indexes:
- `categories_pkey`: `CREATE UNIQUE INDEX categories_pkey ON public.categories USING btree (category_id)`
- `categories_slug_key`: `CREATE UNIQUE INDEX categories_slug_key ON public.categories USING btree (slug)`

### `chat_messages`
- Relation type: BASE TABLE
- Comment: Tin nhắn trong các phòng chat
- Columns: 6
- Constraints: 7
- Indexes: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('chat_messages_id_seq'::regclass)` |
| 2 | `room_id` | `integer(32,0)` | NO | `` |
| 3 | `user_id` | `integer(32,0)` | NO | `` |
| 4 | `content` | `text` | NO | `` |
| 5 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 6 | `image_url` | `text` | YES | `` |

Constraints:
- `2200_16514_1_not_null` (CHECK): ``
- `2200_16514_2_not_null` (CHECK): ``
- `2200_16514_3_not_null` (CHECK): ``
- `2200_16514_4_not_null` (CHECK): ``
- `chat_messages_room_id_fkey` (FOREIGN KEY): `room_id` → `chat_rooms.id`
- `chat_messages_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `chat_messages_pkey` (PRIMARY KEY): `id` → `chat_messages.id`

Indexes:
- `chat_messages_pkey`: `CREATE UNIQUE INDEX chat_messages_pkey ON public.chat_messages USING btree (id)`
- `idx_chat_messages_room_id_created_at`: `CREATE INDEX idx_chat_messages_room_id_created_at ON public.chat_messages USING btree (room_id, created_at DESC)`
- `idx_chat_messages_user_id`: `CREATE INDEX idx_chat_messages_user_id ON public.chat_messages USING btree (user_id)`

### `chat_rooms`
- Relation type: BASE TABLE
- Comment: Các phòng chat cố định
- Columns: 9
- Constraints: 4
- Indexes: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('chat_rooms_id_seq'::regclass)` |
| 2 | `name` | `character varying(100)` | NO | `` |
| 3 | `description` | `text` | YES | `` |
| 4 | `icon` | `character varying(50)` | YES | `` |
| 5 | `is_active` | `boolean` | YES | `true` |
| 6 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 7 | `slug` | `character varying(100)` | YES | `` |
| 8 | `icon_emoji` | `character varying(10)` | YES | `'💬'::character varying` |
| 9 | `sort_order` | `integer(32,0)` | YES | `0` |

Constraints:
- `2200_16521_1_not_null` (CHECK): ``
- `2200_16521_2_not_null` (CHECK): ``
- `chat_rooms_pkey` (PRIMARY KEY): `id` → `chat_rooms.id`
- `chat_rooms_name_key` (UNIQUE): `name` → `chat_rooms.name`

Indexes:
- `chat_rooms_name_key`: `CREATE UNIQUE INDEX chat_rooms_name_key ON public.chat_rooms USING btree (name)`
- `chat_rooms_pkey`: `CREATE UNIQUE INDEX chat_rooms_pkey ON public.chat_rooms USING btree (id)`
- `idx_chat_rooms_slug`: `CREATE INDEX idx_chat_rooms_slug ON public.chat_rooms USING btree (slug)`

### `chatbot_sessions`
- Relation type: BASE TABLE
- Comment: Bảng lưu phiên chatbot (Messenger/Telegram)
- Columns: 7
- Constraints: 8
- Indexes: 5

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('chatbot_sessions_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `platform` | `character varying(20)` | NO | `` |
| 4 | `platform_user_id` | `character varying(255)` | NO | `` |
| 5 | `is_active` | `boolean` | YES | `true` |
| 6 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 7 | `updated_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_16531_1_not_null` (CHECK): ``
- `2200_16531_2_not_null` (CHECK): ``
- `2200_16531_3_not_null` (CHECK): ``
- `2200_16531_4_not_null` (CHECK): ``
- `chatbot_sessions_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `chatbot_sessions_pkey` (PRIMARY KEY): `id` → `chatbot_sessions.id`
- `chatbot_sessions_platform_platform_user_id_key` (UNIQUE): `platform, platform_user_id` → `chatbot_sessions.platform`
- `chatbot_sessions_platform_platform_user_id_key` (UNIQUE): `platform, platform_user_id` → `chatbot_sessions.platform_user_id`

Indexes:
- `chatbot_sessions_pkey`: `CREATE UNIQUE INDEX chatbot_sessions_pkey ON public.chatbot_sessions USING btree (id)`
- `chatbot_sessions_platform_platform_user_id_key`: `CREATE UNIQUE INDEX chatbot_sessions_platform_platform_user_id_key ON public.chatbot_sessions USING btree (platform, platform_user_id)`
- `idx_chatbot_sessions_platform`: `CREATE INDEX idx_chatbot_sessions_platform ON public.chatbot_sessions USING btree (platform)`
- `idx_chatbot_sessions_platform_user_id`: `CREATE INDEX idx_chatbot_sessions_platform_user_id ON public.chatbot_sessions USING btree (platform_user_id)`
- `idx_chatbot_sessions_user_id`: `CREATE INDEX idx_chatbot_sessions_user_id ON public.chatbot_sessions USING btree (user_id)`

### `click_tracking`
- Relation type: BASE TABLE
- Columns: 10
- Constraints: 9
- Indexes: 5

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `click_id` | `integer(32,0)` | NO | `nextval('click_tracking_click_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `offer_id` | `integer(32,0)` | NO | `` |
| 4 | `tracking_token` | `character varying(100)` | NO | `` |
| 5 | `ip_address` | `character varying(45)` | YES | `` |
| 6 | `user_agent` | `text` | YES | `` |
| 7 | `clicked_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 8 | `expires_at` | `timestamp without time zone` | NO | `` |
| 9 | `is_converted` | `boolean` | YES | `false` |
| 10 | `device_fingerprint` | `character varying(50)` | YES | `` |

Constraints:
- `2200_16538_1_not_null` (CHECK): ``
- `2200_16538_2_not_null` (CHECK): ``
- `2200_16538_3_not_null` (CHECK): ``
- `2200_16538_4_not_null` (CHECK): ``
- `2200_16538_8_not_null` (CHECK): ``
- `click_tracking_offer_id_fkey` (FOREIGN KEY): `offer_id` → `cashback_offers.offer_id`
- `click_tracking_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `click_tracking_pkey` (PRIMARY KEY): `click_id` → `click_tracking.click_id`
- `click_tracking_tracking_token_key` (UNIQUE): `tracking_token` → `click_tracking.tracking_token`

Indexes:
- `click_tracking_pkey`: `CREATE UNIQUE INDEX click_tracking_pkey ON public.click_tracking USING btree (click_id)`
- `click_tracking_tracking_token_key`: `CREATE UNIQUE INDEX click_tracking_tracking_token_key ON public.click_tracking USING btree (tracking_token)`
- `idx_click_tracking_fingerprint`: `CREATE INDEX idx_click_tracking_fingerprint ON public.click_tracking USING btree (device_fingerprint) WHERE (device_fingerprint IS NOT NULL)`
- `idx_tracking_token`: `CREATE INDEX idx_tracking_token ON public.click_tracking USING btree (tracking_token)`
- `idx_tracking_user`: `CREATE INDEX idx_tracking_user ON public.click_tracking USING btree (user_id, clicked_at)`

### `cms_careers`
- Relation type: BASE TABLE
- Comment: Vị trí tuyển dụng
- Columns: 17
- Constraints: 8
- Indexes: 3
- Triggers: 1

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `career_id` | `integer(32,0)` | NO | `nextval('cms_careers_career_id_seq'::regclass)` |
| 2 | `slug` | `character varying(255)` | NO | `` |
| 3 | `title` | `character varying(255)` | NO | `` |
| 4 | `department` | `character varying(100)` | YES | `` |
| 5 | `location` | `character varying(255)` | YES | `'TP. Hồ Chí Minh'::character varying` |
| 6 | `employment_type` | `character varying(50)` | YES | `'full-time'::character varying` |
| 7 | `experience_level` | `character varying(50)` | YES | `` |
| 8 | `salary_range` | `character varying(100)` | YES | `` |
| 9 | `description` | `text` | YES | `` |
| 10 | `requirements` | `text` | YES | `` |
| 11 | `benefits` | `text` | YES | `` |
| 12 | `application_email` | `character varying(255)` | YES | `'hr@tienve.vn'::character varying` |
| 13 | `status` | `character varying(20)` | YES | `'draft'::character varying` |
| 14 | `is_featured` | `boolean` | YES | `false` |
| 15 | `expires_at` | `timestamp without time zone` | YES | `` |
| 16 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 17 | `updated_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |

Constraints:
- `2200_16546_1_not_null` (CHECK): ``
- `2200_16546_2_not_null` (CHECK): ``
- `2200_16546_3_not_null` (CHECK): ``
- `cms_careers_employment_type_check` (CHECK): `` → `cms_careers.employment_type`
- `cms_careers_experience_level_check` (CHECK): `` → `cms_careers.experience_level`
- `cms_careers_status_check` (CHECK): `` → `cms_careers.status`
- `cms_careers_pkey` (PRIMARY KEY): `career_id` → `cms_careers.career_id`
- `cms_careers_slug_key` (UNIQUE): `slug` → `cms_careers.slug`

Indexes:
- `cms_careers_pkey`: `CREATE UNIQUE INDEX cms_careers_pkey ON public.cms_careers USING btree (career_id)`
- `cms_careers_slug_key`: `CREATE UNIQUE INDEX cms_careers_slug_key ON public.cms_careers USING btree (slug)`
- `idx_cms_careers_status`: `CREATE INDEX idx_cms_careers_status ON public.cms_careers USING btree (status)`

Triggers:
- `trigger_cms_careers_updated`: BEFORE UPDATE — `EXECUTE FUNCTION update_cms_timestamp()`

### `cms_categories`
- Relation type: BASE TABLE
- Comment: Danh mục cho CMS (FAQ, Blog, Press, Career...)
- Columns: 10
- Constraints: 7
- Indexes: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `category_id` | `integer(32,0)` | NO | `nextval('cms_categories_category_id_seq'::regclass)` |
| 2 | `slug` | `character varying(100)` | NO | `` |
| 3 | `name` | `character varying(255)` | NO | `` |
| 4 | `description` | `text` | YES | `` |
| 5 | `type` | `character varying(50)` | NO | `` |
| 6 | `icon` | `character varying(100)` | YES | `` |
| 7 | `sort_order` | `integer(32,0)` | YES | `0` |
| 8 | `is_active` | `boolean` | YES | `true` |
| 9 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 10 | `updated_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |

Constraints:
- `2200_16562_1_not_null` (CHECK): ``
- `2200_16562_2_not_null` (CHECK): ``
- `2200_16562_3_not_null` (CHECK): ``
- `2200_16562_5_not_null` (CHECK): ``
- `cms_categories_type_check` (CHECK): `` → `cms_categories.type`
- `cms_categories_pkey` (PRIMARY KEY): `category_id` → `cms_categories.category_id`
- `cms_categories_slug_key` (UNIQUE): `slug` → `cms_categories.slug`

Indexes:
- `cms_categories_pkey`: `CREATE UNIQUE INDEX cms_categories_pkey ON public.cms_categories USING btree (category_id)`
- `cms_categories_slug_key`: `CREATE UNIQUE INDEX cms_categories_slug_key ON public.cms_categories USING btree (slug)`
- `idx_cms_categories_type`: `CREATE INDEX idx_cms_categories_type ON public.cms_categories USING btree (type)`

### `cms_contacts`
- Relation type: BASE TABLE
- Comment: Tin nhắn liên hệ
- Columns: 15
- Constraints: 8
- Indexes: 2
- Triggers: 1

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `contact_id` | `integer(32,0)` | NO | `nextval('cms_contacts_contact_id_seq'::regclass)` |
| 2 | `name` | `character varying(255)` | NO | `` |
| 3 | `email` | `character varying(255)` | NO | `` |
| 4 | `phone` | `character varying(20)` | YES | `` |
| 5 | `subject` | `character varying(255)` | YES | `` |
| 6 | `message` | `text` | NO | `` |
| 7 | `category` | `character varying(50)` | YES | `'general'::character varying` |
| 8 | `status` | `character varying(20)` | YES | `'new'::character varying` |
| 9 | `reply` | `text` | YES | `` |
| 10 | `replied_by` | `integer(32,0)` | YES | `` |
| 11 | `replied_at` | `timestamp without time zone` | YES | `` |
| 12 | `ip_address` | `character varying(45)` | YES | `` |
| 13 | `user_agent` | `text` | YES | `` |
| 14 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 15 | `updated_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |

Constraints:
- `2200_16573_1_not_null` (CHECK): ``
- `2200_16573_2_not_null` (CHECK): ``
- `2200_16573_3_not_null` (CHECK): ``
- `2200_16573_6_not_null` (CHECK): ``
- `cms_contacts_category_check` (CHECK): `` → `cms_contacts.category`
- `cms_contacts_status_check` (CHECK): `` → `cms_contacts.status`
- `cms_contacts_replied_by_fkey` (FOREIGN KEY): `replied_by` → `users.user_id`
- `cms_contacts_pkey` (PRIMARY KEY): `contact_id` → `cms_contacts.contact_id`

Indexes:
- `cms_contacts_pkey`: `CREATE UNIQUE INDEX cms_contacts_pkey ON public.cms_contacts USING btree (contact_id)`
- `idx_cms_contacts_status`: `CREATE INDEX idx_cms_contacts_status ON public.cms_contacts USING btree (status)`

Triggers:
- `trigger_cms_contacts_updated`: BEFORE UPDATE — `EXECUTE FUNCTION update_cms_timestamp()`

### `cms_faqs`
- Relation type: BASE TABLE
- Comment: Câu hỏi thường gặp
- Columns: 12
- Constraints: 5
- Indexes: 2
- Triggers: 1

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `faq_id` | `integer(32,0)` | NO | `nextval('cms_faqs_faq_id_seq'::regclass)` |
| 2 | `category_id` | `integer(32,0)` | YES | `` |
| 3 | `question` | `text` | NO | `` |
| 4 | `answer` | `text` | NO | `` |
| 5 | `sort_order` | `integer(32,0)` | YES | `0` |
| 6 | `is_featured` | `boolean` | YES | `false` |
| 7 | `is_active` | `boolean` | YES | `true` |
| 8 | `view_count` | `integer(32,0)` | YES | `0` |
| 9 | `helpful_count` | `integer(32,0)` | YES | `0` |
| 10 | `not_helpful_count` | `integer(32,0)` | YES | `0` |
| 11 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 12 | `updated_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |

Constraints:
- `2200_16585_1_not_null` (CHECK): ``
- `2200_16585_3_not_null` (CHECK): ``
- `2200_16585_4_not_null` (CHECK): ``
- `cms_faqs_category_id_fkey` (FOREIGN KEY): `category_id` → `cms_categories.category_id`
- `cms_faqs_pkey` (PRIMARY KEY): `faq_id` → `cms_faqs.faq_id`

Indexes:
- `cms_faqs_pkey`: `CREATE UNIQUE INDEX cms_faqs_pkey ON public.cms_faqs USING btree (faq_id)`
- `idx_cms_faqs_category`: `CREATE INDEX idx_cms_faqs_category ON public.cms_faqs USING btree (category_id)`

Triggers:
- `trigger_cms_faqs_updated`: BEFORE UPDATE — `EXECUTE FUNCTION update_cms_timestamp()`

### `cms_partnerships`
- Relation type: BASE TABLE
- Comment: Đơn đăng ký hợp tác
- Columns: 14
- Constraints: 8
- Indexes: 1

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `partnership_id` | `integer(32,0)` | NO | `nextval('cms_partnerships_partnership_id_seq'::regclass)` |
| 2 | `company_name` | `character varying(255)` | NO | `` |
| 3 | `contact_name` | `character varying(255)` | NO | `` |
| 4 | `email` | `character varying(255)` | NO | `` |
| 5 | `phone` | `character varying(20)` | YES | `` |
| 6 | `website` | `character varying(500)` | YES | `` |
| 7 | `partnership_type` | `character varying(50)` | YES | `` |
| 8 | `message` | `text` | YES | `` |
| 9 | `status` | `character varying(20)` | YES | `'pending'::character varying` |
| 10 | `notes` | `text` | YES | `` |
| 11 | `reviewed_by` | `integer(32,0)` | YES | `` |
| 12 | `reviewed_at` | `timestamp without time zone` | YES | `` |
| 13 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 14 | `updated_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |

Constraints:
- `2200_16599_1_not_null` (CHECK): ``
- `2200_16599_2_not_null` (CHECK): ``
- `2200_16599_3_not_null` (CHECK): ``
- `2200_16599_4_not_null` (CHECK): ``
- `cms_partnerships_partnership_type_check` (CHECK): `` → `cms_partnerships.partnership_type`
- `cms_partnerships_status_check` (CHECK): `` → `cms_partnerships.status`
- `cms_partnerships_reviewed_by_fkey` (FOREIGN KEY): `reviewed_by` → `users.user_id`
- `cms_partnerships_pkey` (PRIMARY KEY): `partnership_id` → `cms_partnerships.partnership_id`

Indexes:
- `cms_partnerships_pkey`: `CREATE UNIQUE INDEX cms_partnerships_pkey ON public.cms_partnerships USING btree (partnership_id)`

### `cms_posts`
- Relation type: BASE TABLE
- Comment: Bài viết CMS (blog, press, guide)
- Columns: 31
- Constraints: 11
- Indexes: 7
- Triggers: 1

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `post_id` | `integer(32,0)` | NO | `nextval('cms_posts_post_id_seq'::regclass)` |
| 2 | `category_id` | `integer(32,0)` | YES | `` |
| 3 | `slug` | `character varying(255)` | NO | `` |
| 4 | `title` | `character varying(500)` | NO | `` |
| 5 | `excerpt` | `text` | YES | `` |
| 6 | `content` | `text` | YES | `` |
| 7 | `featured_image` | `character varying(500)` | YES | `` |
| 8 | `type` | `character varying(50)` | NO | `` |
| 9 | `status` | `character varying(20)` | YES | `'draft'::character varying` |
| 10 | `author_id` | `integer(32,0)` | YES | `` |
| 11 | `view_count` | `integer(32,0)` | YES | `0` |
| 12 | `is_featured` | `boolean` | YES | `false` |
| 13 | `published_at` | `timestamp without time zone` | YES | `` |
| 14 | `meta_title` | `character varying(255)` | YES | `` |
| 15 | `meta_description` | `text` | YES | `` |
| 16 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 17 | `updated_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 18 | `featured_image_id` | `integer(32,0)` | YES | `` |
| 19 | `content_markdown` | `text` | YES | `` |
| 20 | `focus_keyword` | `character varying(255)` | YES | `` |
| 21 | `secondary_keywords` | `jsonb` | YES | `'[]'::jsonb` |
| 22 | `tags` | `jsonb` | YES | `'[]'::jsonb` |
| 23 | `featured_image_alt` | `character varying(500)` | YES | `` |
| 24 | `word_count` | `integer(32,0)` | YES | `0` |
| 25 | `reading_time` | `integer(32,0)` | YES | `0` |
| 26 | `schema_markup` | `jsonb` | YES | `` |
| 27 | `source_url` | `character varying(500)` | YES | `` |
| 28 | `source_author` | `character varying(255)` | YES | `` |
| 29 | `all_images` | `jsonb` | YES | `'[]'::jsonb` |
| 30 | `all_shopee_links` | `jsonb` | YES | `'[]'::jsonb` |
| 31 | `source_title` | `character varying(255)` | YES | `` |

Constraints:
- `2200_16610_1_not_null` (CHECK): ``
- `2200_16610_3_not_null` (CHECK): ``
- `2200_16610_4_not_null` (CHECK): ``
- `2200_16610_8_not_null` (CHECK): ``
- `cms_posts_status_check` (CHECK): `` → `cms_posts.status`
- `cms_posts_type_check` (CHECK): `` → `cms_posts.type`
- `cms_posts_author_id_fkey` (FOREIGN KEY): `author_id` → `users.user_id`
- `cms_posts_category_id_fkey` (FOREIGN KEY): `category_id` → `cms_categories.category_id`
- `cms_posts_featured_image_id_fkey` (FOREIGN KEY): `featured_image_id` → `media.media_id`
- `cms_posts_pkey` (PRIMARY KEY): `post_id` → `cms_posts.post_id`
- `cms_posts_slug_key` (UNIQUE): `slug` → `cms_posts.slug`

Indexes:
- `cms_posts_pkey`: `CREATE UNIQUE INDEX cms_posts_pkey ON public.cms_posts USING btree (post_id)`
- `cms_posts_slug_key`: `CREATE UNIQUE INDEX cms_posts_slug_key ON public.cms_posts USING btree (slug)`
- `idx_cms_posts_published`: `CREATE INDEX idx_cms_posts_published ON public.cms_posts USING btree (published_at) WHERE ((status)::text = 'published'::text)`
- `idx_cms_posts_slug`: `CREATE INDEX idx_cms_posts_slug ON public.cms_posts USING btree (slug)`
- `idx_cms_posts_source_url`: `CREATE UNIQUE INDEX idx_cms_posts_source_url ON public.cms_posts USING btree (source_url) WHERE (source_url IS NOT NULL)`
- `idx_cms_posts_status`: `CREATE INDEX idx_cms_posts_status ON public.cms_posts USING btree (status)`
- `idx_cms_posts_type`: `CREATE INDEX idx_cms_posts_type ON public.cms_posts USING btree (type)`

Triggers:
- `trigger_cms_posts_updated`: BEFORE UPDATE — `EXECUTE FUNCTION update_cms_timestamp()`

### `cms_settings`
- Relation type: BASE TABLE
- Comment: Cài đặt website
- Columns: 9
- Constraints: 5
- Indexes: 2
- Triggers: 1

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `setting_id` | `integer(32,0)` | NO | `nextval('cms_settings_setting_id_seq'::regclass)` |
| 2 | `key` | `character varying(100)` | NO | `` |
| 3 | `value` | `text` | YES | `` |
| 4 | `type` | `character varying(20)` | YES | `'text'::character varying` |
| 5 | `group_name` | `character varying(50)` | YES | `'general'::character varying` |
| 6 | `description` | `character varying(500)` | YES | `` |
| 7 | `is_public` | `boolean` | YES | `false` |
| 8 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 9 | `updated_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |

Constraints:
- `2200_16623_1_not_null` (CHECK): ``
- `2200_16623_2_not_null` (CHECK): ``
- `cms_settings_type_check` (CHECK): `` → `cms_settings.type`
- `cms_settings_pkey` (PRIMARY KEY): `setting_id` → `cms_settings.setting_id`
- `cms_settings_key_key` (UNIQUE): `key` → `cms_settings.key`

Indexes:
- `cms_settings_key_key`: `CREATE UNIQUE INDEX cms_settings_key_key ON public.cms_settings USING btree (key)`
- `cms_settings_pkey`: `CREATE UNIQUE INDEX cms_settings_pkey ON public.cms_settings USING btree (setting_id)`

Triggers:
- `trigger_cms_settings_updated`: BEFORE UPDATE — `EXECUTE FUNCTION update_cms_timestamp()`

### `coin_config`
- Relation type: BASE TABLE
- Columns: 13
- Constraints: 10
- Indexes: 1

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('coin_config_id_seq'::regclass)` |
| 2 | `cashback_rate` | `numeric(10,4)` | NO | `21.74` |
| 3 | `withdraw_rate` | `numeric(10,4)` | NO | `20.00` |
| 4 | `voucher_rate` | `numeric(10,4)` | NO | `22.70` |
| 5 | `min_withdraw_coins` | `bigint(64,0)` | NO | `2500` |
| 6 | `max_withdraw_coins` | `bigint(64,0)` | YES | `` |
| 7 | `platform_commission_percent` | `integer(32,0)` | NO | `60` |
| 8 | `user_commission_percent` | `integer(32,0)` | NO | `40` |
| 9 | `referral_bonus_coins` | `bigint(64,0)` | NO | `2300` |
| 10 | `referee_bonus_coins` | `bigint(64,0)` | NO | `460` |
| 11 | `is_active` | `boolean` | YES | `true` |
| 12 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 13 | `updated_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_16635_10_not_null` (CHECK): ``
- `2200_16635_1_not_null` (CHECK): ``
- `2200_16635_2_not_null` (CHECK): ``
- `2200_16635_3_not_null` (CHECK): ``
- `2200_16635_4_not_null` (CHECK): ``
- `2200_16635_5_not_null` (CHECK): ``
- `2200_16635_7_not_null` (CHECK): ``
- `2200_16635_8_not_null` (CHECK): ``
- `2200_16635_9_not_null` (CHECK): ``
- `coin_config_pkey` (PRIMARY KEY): `id` → `coin_config.id`

Indexes:
- `coin_config_pkey`: `CREATE UNIQUE INDEX coin_config_pkey ON public.coin_config USING btree (id)`

### `coin_transactions`
- Relation type: BASE TABLE
- Columns: 12
- Constraints: 8
- Indexes: 5

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('coin_transactions_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `amount` | `bigint(64,0)` | NO | `` |
| 4 | `balance_after` | `bigint(64,0)` | NO | `` |
| 5 | `type` | `character varying(30)` | NO | `` |
| 6 | `rate_applied` | `numeric(10,4)` | YES | `` |
| 7 | `vnd_equivalent` | `numeric(12,2)` | YES | `` |
| 8 | `reference_type` | `character varying(50)` | YES | `` |
| 9 | `reference_id` | `character varying(100)` | YES | `` |
| 10 | `description` | `text` | YES | `` |
| 11 | `metadata` | `jsonb` | YES | `'{}'::jsonb` |
| 12 | `created_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_16650_1_not_null` (CHECK): ``
- `2200_16650_2_not_null` (CHECK): ``
- `2200_16650_3_not_null` (CHECK): ``
- `2200_16650_4_not_null` (CHECK): ``
- `2200_16650_5_not_null` (CHECK): ``
- `coin_transactions_type_check` (CHECK): `` → `coin_transactions.type`
- `coin_transactions_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `coin_transactions_pkey` (PRIMARY KEY): `id` → `coin_transactions.id`

Indexes:
- `coin_transactions_pkey`: `CREATE UNIQUE INDEX coin_transactions_pkey ON public.coin_transactions USING btree (id)`
- `idx_coin_transactions_created_at`: `CREATE INDEX idx_coin_transactions_created_at ON public.coin_transactions USING btree (created_at DESC)`
- `idx_coin_transactions_reference`: `CREATE INDEX idx_coin_transactions_reference ON public.coin_transactions USING btree (reference_type, reference_id)`
- `idx_coin_transactions_type`: `CREATE INDEX idx_coin_transactions_type ON public.coin_transactions USING btree (type)`
- `idx_coin_transactions_user_id`: `CREATE INDEX idx_coin_transactions_user_id ON public.coin_transactions USING btree (user_id)`

### `collection_items`
- Relation type: BASE TABLE
- Columns: 8
- Constraints: 8
- Indexes: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('collection_items_id_seq'::regclass)` |
| 2 | `collection_id` | `integer(32,0)` | NO | `` |
| 3 | `saved_product_id` | `integer(32,0)` | NO | `` |
| 4 | `sort_order` | `integer(32,0)` | YES | `0` |
| 5 | `note` | `text` | YES | `` |
| 6 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 7 | `affiliate_url` | `text` | YES | `` |
| 8 | `short_url` | `character varying(500)` | YES | `` |

Constraints:
- `2200_16659_1_not_null` (CHECK): ``
- `2200_16659_2_not_null` (CHECK): ``
- `2200_16659_3_not_null` (CHECK): ``
- `collection_items_collection_id_fkey` (FOREIGN KEY): `collection_id` → `collections.id`
- `collection_items_saved_product_id_fkey` (FOREIGN KEY): `saved_product_id` → `saved_products.id`
- `collection_items_pkey` (PRIMARY KEY): `id` → `collection_items.id`
- `collection_items_collection_id_saved_product_id_key` (UNIQUE): `collection_id, saved_product_id` → `collection_items.collection_id`
- `collection_items_collection_id_saved_product_id_key` (UNIQUE): `collection_id, saved_product_id` → `collection_items.saved_product_id`

Indexes:
- `collection_items_collection_id_saved_product_id_key`: `CREATE UNIQUE INDEX collection_items_collection_id_saved_product_id_key ON public.collection_items USING btree (collection_id, saved_product_id)`
- `collection_items_pkey`: `CREATE UNIQUE INDEX collection_items_pkey ON public.collection_items USING btree (id)`
- `idx_collection_items_collection`: `CREATE INDEX idx_collection_items_collection ON public.collection_items USING btree (collection_id)`

### `collections`
- Relation type: BASE TABLE
- Columns: 12
- Constraints: 7
- Indexes: 4

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('collections_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `title` | `character varying(255)` | NO | `` |
| 4 | `description` | `text` | YES | `` |
| 5 | `slug` | `character varying(100)` | NO | `` |
| 6 | `cover_image` | `text` | YES | `` |
| 7 | `is_public` | `boolean` | YES | `true` |
| 8 | `view_count` | `integer(32,0)` | YES | `0` |
| 9 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 10 | `updated_at` | `timestamp without time zone` | YES | `now()` |
| 11 | `total_bonus_xu` | `integer(32,0)` | YES | `0` |
| 12 | `total_referral_orders` | `integer(32,0)` | YES | `0` |

Constraints:
- `2200_16667_1_not_null` (CHECK): ``
- `2200_16667_2_not_null` (CHECK): ``
- `2200_16667_3_not_null` (CHECK): ``
- `2200_16667_5_not_null` (CHECK): ``
- `collections_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `collections_pkey` (PRIMARY KEY): `id` → `collections.id`
- `collections_slug_key` (UNIQUE): `slug` → `collections.slug`

Indexes:
- `collections_pkey`: `CREATE UNIQUE INDEX collections_pkey ON public.collections USING btree (id)`
- `collections_slug_key`: `CREATE UNIQUE INDEX collections_slug_key ON public.collections USING btree (slug)`
- `idx_collections_slug`: `CREATE INDEX idx_collections_slug ON public.collections USING btree (slug)`
- `idx_collections_user_id`: `CREATE INDEX idx_collections_user_id ON public.collections USING btree (user_id)`

### `coupon_claims`
- Relation type: BASE TABLE
- Comment: User coupon claims — lưu/sử dụng coupon
- Columns: 8
- Constraints: 11
- Indexes: 6

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('coupon_claims_id_seq'::regclass)` |
| 2 | `coupon_id` | `integer(32,0)` | NO | `` |
| 3 | `user_id` | `integer(32,0)` | NO | `` |
| 4 | `status` | `character varying(20)` | NO | `'saved'::character varying` |
| 5 | `used_at` | `timestamp without time zone` | YES | `` |
| 6 | `order_id` | `character varying(100)` | YES | `` |
| 7 | `discount_applied` | `numeric(12,2)` | YES | `` |
| 8 | `claimed_at` | `timestamp without time zone` | NO | `now()` |

Constraints:
- `2200_18515_1_not_null` (CHECK): ``
- `2200_18515_2_not_null` (CHECK): ``
- `2200_18515_3_not_null` (CHECK): ``
- `2200_18515_4_not_null` (CHECK): ``
- `2200_18515_8_not_null` (CHECK): ``
- `coupon_claims_coupon_id_fkey` (FOREIGN KEY): `coupon_id` → `coupons.id`
- `coupon_claims_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `coupon_claims_pkey` (PRIMARY KEY): `id` → `coupon_claims.id`
- `coupon_claims_coupon_id_user_id_claimed_at_key` (UNIQUE): `coupon_id, user_id, claimed_at` → `coupon_claims.claimed_at`
- `coupon_claims_coupon_id_user_id_claimed_at_key` (UNIQUE): `coupon_id, user_id, claimed_at` → `coupon_claims.coupon_id`
- `coupon_claims_coupon_id_user_id_claimed_at_key` (UNIQUE): `coupon_id, user_id, claimed_at` → `coupon_claims.user_id`

Indexes:
- `coupon_claims_coupon_id_user_id_claimed_at_key`: `CREATE UNIQUE INDEX coupon_claims_coupon_id_user_id_claimed_at_key ON public.coupon_claims USING btree (coupon_id, user_id, claimed_at)`
- `coupon_claims_pkey`: `CREATE UNIQUE INDEX coupon_claims_pkey ON public.coupon_claims USING btree (id)`
- `idx_coupon_claims_coupon`: `CREATE INDEX idx_coupon_claims_coupon ON public.coupon_claims USING btree (coupon_id)`
- `idx_coupon_claims_status`: `CREATE INDEX idx_coupon_claims_status ON public.coupon_claims USING btree (user_id, status)`
- `idx_coupon_claims_used`: `CREATE INDEX idx_coupon_claims_used ON public.coupon_claims USING btree (coupon_id, user_id) WHERE ((status)::text = 'used'::text)`
- `idx_coupon_claims_user`: `CREATE INDEX idx_coupon_claims_user ON public.coupon_claims USING btree (user_id)`

### `coupons`
- Relation type: BASE TABLE
- Comment: Platform-managed coupons/vouchers (admin tạo)
- Columns: 25
- Constraints: 19
- Indexes: 9

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('coupons_id_seq'::regclass)` |
| 2 | `code` | `character varying(50)` | NO | `` |
| 3 | `title` | `character varying(200)` | NO | `` |
| 4 | `description` | `text` | YES | `` |
| 5 | `image_url` | `character varying(500)` | YES | `` |
| 6 | `discount_type` | `character varying(20)` | NO | `'percentage'::character varying` |
| 7 | `discount_value` | `numeric(12,2)` | NO | `0` |
| 8 | `max_discount` | `numeric(12,2)` | YES | `` |
| 9 | `min_spend` | `numeric(12,2)` | YES | `0` |
| 10 | `merchant_id` | `integer(32,0)` | YES | `` |
| 11 | `category_id` | `integer(32,0)` | YES | `` |
| 12 | `platform` | `character varying(50)` | YES | `` |
| 13 | `total_quantity` | `integer(32,0)` | YES | `` |
| 14 | `used_count` | `integer(32,0)` | NO | `0` |
| 15 | `per_user_limit` | `integer(32,0)` | NO | `1` |
| 16 | `starts_at` | `timestamp without time zone` | NO | `now()` |
| 17 | `expires_at` | `timestamp without time zone` | YES | `` |
| 18 | `is_active` | `boolean` | NO | `true` |
| 19 | `is_featured` | `boolean` | NO | `false` |
| 20 | `is_public` | `boolean` | NO | `true` |
| 21 | `sort_order` | `integer(32,0)` | NO | `0` |
| 22 | `terms` | `text` | YES | `` |
| 23 | `created_by` | `integer(32,0)` | YES | `` |
| 24 | `created_at` | `timestamp without time zone` | NO | `now()` |
| 25 | `updated_at` | `timestamp without time zone` | NO | `now()` |

Constraints:
- `2200_18477_14_not_null` (CHECK): ``
- `2200_18477_15_not_null` (CHECK): ``
- `2200_18477_16_not_null` (CHECK): ``
- `2200_18477_18_not_null` (CHECK): ``
- `2200_18477_19_not_null` (CHECK): ``
- `2200_18477_1_not_null` (CHECK): ``
- `2200_18477_20_not_null` (CHECK): ``
- `2200_18477_21_not_null` (CHECK): ``
- `2200_18477_24_not_null` (CHECK): ``
- `2200_18477_25_not_null` (CHECK): ``
- `2200_18477_2_not_null` (CHECK): ``
- `2200_18477_3_not_null` (CHECK): ``
- `2200_18477_6_not_null` (CHECK): ``
- `2200_18477_7_not_null` (CHECK): ``
- `coupons_category_id_fkey` (FOREIGN KEY): `category_id` → `categories.category_id`
- `coupons_created_by_fkey` (FOREIGN KEY): `created_by` → `users.user_id`
- `coupons_merchant_id_fkey` (FOREIGN KEY): `merchant_id` → `merchants.merchant_id`
- `coupons_pkey` (PRIMARY KEY): `id` → `coupons.id`
- `coupons_code_key` (UNIQUE): `code` → `coupons.code`

Indexes:
- `coupons_code_key`: `CREATE UNIQUE INDEX coupons_code_key ON public.coupons USING btree (code)`
- `coupons_pkey`: `CREATE UNIQUE INDEX coupons_pkey ON public.coupons USING btree (id)`
- `idx_coupons_active`: `CREATE INDEX idx_coupons_active ON public.coupons USING btree (is_active, is_public) WHERE (is_active = true)`
- `idx_coupons_category`: `CREATE INDEX idx_coupons_category ON public.coupons USING btree (category_id) WHERE (category_id IS NOT NULL)`
- `idx_coupons_code`: `CREATE INDEX idx_coupons_code ON public.coupons USING btree (code)`
- `idx_coupons_expires`: `CREATE INDEX idx_coupons_expires ON public.coupons USING btree (expires_at) WHERE (expires_at IS NOT NULL)`
- `idx_coupons_featured`: `CREATE INDEX idx_coupons_featured ON public.coupons USING btree (is_featured, sort_order) WHERE ((is_featured = true) AND (is_active = true))`
- `idx_coupons_merchant`: `CREATE INDEX idx_coupons_merchant ON public.coupons USING btree (merchant_id) WHERE (merchant_id IS NOT NULL)`
- `idx_coupons_platform`: `CREATE INDEX idx_coupons_platform ON public.coupons USING btree (platform) WHERE (platform IS NOT NULL)`

### `daily_checkin_clicks`
- Relation type: BASE TABLE
- Columns: 21
- Constraints: 15
- Indexes: 7

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('daily_checkin_clicks_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `checkin_date` | `date` | NO | `` |
| 4 | `affiliate_link` | `text` | NO | `` |
| 5 | `sub_id1` | `character varying(50)` | NO | `'TienVe'::character varying` |
| 6 | `sub_id2` | `character varying(50)` | YES | `` |
| 7 | `sub_id3` | `character varying(50)` | NO | `` |
| 8 | `generated_at` | `timestamp without time zone` | NO | `now()` |
| 9 | `status` | `character varying(20)` | NO | `'pending'::character varying` |
| 10 | `shopee_click_id` | `character varying(100)` | YES | `` |
| 11 | `shopee_click_time` | `integer(32,0)` | YES | `` |
| 12 | `shopee_click_region` | `character varying(50)` | YES | `` |
| 13 | `shopee_sub_id` | `character varying(200)` | YES | `` |
| 14 | `shopee_raw_response` | `jsonb` | YES | `` |
| 15 | `verified_at` | `timestamp without time zone` | YES | `` |
| 16 | `verify_attempts` | `integer(32,0)` | NO | `0` |
| 17 | `last_verify_at` | `timestamp without time zone` | YES | `` |
| 18 | `fail_reason` | `character varying(200)` | YES | `` |
| 19 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 20 | `updated_at` | `timestamp without time zone` | YES | `now()` |
| 21 | `mission_number` | `integer(32,0)` | NO | `1` |

Constraints:
- `2200_16679_16_not_null` (CHECK): ``
- `2200_16679_1_not_null` (CHECK): ``
- `2200_16679_21_not_null` (CHECK): ``
- `2200_16679_2_not_null` (CHECK): ``
- `2200_16679_3_not_null` (CHECK): ``
- `2200_16679_4_not_null` (CHECK): ``
- `2200_16679_5_not_null` (CHECK): ``
- `2200_16679_7_not_null` (CHECK): ``
- `2200_16679_8_not_null` (CHECK): ``
- `2200_16679_9_not_null` (CHECK): ``
- `daily_checkin_clicks_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `daily_checkin_clicks_pkey` (PRIMARY KEY): `id` → `daily_checkin_clicks.id`
- `daily_checkin_clicks_user_date_mission_unique` (UNIQUE): `user_id, checkin_date, mission_number` → `daily_checkin_clicks.checkin_date`
- `daily_checkin_clicks_user_date_mission_unique` (UNIQUE): `user_id, checkin_date, mission_number` → `daily_checkin_clicks.mission_number`
- `daily_checkin_clicks_user_date_mission_unique` (UNIQUE): `user_id, checkin_date, mission_number` → `daily_checkin_clicks.user_id`

Indexes:
- `daily_checkin_clicks_pkey`: `CREATE UNIQUE INDEX daily_checkin_clicks_pkey ON public.daily_checkin_clicks USING btree (id)`
- `daily_checkin_clicks_user_date_mission_unique`: `CREATE UNIQUE INDEX daily_checkin_clicks_user_date_mission_unique ON public.daily_checkin_clicks USING btree (user_id, checkin_date, mission_number)`
- `idx_checkin_clicks_date`: `CREATE INDEX idx_checkin_clicks_date ON public.daily_checkin_clicks USING btree (checkin_date)`
- `idx_checkin_clicks_status`: `CREATE INDEX idx_checkin_clicks_status ON public.daily_checkin_clicks USING btree (status)`
- `idx_checkin_clicks_subid3`: `CREATE INDEX idx_checkin_clicks_subid3 ON public.daily_checkin_clicks USING btree (sub_id3)`
- `idx_checkin_clicks_user`: `CREATE INDEX idx_checkin_clicks_user ON public.daily_checkin_clicks USING btree (user_id)`
- `idx_checkin_clicks_user_date`: `CREATE INDEX idx_checkin_clicks_user_date ON public.daily_checkin_clicks USING btree (user_id, checkin_date)`

### `daily_checkins`
- Relation type: BASE TABLE
- Columns: 7
- Constraints: 10
- Indexes: 5

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('daily_checkins_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `checkin_date` | `date` | NO | `` |
| 4 | `xu_earned` | `integer(32,0)` | NO | `10` |
| 5 | `streak_count` | `integer(32,0)` | NO | `1` |
| 6 | `bonus_xu` | `integer(32,0)` | NO | `0` |
| 7 | `created_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_16692_1_not_null` (CHECK): ``
- `2200_16692_2_not_null` (CHECK): ``
- `2200_16692_3_not_null` (CHECK): ``
- `2200_16692_4_not_null` (CHECK): ``
- `2200_16692_5_not_null` (CHECK): ``
- `2200_16692_6_not_null` (CHECK): ``
- `daily_checkins_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `daily_checkins_pkey` (PRIMARY KEY): `id` → `daily_checkins.id`
- `daily_checkins_user_id_checkin_date_key` (UNIQUE): `user_id, checkin_date` → `daily_checkins.checkin_date`
- `daily_checkins_user_id_checkin_date_key` (UNIQUE): `user_id, checkin_date` → `daily_checkins.user_id`

Indexes:
- `daily_checkins_pkey`: `CREATE UNIQUE INDEX daily_checkins_pkey ON public.daily_checkins USING btree (id)`
- `daily_checkins_user_id_checkin_date_key`: `CREATE UNIQUE INDEX daily_checkins_user_id_checkin_date_key ON public.daily_checkins USING btree (user_id, checkin_date)`
- `idx_daily_checkins_date`: `CREATE INDEX idx_daily_checkins_date ON public.daily_checkins USING btree (checkin_date)`
- `idx_daily_checkins_user_date`: `CREATE INDEX idx_daily_checkins_user_date ON public.daily_checkins USING btree (user_id, checkin_date DESC)`
- `idx_daily_checkins_user_id`: `CREATE INDEX idx_daily_checkins_user_id ON public.daily_checkins USING btree (user_id)`

### `event_prizes`
- Relation type: BASE TABLE
- Comment: Giải thưởng sự kiện (vòng quay, cào thẻ, ...)
- Columns: 13
- Constraints: 5
- Indexes: 2

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('event_prizes_id_seq'::regclass)` |
| 2 | `event_id` | `integer(32,0)` | NO | `` |
| 3 | `label` | `character varying(200)` | NO | `` |
| 4 | `xu_amount` | `bigint(64,0)` | YES | `0` |
| 5 | `probability` | `numeric(8,6)` | YES | `0` |
| 6 | `max_wins` | `integer(32,0)` | YES | `0` |
| 7 | `current_wins` | `integer(32,0)` | YES | `0` |
| 8 | `image_url` | `character varying(500)` | YES | `` |
| 9 | `color` | `character varying(7)` | YES | `` |
| 10 | `type` | `character varying(30)` | YES | `'xu'::character varying` |
| 11 | `sort_order` | `integer(32,0)` | YES | `0` |
| 12 | `is_active` | `boolean` | YES | `true` |
| 13 | `created_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_16700_1_not_null` (CHECK): ``
- `2200_16700_2_not_null` (CHECK): ``
- `2200_16700_3_not_null` (CHECK): ``
- `event_prizes_event_id_fkey` (FOREIGN KEY): `event_id` → `events.id`
- `event_prizes_pkey` (PRIMARY KEY): `id` → `event_prizes.id`

Indexes:
- `event_prizes_pkey`: `CREATE UNIQUE INDEX event_prizes_pkey ON public.event_prizes USING btree (id)`
- `idx_event_prizes_event`: `CREATE INDEX idx_event_prizes_event ON public.event_prizes USING btree (event_id)`

### `events`
- Relation type: BASE TABLE
- Comment: Sự kiện trên nền tảng TienVe (events.tienve.vn)
- Columns: 24
- Constraints: 9
- Indexes: 7

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('events_id_seq'::regclass)` |
| 2 | `name` | `character varying(200)` | NO | `` |
| 3 | `slug` | `character varying(200)` | NO | `` |
| 4 | `short_description` | `character varying(500)` | YES | `` |
| 5 | `description` | `text` | YES | `` |
| 6 | `type` | `character varying(30)` | NO | `'minigame'::character varying` |
| 7 | `status` | `character varying(20)` | NO | `'draft'::character varying` |
| 8 | `banner_url` | `character varying(500)` | YES | `` |
| 9 | `thumbnail_url` | `character varying(500)` | YES | `` |
| 10 | `start_date` | `timestamp without time zone` | NO | `` |
| 11 | `end_date` | `timestamp without time zone` | NO | `` |
| 12 | `total_budget_xu` | `bigint(64,0)` | YES | `0` |
| 13 | `spent_xu` | `bigint(64,0)` | YES | `0` |
| 14 | `max_plays_per_day` | `integer(32,0)` | YES | `3` |
| 15 | `play_cost_xu` | `bigint(64,0)` | YES | `0` |
| 16 | `min_rank` | `character varying(30)` | YES | `` |
| 17 | `require_verified` | `boolean` | YES | `false` |
| 18 | `is_featured` | `boolean` | YES | `false` |
| 19 | `sort_order` | `integer(32,0)` | YES | `0` |
| 20 | `config` | `jsonb` | YES | `'{}'::jsonb` |
| 21 | `total_plays` | `integer(32,0)` | YES | `0` |
| 22 | `total_participants` | `integer(32,0)` | YES | `0` |
| 23 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 24 | `updated_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_16714_10_not_null` (CHECK): ``
- `2200_16714_11_not_null` (CHECK): ``
- `2200_16714_1_not_null` (CHECK): ``
- `2200_16714_2_not_null` (CHECK): ``
- `2200_16714_3_not_null` (CHECK): ``
- `2200_16714_6_not_null` (CHECK): ``
- `2200_16714_7_not_null` (CHECK): ``
- `events_pkey` (PRIMARY KEY): `id` → `events.id`
- `events_slug_key` (UNIQUE): `slug` → `events.slug`

Indexes:
- `events_pkey`: `CREATE UNIQUE INDEX events_pkey ON public.events USING btree (id)`
- `events_slug_key`: `CREATE UNIQUE INDEX events_slug_key ON public.events USING btree (slug)`
- `idx_events_dates`: `CREATE INDEX idx_events_dates ON public.events USING btree (start_date, end_date)`
- `idx_events_featured`: `CREATE INDEX idx_events_featured ON public.events USING btree (is_featured) WHERE (is_featured = true)`
- `idx_events_slug`: `CREATE INDEX idx_events_slug ON public.events USING btree (slug)`
- `idx_events_status`: `CREATE INDEX idx_events_status ON public.events USING btree (status)`
- `idx_events_type`: `CREATE INDEX idx_events_type ON public.events USING btree (type)`

### `facebook_auth`
- Relation type: BASE TABLE
- Comment: Bảng lưu thông tin đăng nhập Facebook của user
- Columns: 8
- Constraints: 7
- Indexes: 5

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('facebook_auth_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `facebook_id` | `character varying(255)` | NO | `` |
| 4 | `facebook_email` | `character varying(255)` | YES | `` |
| 5 | `facebook_name` | `character varying(100)` | YES | `` |
| 6 | `facebook_avatar_url` | `text` | YES | `` |
| 7 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 8 | `updated_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_16734_1_not_null` (CHECK): ``
- `2200_16734_2_not_null` (CHECK): ``
- `2200_16734_3_not_null` (CHECK): ``
- `facebook_auth_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `facebook_auth_pkey` (PRIMARY KEY): `id` → `facebook_auth.id`
- `facebook_auth_facebook_id_key` (UNIQUE): `facebook_id` → `facebook_auth.facebook_id`
- `facebook_auth_user_id_key` (UNIQUE): `user_id` → `facebook_auth.user_id`

Indexes:
- `facebook_auth_facebook_id_key`: `CREATE UNIQUE INDEX facebook_auth_facebook_id_key ON public.facebook_auth USING btree (facebook_id)`
- `facebook_auth_pkey`: `CREATE UNIQUE INDEX facebook_auth_pkey ON public.facebook_auth USING btree (id)`
- `facebook_auth_user_id_key`: `CREATE UNIQUE INDEX facebook_auth_user_id_key ON public.facebook_auth USING btree (user_id)`
- `idx_facebook_auth_facebook_id`: `CREATE INDEX idx_facebook_auth_facebook_id ON public.facebook_auth USING btree (facebook_id)`
- `idx_facebook_auth_user_id`: `CREATE INDEX idx_facebook_auth_user_id ON public.facebook_auth USING btree (user_id)`

### `fingerprint_logs`
- Relation type: BASE TABLE
- Columns: 10
- Constraints: 5
- Indexes: 4

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('fingerprint_logs_id_seq'::regclass)` |
| 2 | `fingerprint` | `character varying(50)` | NO | `` |
| 3 | `user_id` | `integer(32,0)` | YES | `` |
| 4 | `ip_address` | `character varying(45)` | YES | `` |
| 5 | `user_agent` | `text` | YES | `` |
| 6 | `components` | `jsonb` | YES | `` |
| 7 | `confidence` | `integer(32,0)` | YES | `0` |
| 8 | `context_type` | `character varying(20)` | NO | `` |
| 9 | `context_id` | `integer(32,0)` | YES | `` |
| 10 | `created_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_16742_1_not_null` (CHECK): ``
- `2200_16742_2_not_null` (CHECK): ``
- `2200_16742_8_not_null` (CHECK): ``
- `fingerprint_logs_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `fingerprint_logs_pkey` (PRIMARY KEY): `id` → `fingerprint_logs.id`

Indexes:
- `fingerprint_logs_pkey`: `CREATE UNIQUE INDEX fingerprint_logs_pkey ON public.fingerprint_logs USING btree (id)`
- `idx_fingerprint_logs_created_at`: `CREATE INDEX idx_fingerprint_logs_created_at ON public.fingerprint_logs USING btree (created_at)`
- `idx_fingerprint_logs_fingerprint`: `CREATE INDEX idx_fingerprint_logs_fingerprint ON public.fingerprint_logs USING btree (fingerprint)`
- `idx_fingerprint_logs_user_id`: `CREATE INDEX idx_fingerprint_logs_user_id ON public.fingerprint_logs USING btree (user_id)`

### `game_plays`
- Relation type: BASE TABLE
- Comment: Lịch sử mỗi lượt chơi minigame (anti-cheat enabled)
- Columns: 17
- Constraints: 9
- Indexes: 7

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('game_plays_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `event_id` | `integer(32,0)` | NO | `` |
| 4 | `minigame_id` | `integer(32,0)` | NO | `` |
| 5 | `status` | `character varying(20)` | YES | `'started'::character varying` |
| 6 | `xu_reward` | `bigint(64,0)` | YES | `0` |
| 7 | `xu_cost` | `bigint(64,0)` | YES | `0` |
| 8 | `prize_label` | `character varying(200)` | YES | `` |
| 9 | `score` | `integer(32,0)` | YES | `0` |
| 10 | `server_seed` | `character varying(64)` | NO | `` |
| 11 | `client_seed` | `character varying(64)` | YES | `` |
| 12 | `result_data` | `jsonb` | YES | `` |
| 13 | `ip_address` | `character varying(45)` | YES | `` |
| 14 | `user_agent` | `character varying(500)` | YES | `` |
| 15 | `play_duration_ms` | `integer(32,0)` | YES | `` |
| 16 | `coin_transaction_id` | `integer(32,0)` | YES | `` |
| 17 | `created_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_16750_10_not_null` (CHECK): ``
- `2200_16750_1_not_null` (CHECK): ``
- `2200_16750_2_not_null` (CHECK): ``
- `2200_16750_3_not_null` (CHECK): ``
- `2200_16750_4_not_null` (CHECK): ``
- `game_plays_event_id_fkey` (FOREIGN KEY): `event_id` → `events.id`
- `game_plays_minigame_id_fkey` (FOREIGN KEY): `minigame_id` → `minigames.id`
- `game_plays_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `game_plays_pkey` (PRIMARY KEY): `id` → `game_plays.id`

Indexes:
- `game_plays_pkey`: `CREATE UNIQUE INDEX game_plays_pkey ON public.game_plays USING btree (id)`
- `idx_game_plays_created`: `CREATE INDEX idx_game_plays_created ON public.game_plays USING btree (created_at)`
- `idx_game_plays_event`: `CREATE INDEX idx_game_plays_event ON public.game_plays USING btree (event_id)`
- `idx_game_plays_leaderboard`: `CREATE INDEX idx_game_plays_leaderboard ON public.game_plays USING btree (xu_reward, user_id) WHERE ((status)::text = 'completed'::text)`
- `idx_game_plays_minigame`: `CREATE INDEX idx_game_plays_minigame ON public.game_plays USING btree (minigame_id)`
- `idx_game_plays_user`: `CREATE INDEX idx_game_plays_user ON public.game_plays USING btree (user_id)`
- `idx_game_plays_user_event_date`: `CREATE INDEX idx_game_plays_user_event_date ON public.game_plays USING btree (user_id, event_id, created_at)`

### `ip_blacklist`
- Relation type: BASE TABLE
- Columns: 8
- Constraints: 5
- Indexes: 4

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('ip_blacklist_id_seq'::regclass)` |
| 2 | `ip_address` | `character varying(45)` | NO | `` |
| 3 | `reason` | `text` | YES | `` |
| 4 | `threat_type` | `character varying(50)` | YES | `` |
| 5 | `expires_at` | `timestamp without time zone` | YES | `` |
| 6 | `created_by` | `integer(32,0)` | YES | `` |
| 7 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 8 | `is_active` | `boolean` | YES | `true` |

Constraints:
- `2200_28090_1_not_null` (CHECK): ``
- `2200_28090_2_not_null` (CHECK): ``
- `ip_blacklist_created_by_fkey` (FOREIGN KEY): `created_by` → `users.user_id`
- `ip_blacklist_pkey` (PRIMARY KEY): `id` → `ip_blacklist.id`
- `ip_blacklist_ip_address_key` (UNIQUE): `ip_address` → `ip_blacklist.ip_address`

Indexes:
- `idx_ip_blacklist_active`: `CREATE INDEX idx_ip_blacklist_active ON public.ip_blacklist USING btree (is_active)`
- `idx_ip_blacklist_expires`: `CREATE INDEX idx_ip_blacklist_expires ON public.ip_blacklist USING btree (expires_at)`
- `ip_blacklist_ip_address_key`: `CREATE UNIQUE INDEX ip_blacklist_ip_address_key ON public.ip_blacklist USING btree (ip_address)`
- `ip_blacklist_pkey`: `CREATE UNIQUE INDEX ip_blacklist_pkey ON public.ip_blacklist USING btree (id)`

### `ip_whitelist`
- Relation type: BASE TABLE
- Columns: 7
- Constraints: 5
- Indexes: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('ip_whitelist_id_seq'::regclass)` |
| 2 | `ip_address` | `character varying(45)` | NO | `` |
| 3 | `cidr` | `character varying(45)` | YES | `` |
| 4 | `description` | `text` | YES | `` |
| 5 | `created_by` | `integer(32,0)` | YES | `` |
| 6 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 7 | `is_active` | `boolean` | YES | `true` |

Constraints:
- `2200_28071_1_not_null` (CHECK): ``
- `2200_28071_2_not_null` (CHECK): ``
- `ip_whitelist_created_by_fkey` (FOREIGN KEY): `created_by` → `users.user_id`
- `ip_whitelist_pkey` (PRIMARY KEY): `id` → `ip_whitelist.id`
- `ip_whitelist_ip_address_key` (UNIQUE): `ip_address` → `ip_whitelist.ip_address`

Indexes:
- `idx_ip_whitelist_active`: `CREATE INDEX idx_ip_whitelist_active ON public.ip_whitelist USING btree (is_active)`
- `ip_whitelist_ip_address_key`: `CREATE UNIQUE INDEX ip_whitelist_ip_address_key ON public.ip_whitelist USING btree (ip_address)`
- `ip_whitelist_pkey`: `CREATE UNIQUE INDEX ip_whitelist_pkey ON public.ip_whitelist USING btree (id)`

### `lazada_configs`
- Relation type: BASE TABLE
- Columns: 9
- Constraints: 8
- Indexes: 1

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('lazada_configs_id_seq'::regclass)` |
| 2 | `cookie` | `text` | NO | `` |
| 3 | `token` | `character varying(100)` | YES | `` |
| 4 | `app_key` | `character varying(20)` | NO | `'23868882'::character varying` |
| 5 | `campaigns` | `jsonb` | NO | `'[]'::jsonb` |
| 6 | `is_active` | `boolean` | NO | `true` |
| 7 | `last_synced_at` | `timestamp with time zone` | YES | `` |
| 8 | `created_at` | `timestamp with time zone` | NO | `now()` |
| 9 | `updated_at` | `timestamp with time zone` | NO | `now()` |

Constraints:
- `2200_45987_1_not_null` (CHECK): ``
- `2200_45987_2_not_null` (CHECK): ``
- `2200_45987_4_not_null` (CHECK): ``
- `2200_45987_5_not_null` (CHECK): ``
- `2200_45987_6_not_null` (CHECK): ``
- `2200_45987_8_not_null` (CHECK): ``
- `2200_45987_9_not_null` (CHECK): ``
- `lazada_configs_pkey` (PRIMARY KEY): `id` → `lazada_configs.id`

Indexes:
- `lazada_configs_pkey`: `CREATE UNIQUE INDEX lazada_configs_pkey ON public.lazada_configs USING btree (id)`

### `lazada_products`
- Relation type: BASE TABLE
- Columns: 16
- Constraints: 11
- Indexes: 5

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('lazada_products_id_seq'::regclass)` |
| 2 | `campaign_id` | `character varying(50)` | NO | `` |
| 3 | `activity_id` | `character varying(20)` | NO | `` |
| 4 | `item_id` | `character varying(50)` | NO | `` |
| 5 | `title` | `text` | NO | `` |
| 6 | `price` | `character varying(50)` | YES | `` |
| 7 | `discount_percent` | `character varying(20)` | YES | `` |
| 8 | `commission` | `character varying(20)` | YES | `` |
| 9 | `sold_count` | `character varying(50)` | YES | `` |
| 10 | `link` | `text` | YES | `` |
| 11 | `affiliate_link` | `text` | YES | `` |
| 12 | `image_url` | `text` | YES | `` |
| 13 | `raw_data` | `jsonb` | YES | `` |
| 14 | `synced_at` | `timestamp with time zone` | NO | `now()` |
| 15 | `created_at` | `timestamp with time zone` | NO | `now()` |
| 16 | `updated_at` | `timestamp with time zone` | NO | `now()` |

Constraints:
- `2200_46001_14_not_null` (CHECK): ``
- `2200_46001_15_not_null` (CHECK): ``
- `2200_46001_16_not_null` (CHECK): ``
- `2200_46001_1_not_null` (CHECK): ``
- `2200_46001_2_not_null` (CHECK): ``
- `2200_46001_3_not_null` (CHECK): ``
- `2200_46001_4_not_null` (CHECK): ``
- `2200_46001_5_not_null` (CHECK): ``
- `lazada_products_pkey` (PRIMARY KEY): `id` → `lazada_products.id`
- `lazada_products_item_campaign_unique` (UNIQUE): `item_id, campaign_id` → `lazada_products.campaign_id`
- `lazada_products_item_campaign_unique` (UNIQUE): `item_id, campaign_id` → `lazada_products.item_id`

Indexes:
- `idx_lazada_products_campaign`: `CREATE INDEX idx_lazada_products_campaign ON public.lazada_products USING btree (campaign_id)`
- `idx_lazada_products_commission`: `CREATE INDEX idx_lazada_products_commission ON public.lazada_products USING btree (commission)`
- `idx_lazada_products_synced`: `CREATE INDEX idx_lazada_products_synced ON public.lazada_products USING btree (synced_at)`
- `lazada_products_item_campaign_unique`: `CREATE UNIQUE INDEX lazada_products_item_campaign_unique ON public.lazada_products USING btree (item_id, campaign_id)`
- `lazada_products_pkey`: `CREATE UNIQUE INDEX lazada_products_pkey ON public.lazada_products USING btree (id)`

### `managed_flash_deals`
- Relation type: BASE TABLE
- Comment: Admin-managed flash deals (separate from Piggi proxy)
- Columns: 24
- Constraints: 10
- Indexes: 5

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('managed_flash_deals_id_seq'::regclass)` |
| 2 | `title` | `character varying(255)` | NO | `` |
| 3 | `description` | `text` | YES | `` |
| 4 | `merchant_id` | `integer(32,0)` | YES | `` |
| 5 | `merchant_name` | `character varying(255)` | YES | `` |
| 6 | `product_url` | `text` | YES | `` |
| 7 | `image_url` | `text` | YES | `` |
| 8 | `original_price` | `numeric(15,2)` | YES | `` |
| 9 | `deal_price` | `numeric(15,2)` | NO | `` |
| 10 | `discount_percent` | `integer(32,0)` | YES | `0` |
| 11 | `cashback_rate` | `numeric(5,2)` | YES | `0` |
| 12 | `cashback_extra` | `text` | YES | `` |
| 13 | `stock` | `integer(32,0)` | YES | `0` |
| 14 | `sold` | `integer(32,0)` | YES | `0` |
| 15 | `start_time` | `timestamp without time zone` | NO | `` |
| 16 | `end_time` | `timestamp without time zone` | NO | `` |
| 17 | `is_active` | `boolean` | NO | `true` |
| 18 | `is_featured` | `boolean` | NO | `false` |
| 19 | `priority` | `integer(32,0)` | YES | `0` |
| 20 | `deal_type` | `character varying(50)` | YES | `'flash_sale'::character varying` |
| 21 | `platform` | `character varying(50)` | YES | `'shopee'::character varying` |
| 22 | `created_by` | `integer(32,0)` | YES | `` |
| 23 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 24 | `updated_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_18304_15_not_null` (CHECK): ``
- `2200_18304_16_not_null` (CHECK): ``
- `2200_18304_17_not_null` (CHECK): ``
- `2200_18304_18_not_null` (CHECK): ``
- `2200_18304_1_not_null` (CHECK): ``
- `2200_18304_2_not_null` (CHECK): ``
- `2200_18304_9_not_null` (CHECK): ``
- `managed_flash_deals_created_by_fkey` (FOREIGN KEY): `created_by` → `users.user_id`
- `managed_flash_deals_merchant_id_fkey` (FOREIGN KEY): `merchant_id` → `merchants.merchant_id`
- `managed_flash_deals_pkey` (PRIMARY KEY): `id` → `managed_flash_deals.id`

Indexes:
- `idx_managed_flash_deals_active`: `CREATE INDEX idx_managed_flash_deals_active ON public.managed_flash_deals USING btree (is_active, start_time, end_time)`
- `idx_managed_flash_deals_featured`: `CREATE INDEX idx_managed_flash_deals_featured ON public.managed_flash_deals USING btree (is_featured) WHERE (is_featured = true)`
- `idx_managed_flash_deals_merchant`: `CREATE INDEX idx_managed_flash_deals_merchant ON public.managed_flash_deals USING btree (merchant_id)`
- `idx_managed_flash_deals_time`: `CREATE INDEX idx_managed_flash_deals_time ON public.managed_flash_deals USING btree (start_time, end_time)`
- `managed_flash_deals_pkey`: `CREATE UNIQUE INDEX managed_flash_deals_pkey ON public.managed_flash_deals USING btree (id)`

### `media`
- Relation type: BASE TABLE
- Comment: Stores uploaded media files metadata with R2 CDN URLs and variants
- Columns: 18
- Constraints: 10
- Indexes: 7
- Triggers: 1

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `media_id` | `integer(32,0)` | NO | `nextval('media_media_id_seq'::regclass)` |
| 2 | `original_name` | `character varying(255)` | NO | `` |
| 3 | `file_name` | `character varying(255)` | NO | `` |
| 4 | `mime_type` | `character varying(100)` | NO | `` |
| 5 | `file_size` | `integer(32,0)` | NO | `` |
| 6 | `type` | `character varying(50)` | NO | `'general'::character varying` |
| 7 | `width` | `integer(32,0)` | YES | `` |
| 8 | `height` | `integer(32,0)` | YES | `` |
| 9 | `original_url` | `character varying(500)` | NO | `` |
| 10 | `variants` | `jsonb` | YES | `` |
| 11 | `user_id` | `integer(32,0)` | YES | `` |
| 12 | `entity_type` | `character varying(50)` | YES | `` |
| 13 | `entity_id` | `integer(32,0)` | YES | `` |
| 14 | `alt` | `character varying(255)` | YES | `` |
| 15 | `caption` | `character varying(500)` | YES | `` |
| 16 | `is_public` | `boolean` | YES | `true` |
| 17 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 18 | `updated_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |

Constraints:
- `2200_16761_1_not_null` (CHECK): ``
- `2200_16761_2_not_null` (CHECK): ``
- `2200_16761_3_not_null` (CHECK): ``
- `2200_16761_4_not_null` (CHECK): ``
- `2200_16761_5_not_null` (CHECK): ``
- `2200_16761_6_not_null` (CHECK): ``
- `2200_16761_9_not_null` (CHECK): ``
- `media_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `media_pkey` (PRIMARY KEY): `media_id` → `media.media_id`
- `media_file_name_key` (UNIQUE): `file_name` → `media.file_name`

Indexes:
- `idx_media_created_at`: `CREATE INDEX idx_media_created_at ON public.media USING btree (created_at DESC)`
- `idx_media_entity`: `CREATE INDEX idx_media_entity ON public.media USING btree (entity_type, entity_id)`
- `idx_media_file_name`: `CREATE INDEX idx_media_file_name ON public.media USING btree (file_name)`
- `idx_media_type`: `CREATE INDEX idx_media_type ON public.media USING btree (type)`
- `idx_media_user_id`: `CREATE INDEX idx_media_user_id ON public.media USING btree (user_id)`
- `media_file_name_key`: `CREATE UNIQUE INDEX media_file_name_key ON public.media USING btree (file_name)`
- `media_pkey`: `CREATE UNIQUE INDEX media_pkey ON public.media USING btree (media_id)`

Triggers:
- `trigger_media_updated_at`: BEFORE UPDATE — `EXECUTE FUNCTION update_media_updated_at()`

### `merchants`
- Relation type: BASE TABLE
- Columns: 12
- Constraints: 6
- Indexes: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `merchant_id` | `integer(32,0)` | NO | `nextval('merchants_merchant_id_seq'::regclass)` |
| 2 | `merchant_name` | `character varying(200)` | NO | `` |
| 3 | `logo_url` | `character varying(255)` | YES | `` |
| 4 | `description` | `text` | YES | `` |
| 5 | `website_url` | `character varying(255)` | NO | `` |
| 6 | `category_id` | `integer(32,0)` | YES | `` |
| 7 | `commission_rate` | `numeric(5,2)` | NO | `` |
| 8 | `is_active` | `boolean` | YES | `true` |
| 9 | `is_featured` | `boolean` | YES | `false` |
| 10 | `click_count` | `integer(32,0)` | YES | `0` |
| 11 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 12 | `updated_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |

Constraints:
- `2200_16771_1_not_null` (CHECK): ``
- `2200_16771_2_not_null` (CHECK): ``
- `2200_16771_5_not_null` (CHECK): ``
- `2200_16771_7_not_null` (CHECK): ``
- `merchants_category_id_fkey` (FOREIGN KEY): `category_id` → `categories.category_id`
- `merchants_pkey` (PRIMARY KEY): `merchant_id` → `merchants.merchant_id`

Indexes:
- `idx_merchants_category`: `CREATE INDEX idx_merchants_category ON public.merchants USING btree (category_id, is_active)`
- `idx_merchants_name`: `CREATE INDEX idx_merchants_name ON public.merchants USING btree (merchant_name)`
- `merchants_pkey`: `CREATE UNIQUE INDEX merchants_pkey ON public.merchants USING btree (merchant_id)`

### `messenger_link_tokens`
- Relation type: BASE TABLE
- Comment: Bảng lưu token liên kết tài khoản Messenger
- Columns: 7
- Constraints: 7
- Indexes: 4

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('messenger_link_tokens_id_seq'::regclass)` |
| 2 | `psid` | `character varying(255)` | NO | `` |
| 3 | `token` | `character varying(64)` | NO | `` |
| 4 | `is_used` | `boolean` | YES | `false` |
| 5 | `user_id` | `integer(32,0)` | YES | `` |
| 6 | `expires_at` | `timestamp without time zone` | NO | `` |
| 7 | `created_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_16782_1_not_null` (CHECK): ``
- `2200_16782_2_not_null` (CHECK): ``
- `2200_16782_3_not_null` (CHECK): ``
- `2200_16782_6_not_null` (CHECK): ``
- `messenger_link_tokens_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `messenger_link_tokens_pkey` (PRIMARY KEY): `id` → `messenger_link_tokens.id`
- `messenger_link_tokens_token_key` (UNIQUE): `token` → `messenger_link_tokens.token`

Indexes:
- `idx_messenger_link_tokens_psid`: `CREATE INDEX idx_messenger_link_tokens_psid ON public.messenger_link_tokens USING btree (psid)`
- `idx_messenger_link_tokens_token`: `CREATE INDEX idx_messenger_link_tokens_token ON public.messenger_link_tokens USING btree (token)`
- `messenger_link_tokens_pkey`: `CREATE UNIQUE INDEX messenger_link_tokens_pkey ON public.messenger_link_tokens USING btree (id)`
- `messenger_link_tokens_token_key`: `CREATE UNIQUE INDEX messenger_link_tokens_token_key ON public.messenger_link_tokens USING btree (token)`

### `minigames`
- Relation type: BASE TABLE
- Comment: Cấu hình minigame cho từng sự kiện
- Columns: 12
- Constraints: 6
- Indexes: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('minigames_id_seq'::regclass)` |
| 2 | `event_id` | `integer(32,0)` | NO | `` |
| 3 | `name` | `character varying(200)` | NO | `` |
| 4 | `game_type` | `character varying(30)` | NO | `` |
| 5 | `instructions` | `text` | YES | `` |
| 6 | `thumbnail_url` | `character varying(500)` | YES | `` |
| 7 | `is_active` | `boolean` | YES | `true` |
| 8 | `game_config` | `jsonb` | YES | `'{}'::jsonb` |
| 9 | `prize_config` | `jsonb` | YES | `'{}'::jsonb` |
| 10 | `sort_order` | `integer(32,0)` | YES | `0` |
| 11 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 12 | `updated_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_16788_1_not_null` (CHECK): ``
- `2200_16788_2_not_null` (CHECK): ``
- `2200_16788_3_not_null` (CHECK): ``
- `2200_16788_4_not_null` (CHECK): ``
- `minigames_event_id_fkey` (FOREIGN KEY): `event_id` → `events.id`
- `minigames_pkey` (PRIMARY KEY): `id` → `minigames.id`

Indexes:
- `idx_minigames_event`: `CREATE INDEX idx_minigames_event ON public.minigames USING btree (event_id)`
- `idx_minigames_type`: `CREATE INDEX idx_minigames_type ON public.minigames USING btree (game_type)`
- `minigames_pkey`: `CREATE UNIQUE INDEX minigames_pkey ON public.minigames USING btree (id)`

### `mission_banned_users`
- Relation type: BASE TABLE
- Columns: 5
- Constraints: 7
- Indexes: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('mission_banned_users_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `reason` | `text` | YES | `` |
| 4 | `banned_by` | `integer(32,0)` | YES | `` |
| 5 | `banned_at` | `timestamp with time zone` | NO | `now()` |

Constraints:
- `2200_35393_1_not_null` (CHECK): ``
- `2200_35393_2_not_null` (CHECK): ``
- `2200_35393_5_not_null` (CHECK): ``
- `mission_banned_users_banned_by_fkey` (FOREIGN KEY): `banned_by` → `users.user_id`
- `mission_banned_users_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `mission_banned_users_pkey` (PRIMARY KEY): `id` → `mission_banned_users.id`
- `mission_banned_users_user_id_key` (UNIQUE): `user_id` → `mission_banned_users.user_id`

Indexes:
- `idx_mission_banned_users`: `CREATE INDEX idx_mission_banned_users ON public.mission_banned_users USING btree (user_id)`
- `mission_banned_users_pkey`: `CREATE UNIQUE INDEX mission_banned_users_pkey ON public.mission_banned_users USING btree (id)`
- `mission_banned_users_user_id_key`: `CREATE UNIQUE INDEX mission_banned_users_user_id_key ON public.mission_banned_users USING btree (user_id)`

### `mission_submissions`
- Relation type: BASE TABLE
- Columns: 13
- Constraints: 10
- Indexes: 4

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `submission_id` | `integer(32,0)` | NO | `nextval('mission_submissions_submission_id_seq'::regclass)` |
| 2 | `mission_id` | `integer(32,0)` | NO | `` |
| 3 | `user_id` | `integer(32,0)` | NO | `` |
| 4 | `proof_image_url` | `text` | YES | `` |
| 5 | `proof_link` | `text` | YES | `` |
| 6 | `note` | `text` | YES | `` |
| 7 | `status` | `character varying(20)` | NO | `'pending'::character varying` |
| 8 | `reward_xu` | `integer(32,0)` | YES | `0` |
| 9 | `reviewed_by` | `integer(32,0)` | YES | `` |
| 10 | `reviewed_at` | `timestamp with time zone` | YES | `` |
| 11 | `reject_reason` | `text` | YES | `` |
| 12 | `created_at` | `timestamp with time zone` | NO | `now()` |
| 13 | `updated_at` | `timestamp with time zone` | NO | `now()` |

Constraints:
- `2200_34980_12_not_null` (CHECK): ``
- `2200_34980_13_not_null` (CHECK): ``
- `2200_34980_1_not_null` (CHECK): ``
- `2200_34980_2_not_null` (CHECK): ``
- `2200_34980_3_not_null` (CHECK): ``
- `2200_34980_7_not_null` (CHECK): ``
- `mission_submissions_mission_id_fkey` (FOREIGN KEY): `mission_id` → `missions.mission_id`
- `mission_submissions_reviewed_by_fkey` (FOREIGN KEY): `reviewed_by` → `users.user_id`
- `mission_submissions_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `mission_submissions_pkey` (PRIMARY KEY): `submission_id` → `mission_submissions.submission_id`

Indexes:
- `idx_mission_submissions_mission`: `CREATE INDEX idx_mission_submissions_mission ON public.mission_submissions USING btree (mission_id)`
- `idx_mission_submissions_status`: `CREATE INDEX idx_mission_submissions_status ON public.mission_submissions USING btree (status)`
- `idx_mission_submissions_user`: `CREATE INDEX idx_mission_submissions_user ON public.mission_submissions USING btree (user_id)`
- `mission_submissions_pkey`: `CREATE UNIQUE INDEX mission_submissions_pkey ON public.mission_submissions USING btree (submission_id)`

### `missions`
- Relation type: BASE TABLE
- Columns: 25
- Constraints: 10
- Indexes: 2

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `mission_id` | `integer(32,0)` | NO | `nextval('missions_mission_id_seq'::regclass)` |
| 2 | `title` | `character varying(200)` | NO | `` |
| 3 | `description` | `text` | YES | `` |
| 4 | `instructions` | `text` | YES | `` |
| 5 | `image_url` | `text` | YES | `` |
| 6 | `reward_xu` | `integer(32,0)` | NO | `0` |
| 7 | `reward_description` | `character varying(200)` | YES | `` |
| 8 | `max_per_user` | `integer(32,0)` | YES | `1` |
| 9 | `max_total` | `integer(32,0)` | YES | `` |
| 10 | `completed_count` | `integer(32,0)` | NO | `0` |
| 11 | `requires_proof` | `boolean` | NO | `true` |
| 12 | `proof_type` | `character varying(50)` | YES | `'screenshot'::character varying` |
| 13 | `category` | `character varying(50)` | YES | `'social'::character varying` |
| 14 | `priority` | `integer(32,0)` | YES | `0` |
| 15 | `starts_at` | `timestamp with time zone` | YES | `now()` |
| 16 | `expires_at` | `timestamp with time zone` | YES | `` |
| 17 | `is_active` | `boolean` | NO | `true` |
| 18 | `created_by` | `integer(32,0)` | YES | `` |
| 19 | `created_at` | `timestamp with time zone` | NO | `now()` |
| 20 | `updated_at` | `timestamp with time zone` | NO | `now()` |
| 21 | `mission_code` | `character varying(30)` | YES | `` |
| 22 | `budget` | `integer(32,0)` | YES | `0` |
| 23 | `budget_used` | `integer(32,0)` | YES | `0` |
| 24 | `notes` | `text` | YES | `` |
| 25 | `upload_notes` | `text` | YES | `` |

Constraints:
- `2200_34955_10_not_null` (CHECK): ``
- `2200_34955_11_not_null` (CHECK): ``
- `2200_34955_17_not_null` (CHECK): ``
- `2200_34955_19_not_null` (CHECK): ``
- `2200_34955_1_not_null` (CHECK): ``
- `2200_34955_20_not_null` (CHECK): ``
- `2200_34955_2_not_null` (CHECK): ``
- `2200_34955_6_not_null` (CHECK): ``
- `missions_created_by_fkey` (FOREIGN KEY): `created_by` → `users.user_id`
- `missions_pkey` (PRIMARY KEY): `mission_id` → `missions.mission_id`

Indexes:
- `idx_missions_active`: `CREATE INDEX idx_missions_active ON public.missions USING btree (is_active, starts_at, expires_at)`
- `missions_pkey`: `CREATE UNIQUE INDEX missions_pkey ON public.missions USING btree (mission_id)`

### `mobile_extensions`
- Relation type: BASE TABLE
- Columns: 19
- Constraints: 14
- Indexes: 5

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('mobile_extensions_id_seq'::regclass)` |
| 2 | `module_key` | `character varying(100)` | NO | `` |
| 3 | `display_name` | `character varying(150)` | NO | `` |
| 4 | `placement` | `character varying(100)` | NO | `` |
| 5 | `render_type` | `character varying(50)` | NO | `` |
| 6 | `icon` | `character varying(100)` | YES | `` |
| 7 | `title` | `character varying(150)` | YES | `` |
| 8 | `subtitle` | `text` | YES | `` |
| 9 | `description` | `text` | YES | `` |
| 10 | `action_type` | `character varying(50)` | NO | `` |
| 11 | `action_value` | `text` | YES | `` |
| 12 | `supported_platforms` | `jsonb` | NO | `'["ios"]'::jsonb` |
| 13 | `config_json` | `jsonb` | NO | `'{}'::jsonb` |
| 14 | `is_active` | `boolean` | NO | `true` |
| 15 | `sort_order` | `integer(32,0)` | NO | `0` |
| 16 | `start_at` | `timestamp without time zone` | YES | `` |
| 17 | `end_at` | `timestamp without time zone` | YES | `` |
| 18 | `created_at` | `timestamp without time zone` | NO | `now()` |
| 19 | `updated_at` | `timestamp without time zone` | NO | `now()` |

Constraints:
- `2200_177493_10_not_null` (CHECK): ``
- `2200_177493_12_not_null` (CHECK): ``
- `2200_177493_13_not_null` (CHECK): ``
- `2200_177493_14_not_null` (CHECK): ``
- `2200_177493_15_not_null` (CHECK): ``
- `2200_177493_18_not_null` (CHECK): ``
- `2200_177493_19_not_null` (CHECK): ``
- `2200_177493_1_not_null` (CHECK): ``
- `2200_177493_2_not_null` (CHECK): ``
- `2200_177493_3_not_null` (CHECK): ``
- `2200_177493_4_not_null` (CHECK): ``
- `2200_177493_5_not_null` (CHECK): ``
- `mobile_extensions_pkey` (PRIMARY KEY): `id` → `mobile_extensions.id`
- `mobile_extensions_module_key_key` (UNIQUE): `module_key` → `mobile_extensions.module_key`

Indexes:
- `idx_mobile_extensions_is_active`: `CREATE INDEX idx_mobile_extensions_is_active ON public.mobile_extensions USING btree (is_active)`
- `idx_mobile_extensions_module_key`: `CREATE INDEX idx_mobile_extensions_module_key ON public.mobile_extensions USING btree (module_key)`
- `idx_mobile_extensions_placement`: `CREATE INDEX idx_mobile_extensions_placement ON public.mobile_extensions USING btree (placement)`
- `mobile_extensions_module_key_key`: `CREATE UNIQUE INDEX mobile_extensions_module_key_key ON public.mobile_extensions USING btree (module_key)`
- `mobile_extensions_pkey`: `CREATE UNIQUE INDEX mobile_extensions_pkey ON public.mobile_extensions USING btree (id)`

### `moderation_reports`
- Relation type: BASE TABLE
- Columns: 12
- Constraints: 14
- Indexes: 4

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `report_id` | `integer(32,0)` | NO | `nextval('moderation_reports_report_id_seq'::regclass)` |
| 2 | `reporter_user_id` | `integer(32,0)` | NO | `` |
| 3 | `target_type` | `character varying(32)` | NO | `` |
| 4 | `target_id` | `integer(32,0)` | NO | `` |
| 5 | `reason` | `character varying(32)` | NO | `` |
| 6 | `note` | `text` | YES | `` |
| 7 | `status` | `character varying(32)` | NO | `'pending'::character varying` |
| 8 | `created_at` | `timestamp without time zone` | NO | `now()` |
| 9 | `updated_at` | `timestamp without time zone` | NO | `now()` |
| 10 | `reviewed_by` | `integer(32,0)` | YES | `` |
| 11 | `reviewed_at` | `timestamp without time zone` | YES | `` |
| 12 | `admin_note` | `text` | YES | `` |

Constraints:
- `2200_211039_1_not_null` (CHECK): ``
- `2200_211039_2_not_null` (CHECK): ``
- `2200_211039_3_not_null` (CHECK): ``
- `2200_211039_4_not_null` (CHECK): ``
- `2200_211039_5_not_null` (CHECK): ``
- `2200_211039_7_not_null` (CHECK): ``
- `2200_211039_8_not_null` (CHECK): ``
- `2200_211039_9_not_null` (CHECK): ``
- `chk_moderation_reports_reason` (CHECK): `` → `moderation_reports.reason`
- `chk_moderation_reports_status` (CHECK): `` → `moderation_reports.status`
- `chk_moderation_reports_target_type` (CHECK): `` → `moderation_reports.target_type`
- `fk_moderation_reports_reporter` (FOREIGN KEY): `reporter_user_id` → `users.user_id`
- `fk_moderation_reports_reviewed_by` (FOREIGN KEY): `reviewed_by` → `users.user_id`
- `moderation_reports_pkey` (PRIMARY KEY): `report_id` → `moderation_reports.report_id`

Indexes:
- `idx_moderation_reports_reporter_target`: `CREATE UNIQUE INDEX idx_moderation_reports_reporter_target ON public.moderation_reports USING btree (reporter_user_id, target_type, target_id)`
- `idx_moderation_reports_reviewed_by`: `CREATE INDEX idx_moderation_reports_reviewed_by ON public.moderation_reports USING btree (reviewed_by)`
- `idx_moderation_reports_target`: `CREATE INDEX idx_moderation_reports_target ON public.moderation_reports USING btree (target_type, target_id)`
- `moderation_reports_pkey`: `CREATE UNIQUE INDEX moderation_reports_pkey ON public.moderation_reports USING btree (report_id)`

### `notification_preferences`
- Relation type: BASE TABLE
- Comment: User notification preferences per type and channel
- Columns: 9
- Constraints: 10
- Indexes: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('notification_preferences_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `notification_type` | `character varying(50)` | NO | `'system'::character varying` |
| 4 | `in_app_enabled` | `boolean` | NO | `true` |
| 5 | `telegram_enabled` | `boolean` | NO | `true` |
| 6 | `messenger_enabled` | `boolean` | NO | `true` |
| 7 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 8 | `updated_at` | `timestamp without time zone` | YES | `now()` |
| 9 | `email_enabled` | `boolean` | YES | `true` |

Constraints:
- `2200_18229_1_not_null` (CHECK): ``
- `2200_18229_2_not_null` (CHECK): ``
- `2200_18229_3_not_null` (CHECK): ``
- `2200_18229_4_not_null` (CHECK): ``
- `2200_18229_5_not_null` (CHECK): ``
- `2200_18229_6_not_null` (CHECK): ``
- `notification_preferences_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `notification_preferences_pkey` (PRIMARY KEY): `id` → `notification_preferences.id`
- `notification_preferences_user_id_notification_type_key` (UNIQUE): `user_id, notification_type` → `notification_preferences.notification_type`
- `notification_preferences_user_id_notification_type_key` (UNIQUE): `user_id, notification_type` → `notification_preferences.user_id`

Indexes:
- `idx_notification_preferences_user_id`: `CREATE INDEX idx_notification_preferences_user_id ON public.notification_preferences USING btree (user_id)`
- `notification_preferences_pkey`: `CREATE UNIQUE INDEX notification_preferences_pkey ON public.notification_preferences USING btree (id)`
- `notification_preferences_user_id_notification_type_key`: `CREATE UNIQUE INDEX notification_preferences_user_id_notification_type_key ON public.notification_preferences USING btree (user_id, notification_type)`

### `order_claims`
- Relation type: BASE TABLE
- Columns: 16
- Constraints: 7
- Indexes: 6

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('order_claims_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `order_sn` | `character varying(100)` | NO | `` |
| 4 | `status` | `character varying(20)` | NO | `'pending'::character varying` |
| 5 | `order_amount` | `numeric(12,2)` | YES | `0` |
| 6 | `cashback_amount` | `numeric(10,2)` | YES | `0` |
| 7 | `xu_earned` | `integer(32,0)` | YES | `0` |
| 8 | `source` | `character varying(50)` | YES | `'facebook'::character varying` |
| 9 | `sub_id1` | `character varying(100)` | YES | `'TienVe'::character varying` |
| 10 | `sub_id2` | `character varying(100)` | YES | `'FBGr'::character varying` |
| 11 | `platform_data` | `jsonb` | YES | `` |
| 12 | `fail_reason` | `character varying(500)` | YES | `NULL::character varying` |
| 13 | `verified_at` | `timestamp without time zone` | YES | `` |
| 14 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 15 | `updated_at` | `timestamp without time zone` | YES | `now()` |
| 16 | `platform` | `character varying(20)` | YES | `'shopee'::character varying` |

Constraints:
- `2200_16800_1_not_null` (CHECK): ``
- `2200_16800_2_not_null` (CHECK): ``
- `2200_16800_3_not_null` (CHECK): ``
- `2200_16800_4_not_null` (CHECK): ``
- `order_claims_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `order_claims_pkey` (PRIMARY KEY): `id` → `order_claims.id`
- `order_claims_order_sn_key` (UNIQUE): `order_sn` → `order_claims.order_sn`

Indexes:
- `idx_order_claims_order_sn_platform`: `CREATE UNIQUE INDEX idx_order_claims_order_sn_platform ON public.order_claims USING btree (order_sn, platform)`
- `idx_order_claims_platform`: `CREATE INDEX idx_order_claims_platform ON public.order_claims USING btree (platform)`
- `idx_order_claims_status`: `CREATE INDEX idx_order_claims_status ON public.order_claims USING btree (status)`
- `idx_order_claims_user`: `CREATE INDEX idx_order_claims_user ON public.order_claims USING btree (user_id)`
- `order_claims_order_sn_key`: `CREATE UNIQUE INDEX order_claims_order_sn_key ON public.order_claims USING btree (order_sn)`
- `order_claims_pkey`: `CREATE UNIQUE INDEX order_claims_pkey ON public.order_claims USING btree (id)`

### `partner_api_usage`
- Relation type: BASE TABLE
- Columns: 9
- Constraints: 7
- Indexes: 2

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `usage_id` | `integer(32,0)` | NO | `nextval('partner_api_usage_usage_id_seq'::regclass)` |
| 2 | `partner_id` | `integer(32,0)` | NO | `` |
| 3 | `period` | `character varying(7)` | NO | `` |
| 4 | `request_count` | `bigint(64,0)` | YES | `0` |
| 5 | `link_converts` | `bigint(64,0)` | YES | `0` |
| 6 | `page_views` | `bigint(64,0)` | YES | `0` |
| 7 | `unique_clicks` | `bigint(64,0)` | YES | `0` |
| 8 | `created_at` | `timestamp with time zone` | YES | `now()` |
| 9 | `updated_at` | `timestamp with time zone` | YES | `now()` |

Constraints:
- `2200_28964_1_not_null` (CHECK): ``
- `2200_28964_2_not_null` (CHECK): ``
- `2200_28964_3_not_null` (CHECK): ``
- `partner_api_usage_partner_id_fkey` (FOREIGN KEY): `partner_id` → `partner_profiles.partner_id`
- `partner_api_usage_pkey` (PRIMARY KEY): `usage_id` → `partner_api_usage.usage_id`
- `partner_api_usage_partner_id_period_key` (UNIQUE): `partner_id, period` → `partner_api_usage.partner_id`
- `partner_api_usage_partner_id_period_key` (UNIQUE): `partner_id, period` → `partner_api_usage.period`

Indexes:
- `partner_api_usage_partner_id_period_key`: `CREATE UNIQUE INDEX partner_api_usage_partner_id_period_key ON public.partner_api_usage USING btree (partner_id, period)`
- `partner_api_usage_pkey`: `CREATE UNIQUE INDEX partner_api_usage_pkey ON public.partner_api_usage USING btree (usage_id)`

### `partner_creatives`
- Relation type: BASE TABLE
- Columns: 11
- Constraints: 5
- Indexes: 2

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `creative_id` | `integer(32,0)` | NO | `nextval('partner_creatives_creative_id_seq'::regclass)` |
| 2 | `partner_id` | `integer(32,0)` | NO | `` |
| 3 | `title` | `character varying(200)` | YES | `` |
| 4 | `media_url` | `character varying(500)` | NO | `` |
| 5 | `media_type` | `character varying(20)` | YES | `'image'::character varying` |
| 6 | `thumbnail_url` | `character varying(500)` | YES | `` |
| 7 | `affiliate_url` | `character varying(500)` | YES | `` |
| 8 | `product_url` | `character varying(500)` | YES | `` |
| 9 | `download_count` | `integer(32,0)` | YES | `0` |
| 10 | `is_active` | `boolean` | YES | `true` |
| 11 | `created_at` | `timestamp with time zone` | YES | `now()` |

Constraints:
- `2200_28984_1_not_null` (CHECK): ``
- `2200_28984_2_not_null` (CHECK): ``
- `2200_28984_4_not_null` (CHECK): ``
- `partner_creatives_partner_id_fkey` (FOREIGN KEY): `partner_id` → `partner_profiles.partner_id`
- `partner_creatives_pkey` (PRIMARY KEY): `creative_id` → `partner_creatives.creative_id`

Indexes:
- `idx_creatives_partner`: `CREATE INDEX idx_creatives_partner ON public.partner_creatives USING btree (partner_id)`
- `partner_creatives_pkey`: `CREATE UNIQUE INDEX partner_creatives_pkey ON public.partner_creatives USING btree (creative_id)`

### `partner_extension_logs`
- Relation type: BASE TABLE
- Columns: 8
- Constraints: 6
- Indexes: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `bigint(64,0)` | NO | `nextval('partner_extension_logs_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `license_id` | `integer(32,0)` | YES | `` |
| 4 | `action` | `character varying(50)` | NO | `` |
| 5 | `keyword` | `character varying(255)` | YES | `` |
| 6 | `items_count` | `integer(32,0)` | YES | `0` |
| 7 | `ip_address` | `character varying(45)` | YES | `` |
| 8 | `created_at` | `timestamp with time zone` | YES | `now()` |

Constraints:
- `2200_65308_1_not_null` (CHECK): ``
- `2200_65308_2_not_null` (CHECK): ``
- `2200_65308_4_not_null` (CHECK): ``
- `partner_extension_logs_license_id_fkey` (FOREIGN KEY): `license_id` → `partner_license_keys.id`
- `partner_extension_logs_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `partner_extension_logs_pkey` (PRIMARY KEY): `id` → `partner_extension_logs.id`

Indexes:
- `idx_pel_action`: `CREATE INDEX idx_pel_action ON public.partner_extension_logs USING btree (action)`
- `idx_pel_user_date`: `CREATE INDEX idx_pel_user_date ON public.partner_extension_logs USING btree (user_id, created_at)`
- `partner_extension_logs_pkey`: `CREATE UNIQUE INDEX partner_extension_logs_pkey ON public.partner_extension_logs USING btree (id)`

### `partner_extension_plans`
- Relation type: BASE TABLE
- Columns: 11
- Constraints: 9
- Indexes: 2

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('partner_extension_plans_id_seq'::regclass)` |
| 2 | `code` | `character varying(20)` | NO | `` |
| 3 | `display_name` | `character varying(100)` | NO | `` |
| 4 | `price_monthly` | `bigint(64,0)` | NO | `0` |
| 5 | `price_yearly` | `bigint(64,0)` | NO | `0` |
| 6 | `duration_days` | `integer(32,0)` | NO | `30` |
| 7 | `features` | `jsonb` | NO | `'{}'::jsonb` |
| 8 | `is_active` | `boolean` | YES | `true` |
| 9 | `sort_order` | `integer(32,0)` | YES | `0` |
| 10 | `created_at` | `timestamp with time zone` | YES | `now()` |
| 11 | `updated_at` | `timestamp with time zone` | YES | `now()` |

Constraints:
- `2200_65252_1_not_null` (CHECK): ``
- `2200_65252_2_not_null` (CHECK): ``
- `2200_65252_3_not_null` (CHECK): ``
- `2200_65252_4_not_null` (CHECK): ``
- `2200_65252_5_not_null` (CHECK): ``
- `2200_65252_6_not_null` (CHECK): ``
- `2200_65252_7_not_null` (CHECK): ``
- `partner_extension_plans_pkey` (PRIMARY KEY): `id` → `partner_extension_plans.id`
- `partner_extension_plans_code_key` (UNIQUE): `code` → `partner_extension_plans.code`

Indexes:
- `partner_extension_plans_code_key`: `CREATE UNIQUE INDEX partner_extension_plans_code_key ON public.partner_extension_plans USING btree (code)`
- `partner_extension_plans_pkey`: `CREATE UNIQUE INDEX partner_extension_plans_pkey ON public.partner_extension_plans USING btree (id)`

### `partner_landing_pages`
- Relation type: BASE TABLE
- Columns: 13
- Constraints: 8
- Indexes: 4

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `page_id` | `integer(32,0)` | NO | `nextval('partner_landing_pages_page_id_seq'::regclass)` |
| 2 | `partner_id` | `integer(32,0)` | NO | `` |
| 3 | `slug` | `character varying(100)` | NO | `` |
| 4 | `title` | `character varying(200)` | NO | `` |
| 5 | `content_json` | `jsonb` | NO | `'{}'::jsonb` |
| 6 | `seo_title` | `character varying(200)` | YES | `` |
| 7 | `seo_description` | `character varying(500)` | YES | `` |
| 8 | `og_image` | `character varying(500)` | YES | `` |
| 9 | `is_published` | `boolean` | YES | `false` |
| 10 | `view_count` | `integer(32,0)` | YES | `0` |
| 11 | `click_count` | `integer(32,0)` | YES | `0` |
| 12 | `created_at` | `timestamp with time zone` | YES | `now()` |
| 13 | `updated_at` | `timestamp with time zone` | YES | `now()` |

Constraints:
- `2200_28941_1_not_null` (CHECK): ``
- `2200_28941_2_not_null` (CHECK): ``
- `2200_28941_3_not_null` (CHECK): ``
- `2200_28941_4_not_null` (CHECK): ``
- `2200_28941_5_not_null` (CHECK): ``
- `partner_landing_pages_partner_id_fkey` (FOREIGN KEY): `partner_id` → `partner_profiles.partner_id`
- `partner_landing_pages_pkey` (PRIMARY KEY): `page_id` → `partner_landing_pages.page_id`
- `partner_landing_pages_slug_unique` (UNIQUE): `slug` → `partner_landing_pages.slug`

Indexes:
- `idx_pages_partner`: `CREATE INDEX idx_pages_partner ON public.partner_landing_pages USING btree (partner_id)`
- `idx_pages_slug`: `CREATE INDEX idx_pages_slug ON public.partner_landing_pages USING btree (slug) WHERE (is_published = true)`
- `partner_landing_pages_pkey`: `CREATE UNIQUE INDEX partner_landing_pages_pkey ON public.partner_landing_pages USING btree (page_id)`
- `partner_landing_pages_slug_unique`: `CREATE UNIQUE INDEX partner_landing_pages_slug_unique ON public.partner_landing_pages USING btree (slug)`

### `partner_license_keys`
- Relation type: BASE TABLE
- Columns: 18
- Constraints: 8
- Indexes: 7

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('partner_license_keys_id_seq'::regclass)` |
| 2 | `license_key` | `character varying(20)` | NO | `` |
| 3 | `user_id` | `integer(32,0)` | YES | `` |
| 4 | `plan_id` | `integer(32,0)` | NO | `` |
| 5 | `billing_cycle` | `character varying(10)` | YES | `'monthly'::character varying` |
| 6 | `status` | `character varying(20)` | YES | `'unused'::character varying` |
| 7 | `max_devices` | `integer(32,0)` | YES | `2` |
| 8 | `active_devices` | `jsonb` | YES | `'[]'::jsonb` |
| 9 | `activated_at` | `timestamp with time zone` | YES | `` |
| 10 | `expires_at` | `timestamp with time zone` | YES | `` |
| 11 | `revoked_at` | `timestamp with time zone` | YES | `` |
| 12 | `revoke_reason` | `character varying(255)` | YES | `` |
| 13 | `notes` | `character varying(500)` | YES | `` |
| 14 | `generated_by` | `integer(32,0)` | YES | `` |
| 15 | `batch_id` | `character varying(50)` | YES | `` |
| 16 | `created_at` | `timestamp with time zone` | YES | `now()` |
| 17 | `updated_at` | `timestamp with time zone` | YES | `now()` |
| 18 | `tier` | `character varying(10)` | YES | `'free'::character varying` |

Constraints:
- `2200_65271_1_not_null` (CHECK): ``
- `2200_65271_2_not_null` (CHECK): ``
- `2200_65271_4_not_null` (CHECK): ``
- `partner_license_keys_generated_by_fkey` (FOREIGN KEY): `generated_by` → `users.user_id`
- `partner_license_keys_plan_id_fkey` (FOREIGN KEY): `plan_id` → `partner_extension_plans.id`
- `partner_license_keys_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `partner_license_keys_pkey` (PRIMARY KEY): `id` → `partner_license_keys.id`
- `partner_license_keys_license_key_key` (UNIQUE): `license_key` → `partner_license_keys.license_key`

Indexes:
- `idx_plk_batch`: `CREATE INDEX idx_plk_batch ON public.partner_license_keys USING btree (batch_id)`
- `idx_plk_expires`: `CREATE INDEX idx_plk_expires ON public.partner_license_keys USING btree (expires_at)`
- `idx_plk_key`: `CREATE INDEX idx_plk_key ON public.partner_license_keys USING btree (license_key)`
- `idx_plk_status`: `CREATE INDEX idx_plk_status ON public.partner_license_keys USING btree (status)`
- `idx_plk_user`: `CREATE INDEX idx_plk_user ON public.partner_license_keys USING btree (user_id)`
- `partner_license_keys_license_key_key`: `CREATE UNIQUE INDEX partner_license_keys_license_key_key ON public.partner_license_keys USING btree (license_key)`
- `partner_license_keys_pkey`: `CREATE UNIQUE INDEX partner_license_keys_pkey ON public.partner_license_keys USING btree (id)`

### `partner_profiles`
- Relation type: BASE TABLE
- Columns: 28
- Constraints: 12
- Indexes: 7

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `partner_id` | `integer(32,0)` | NO | `nextval('partner_profiles_partner_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `nickname` | `character varying(50)` | NO | `` |
| 4 | `display_name` | `character varying(100)` | NO | `` |
| 5 | `description` | `text` | YES | `` |
| 6 | `status` | `character varying(20)` | NO | `'pending'::character varying` |
| 7 | `tier` | `character varying(10)` | NO | `'free'::character varying` |
| 8 | `subscription_starts_at` | `timestamp with time zone` | YES | `` |
| 9 | `subscription_expires_at` | `timestamp with time zone` | YES | `` |
| 10 | `auto_renew` | `boolean` | YES | `true` |
| 11 | `shopee_affiliate_id` | `character varying(255)` | YES | `` |
| 12 | `lazada_affiliate_id` | `character varying(255)` | YES | `` |
| 13 | `tiktok_affiliate_id` | `character varying(255)` | YES | `` |
| 14 | `accesstrade_id` | `character varying(255)` | YES | `` |
| 15 | `theme_config` | `jsonb` | YES | `'{"fontFamily": "Inter", "borderRadius": 8, "primaryColor": "#FF6B35", "secondaryColor": "#1e40af"}'::jsonb` |
| 16 | `logo_url` | `character varying(500)` | YES | `` |
| 17 | `favicon_url` | `character varying(500)` | YES | `` |
| 18 | `seo_title` | `character varying(200)` | YES | `` |
| 19 | `seo_description` | `character varying(500)` | YES | `` |
| 20 | `og_image_url` | `character varying(500)` | YES | `` |
| 21 | `floating_icons` | `jsonb` | YES | `'[]'::jsonb` |
| 22 | `fanpage_url` | `character varying(500)` | YES | `` |
| 23 | `api_key_hash` | `character varying(64)` | YES | `` |
| 24 | `api_key_prefix` | `character varying(16)` | YES | `` |
| 25 | `api_key_created_at` | `timestamp with time zone` | YES | `` |
| 26 | `api_key_last_used` | `timestamp with time zone` | YES | `` |
| 27 | `created_at` | `timestamp with time zone` | YES | `now()` |
| 28 | `updated_at` | `timestamp with time zone` | YES | `now()` |

Constraints:
- `2200_28888_1_not_null` (CHECK): ``
- `2200_28888_2_not_null` (CHECK): ``
- `2200_28888_3_not_null` (CHECK): ``
- `2200_28888_4_not_null` (CHECK): ``
- `2200_28888_6_not_null` (CHECK): ``
- `2200_28888_7_not_null` (CHECK): ``
- `partner_profiles_status_check` (CHECK): `` → `partner_profiles.status`
- `partner_profiles_tier_check` (CHECK): `` → `partner_profiles.tier`
- `partner_profiles_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `partner_profiles_pkey` (PRIMARY KEY): `partner_id` → `partner_profiles.partner_id`
- `partner_profiles_nickname_key` (UNIQUE): `nickname` → `partner_profiles.nickname`
- `partner_profiles_user_id_key` (UNIQUE): `user_id` → `partner_profiles.user_id`

Indexes:
- `idx_partner_api_key`: `CREATE INDEX idx_partner_api_key ON public.partner_profiles USING btree (api_key_hash) WHERE (api_key_hash IS NOT NULL)`
- `idx_partner_expires`: `CREATE INDEX idx_partner_expires ON public.partner_profiles USING btree (subscription_expires_at) WHERE (((tier)::text <> 'free'::text) AND ((status)::text = 'active'::text))`
- `idx_partner_nickname`: `CREATE INDEX idx_partner_nickname ON public.partner_profiles USING btree (nickname)`
- `idx_partner_status`: `CREATE INDEX idx_partner_status ON public.partner_profiles USING btree (status)`
- `partner_profiles_nickname_key`: `CREATE UNIQUE INDEX partner_profiles_nickname_key ON public.partner_profiles USING btree (nickname)`
- `partner_profiles_pkey`: `CREATE UNIQUE INDEX partner_profiles_pkey ON public.partner_profiles USING btree (partner_id)`
- `partner_profiles_user_id_key`: `CREATE UNIQUE INDEX partner_profiles_user_id_key ON public.partner_profiles USING btree (user_id)`

### `partner_subscriptions`
- Relation type: BASE TABLE
- Columns: 9
- Constraints: 11
- Indexes: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `subscription_id` | `integer(32,0)` | NO | `nextval('partner_subscriptions_subscription_id_seq'::regclass)` |
| 2 | `partner_id` | `integer(32,0)` | NO | `` |
| 3 | `tier` | `character varying(10)` | NO | `` |
| 4 | `amount` | `bigint(64,0)` | NO | `` |
| 5 | `payment_id` | `integer(32,0)` | YES | `` |
| 6 | `starts_at` | `timestamp with time zone` | NO | `` |
| 7 | `expires_at` | `timestamp with time zone` | NO | `` |
| 8 | `status` | `character varying(20)` | NO | `'active'::character varying` |
| 9 | `created_at` | `timestamp with time zone` | YES | `now()` |

Constraints:
- `2200_28919_1_not_null` (CHECK): ``
- `2200_28919_2_not_null` (CHECK): ``
- `2200_28919_3_not_null` (CHECK): ``
- `2200_28919_4_not_null` (CHECK): ``
- `2200_28919_6_not_null` (CHECK): ``
- `2200_28919_7_not_null` (CHECK): ``
- `2200_28919_8_not_null` (CHECK): ``
- `partner_subscriptions_status_check` (CHECK): `` → `partner_subscriptions.status`
- `partner_subscriptions_partner_id_fkey` (FOREIGN KEY): `partner_id` → `partner_profiles.partner_id`
- `partner_subscriptions_payment_id_fkey` (FOREIGN KEY): `payment_id` → `payment_records.id`
- `partner_subscriptions_pkey` (PRIMARY KEY): `subscription_id` → `partner_subscriptions.subscription_id`

Indexes:
- `idx_sub_partner`: `CREATE INDEX idx_sub_partner ON public.partner_subscriptions USING btree (partner_id)`
- `idx_sub_status`: `CREATE INDEX idx_sub_status ON public.partner_subscriptions USING btree (status)`
- `partner_subscriptions_pkey`: `CREATE UNIQUE INDEX partner_subscriptions_pkey ON public.partner_subscriptions USING btree (subscription_id)`

### `partner_voucher_usage`
- Relation type: BASE TABLE
- Columns: 6
- Constraints: 9
- Indexes: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('partner_voucher_usage_id_seq'::regclass)` |
| 2 | `voucher_id` | `integer(32,0)` | NO | `` |
| 3 | `partner_id` | `integer(32,0)` | NO | `` |
| 4 | `subscription_id` | `integer(32,0)` | YES | `` |
| 5 | `discount_amount` | `numeric(10,2)` | NO | `` |
| 6 | `used_at` | `timestamp with time zone` | NO | `now()` |

Constraints:
- `2200_31321_1_not_null` (CHECK): ``
- `2200_31321_2_not_null` (CHECK): ``
- `2200_31321_3_not_null` (CHECK): ``
- `2200_31321_5_not_null` (CHECK): ``
- `2200_31321_6_not_null` (CHECK): ``
- `partner_voucher_usage_partner_id_fkey` (FOREIGN KEY): `partner_id` → `partner_profiles.partner_id`
- `partner_voucher_usage_subscription_id_fkey` (FOREIGN KEY): `subscription_id` → `partner_subscriptions.subscription_id`
- `partner_voucher_usage_voucher_id_fkey` (FOREIGN KEY): `voucher_id` → `partner_vouchers.id`
- `partner_voucher_usage_pkey` (PRIMARY KEY): `id` → `partner_voucher_usage.id`

Indexes:
- `idx_partner_voucher_usage_partner`: `CREATE INDEX idx_partner_voucher_usage_partner ON public.partner_voucher_usage USING btree (partner_id)`
- `idx_partner_voucher_usage_voucher`: `CREATE INDEX idx_partner_voucher_usage_voucher ON public.partner_voucher_usage USING btree (voucher_id)`
- `partner_voucher_usage_pkey`: `CREATE UNIQUE INDEX partner_voucher_usage_pkey ON public.partner_voucher_usage USING btree (id)`

### `partner_vouchers`
- Relation type: BASE TABLE
- Columns: 15
- Constraints: 11
- Indexes: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('partner_vouchers_id_seq'::regclass)` |
| 2 | `code` | `character varying(50)` | NO | `` |
| 3 | `description` | `text` | YES | `` |
| 4 | `discount_type` | `character varying(20)` | NO | `'percentage'::character varying` |
| 5 | `discount_value` | `numeric(10,2)` | NO | `` |
| 6 | `applicable_tiers` | `ARRAY` | YES | `'{pro,ultra}'::text[]` |
| 7 | `max_uses` | `integer(32,0)` | YES | `` |
| 8 | `used_count` | `integer(32,0)` | NO | `0` |
| 9 | `min_amount` | `numeric(10,2)` | YES | `0` |
| 10 | `starts_at` | `timestamp with time zone` | YES | `now()` |
| 11 | `expires_at` | `timestamp with time zone` | YES | `` |
| 12 | `is_active` | `boolean` | NO | `true` |
| 13 | `created_by` | `integer(32,0)` | YES | `` |
| 14 | `created_at` | `timestamp with time zone` | NO | `now()` |
| 15 | `updated_at` | `timestamp with time zone` | NO | `now()` |

Constraints:
- `2200_31276_12_not_null` (CHECK): ``
- `2200_31276_14_not_null` (CHECK): ``
- `2200_31276_15_not_null` (CHECK): ``
- `2200_31276_1_not_null` (CHECK): ``
- `2200_31276_2_not_null` (CHECK): ``
- `2200_31276_4_not_null` (CHECK): ``
- `2200_31276_5_not_null` (CHECK): ``
- `2200_31276_8_not_null` (CHECK): ``
- `partner_vouchers_created_by_fkey` (FOREIGN KEY): `created_by` → `users.user_id`
- `partner_vouchers_pkey` (PRIMARY KEY): `id` → `partner_vouchers.id`
- `partner_vouchers_code_key` (UNIQUE): `code` → `partner_vouchers.code`

Indexes:
- `idx_partner_vouchers_code`: `CREATE INDEX idx_partner_vouchers_code ON public.partner_vouchers USING btree (code)`
- `partner_vouchers_code_key`: `CREATE UNIQUE INDEX partner_vouchers_code_key ON public.partner_vouchers USING btree (code)`
- `partner_vouchers_pkey`: `CREATE UNIQUE INDEX partner_vouchers_pkey ON public.partner_vouchers USING btree (id)`

### `payment_records`
- Relation type: BASE TABLE
- Comment: Lưu lịch sử giao dịch thanh toán qua PayOS
- Columns: 18
- Constraints: 8
- Indexes: 6

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('payment_records_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | YES | `` |
| 3 | `order_code` | `character varying(50)` | NO | `` |
| 4 | `amount` | `bigint(64,0)` | NO | `` |
| 5 | `description` | `character varying(500)` | YES | `` |
| 6 | `payment_status` | `character varying(50)` | YES | `'PENDING'::character varying` |
| 7 | `transaction_code` | `character varying(100)` | YES | `` |
| 8 | `payos_data` | `jsonb` | YES | `'{}'::jsonb` |
| 9 | `cancel_url` | `character varying(500)` | YES | `` |
| 10 | `return_url` | `character varying(500)` | YES | `` |
| 11 | `checkout_url` | `character varying(500)` | YES | `` |
| 12 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 13 | `updated_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 14 | `paid_at` | `timestamp without time zone` | YES | `` |
| 15 | `cancelled_at` | `timestamp without time zone` | YES | `` |
| 16 | `payment_type` | `character varying(50)` | YES | `'NAP_TIEN'::character varying` |
| 17 | `reference_id` | `integer(32,0)` | YES | `` |
| 18 | `reference_type` | `character varying(50)` | YES | `` |

Constraints:
- `2200_28694_1_not_null` (CHECK): ``
- `2200_28694_3_not_null` (CHECK): ``
- `2200_28694_4_not_null` (CHECK): ``
- `payment_records_payment_status_check` (CHECK): `` → `payment_records.payment_status`
- `payment_records_payment_type_check` (CHECK): `` → `payment_records.payment_type`
- `payment_records_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `payment_records_pkey` (PRIMARY KEY): `id` → `payment_records.id`
- `payment_records_order_code_key` (UNIQUE): `order_code` → `payment_records.order_code`

Indexes:
- `idx_payment_records_order_code`: `CREATE INDEX idx_payment_records_order_code ON public.payment_records USING btree (order_code)`
- `idx_payment_records_payment_type`: `CREATE INDEX idx_payment_records_payment_type ON public.payment_records USING btree (payment_type)`
- `idx_payment_records_status`: `CREATE INDEX idx_payment_records_status ON public.payment_records USING btree (payment_status, created_at DESC)`
- `idx_payment_records_user_id`: `CREATE INDEX idx_payment_records_user_id ON public.payment_records USING btree (user_id, created_at DESC)`
- `payment_records_order_code_key`: `CREATE UNIQUE INDEX payment_records_order_code_key ON public.payment_records USING btree (order_code)`
- `payment_records_pkey`: `CREATE UNIQUE INDEX payment_records_pkey ON public.payment_records USING btree (id)`

### `platform_configs`
- Relation type: BASE TABLE
- Comment: Stores platform credentials, cookies, and API configurations
- Columns: 19
- Constraints: 5
- Indexes: 5

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `config_id` | `integer(32,0)` | NO | `nextval('platform_configs_config_id_seq'::regclass)` |
| 2 | `platform` | `character varying(50)` | NO | `` |
| 3 | `display_name` | `character varying(100)` | NO | `` |
| 4 | `is_active` | `boolean` | YES | `true` |
| 5 | `api_key` | `text` | YES | `` |
| 6 | `api_secret` | `text` | YES | `` |
| 7 | `access_token` | `text` | YES | `` |
| 8 | `refresh_token` | `text` | YES | `` |
| 9 | `cookies` | `jsonb` | YES | `` |
| 10 | `extra_config` | `jsonb` | YES | `` |
| 11 | `commission_rate` | `numeric(5,2)` | YES | `0.00` |
| 12 | `cashback_rate` | `numeric(5,2)` | YES | `0.00` |
| 13 | `token_expires_at` | `timestamp without time zone` | YES | `` |
| 14 | `cookie_expires_at` | `timestamp without time zone` | YES | `` |
| 15 | `last_verified_at` | `timestamp without time zone` | YES | `` |
| 16 | `verification_status` | `character varying(20)` | YES | `'pending'::character varying` |
| 17 | `error_message` | `text` | YES | `` |
| 18 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 19 | `updated_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |

Constraints:
- `2200_16816_1_not_null` (CHECK): ``
- `2200_16816_2_not_null` (CHECK): ``
- `2200_16816_3_not_null` (CHECK): ``
- `platform_configs_pkey` (PRIMARY KEY): `config_id` → `platform_configs.config_id`
- `platform_configs_platform_key` (UNIQUE): `platform` → `platform_configs.platform`

Indexes:
- `idx_platform_configs_is_active`: `CREATE INDEX idx_platform_configs_is_active ON public.platform_configs USING btree (is_active)`
- `idx_platform_configs_platform`: `CREATE INDEX idx_platform_configs_platform ON public.platform_configs USING btree (platform)`
- `idx_platform_configs_verification_status`: `CREATE INDEX idx_platform_configs_verification_status ON public.platform_configs USING btree (verification_status)`
- `platform_configs_pkey`: `CREATE UNIQUE INDEX platform_configs_pkey ON public.platform_configs USING btree (config_id)`
- `platform_configs_platform_key`: `CREATE UNIQUE INDEX platform_configs_platform_key ON public.platform_configs USING btree (platform)`

### `poll_options`
- Relation type: BASE TABLE
- Comment: Các option cho poll
- Columns: 4
- Constraints: 5
- Indexes: 2

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('poll_options_id_seq'::regclass)` |
| 2 | `poll_id` | `integer(32,0)` | NO | `` |
| 3 | `option_text` | `character varying(255)` | NO | `` |
| 4 | `created_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_16828_1_not_null` (CHECK): ``
- `2200_16828_2_not_null` (CHECK): ``
- `2200_16828_3_not_null` (CHECK): ``
- `poll_options_poll_id_fkey` (FOREIGN KEY): `poll_id` → `polls.id`
- `poll_options_pkey` (PRIMARY KEY): `id` → `poll_options.id`

Indexes:
- `idx_poll_options_poll_id`: `CREATE INDEX idx_poll_options_poll_id ON public.poll_options USING btree (poll_id)`
- `poll_options_pkey`: `CREATE UNIQUE INDEX poll_options_pkey ON public.poll_options USING btree (id)`

### `poll_votes`
- Relation type: BASE TABLE
- Comment: Vote của users cho poll
- Columns: 5
- Constraints: 10
- Indexes: 5

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('poll_votes_id_seq'::regclass)` |
| 2 | `poll_id` | `integer(32,0)` | NO | `` |
| 3 | `option_id` | `integer(32,0)` | NO | `` |
| 4 | `user_id` | `integer(32,0)` | NO | `` |
| 5 | `created_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_16833_1_not_null` (CHECK): ``
- `2200_16833_2_not_null` (CHECK): ``
- `2200_16833_3_not_null` (CHECK): ``
- `2200_16833_4_not_null` (CHECK): ``
- `poll_votes_option_id_fkey` (FOREIGN KEY): `option_id` → `poll_options.id`
- `poll_votes_poll_id_fkey` (FOREIGN KEY): `poll_id` → `polls.id`
- `poll_votes_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `poll_votes_pkey` (PRIMARY KEY): `id` → `poll_votes.id`
- `poll_votes_poll_id_user_id_key` (UNIQUE): `poll_id, user_id` → `poll_votes.poll_id`
- `poll_votes_poll_id_user_id_key` (UNIQUE): `poll_id, user_id` → `poll_votes.user_id`

Indexes:
- `idx_poll_votes_option_id`: `CREATE INDEX idx_poll_votes_option_id ON public.poll_votes USING btree (option_id)`
- `idx_poll_votes_poll_id`: `CREATE INDEX idx_poll_votes_poll_id ON public.poll_votes USING btree (poll_id)`
- `idx_poll_votes_user_id`: `CREATE INDEX idx_poll_votes_user_id ON public.poll_votes USING btree (user_id)`
- `poll_votes_pkey`: `CREATE UNIQUE INDEX poll_votes_pkey ON public.poll_votes USING btree (id)`
- `poll_votes_poll_id_user_id_key`: `CREATE UNIQUE INDEX poll_votes_poll_id_user_id_key ON public.poll_votes USING btree (poll_id, user_id)`

### `polls`
- Relation type: BASE TABLE
- Comment: Bảng lưu thông tin poll (liên kết 1:1 với posts)
- Columns: 5
- Constraints: 6
- Indexes: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('polls_id_seq'::regclass)` |
| 2 | `post_id` | `integer(32,0)` | NO | `` |
| 3 | `question` | `text` | NO | `` |
| 4 | `expires_at` | `timestamp without time zone` | YES | `` |
| 5 | `created_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_16838_1_not_null` (CHECK): ``
- `2200_16838_2_not_null` (CHECK): ``
- `2200_16838_3_not_null` (CHECK): ``
- `polls_post_id_fkey` (FOREIGN KEY): `post_id` → `posts.id`
- `polls_pkey` (PRIMARY KEY): `id` → `polls.id`
- `polls_post_id_key` (UNIQUE): `post_id` → `polls.post_id`

Indexes:
- `idx_polls_post_id`: `CREATE INDEX idx_polls_post_id ON public.polls USING btree (post_id)`
- `polls_pkey`: `CREATE UNIQUE INDEX polls_pkey ON public.polls USING btree (id)`
- `polls_post_id_key`: `CREATE UNIQUE INDEX polls_post_id_key ON public.polls USING btree (post_id)`

### `post_comments`
- Relation type: BASE TABLE
- Comment: Comment của users cho post (support nested)
- Columns: 7
- Constraints: 8
- Indexes: 5

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('post_comments_id_seq'::regclass)` |
| 2 | `post_id` | `integer(32,0)` | NO | `` |
| 3 | `user_id` | `integer(32,0)` | NO | `` |
| 4 | `parent_id` | `integer(32,0)` | YES | `` |
| 5 | `content` | `text` | NO | `` |
| 6 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 7 | `updated_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_16845_1_not_null` (CHECK): ``
- `2200_16845_2_not_null` (CHECK): ``
- `2200_16845_3_not_null` (CHECK): ``
- `2200_16845_5_not_null` (CHECK): ``
- `post_comments_parent_id_fkey` (FOREIGN KEY): `parent_id` → `post_comments.id`
- `post_comments_post_id_fkey` (FOREIGN KEY): `post_id` → `posts.id`
- `post_comments_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `post_comments_pkey` (PRIMARY KEY): `id` → `post_comments.id`

Indexes:
- `idx_post_comments_created_at`: `CREATE INDEX idx_post_comments_created_at ON public.post_comments USING btree (created_at DESC)`
- `idx_post_comments_parent_id`: `CREATE INDEX idx_post_comments_parent_id ON public.post_comments USING btree (parent_id)`
- `idx_post_comments_post_id`: `CREATE INDEX idx_post_comments_post_id ON public.post_comments USING btree (post_id)`
- `idx_post_comments_user_id`: `CREATE INDEX idx_post_comments_user_id ON public.post_comments USING btree (user_id)`
- `post_comments_pkey`: `CREATE UNIQUE INDEX post_comments_pkey ON public.post_comments USING btree (id)`

### `post_likes`
- Relation type: BASE TABLE
- Comment: Like của users cho post
- Columns: 4
- Constraints: 8
- Indexes: 4

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('post_likes_id_seq'::regclass)` |
| 2 | `post_id` | `integer(32,0)` | NO | `` |
| 3 | `user_id` | `integer(32,0)` | NO | `` |
| 4 | `created_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_16853_1_not_null` (CHECK): ``
- `2200_16853_2_not_null` (CHECK): ``
- `2200_16853_3_not_null` (CHECK): ``
- `post_likes_post_id_fkey` (FOREIGN KEY): `post_id` → `posts.id`
- `post_likes_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `post_likes_pkey` (PRIMARY KEY): `id` → `post_likes.id`
- `post_likes_post_id_user_id_key` (UNIQUE): `post_id, user_id` → `post_likes.post_id`
- `post_likes_post_id_user_id_key` (UNIQUE): `post_id, user_id` → `post_likes.user_id`

Indexes:
- `idx_post_likes_post_id`: `CREATE INDEX idx_post_likes_post_id ON public.post_likes USING btree (post_id)`
- `idx_post_likes_user_id`: `CREATE INDEX idx_post_likes_user_id ON public.post_likes USING btree (user_id)`
- `post_likes_pkey`: `CREATE UNIQUE INDEX post_likes_pkey ON public.post_likes USING btree (id)`
- `post_likes_post_id_user_id_key`: `CREATE UNIQUE INDEX post_likes_post_id_user_id_key ON public.post_likes USING btree (post_id, user_id)`

### `post_media`
- Relation type: BASE TABLE
- Columns: 8
- Constraints: 9
- Indexes: 2

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('post_media_id_seq'::regclass)` |
| 2 | `post_id` | `integer(32,0)` | NO | `` |
| 3 | `type` | `character varying(20)` | NO | `'image'::character varying` |
| 4 | `url` | `text` | NO | `` |
| 5 | `provider` | `character varying(30)` | YES | `` |
| 6 | `sort_order` | `integer(32,0)` | NO | `0` |
| 7 | `metadata` | `jsonb` | NO | `'{}'::jsonb` |
| 8 | `created_at` | `timestamp without time zone` | NO | `now()` |

Constraints:
- `2200_212082_1_not_null` (CHECK): ``
- `2200_212082_2_not_null` (CHECK): ``
- `2200_212082_3_not_null` (CHECK): ``
- `2200_212082_4_not_null` (CHECK): ``
- `2200_212082_6_not_null` (CHECK): ``
- `2200_212082_7_not_null` (CHECK): ``
- `2200_212082_8_not_null` (CHECK): ``
- `post_media_post_id_fkey` (FOREIGN KEY): `post_id` → `posts.id`
- `post_media_pkey` (PRIMARY KEY): `id` → `post_media.id`

Indexes:
- `idx_post_media_post_sort`: `CREATE INDEX idx_post_media_post_sort ON public.post_media USING btree (post_id, sort_order)`
- `post_media_pkey`: `CREATE UNIQUE INDEX post_media_pkey ON public.post_media USING btree (id)`

### `posts`
- Relation type: BASE TABLE
- Comment: Bảng lưu bài đăng từ employee/bot
- Columns: 17
- Constraints: 5
- Indexes: 8

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('posts_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `content` | `text` | YES | `` |
| 4 | `image_url` | `text` | YES | `` |
| 5 | `video_url` | `text` | YES | `` |
| 6 | `post_type` | `character varying(20)` | NO | `` |
| 7 | `is_published` | `boolean` | YES | `true` |
| 8 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 9 | `updated_at` | `timestamp without time zone` | YES | `now()` |
| 10 | `is_pinned` | `boolean` | YES | `false` |
| 11 | `tags` | `jsonb` | YES | `'[]'::jsonb` |
| 12 | `share_payload_url` | `text` | YES | `` |
| 13 | `share_page_url` | `text` | YES | `` |
| 14 | `share_generated_at` | `timestamp without time zone` | YES | `` |
| 15 | `source` | `character varying(50)` | YES | `` |
| 16 | `product_name` | `text` | YES | `` |
| 17 | `product_key` | `character varying(180)` | YES | `` |

Constraints:
- `2200_16858_1_not_null` (CHECK): ``
- `2200_16858_2_not_null` (CHECK): ``
- `2200_16858_6_not_null` (CHECK): ``
- `posts_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `posts_pkey` (PRIMARY KEY): `id` → `posts.id`

Indexes:
- `idx_posts_created_at`: `CREATE INDEX idx_posts_created_at ON public.posts USING btree (created_at DESC)`
- `idx_posts_is_published`: `CREATE INDEX idx_posts_is_published ON public.posts USING btree (is_published)`
- `idx_posts_pinned`: `CREATE INDEX idx_posts_pinned ON public.posts USING btree (is_pinned) WHERE (is_pinned = true)`
- `idx_posts_product_key_created_at`: `CREATE INDEX idx_posts_product_key_created_at ON public.posts USING btree (product_key, created_at DESC) WHERE (product_key IS NOT NULL)`
- `idx_posts_tags`: `CREATE INDEX idx_posts_tags ON public.posts USING gin (tags)`
- `idx_posts_user_id`: `CREATE INDEX idx_posts_user_id ON public.posts USING btree (user_id)`
- `idx_posts_webhook_recent_created_at`: `CREATE INDEX idx_posts_webhook_recent_created_at ON public.posts USING btree (created_at DESC) WHERE (((source)::text = 'webhook'::text) AND (is_published = true))`
- `posts_pkey`: `CREATE UNIQUE INDEX posts_pkey ON public.posts USING btree (id)`

### `price_alerts`
- Relation type: BASE TABLE
- Comment: User price drop alerts for tracked products
- Columns: 16
- Constraints: 12
- Indexes: 4

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('price_alerts_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `product_price_history_id` | `integer(32,0)` | YES | `` |
| 4 | `platform` | `character varying(50)` | NO | `'shopee'::character varying` |
| 5 | `product_url` | `text` | NO | `` |
| 6 | `product_name` | `character varying(500)` | YES | `` |
| 7 | `product_image` | `text` | YES | `` |
| 8 | `current_price_at_creation` | `numeric(15,2)` | NO | `0` |
| 9 | `target_price` | `numeric(15,2)` | NO | `` |
| 10 | `is_active` | `boolean` | NO | `true` |
| 11 | `is_triggered` | `boolean` | NO | `false` |
| 12 | `triggered_price` | `numeric(15,2)` | YES | `` |
| 13 | `triggered_at` | `timestamp without time zone` | YES | `` |
| 14 | `notification_sent` | `boolean` | NO | `false` |
| 15 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 16 | `updated_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_18273_10_not_null` (CHECK): ``
- `2200_18273_11_not_null` (CHECK): ``
- `2200_18273_14_not_null` (CHECK): ``
- `2200_18273_1_not_null` (CHECK): ``
- `2200_18273_2_not_null` (CHECK): ``
- `2200_18273_4_not_null` (CHECK): ``
- `2200_18273_5_not_null` (CHECK): ``
- `2200_18273_8_not_null` (CHECK): ``
- `2200_18273_9_not_null` (CHECK): ``
- `price_alerts_product_price_history_id_fkey` (FOREIGN KEY): `product_price_history_id` → `product_price_history.id`
- `price_alerts_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `price_alerts_pkey` (PRIMARY KEY): `id` → `price_alerts.id`

Indexes:
- `idx_price_alerts_active`: `CREATE INDEX idx_price_alerts_active ON public.price_alerts USING btree (is_active) WHERE (is_active = true)`
- `idx_price_alerts_product`: `CREATE INDEX idx_price_alerts_product ON public.price_alerts USING btree (product_price_history_id)`
- `idx_price_alerts_user_id`: `CREATE INDEX idx_price_alerts_user_id ON public.price_alerts USING btree (user_id)`
- `price_alerts_pkey`: `CREATE UNIQUE INDEX price_alerts_pkey ON public.price_alerts USING btree (id)`

### `product_price_history`
- Relation type: BASE TABLE
- Comment: Cached product price history from external APIs
- Columns: 19
- Constraints: 7
- Indexes: 6

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('product_price_history_id_seq'::regclass)` |
| 2 | `platform` | `character varying(50)` | NO | `'shopee'::character varying` |
| 3 | `shop_id` | `bigint(64,0)` | YES | `` |
| 4 | `item_id` | `bigint(64,0)` | YES | `` |
| 5 | `product_name` | `character varying(500)` | YES | `` |
| 6 | `product_url` | `text` | YES | `` |
| 7 | `product_image` | `text` | YES | `` |
| 8 | `current_price` | `numeric(15,2)` | NO | `0` |
| 9 | `original_price` | `numeric(15,2)` | YES | `` |
| 10 | `lowest_price` | `numeric(15,2)` | YES | `` |
| 11 | `highest_price` | `numeric(15,2)` | YES | `` |
| 12 | `price_data` | `jsonb` | YES | `'[]'::jsonb` |
| 13 | `shop_location` | `character varying(100)` | YES | `` |
| 14 | `rating` | `numeric(3,2)` | YES | `` |
| 15 | `sold` | `integer(32,0)` | YES | `0` |
| 16 | `lookup_count` | `integer(32,0)` | YES | `1` |
| 17 | `last_checked_at` | `timestamp without time zone` | YES | `now()` |
| 18 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 19 | `updated_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_18250_1_not_null` (CHECK): ``
- `2200_18250_2_not_null` (CHECK): ``
- `2200_18250_8_not_null` (CHECK): ``
- `product_price_history_pkey` (PRIMARY KEY): `id` → `product_price_history.id`
- `product_price_history_platform_shop_id_item_id_key` (UNIQUE): `platform, shop_id, item_id` → `product_price_history.item_id`
- `product_price_history_platform_shop_id_item_id_key` (UNIQUE): `platform, shop_id, item_id` → `product_price_history.platform`
- `product_price_history_platform_shop_id_item_id_key` (UNIQUE): `platform, shop_id, item_id` → `product_price_history.shop_id`

Indexes:
- `idx_price_history_last_checked`: `CREATE INDEX idx_price_history_last_checked ON public.product_price_history USING btree (last_checked_at)`
- `idx_price_history_lookup_count`: `CREATE INDEX idx_price_history_lookup_count ON public.product_price_history USING btree (lookup_count DESC)`
- `idx_price_history_platform_item`: `CREATE INDEX idx_price_history_platform_item ON public.product_price_history USING btree (platform, shop_id, item_id)`
- `idx_price_history_product_url`: `CREATE INDEX idx_price_history_product_url ON public.product_price_history USING btree (product_url)`
- `product_price_history_pkey`: `CREATE UNIQUE INDEX product_price_history_pkey ON public.product_price_history USING btree (id)`
- `product_price_history_platform_shop_id_item_id_key`: `CREATE UNIQUE INDEX product_price_history_platform_shop_id_item_id_key ON public.product_price_history USING btree (platform, shop_id, item_id)`

### `rank_configs`
- Relation type: BASE TABLE
- Columns: 23
- Constraints: 6
- Indexes: 4
- Triggers: 1

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('rank_configs_id_seq'::regclass)` |
| 2 | `code` | `character varying(50)` | NO | `` |
| 3 | `name` | `character varying(100)` | NO | `` |
| 4 | `name_vi` | `character varying(100)` | NO | `` |
| 5 | `min_orders` | `integer(32,0)` | YES | `0` |
| 6 | `cashback_min_percent` | `numeric(5,2)` | YES | `18.00` |
| 7 | `cashback_max_percent` | `numeric(5,2)` | YES | `28.00` |
| 8 | `cashback_weight_low` | `numeric(5,2)` | YES | `18.00` |
| 9 | `cashback_weight_high` | `numeric(5,2)` | YES | `23.00` |
| 10 | `weight_factor` | `numeric(3,2)` | YES | `0.70` |
| 11 | `badge_color` | `character varying(20)` | YES | `'#A0522D'::character varying` |
| 12 | `badge_icon` | `character varying(10)` | YES | `'🟤'::character varying` |
| 13 | `avg_cashback` | `numeric(5,2)` | YES | `20.00` |
| 14 | `company_retention` | `numeric(5,2)` | YES | `80.00` |
| 15 | `cashback_bonus` | `numeric(5,2)` | YES | `0.00` |
| 16 | `is_active` | `boolean` | YES | `true` |
| 17 | `sort_order` | `integer(32,0)` | YES | `0` |
| 18 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 19 | `updated_at` | `timestamp without time zone` | YES | `now()` |
| 20 | `color_hex` | `character varying(20)` | YES | `'#A0522D'::character varying` |
| 21 | `daily_withdrawal_limit` | `numeric(12,2)` | YES | `0` |
| 22 | `monthly_withdrawal_limit` | `numeric(12,2)` | YES | `0` |
| 23 | `max_withdrawal_per_request` | `numeric(12,2)` | YES | `0` |

Constraints:
- `2200_16867_1_not_null` (CHECK): ``
- `2200_16867_2_not_null` (CHECK): ``
- `2200_16867_3_not_null` (CHECK): ``
- `2200_16867_4_not_null` (CHECK): ``
- `rank_configs_pkey` (PRIMARY KEY): `id` → `rank_configs.id`
- `rank_configs_code_key` (UNIQUE): `code` → `rank_configs.code`

Indexes:
- `idx_rank_configs_code`: `CREATE INDEX idx_rank_configs_code ON public.rank_configs USING btree (code)`
- `idx_rank_configs_min_orders`: `CREATE INDEX idx_rank_configs_min_orders ON public.rank_configs USING btree (min_orders)`
- `rank_configs_code_key`: `CREATE UNIQUE INDEX rank_configs_code_key ON public.rank_configs USING btree (code)`
- `rank_configs_pkey`: `CREATE UNIQUE INDEX rank_configs_pkey ON public.rank_configs USING btree (id)`

Triggers:
- `trigger_rank_configs_updated_at`: BEFORE UPDATE — `EXECUTE FUNCTION update_rank_configs_updated_at()`

### `referral_earnings`
- Relation type: BASE TABLE
- Columns: 10
- Constraints: 9
- Indexes: 4

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `referral_earning_id` | `integer(32,0)` | NO | `nextval('referral_earnings_referral_earning_id_seq'::regclass)` |
| 2 | `referrer_id` | `integer(32,0)` | NO | `` |
| 3 | `referred_user_id` | `integer(32,0)` | NO | `` |
| 4 | `bonus_amount` | `numeric(10,2)` | NO | `` |
| 5 | `status` | `character varying(20)` | YES | `'pending'::character varying` |
| 6 | `earned_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 7 | `paid_at` | `timestamp without time zone` | YES | `` |
| 8 | `transaction_id` | `integer(32,0)` | YES | `` |
| 9 | `source_cashback_amount` | `numeric(10,2)` | YES | `` |
| 10 | `commission_rate` | `numeric(5,2)` | YES | `5.00` |

Constraints:
- `2200_16887_1_not_null` (CHECK): ``
- `2200_16887_2_not_null` (CHECK): ``
- `2200_16887_3_not_null` (CHECK): ``
- `2200_16887_4_not_null` (CHECK): ``
- `referral_earnings_status_check` (CHECK): `` → `referral_earnings.status`
- `referral_earnings_referred_user_id_fkey` (FOREIGN KEY): `referred_user_id` → `users.user_id`
- `referral_earnings_referrer_id_fkey` (FOREIGN KEY): `referrer_id` → `users.user_id`
- `referral_earnings_transaction_id_fkey` (FOREIGN KEY): `transaction_id` → `cashback_transactions.transaction_id`
- `referral_earnings_pkey` (PRIMARY KEY): `referral_earning_id` → `referral_earnings.referral_earning_id`

Indexes:
- `idx_referral_referred`: `CREATE INDEX idx_referral_referred ON public.referral_earnings USING btree (referred_user_id)`
- `idx_referral_referrer`: `CREATE INDEX idx_referral_referrer ON public.referral_earnings USING btree (referrer_id)`
- `idx_referral_transaction`: `CREATE INDEX idx_referral_transaction ON public.referral_earnings USING btree (transaction_id)`
- `referral_earnings_pkey`: `CREATE UNIQUE INDEX referral_earnings_pkey ON public.referral_earnings USING btree (referral_earning_id)`

### `referral_tiers`
- Relation type: BASE TABLE
- Comment: Cấp bậc giới thiệu — commission rate theo hiệu suất
- Columns: 14
- Constraints: 11
- Indexes: 2

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('referral_tiers_id_seq'::regclass)` |
| 2 | `name` | `character varying(100)` | NO | `` |
| 3 | `description` | `text` | YES | `` |
| 4 | `min_referrals` | `integer(32,0)` | NO | `0` |
| 5 | `min_total_earnings` | `numeric(12,2)` | YES | `0` |
| 6 | `commission_rate` | `numeric(5,2)` | NO | `5.00` |
| 7 | `bonus_xu` | `integer(32,0)` | NO | `0` |
| 8 | `validity_days` | `integer(32,0)` | NO | `30` |
| 9 | `icon` | `character varying(50)` | YES | `` |
| 10 | `color` | `character varying(20)` | YES | `` |
| 11 | `sort_order` | `integer(32,0)` | NO | `0` |
| 12 | `is_active` | `boolean` | NO | `true` |
| 13 | `created_at` | `timestamp without time zone` | NO | `now()` |
| 14 | `updated_at` | `timestamp without time zone` | NO | `now()` |

Constraints:
- `2200_18548_11_not_null` (CHECK): ``
- `2200_18548_12_not_null` (CHECK): ``
- `2200_18548_13_not_null` (CHECK): ``
- `2200_18548_14_not_null` (CHECK): ``
- `2200_18548_1_not_null` (CHECK): ``
- `2200_18548_2_not_null` (CHECK): ``
- `2200_18548_4_not_null` (CHECK): ``
- `2200_18548_6_not_null` (CHECK): ``
- `2200_18548_7_not_null` (CHECK): ``
- `2200_18548_8_not_null` (CHECK): ``
- `referral_tiers_pkey` (PRIMARY KEY): `id` → `referral_tiers.id`

Indexes:
- `idx_referral_tiers_active`: `CREATE INDEX idx_referral_tiers_active ON public.referral_tiers USING btree (is_active, sort_order) WHERE (is_active = true)`
- `referral_tiers_pkey`: `CREATE UNIQUE INDEX referral_tiers_pkey ON public.referral_tiers USING btree (id)`

### `reward_redemptions`
- Relation type: BASE TABLE
- Columns: 13
- Constraints: 10
- Indexes: 4

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('reward_redemptions_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `reward_id` | `integer(32,0)` | NO | `` |
| 4 | `coin_spent` | `bigint(64,0)` | NO | `` |
| 5 | `vnd_value` | `numeric(12,2)` | NO | `` |
| 6 | `status` | `character varying(20)` | NO | `'pending'::character varying` |
| 7 | `voucher_code` | `character varying(100)` | YES | `` |
| 8 | `voucher_expires_at` | `timestamp without time zone` | YES | `` |
| 9 | `note` | `text` | YES | `` |
| 10 | `admin_note` | `text` | YES | `` |
| 11 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 12 | `updated_at` | `timestamp without time zone` | YES | `now()` |
| 13 | `delivered_at` | `timestamp without time zone` | YES | `` |

Constraints:
- `2200_16895_1_not_null` (CHECK): ``
- `2200_16895_2_not_null` (CHECK): ``
- `2200_16895_3_not_null` (CHECK): ``
- `2200_16895_4_not_null` (CHECK): ``
- `2200_16895_5_not_null` (CHECK): ``
- `2200_16895_6_not_null` (CHECK): ``
- `reward_redemptions_status_check` (CHECK): `` → `reward_redemptions.status`
- `reward_redemptions_reward_id_fkey` (FOREIGN KEY): `reward_id` → `rewards.id`
- `reward_redemptions_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `reward_redemptions_pkey` (PRIMARY KEY): `id` → `reward_redemptions.id`

Indexes:
- `idx_reward_redemptions_created_at`: `CREATE INDEX idx_reward_redemptions_created_at ON public.reward_redemptions USING btree (created_at DESC)`
- `idx_reward_redemptions_status`: `CREATE INDEX idx_reward_redemptions_status ON public.reward_redemptions USING btree (status)`
- `idx_reward_redemptions_user_id`: `CREATE INDEX idx_reward_redemptions_user_id ON public.reward_redemptions USING btree (user_id)`
- `reward_redemptions_pkey`: `CREATE UNIQUE INDEX reward_redemptions_pkey ON public.reward_redemptions USING btree (id)`

### `rewards`
- Relation type: BASE TABLE
- Columns: 17
- Constraints: 7
- Indexes: 4

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('rewards_id_seq'::regclass)` |
| 2 | `name` | `character varying(200)` | NO | `` |
| 3 | `description` | `text` | YES | `` |
| 4 | `image_url` | `character varying(500)` | YES | `` |
| 5 | `type` | `character varying(30)` | NO | `` |
| 6 | `vnd_value` | `numeric(12,2)` | NO | `` |
| 7 | `coin_cost` | `bigint(64,0)` | NO | `` |
| 8 | `stock` | `integer(32,0)` | YES | `'-1'::integer` |
| 9 | `redeemed_count` | `integer(32,0)` | YES | `0` |
| 10 | `limit_per_user` | `integer(32,0)` | YES | `` |
| 11 | `valid_from` | `timestamp without time zone` | YES | `now()` |
| 12 | `valid_until` | `timestamp without time zone` | YES | `` |
| 13 | `is_active` | `boolean` | YES | `true` |
| 14 | `is_featured` | `boolean` | YES | `false` |
| 15 | `sort_order` | `integer(32,0)` | YES | `0` |
| 16 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 17 | `updated_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_16905_1_not_null` (CHECK): ``
- `2200_16905_2_not_null` (CHECK): ``
- `2200_16905_5_not_null` (CHECK): ``
- `2200_16905_6_not_null` (CHECK): ``
- `2200_16905_7_not_null` (CHECK): ``
- `rewards_type_check` (CHECK): `` → `rewards.type`
- `rewards_pkey` (PRIMARY KEY): `id` → `rewards.id`

Indexes:
- `idx_rewards_active`: `CREATE INDEX idx_rewards_active ON public.rewards USING btree (is_active, valid_from, valid_until)`
- `idx_rewards_featured`: `CREATE INDEX idx_rewards_featured ON public.rewards USING btree (is_featured, sort_order)`
- `idx_rewards_type`: `CREATE INDEX idx_rewards_type ON public.rewards USING btree (type)`
- `rewards_pkey`: `CREATE UNIQUE INDEX rewards_pkey ON public.rewards USING btree (id)`

### `saved_products`
- Relation type: BASE TABLE
- Columns: 13
- Constraints: 6
- Indexes: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('saved_products_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `name` | `character varying(255)` | YES | `` |
| 4 | `platform` | `character varying(50)` | NO | `` |
| 5 | `product_url` | `text` | NO | `` |
| 6 | `affiliate_url` | `text` | YES | `` |
| 7 | `short_url` | `character varying(500)` | YES | `` |
| 8 | `image_url` | `text` | YES | `` |
| 9 | `price` | `numeric(15,2)` | YES | `` |
| 10 | `shop_name` | `character varying(255)` | YES | `` |
| 11 | `product_id` | `character varying(100)` | YES | `` |
| 12 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 13 | `updated_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_16920_1_not_null` (CHECK): ``
- `2200_16920_2_not_null` (CHECK): ``
- `2200_16920_4_not_null` (CHECK): ``
- `2200_16920_5_not_null` (CHECK): ``
- `saved_products_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `saved_products_pkey` (PRIMARY KEY): `id` → `saved_products.id`

Indexes:
- `idx_saved_products_platform`: `CREATE INDEX idx_saved_products_platform ON public.saved_products USING btree (platform)`
- `idx_saved_products_user_id`: `CREATE INDEX idx_saved_products_user_id ON public.saved_products USING btree (user_id)`
- `saved_products_pkey`: `CREATE UNIQUE INDEX saved_products_pkey ON public.saved_products USING btree (id)`

### `security_alerts`
- Relation type: BASE TABLE
- Columns: 11
- Constraints: 6
- Indexes: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('security_alerts_id_seq'::regclass)` |
| 2 | `alert_type` | `character varying(50)` | NO | `` |
| 3 | `severity` | `character varying(20)` | NO | `` |
| 4 | `title` | `character varying(255)` | NO | `` |
| 5 | `description` | `text` | YES | `` |
| 6 | `metadata` | `jsonb` | YES | `'{}'::jsonb` |
| 7 | `is_read` | `boolean` | YES | `false` |
| 8 | `is_resolved` | `boolean` | YES | `false` |
| 9 | `resolved_by` | `integer(32,0)` | YES | `` |
| 10 | `resolved_at` | `timestamp without time zone` | YES | `` |
| 11 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |

Constraints:
- `2200_28135_1_not_null` (CHECK): ``
- `2200_28135_2_not_null` (CHECK): ``
- `2200_28135_3_not_null` (CHECK): ``
- `2200_28135_4_not_null` (CHECK): ``
- `security_alerts_resolved_by_fkey` (FOREIGN KEY): `resolved_by` → `users.user_id`
- `security_alerts_pkey` (PRIMARY KEY): `id` → `security_alerts.id`

Indexes:
- `idx_security_alerts_severity`: `CREATE INDEX idx_security_alerts_severity ON public.security_alerts USING btree (severity, is_resolved, created_at DESC)`
- `idx_security_alerts_unread`: `CREATE INDEX idx_security_alerts_unread ON public.security_alerts USING btree (is_read, created_at DESC)`
- `security_alerts_pkey`: `CREATE UNIQUE INDEX security_alerts_pkey ON public.security_alerts USING btree (id)`

### `security_events`
- Relation type: BASE TABLE
- Columns: 12
- Constraints: 5
- Indexes: 5
- Triggers: 2

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('security_events_id_seq'::regclass)` |
| 2 | `event_type` | `character varying(50)` | NO | `` |
| 3 | `severity` | `character varying(20)` | YES | `'medium'::character varying` |
| 4 | `user_id` | `integer(32,0)` | YES | `` |
| 5 | `ip_address` | `character varying(45)` | YES | `` |
| 6 | `user_agent` | `text` | YES | `` |
| 7 | `details` | `jsonb` | YES | `'{}'::jsonb` |
| 8 | `action_taken` | `character varying(100)` | YES | `` |
| 9 | `resolved` | `boolean` | YES | `false` |
| 10 | `resolved_at` | `timestamp without time zone` | YES | `` |
| 11 | `resolved_by` | `integer(32,0)` | YES | `` |
| 12 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |

Constraints:
- `2200_28044_1_not_null` (CHECK): ``
- `2200_28044_2_not_null` (CHECK): ``
- `security_events_resolved_by_fkey` (FOREIGN KEY): `resolved_by` → `users.user_id`
- `security_events_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `security_events_pkey` (PRIMARY KEY): `id` → `security_events.id`

Indexes:
- `idx_security_events_ip`: `CREATE INDEX idx_security_events_ip ON public.security_events USING btree (ip_address, created_at DESC)`
- `idx_security_events_severity`: `CREATE INDEX idx_security_events_severity ON public.security_events USING btree (severity, resolved, created_at DESC)`
- `idx_security_events_type`: `CREATE INDEX idx_security_events_type ON public.security_events USING btree (event_type, created_at DESC)`
- `idx_security_events_user`: `CREATE INDEX idx_security_events_user ON public.security_events USING btree (user_id, created_at DESC)`
- `security_events_pkey`: `CREATE UNIQUE INDEX security_events_pkey ON public.security_events USING btree (id)`

Triggers:
- `trigger_create_security_alert`: AFTER INSERT — `EXECUTE FUNCTION create_security_alert()`
- `trigger_create_security_alert`: AFTER UPDATE — `EXECUTE FUNCTION create_security_alert()`

### `share_deal_conversions`
- Relation type: BASE TABLE
- Comment: Successful conversions from share links with fraud check
- Columns: 37
- Constraints: 10
- Indexes: 8
- Triggers: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('share_deal_conversions_id_seq'::regclass)` |
| 2 | `share_deal_id` | `integer(32,0)` | NO | `` |
| 3 | `checkout_id` | `character varying(50)` | YES | `` |
| 4 | `order_id` | `character varying(50)` | YES | `` |
| 5 | `order_sn` | `character varying(50)` | YES | `` |
| 6 | `order_platform` | `character varying(20)` | NO | `'shopee'::character varying` |
| 7 | `order_item_id` | `bigint(64,0)` | YES | `` |
| 8 | `order_shop_id` | `bigint(64,0)` | YES | `` |
| 9 | `order_model_id` | `bigint(64,0)` | YES | `` |
| 10 | `item_name` | `character varying(500)` | YES | `` |
| 11 | `item_price` | `numeric(15,2)` | YES | `` |
| 12 | `actual_amount` | `numeric(15,2)` | YES | `` |
| 13 | `quantity` | `integer(32,0)` | YES | `1` |
| 14 | `item_commission` | `numeric(15,2)` | YES | `` |
| 15 | `buyer_user_id` | `integer(32,0)` | YES | `` |
| 16 | `buyer_cashback_vnd` | `numeric(15,2)` | YES | `` |
| 17 | `sharer_bonus_vnd` | `numeric(15,2)` | YES | `` |
| 18 | `sharer_bonus_xu` | `integer(32,0)` | YES | `` |
| 19 | `bonus_rate` | `numeric(5,2)` | YES | `10.00` |
| 20 | `fraud_score` | `integer(32,0)` | YES | `0` |
| 21 | `fraud_flags` | `ARRAY` | YES | `` |
| 22 | `fraud_details` | `jsonb` | YES | `` |
| 23 | `matched_click_id` | `integer(32,0)` | YES | `` |
| 24 | `click_ip` | `character varying(45)` | YES | `` |
| 25 | `click_country` | `character varying(5)` | YES | `` |
| 26 | `click_city` | `character varying(100)` | YES | `` |
| 27 | `click_ua` | `text` | YES | `` |
| 28 | `click_time` | `timestamp without time zone` | YES | `` |
| 29 | `status` | `character varying(20)` | YES | `'pending'::character varying` |
| 30 | `status_reason` | `text` | YES | `` |
| 31 | `reviewed_by` | `integer(32,0)` | YES | `` |
| 32 | `reviewed_at` | `timestamp without time zone` | YES | `` |
| 33 | `order_time` | `timestamp without time zone` | YES | `` |
| 34 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 35 | `updated_at` | `timestamp without time zone` | YES | `now()` |
| 36 | `click_fingerprint` | `character varying(50)` | YES | `` |
| 37 | `click_fp_confidence` | `integer(32,0)` | YES | `0` |

Constraints:
- `2200_16928_1_not_null` (CHECK): ``
- `2200_16928_2_not_null` (CHECK): ``
- `2200_16928_6_not_null` (CHECK): ``
- `share_deal_conversions_buyer_user_id_fkey` (FOREIGN KEY): `buyer_user_id` → `users.user_id`
- `share_deal_conversions_reviewed_by_fkey` (FOREIGN KEY): `reviewed_by` → `users.user_id`
- `share_deal_conversions_share_deal_id_fkey` (FOREIGN KEY): `share_deal_id` → `share_deals.id`
- `share_deal_conversions_pkey` (PRIMARY KEY): `id` → `share_deal_conversions.id`
- `share_deal_conversions_order_id_order_platform_order_item_i_key` (UNIQUE): `order_id, order_platform, order_item_id` → `share_deal_conversions.order_id`
- `share_deal_conversions_order_id_order_platform_order_item_i_key` (UNIQUE): `order_id, order_platform, order_item_id` → `share_deal_conversions.order_item_id`
- `share_deal_conversions_order_id_order_platform_order_item_i_key` (UNIQUE): `order_id, order_platform, order_item_id` → `share_deal_conversions.order_platform`

Indexes:
- `idx_conversions_created`: `CREATE INDEX idx_conversions_created ON public.share_deal_conversions USING btree (created_at)`
- `idx_conversions_fraud`: `CREATE INDEX idx_conversions_fraud ON public.share_deal_conversions USING btree (fraud_score)`
- `idx_conversions_order`: `CREATE INDEX idx_conversions_order ON public.share_deal_conversions USING btree (order_id, order_platform)`
- `idx_conversions_share_deal`: `CREATE INDEX idx_conversions_share_deal ON public.share_deal_conversions USING btree (share_deal_id)`
- `idx_conversions_status`: `CREATE INDEX idx_conversions_status ON public.share_deal_conversions USING btree (status)`
- `idx_share_deal_conversions_fingerprint`: `CREATE INDEX idx_share_deal_conversions_fingerprint ON public.share_deal_conversions USING btree (click_fingerprint) WHERE (click_fingerprint IS NOT NULL)`
- `share_deal_conversions_order_id_order_platform_order_item_i_key`: `CREATE UNIQUE INDEX share_deal_conversions_order_id_order_platform_order_item_i_key ON public.share_deal_conversions USING btree (order_id, order_platform, order_item_id)`
- `share_deal_conversions_pkey`: `CREATE UNIQUE INDEX share_deal_conversions_pkey ON public.share_deal_conversions USING btree (id)`

Triggers:
- `trigger_conversions_timestamp`: BEFORE UPDATE — `EXECUTE FUNCTION update_share_deals_timestamp()`
- `trigger_update_share_deal_stats`: AFTER INSERT — `EXECUTE FUNCTION update_share_deal_stats()`
- `trigger_update_share_deal_stats`: AFTER UPDATE — `EXECUTE FUNCTION update_share_deal_stats()`

### `share_deal_leaderboard`
- Relation type: BASE TABLE
- Comment: Monthly leaderboard for share deal earnings
- Columns: 13
- Constraints: 7
- Indexes: 5

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('share_deal_leaderboard_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `period_month` | `character varying(7)` | NO | `` |
| 4 | `total_shares` | `integer(32,0)` | YES | `0` |
| 5 | `total_clicks` | `integer(32,0)` | YES | `0` |
| 6 | `total_conversions` | `integer(32,0)` | YES | `0` |
| 7 | `total_bonus_vnd` | `numeric(15,2)` | YES | `0` |
| 8 | `total_bonus_xu` | `integer(32,0)` | YES | `0` |
| 9 | `rank_position` | `integer(32,0)` | YES | `` |
| 10 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 11 | `updated_at` | `timestamp without time zone` | YES | `now()` |
| 12 | `reward_xu` | `integer(32,0)` | YES | `0` |
| 13 | `reward_distributed_at` | `timestamp with time zone` | YES | `` |

Constraints:
- `2200_16942_1_not_null` (CHECK): ``
- `2200_16942_2_not_null` (CHECK): ``
- `2200_16942_3_not_null` (CHECK): ``
- `share_deal_leaderboard_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `share_deal_leaderboard_pkey` (PRIMARY KEY): `id` → `share_deal_leaderboard.id`
- `share_deal_leaderboard_user_id_period_month_key` (UNIQUE): `user_id, period_month` → `share_deal_leaderboard.period_month`
- `share_deal_leaderboard_user_id_period_month_key` (UNIQUE): `user_id, period_month` → `share_deal_leaderboard.user_id`

Indexes:
- `idx_leaderboard_period`: `CREATE INDEX idx_leaderboard_period ON public.share_deal_leaderboard USING btree (period_month)`
- `idx_leaderboard_rank`: `CREATE INDEX idx_leaderboard_rank ON public.share_deal_leaderboard USING btree (period_month, rank_position)`
- `idx_leaderboard_reward_distributed`: `CREATE INDEX idx_leaderboard_reward_distributed ON public.share_deal_leaderboard USING btree (reward_xu) WHERE (reward_xu > 0)`
- `share_deal_leaderboard_pkey`: `CREATE UNIQUE INDEX share_deal_leaderboard_pkey ON public.share_deal_leaderboard USING btree (id)`
- `share_deal_leaderboard_user_id_period_month_key`: `CREATE UNIQUE INDEX share_deal_leaderboard_user_id_period_month_key ON public.share_deal_leaderboard USING btree (user_id, period_month)`

### `share_deals`
- Relation type: BASE TABLE
- Comment: Share Deal links created by users for earning bonus
- Columns: 24
- Constraints: 9
- Indexes: 10
- Triggers: 1

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('share_deals_id_seq'::regclass)` |
| 2 | `sharer_user_id` | `integer(32,0)` | NO | `` |
| 3 | `share_code` | `character varying(20)` | NO | `` |
| 4 | `short_url_id` | `integer(32,0)` | YES | `` |
| 5 | `short_code` | `character varying(10)` | YES | `` |
| 6 | `original_url` | `text` | NO | `` |
| 7 | `platform` | `character varying(20)` | YES | `'shopee'::character varying` |
| 8 | `shop_id` | `bigint(64,0)` | YES | `` |
| 9 | `item_id` | `bigint(64,0)` | YES | `` |
| 10 | `model_id` | `bigint(64,0)` | YES | `` |
| 11 | `sharer_ip` | `character varying(45)` | YES | `` |
| 12 | `sharer_country` | `character varying(5)` | YES | `` |
| 13 | `sharer_city` | `character varying(100)` | YES | `` |
| 14 | `sharer_ua` | `text` | YES | `` |
| 15 | `click_count` | `integer(32,0)` | YES | `0` |
| 16 | `conversion_count` | `integer(32,0)` | YES | `0` |
| 17 | `total_bonus_vnd` | `numeric(15,2)` | YES | `0` |
| 18 | `total_bonus_xu` | `integer(32,0)` | YES | `0` |
| 19 | `status` | `character varying(20)` | YES | `'active'::character varying` |
| 20 | `expires_at` | `timestamp without time zone` | NO | `` |
| 21 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 22 | `updated_at` | `timestamp without time zone` | YES | `now()` |
| 23 | `sharer_fingerprint` | `character varying(50)` | YES | `` |
| 24 | `sharer_fp_confidence` | `integer(32,0)` | YES | `0` |

Constraints:
- `2200_16954_1_not_null` (CHECK): ``
- `2200_16954_20_not_null` (CHECK): ``
- `2200_16954_2_not_null` (CHECK): ``
- `2200_16954_3_not_null` (CHECK): ``
- `2200_16954_6_not_null` (CHECK): ``
- `share_deals_sharer_user_id_fkey` (FOREIGN KEY): `sharer_user_id` → `users.user_id`
- `share_deals_short_url_id_fkey` (FOREIGN KEY): `short_url_id` → `shortened_urls.url_id`
- `share_deals_pkey` (PRIMARY KEY): `id` → `share_deals.id`
- `share_deals_share_code_key` (UNIQUE): `share_code` → `share_deals.share_code`

Indexes:
- `idx_share_deals_code`: `CREATE INDEX idx_share_deals_code ON public.share_deals USING btree (share_code)`
- `idx_share_deals_created`: `CREATE INDEX idx_share_deals_created ON public.share_deals USING btree (created_at)`
- `idx_share_deals_expires`: `CREATE INDEX idx_share_deals_expires ON public.share_deals USING btree (expires_at)`
- `idx_share_deals_item`: `CREATE INDEX idx_share_deals_item ON public.share_deals USING btree (item_id, shop_id)`
- `idx_share_deals_sharer`: `CREATE INDEX idx_share_deals_sharer ON public.share_deals USING btree (sharer_user_id)`
- `idx_share_deals_sharer_fingerprint`: `CREATE INDEX idx_share_deals_sharer_fingerprint ON public.share_deals USING btree (sharer_fingerprint) WHERE (sharer_fingerprint IS NOT NULL)`
- `idx_share_deals_short_code`: `CREATE INDEX idx_share_deals_short_code ON public.share_deals USING btree (short_code)`
- `idx_share_deals_status`: `CREATE INDEX idx_share_deals_status ON public.share_deals USING btree (status)`
- `share_deals_pkey`: `CREATE UNIQUE INDEX share_deals_pkey ON public.share_deals USING btree (id)`
- `share_deals_share_code_key`: `CREATE UNIQUE INDEX share_deals_share_code_key ON public.share_deals USING btree (share_code)`

Triggers:
- `trigger_share_deals_timestamp`: BEFORE UPDATE — `EXECUTE FUNCTION update_share_deals_timestamp()`

### `shopee_configs`
- Relation type: BASE TABLE
- Comment: Shopee affiliate platform configurations
- Columns: 27
- Constraints: 5
- Indexes: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('shopee_configs_id_seq'::regclass)` |
| 2 | `region` | `character varying(50)` | NO | `` |
| 3 | `displayName` | `character varying(100)` | NO | `` |
| 4 | `integrationMethod` | `character varying(50)` | YES | `'cookie'::character varying` |
| 5 | `cookies` | `text` | YES | `` |
| 6 | `appId` | `character varying(255)` | YES | `` |
| 7 | `appSecret` | `character varying(255)` | YES | `` |
| 8 | `accessToken` | `text` | YES | `` |
| 9 | `refreshToken` | `text` | YES | `` |
| 10 | `tokenExpiresAt` | `timestamp without time zone` | YES | `` |
| 11 | `affiliateId` | `character varying(255)` | YES | `` |
| 12 | `categoryRates` | `jsonb` | YES | `` |
| 13 | `apiBaseUrl` | `character varying(255)` | YES | `'https://partner.shopeemobile.com'::character varying` |
| 14 | `autoSyncEnabled` | `boolean` | YES | `false` |
| 15 | `syncIntervalMinutes` | `integer(32,0)` | YES | `30` |
| 16 | `lastSyncAt` | `timestamp without time zone` | YES | `` |
| 17 | `lastSyncStatus` | `character varying(50)` | YES | `` |
| 18 | `lastSyncError` | `text` | YES | `` |
| 19 | `isActive` | `boolean` | YES | `true` |
| 20 | `verificationStatus` | `character varying(50)` | YES | `'pending'::character varying` |
| 21 | `verifiedAt` | `timestamp without time zone` | YES | `` |
| 22 | `createdAt` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 23 | `updatedAt` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 24 | `affiliateBaseUrl` | `character varying(255)` | YES | `'https://affiliate.shopee.vn'::character varying` |
| 25 | `cashbackMinPercentage` | `numeric(5,2)` | YES | `40` |
| 26 | `cashbackMaxPercentage` | `numeric(5,2)` | YES | `70` |
| 27 | `cashbackWeightFactor` | `numeric(3,2)` | YES | `0.70` |

Constraints:
- `2200_16969_1_not_null` (CHECK): ``
- `2200_16969_2_not_null` (CHECK): ``
- `2200_16969_3_not_null` (CHECK): ``
- `shopee_configs_pkey` (PRIMARY KEY): `id` → `shopee_configs.id`
- `shopee_configs_region_key` (UNIQUE): `region` → `shopee_configs.region`

Indexes:
- `idx_shopee_configs_region`: `CREATE INDEX idx_shopee_configs_region ON public.shopee_configs USING btree (region)`
- `shopee_configs_pkey`: `CREATE UNIQUE INDEX shopee_configs_pkey ON public.shopee_configs USING btree (id)`
- `shopee_configs_region_key`: `CREATE UNIQUE INDEX shopee_configs_region_key ON public.shopee_configs USING btree (region)`

### `shopee_lb_daily_summary`
- Relation type: BASE TABLE
- Columns: 32
- Constraints: 12
- Indexes: 4

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('shopee_lb_daily_summary_id_seq'::regclass)` |
| 2 | `summary_date` | `date` | NO | `` |
| 3 | `leaderboard_type` | `character varying(50)` | NO | `` |
| 4 | `time_window` | `character varying(50)` | NO | `` |
| 5 | `channel` | `character varying(50)` | YES | `'All'::character varying` |
| 6 | `category_id` | `character varying(20)` | YES | `` |
| 7 | `total_products` | `integer(32,0)` | YES | `` |
| 8 | `total_sold` | `bigint(64,0)` | YES | `` |
| 9 | `avg_price` | `bigint(64,0)` | YES | `` |
| 10 | `median_price` | `bigint(64,0)` | YES | `` |
| 11 | `avg_rating` | `numeric(4,2)` | YES | `` |
| 12 | `avg_commission_seller` | `numeric(5,2)` | YES | `` |
| 13 | `avg_commission_default` | `numeric(5,2)` | YES | `` |
| 14 | `avg_discount` | `numeric(5,2)` | YES | `` |
| 15 | `official_shop_count` | `integer(32,0)` | YES | `0` |
| 16 | `verified_shop_count` | `integer(32,0)` | YES | `0` |
| 17 | `flash_sale_count` | `integer(32,0)` | YES | `0` |
| 18 | `free_shipping_count` | `integer(32,0)` | YES | `0` |
| 19 | `video_count` | `integer(32,0)` | YES | `0` |
| 20 | `voucher_count` | `integer(32,0)` | YES | `0` |
| 21 | `free_sample_count` | `integer(32,0)` | YES | `0` |
| 22 | `top_item_id` | `character varying(30)` | YES | `` |
| 23 | `top_item_name` | `text` | YES | `` |
| 24 | `top_item_sold` | `integer(32,0)` | YES | `` |
| 25 | `commission_distribution` | `jsonb` | YES | `` |
| 26 | `price_distribution` | `jsonb` | YES | `` |
| 27 | `location_distribution` | `jsonb` | YES | `` |
| 28 | `discount_distribution` | `jsonb` | YES | `` |
| 29 | `new_products_count` | `integer(32,0)` | YES | `0` |
| 30 | `removed_products_count` | `integer(32,0)` | YES | `0` |
| 31 | `snapshot_id` | `uuid` | YES | `` |
| 32 | `created_at` | `timestamp with time zone` | NO | `now()` |

Constraints:
- `2200_29789_1_not_null` (CHECK): ``
- `2200_29789_2_not_null` (CHECK): ``
- `2200_29789_32_not_null` (CHECK): ``
- `2200_29789_3_not_null` (CHECK): ``
- `2200_29789_4_not_null` (CHECK): ``
- `shopee_lb_daily_summary_snapshot_id_fkey` (FOREIGN KEY): `snapshot_id` → `shopee_lb_snapshots.id`
- `shopee_lb_daily_summary_pkey` (PRIMARY KEY): `id` → `shopee_lb_daily_summary.id`
- `shopee_lb_daily_summary_summary_date_leaderboard_type_time__key` (UNIQUE): `summary_date, leaderboard_type, time_window, channel, category_id` → `shopee_lb_daily_summary.category_id`
- `shopee_lb_daily_summary_summary_date_leaderboard_type_time__key` (UNIQUE): `summary_date, leaderboard_type, time_window, channel, category_id` → `shopee_lb_daily_summary.channel`
- `shopee_lb_daily_summary_summary_date_leaderboard_type_time__key` (UNIQUE): `summary_date, leaderboard_type, time_window, channel, category_id` → `shopee_lb_daily_summary.leaderboard_type`
- `shopee_lb_daily_summary_summary_date_leaderboard_type_time__key` (UNIQUE): `summary_date, leaderboard_type, time_window, channel, category_id` → `shopee_lb_daily_summary.summary_date`
- `shopee_lb_daily_summary_summary_date_leaderboard_type_time__key` (UNIQUE): `summary_date, leaderboard_type, time_window, channel, category_id` → `shopee_lb_daily_summary.time_window`

Indexes:
- `idx_lb_daily_date`: `CREATE INDEX idx_lb_daily_date ON public.shopee_lb_daily_summary USING btree (summary_date DESC)`
- `idx_lb_daily_type`: `CREATE INDEX idx_lb_daily_type ON public.shopee_lb_daily_summary USING btree (leaderboard_type, time_window, summary_date DESC)`
- `shopee_lb_daily_summary_pkey`: `CREATE UNIQUE INDEX shopee_lb_daily_summary_pkey ON public.shopee_lb_daily_summary USING btree (id)`
- `shopee_lb_daily_summary_summary_date_leaderboard_type_time__key`: `CREATE UNIQUE INDEX shopee_lb_daily_summary_summary_date_leaderboard_type_time__key ON public.shopee_lb_daily_summary USING btree (summary_date, leaderboard_type, time_window, channel, category_id)`

### `shopee_lb_product_tracking`
- Relation type: BASE TABLE
- Columns: 23
- Constraints: 8
- Indexes: 6

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('shopee_lb_product_tracking_id_seq'::regclass)` |
| 2 | `item_id` | `character varying(30)` | NO | `` |
| 3 | `shop_id` | `character varying(30)` | NO | `` |
| 4 | `name` | `text` | YES | `` |
| 5 | `brand` | `character varying(200)` | YES | `` |
| 6 | `current_price` | `bigint(64,0)` | YES | `` |
| 7 | `lowest_price` | `bigint(64,0)` | YES | `` |
| 8 | `highest_price` | `bigint(64,0)` | YES | `` |
| 9 | `price_history` | `jsonb` | YES | `'[]'::jsonb` |
| 10 | `current_sold_period` | `integer(32,0)` | YES | `0` |
| 11 | `max_sold_period` | `integer(32,0)` | YES | `0` |
| 12 | `sold_history` | `jsonb` | YES | `'[]'::jsonb` |
| 13 | `current_commission` | `character varying(20)` | YES | `` |
| 14 | `commission_history` | `jsonb` | YES | `'[]'::jsonb` |
| 15 | `best_rank` | `integer(32,0)` | YES | `` |
| 16 | `rank_history` | `jsonb` | YES | `'[]'::jsonb` |
| 17 | `total_appearances` | `integer(32,0)` | YES | `0` |
| 18 | `appearances_best_selling` | `integer(32,0)` | YES | `0` |
| 19 | `appearances_trending` | `integer(32,0)` | YES | `0` |
| 20 | `streak_days` | `integer(32,0)` | YES | `0` |
| 21 | `first_seen_at` | `timestamp with time zone` | NO | `now()` |
| 22 | `last_seen_at` | `timestamp with time zone` | NO | `now()` |
| 23 | `updated_at` | `timestamp with time zone` | NO | `now()` |

Constraints:
- `2200_29761_1_not_null` (CHECK): ``
- `2200_29761_21_not_null` (CHECK): ``
- `2200_29761_22_not_null` (CHECK): ``
- `2200_29761_23_not_null` (CHECK): ``
- `2200_29761_2_not_null` (CHECK): ``
- `2200_29761_3_not_null` (CHECK): ``
- `shopee_lb_product_tracking_pkey` (PRIMARY KEY): `id` → `shopee_lb_product_tracking.id`
- `shopee_lb_product_tracking_item_id_key` (UNIQUE): `item_id` → `shopee_lb_product_tracking.item_id`

Indexes:
- `idx_lb_track_appearances`: `CREATE INDEX idx_lb_track_appearances ON public.shopee_lb_product_tracking USING btree (total_appearances DESC)`
- `idx_lb_track_last_seen`: `CREATE INDEX idx_lb_track_last_seen ON public.shopee_lb_product_tracking USING btree (last_seen_at DESC)`
- `idx_lb_track_shop`: `CREATE INDEX idx_lb_track_shop ON public.shopee_lb_product_tracking USING btree (shop_id)`
- `idx_lb_track_streak`: `CREATE INDEX idx_lb_track_streak ON public.shopee_lb_product_tracking USING btree (streak_days DESC)`
- `shopee_lb_product_tracking_item_id_key`: `CREATE UNIQUE INDEX shopee_lb_product_tracking_item_id_key ON public.shopee_lb_product_tracking USING btree (item_id)`
- `shopee_lb_product_tracking_pkey`: `CREATE UNIQUE INDEX shopee_lb_product_tracking_pkey ON public.shopee_lb_product_tracking USING btree (id)`

### `shopee_lb_products`
- Relation type: BASE TABLE
- Columns: 65
- Constraints: 9
- Indexes: 11

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `bigint(64,0)` | NO | `nextval('shopee_lb_products_id_seq'::regclass)` |
| 2 | `snapshot_id` | `uuid` | NO | `` |
| 3 | `item_id` | `character varying(30)` | NO | `` |
| 4 | `shop_id` | `character varying(30)` | NO | `` |
| 5 | `rank_position` | `integer(32,0)` | NO | `` |
| 6 | `name` | `text` | NO | `` |
| 7 | `brand` | `character varying(200)` | YES | `` |
| 8 | `category_id` | `character varying(20)` | YES | `` |
| 9 | `image_url` | `text` | YES | `` |
| 10 | `product_link` | `text` | YES | `` |
| 11 | `affiliate_link` | `text` | YES | `` |
| 12 | `price` | `bigint(64,0)` | YES | `` |
| 13 | `price_min` | `bigint(64,0)` | YES | `` |
| 14 | `price_max` | `bigint(64,0)` | YES | `` |
| 15 | `price_original` | `bigint(64,0)` | YES | `` |
| 16 | `discount_percent` | `integer(32,0)` | YES | `0` |
| 17 | `sold_period` | `integer(32,0)` | YES | `0` |
| 18 | `sold_historical` | `integer(32,0)` | YES | `0` |
| 19 | `sold_historical_text` | `character varying(20)` | YES | `` |
| 20 | `commission_seller` | `character varying(20)` | YES | `` |
| 21 | `commission_seller_pct` | `numeric(5,2)` | YES | `` |
| 22 | `commission_default` | `character varying(20)` | YES | `` |
| 23 | `commission_default_pct` | `numeric(5,2)` | YES | `` |
| 24 | `commission_max` | `character varying(20)` | YES | `` |
| 25 | `commission_campaign_rate` | `character varying(20)` | YES | `` |
| 26 | `commission_campaign_higher` | `boolean` | YES | `false` |
| 27 | `commission_protected` | `boolean` | YES | `false` |
| 28 | `commission_protected_until` | `bigint(64,0)` | YES | `` |
| 29 | `commission_decreasing` | `boolean` | YES | `false` |
| 30 | `commission_decreasing_to` | `character varying(20)` | YES | `` |
| 31 | `rating_star` | `numeric(4,2)` | YES | `` |
| 32 | `rating_total` | `integer(32,0)` | YES | `0` |
| 33 | `rating_1star` | `integer(32,0)` | YES | `0` |
| 34 | `rating_2star` | `integer(32,0)` | YES | `0` |
| 35 | `rating_3star` | `integer(32,0)` | YES | `0` |
| 36 | `rating_4star` | `integer(32,0)` | YES | `0` |
| 37 | `rating_5star` | `integer(32,0)` | YES | `0` |
| 38 | `rating_with_image` | `integer(32,0)` | YES | `0` |
| 39 | `rating_with_text` | `integer(32,0)` | YES | `0` |
| 40 | `stock` | `integer(32,0)` | YES | `0` |
| 41 | `variant_count` | `integer(32,0)` | YES | `0` |
| 42 | `shop_name` | `character varying(200)` | YES | `` |
| 43 | `shop_rating` | `numeric(4,2)` | YES | `` |
| 44 | `shop_location` | `character varying(100)` | YES | `` |
| 45 | `shop_is_official` | `boolean` | YES | `false` |
| 46 | `shop_is_verified` | `boolean` | YES | `false` |
| 47 | `is_free_sample` | `boolean` | YES | `false` |
| 48 | `is_flash_sale` | `boolean` | YES | `false` |
| 49 | `has_free_shipping` | `boolean` | YES | `false` |
| 50 | `has_video` | `boolean` | YES | `false` |
| 51 | `has_cod` | `boolean` | YES | `false` |
| 52 | `has_voucher` | `boolean` | YES | `false` |
| 53 | `voucher_code` | `character varying(50)` | YES | `` |
| 54 | `voucher_label` | `character varying(100)` | YES | `` |
| 55 | `has_bundle_deal` | `boolean` | YES | `false` |
| 56 | `bundle_deal_label` | `character varying(200)` | YES | `` |
| 57 | `has_addon_deal` | `boolean` | YES | `false` |
| 58 | `addon_deal_label` | `character varying(200)` | YES | `` |
| 59 | `product_created_at` | `bigint(64,0)` | YES | `` |
| 60 | `product_age_days` | `integer(32,0)` | YES | `` |
| 61 | `liked_count` | `integer(32,0)` | YES | `0` |
| 62 | `comment_count` | `integer(32,0)` | YES | `0` |
| 63 | `est_revenue` | `bigint(64,0)` | YES | `0` |
| 64 | `raw_offer` | `jsonb` | YES | `` |
| 65 | `created_at` | `timestamp with time zone` | NO | `now()` |

Constraints:
- `2200_29689_1_not_null` (CHECK): ``
- `2200_29689_2_not_null` (CHECK): ``
- `2200_29689_3_not_null` (CHECK): ``
- `2200_29689_4_not_null` (CHECK): ``
- `2200_29689_5_not_null` (CHECK): ``
- `2200_29689_65_not_null` (CHECK): ``
- `2200_29689_6_not_null` (CHECK): ``
- `shopee_lb_products_snapshot_id_fkey` (FOREIGN KEY): `snapshot_id` → `shopee_lb_snapshots.id`
- `shopee_lb_products_pkey` (PRIMARY KEY): `id` → `shopee_lb_products.id`

Indexes:
- `idx_lb_prod_category`: `CREATE INDEX idx_lb_prod_category ON public.shopee_lb_products USING btree (category_id, created_at DESC)`
- `idx_lb_prod_commission`: `CREATE INDEX idx_lb_prod_commission ON public.shopee_lb_products USING btree (commission_seller_pct DESC)`
- `idx_lb_prod_date`: `CREATE INDEX idx_lb_prod_date ON public.shopee_lb_products USING btree (created_at DESC)`
- `idx_lb_prod_item`: `CREATE INDEX idx_lb_prod_item ON public.shopee_lb_products USING btree (item_id, created_at DESC)`
- `idx_lb_prod_location`: `CREATE INDEX idx_lb_prod_location ON public.shopee_lb_products USING btree (shop_location)`
- `idx_lb_prod_rank`: `CREATE INDEX idx_lb_prod_rank ON public.shopee_lb_products USING btree (snapshot_id, rank_position)`
- `idx_lb_prod_revenue`: `CREATE INDEX idx_lb_prod_revenue ON public.shopee_lb_products USING btree (est_revenue DESC)`
- `idx_lb_prod_shop`: `CREATE INDEX idx_lb_prod_shop ON public.shopee_lb_products USING btree (shop_id, created_at DESC)`
- `idx_lb_prod_snapshot`: `CREATE INDEX idx_lb_prod_snapshot ON public.shopee_lb_products USING btree (snapshot_id)`
- `idx_lb_prod_sold`: `CREATE INDEX idx_lb_prod_sold ON public.shopee_lb_products USING btree (sold_period DESC)`
- `shopee_lb_products_pkey`: `CREATE UNIQUE INDEX shopee_lb_products_pkey ON public.shopee_lb_products USING btree (id)`

### `shopee_lb_shops`
- Relation type: BASE TABLE
- Columns: 13
- Constraints: 7
- Indexes: 4

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('shopee_lb_shops_id_seq'::regclass)` |
| 2 | `shop_id` | `character varying(30)` | NO | `` |
| 3 | `shop_name` | `character varying(200)` | YES | `` |
| 4 | `shop_location` | `character varying(100)` | YES | `` |
| 5 | `is_official` | `boolean` | YES | `false` |
| 6 | `is_verified` | `boolean` | YES | `false` |
| 7 | `total_appearances` | `integer(32,0)` | YES | `0` |
| 8 | `total_products_seen` | `integer(32,0)` | YES | `0` |
| 9 | `avg_rating` | `numeric(4,2)` | YES | `` |
| 10 | `last_rating` | `numeric(4,2)` | YES | `` |
| 11 | `first_seen_at` | `timestamp with time zone` | NO | `now()` |
| 12 | `last_seen_at` | `timestamp with time zone` | NO | `now()` |
| 13 | `updated_at` | `timestamp with time zone` | NO | `now()` |

Constraints:
- `2200_29743_11_not_null` (CHECK): ``
- `2200_29743_12_not_null` (CHECK): ``
- `2200_29743_13_not_null` (CHECK): ``
- `2200_29743_1_not_null` (CHECK): ``
- `2200_29743_2_not_null` (CHECK): ``
- `shopee_lb_shops_pkey` (PRIMARY KEY): `id` → `shopee_lb_shops.id`
- `shopee_lb_shops_shop_id_key` (UNIQUE): `shop_id` → `shopee_lb_shops.shop_id`

Indexes:
- `idx_lb_shop_appearances`: `CREATE INDEX idx_lb_shop_appearances ON public.shopee_lb_shops USING btree (total_appearances DESC)`
- `idx_lb_shop_location`: `CREATE INDEX idx_lb_shop_location ON public.shopee_lb_shops USING btree (shop_location)`
- `shopee_lb_shops_pkey`: `CREATE UNIQUE INDEX shopee_lb_shops_pkey ON public.shopee_lb_shops USING btree (id)`
- `shopee_lb_shops_shop_id_key`: `CREATE UNIQUE INDEX shopee_lb_shops_shop_id_key ON public.shopee_lb_shops USING btree (shop_id)`

### `shopee_lb_snapshots`
- Relation type: BASE TABLE
- Columns: 13
- Constraints: 9
- Indexes: 4

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `uuid` | NO | `gen_random_uuid()` |
| 2 | `leaderboard_type` | `character varying(50)` | NO | `` |
| 3 | `time_window` | `character varying(50)` | NO | `` |
| 4 | `channel` | `character varying(50)` | NO | `'All'::character varying` |
| 5 | `category_id` | `character varying(20)` | YES | `` |
| 6 | `category_name` | `character varying(100)` | YES | `` |
| 7 | `total_offers` | `integer(32,0)` | NO | `` |
| 8 | `raw_response` | `jsonb` | YES | `` |
| 9 | `analytics` | `jsonb` | YES | `` |
| 10 | `source` | `character varying(50)` | YES | `'chrome_extension_admin'::character varying` |
| 11 | `submitted_by` | `integer(32,0)` | YES | `` |
| 12 | `crawled_at` | `timestamp with time zone` | NO | `now()` |
| 13 | `created_at` | `timestamp with time zone` | NO | `now()` |

Constraints:
- `2200_29668_12_not_null` (CHECK): ``
- `2200_29668_13_not_null` (CHECK): ``
- `2200_29668_1_not_null` (CHECK): ``
- `2200_29668_2_not_null` (CHECK): ``
- `2200_29668_3_not_null` (CHECK): ``
- `2200_29668_4_not_null` (CHECK): ``
- `2200_29668_7_not_null` (CHECK): ``
- `shopee_lb_snapshots_submitted_by_fkey` (FOREIGN KEY): `submitted_by` → `users.user_id`
- `shopee_lb_snapshots_pkey` (PRIMARY KEY): `id` → `shopee_lb_snapshots.id`

Indexes:
- `idx_lb_snap_cat`: `CREATE INDEX idx_lb_snap_cat ON public.shopee_lb_snapshots USING btree (category_id, crawled_at DESC)`
- `idx_lb_snap_date`: `CREATE INDEX idx_lb_snap_date ON public.shopee_lb_snapshots USING btree (crawled_at DESC)`
- `idx_lb_snap_type`: `CREATE INDEX idx_lb_snap_type ON public.shopee_lb_snapshots USING btree (leaderboard_type, time_window, crawled_at DESC)`
- `shopee_lb_snapshots_pkey`: `CREATE UNIQUE INDEX shopee_lb_snapshots_pkey ON public.shopee_lb_snapshots USING btree (id)`

### `shopee_orders`
- Relation type: BASE TABLE
- Comment: Orders tracked from Shopee affiliate
- Columns: 43
- Constraints: 6
- Indexes: 10

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('shopee_orders_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | YES | `` |
| 3 | `region` | `character varying(50)` | NO | `` |
| 4 | `order_id` | `character varying(255)` | NO | `` |
| 5 | `item_id` | `character varying(255)` | YES | `` |
| 6 | `item_name` | `character varying(500)` | YES | `` |
| 7 | `shop_id` | `character varying(255)` | YES | `` |
| 8 | `shop_name` | `character varying(255)` | YES | `` |
| 9 | `order_amount` | `numeric(15,2)` | YES | `0` |
| 10 | `commission_rate` | `numeric(5,2)` | YES | `0` |
| 11 | `estimated_commission` | `numeric(15,2)` | YES | `0` |
| 12 | `final_commission` | `numeric(15,2)` | YES | `0` |
| 13 | `cashback_amount` | `numeric(15,2)` | YES | `0` |
| 14 | `shopee_status` | `character varying(50)` | YES | `'pending'::character varying` |
| 15 | `internal_status` | `character varying(50)` | YES | `'pending'::character varying` |
| 16 | `order_time` | `timestamp without time zone` | YES | `` |
| 17 | `confirmed_time` | `timestamp without time zone` | YES | `` |
| 18 | `settled_time` | `timestamp without time zone` | YES | `` |
| 19 | `click_id` | `character varying(255)` | YES | `` |
| 20 | `sub_id` | `character varying(255)` | YES | `` |
| 21 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 22 | `updated_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 23 | `sub_id1` | `character varying(100)` | YES | `` |
| 24 | `sub_id2` | `character varying(100)` | YES | `` |
| 25 | `utm_content` | `character varying(255)` | YES | `` |
| 26 | `sub_id3` | `character varying(100)` | YES | `` |
| 27 | `coins_credited` | `boolean` | YES | `false` |
| 28 | `coins_credited_at` | `timestamp without time zone` | YES | `` |
| 29 | `order_sn` | `character varying(100)` | YES | `` |
| 30 | `tracking_id` | `character varying(100)` | YES | `` |
| 31 | `quantity` | `integer(32,0)` | YES | `1` |
| 32 | `item_price` | `numeric(15,2)` | YES | `0` |
| 33 | `currency` | `character varying(10)` | YES | `'VND'::character varying` |
| 34 | `actual_commission` | `numeric(15,2)` | YES | `0` |
| 35 | `cashback_rate` | `numeric(5,2)` | YES | `0` |
| 36 | `completed_time` | `timestamp without time zone` | YES | `` |
| 37 | `approved_time` | `timestamp without time zone` | YES | `` |
| 38 | `category_id` | `character varying(100)` | YES | `` |
| 39 | `category_name` | `character varying(255)` | YES | `` |
| 40 | `transaction_id` | `integer(32,0)` | YES | `` |
| 41 | `raw_data` | `jsonb` | YES | `` |
| 42 | `synced_at` | `timestamp without time zone` | YES | `` |
| 43 | `model_id` | `character varying(100)` | YES | `` |

Constraints:
- `2200_16987_1_not_null` (CHECK): ``
- `2200_16987_3_not_null` (CHECK): ``
- `2200_16987_4_not_null` (CHECK): ``
- `shopee_orders_transaction_id_fkey` (FOREIGN KEY): `transaction_id` → `cashback_transactions.transaction_id`
- `shopee_orders_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `shopee_orders_pkey` (PRIMARY KEY): `id` → `shopee_orders.id`

Indexes:
- `idx_shopee_orders_coins_credited`: `CREATE INDEX idx_shopee_orders_coins_credited ON public.shopee_orders USING btree (coins_credited) WHERE (((shopee_status)::text = 'completed'::text) AND (coins_credited = false))`
- `idx_shopee_orders_order_sn`: `CREATE INDEX idx_shopee_orders_order_sn ON public.shopee_orders USING btree (order_sn)`
- `idx_shopee_orders_region`: `CREATE INDEX idx_shopee_orders_region ON public.shopee_orders USING btree (region)`
- `idx_shopee_orders_status`: `CREATE INDEX idx_shopee_orders_status ON public.shopee_orders USING btree (shopee_status)`
- `idx_shopee_orders_sub_id1`: `CREATE INDEX idx_shopee_orders_sub_id1 ON public.shopee_orders USING btree (sub_id1)`
- `idx_shopee_orders_sub_id2`: `CREATE INDEX idx_shopee_orders_sub_id2 ON public.shopee_orders USING btree (sub_id2)`
- `idx_shopee_orders_sub_id3`: `CREATE INDEX idx_shopee_orders_sub_id3 ON public.shopee_orders USING btree (sub_id3)`
- `idx_shopee_orders_tracking_id`: `CREATE INDEX idx_shopee_orders_tracking_id ON public.shopee_orders USING btree (tracking_id)`
- `idx_shopee_orders_user_id`: `CREATE INDEX idx_shopee_orders_user_id ON public.shopee_orders USING btree (user_id)`
- `shopee_orders_pkey`: `CREATE UNIQUE INDEX shopee_orders_pkey ON public.shopee_orders USING btree (id)`

### `shortened_urls`
- Relation type: BASE TABLE
- Comment: Bảng lưu trữ URL rút gọn
- Columns: 10
- Constraints: 7
- Indexes: 5

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `url_id` | `integer(32,0)` | NO | `nextval('shortened_urls_url_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `short_code` | `character varying(10)` | NO | `` |
| 4 | `original_url` | `text` | NO | `` |
| 5 | `title` | `character varying(255)` | YES | `` |
| 6 | `click_count` | `integer(32,0)` | YES | `0` |
| 7 | `is_active` | `boolean` | YES | `true` |
| 8 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 9 | `updated_at` | `timestamp without time zone` | YES | `now()` |
| 10 | `last_clicked_at` | `timestamp without time zone` | YES | `` |

Constraints:
- `2200_17008_1_not_null` (CHECK): ``
- `2200_17008_2_not_null` (CHECK): ``
- `2200_17008_3_not_null` (CHECK): ``
- `2200_17008_4_not_null` (CHECK): ``
- `shortened_urls_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `shortened_urls_pkey` (PRIMARY KEY): `url_id` → `shortened_urls.url_id`
- `shortened_urls_short_code_key` (UNIQUE): `short_code` → `shortened_urls.short_code`

Indexes:
- `idx_shortened_urls_created_at`: `CREATE INDEX idx_shortened_urls_created_at ON public.shortened_urls USING btree (created_at)`
- `idx_shortened_urls_short_code`: `CREATE INDEX idx_shortened_urls_short_code ON public.shortened_urls USING btree (short_code)`
- `idx_shortened_urls_user_id`: `CREATE INDEX idx_shortened_urls_user_id ON public.shortened_urls USING btree (user_id)`
- `shortened_urls_pkey`: `CREATE UNIQUE INDEX shortened_urls_pkey ON public.shortened_urls USING btree (url_id)`
- `shortened_urls_short_code_key`: `CREATE UNIQUE INDEX shortened_urls_short_code_key ON public.shortened_urls USING btree (short_code)`

### `social_channels`
- Relation type: BASE TABLE
- Columns: 13
- Constraints: 5
- Indexes: 1

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('social_channels_id_seq'::regclass)` |
| 2 | `name` | `character varying(200)` | NO | `` |
| 3 | `description` | `text` | YES | `` |
| 4 | `url` | `character varying(500)` | NO | `` |
| 5 | `platform` | `character varying(50)` | NO | `'telegram'::character varying` |
| 6 | `icon` | `character varying(50)` | YES | `'📢'::character varying` |
| 7 | `members` | `character varying(50)` | YES | `` |
| 8 | `badge` | `character varying(100)` | YES | `` |
| 9 | `is_featured` | `boolean` | YES | `false` |
| 10 | `is_active` | `boolean` | YES | `true` |
| 11 | `sort_order` | `integer(32,0)` | YES | `0` |
| 12 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 13 | `updated_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_17018_1_not_null` (CHECK): ``
- `2200_17018_2_not_null` (CHECK): ``
- `2200_17018_4_not_null` (CHECK): ``
- `2200_17018_5_not_null` (CHECK): ``
- `social_channels_pkey` (PRIMARY KEY): `id` → `social_channels.id`

Indexes:
- `social_channels_pkey`: `CREATE UNIQUE INDEX social_channels_pkey ON public.social_channels USING btree (id)`

### `staff_permissions`
- Relation type: BASE TABLE
- Comment: Fine-grained permissions for staff members
- Columns: 9
- Constraints: 7
- Indexes: 4

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `permission_id` | `integer(32,0)` | NO | `nextval('staff_permissions_permission_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `module` | `character varying(50)` | NO | `` |
| 4 | `can_read` | `boolean` | YES | `true` |
| 5 | `can_create` | `boolean` | YES | `false` |
| 6 | `can_update` | `boolean` | YES | `false` |
| 7 | `can_delete` | `boolean` | YES | `false` |
| 8 | `created_at` | `timestamp with time zone` | YES | `CURRENT_TIMESTAMP` |
| 9 | `updated_at` | `timestamp with time zone` | YES | `CURRENT_TIMESTAMP` |

Constraints:
- `2200_17031_1_not_null` (CHECK): ``
- `2200_17031_2_not_null` (CHECK): ``
- `2200_17031_3_not_null` (CHECK): ``
- `staff_permissions_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `staff_permissions_pkey` (PRIMARY KEY): `permission_id` → `staff_permissions.permission_id`
- `staff_permissions_user_id_module_key` (UNIQUE): `user_id, module` → `staff_permissions.module`
- `staff_permissions_user_id_module_key` (UNIQUE): `user_id, module` → `staff_permissions.user_id`

Indexes:
- `idx_staff_permissions_module`: `CREATE INDEX idx_staff_permissions_module ON public.staff_permissions USING btree (module)`
- `idx_staff_permissions_user`: `CREATE INDEX idx_staff_permissions_user ON public.staff_permissions USING btree (user_id)`
- `staff_permissions_pkey`: `CREATE UNIQUE INDEX staff_permissions_pkey ON public.staff_permissions USING btree (permission_id)`
- `staff_permissions_user_id_module_key`: `CREATE UNIQUE INDEX staff_permissions_user_id_module_key ON public.staff_permissions USING btree (user_id, module)`

### `support_ticket_replies`
- Relation type: BASE TABLE
- Comment: Messages in support ticket thread
- Columns: 8
- Constraints: 9
- Indexes: 2

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('support_ticket_replies_id_seq'::regclass)` |
| 2 | `ticket_id` | `integer(32,0)` | NO | `` |
| 3 | `user_id` | `integer(32,0)` | NO | `` |
| 4 | `message` | `text` | NO | `` |
| 5 | `is_staff` | `boolean` | NO | `false` |
| 6 | `is_internal_note` | `boolean` | NO | `false` |
| 7 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 8 | `attachments` | `jsonb` | YES | `'[]'::jsonb` |

Constraints:
- `2200_18388_1_not_null` (CHECK): ``
- `2200_18388_2_not_null` (CHECK): ``
- `2200_18388_3_not_null` (CHECK): ``
- `2200_18388_4_not_null` (CHECK): ``
- `2200_18388_5_not_null` (CHECK): ``
- `2200_18388_6_not_null` (CHECK): ``
- `support_ticket_replies_ticket_id_fkey` (FOREIGN KEY): `ticket_id` → `support_tickets.id`
- `support_ticket_replies_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `support_ticket_replies_pkey` (PRIMARY KEY): `id` → `support_ticket_replies.id`

Indexes:
- `idx_support_ticket_replies_ticket_id`: `CREATE INDEX idx_support_ticket_replies_ticket_id ON public.support_ticket_replies USING btree (ticket_id)`
- `support_ticket_replies_pkey`: `CREATE UNIQUE INDEX support_ticket_replies_pkey ON public.support_ticket_replies USING btree (id)`

### `support_tickets`
- Relation type: BASE TABLE
- Comment: User support tickets with status tracking
- Columns: 14
- Constraints: 11
- Indexes: 7

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('support_tickets_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `ticket_number` | `character varying(20)` | NO | `` |
| 4 | `subject` | `character varying(200)` | NO | `` |
| 5 | `category` | `character varying(50)` | NO | `'general'::character varying` |
| 6 | `priority` | `character varying(20)` | NO | `'normal'::character varying` |
| 7 | `status` | `character varying(20)` | NO | `'open'::character varying` |
| 8 | `related_type` | `character varying(50)` | YES | `` |
| 9 | `related_id` | `integer(32,0)` | YES | `` |
| 10 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 11 | `updated_at` | `timestamp without time zone` | YES | `now()` |
| 12 | `closed_at` | `timestamp without time zone` | YES | `` |
| 13 | `assigned_to` | `integer(32,0)` | YES | `` |
| 14 | `attachments` | `jsonb` | YES | `'[]'::jsonb` |

Constraints:
- `2200_18364_1_not_null` (CHECK): ``
- `2200_18364_2_not_null` (CHECK): ``
- `2200_18364_3_not_null` (CHECK): ``
- `2200_18364_4_not_null` (CHECK): ``
- `2200_18364_5_not_null` (CHECK): ``
- `2200_18364_6_not_null` (CHECK): ``
- `2200_18364_7_not_null` (CHECK): ``
- `support_tickets_assigned_to_fkey` (FOREIGN KEY): `assigned_to` → `users.user_id`
- `support_tickets_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `support_tickets_pkey` (PRIMARY KEY): `id` → `support_tickets.id`
- `support_tickets_ticket_number_key` (UNIQUE): `ticket_number` → `support_tickets.ticket_number`

Indexes:
- `idx_support_tickets_assigned_to`: `CREATE INDEX idx_support_tickets_assigned_to ON public.support_tickets USING btree (assigned_to)`
- `idx_support_tickets_category`: `CREATE INDEX idx_support_tickets_category ON public.support_tickets USING btree (category)`
- `idx_support_tickets_created_at`: `CREATE INDEX idx_support_tickets_created_at ON public.support_tickets USING btree (created_at DESC)`
- `idx_support_tickets_status`: `CREATE INDEX idx_support_tickets_status ON public.support_tickets USING btree (status)`
- `idx_support_tickets_user_id`: `CREATE INDEX idx_support_tickets_user_id ON public.support_tickets USING btree (user_id)`
- `support_tickets_pkey`: `CREATE UNIQUE INDEX support_tickets_pkey ON public.support_tickets USING btree (id)`
- `support_tickets_ticket_number_key`: `CREATE UNIQUE INDEX support_tickets_ticket_number_key ON public.support_tickets USING btree (ticket_number)`

### `telegram_link_codes`
- Relation type: BASE TABLE
- Comment: Bảng lưu mã liên kết Telegram tạm thời
- Columns: 8
- Constraints: 5
- Indexes: 5

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('telegram_link_codes_id_seq'::regclass)` |
| 2 | `telegram_user_id` | `character varying(255)` | NO | `` |
| 3 | `code` | `character varying(20)` | YES | `` |
| 4 | `is_used` | `boolean` | YES | `false` |
| 5 | `expires_at` | `timestamp without time zone` | NO | `` |
| 6 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 7 | `chat_id` | `bigint(64,0)` | YES | `` |
| 8 | `token` | `character varying(64)` | YES | `` |

Constraints:
- `2200_17041_1_not_null` (CHECK): ``
- `2200_17041_2_not_null` (CHECK): ``
- `2200_17041_5_not_null` (CHECK): ``
- `telegram_link_codes_pkey` (PRIMARY KEY): `id` → `telegram_link_codes.id`
- `telegram_link_codes_code_key` (UNIQUE): `code` → `telegram_link_codes.code`

Indexes:
- `idx_telegram_link_codes_code`: `CREATE INDEX idx_telegram_link_codes_code ON public.telegram_link_codes USING btree (code)`
- `idx_telegram_link_codes_telegram_user_id`: `CREATE INDEX idx_telegram_link_codes_telegram_user_id ON public.telegram_link_codes USING btree (telegram_user_id)`
- `idx_telegram_link_codes_token`: `CREATE INDEX idx_telegram_link_codes_token ON public.telegram_link_codes USING btree (token)`
- `telegram_link_codes_code_key`: `CREATE UNIQUE INDEX telegram_link_codes_code_key ON public.telegram_link_codes USING btree (code)`
- `telegram_link_codes_pkey`: `CREATE UNIQUE INDEX telegram_link_codes_pkey ON public.telegram_link_codes USING btree (id)`

### `telegram_ops_draft_media`
- Relation type: BASE TABLE
- Columns: 10
- Constraints: 9
- Indexes: 2

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('telegram_ops_draft_media_id_seq'::regclass)` |
| 2 | `draft_id` | `integer(32,0)` | NO | `` |
| 3 | `telegram_file_id` | `character varying(255)` | NO | `` |
| 4 | `url` | `text` | NO | `` |
| 5 | `delete_url` | `text` | YES | `` |
| 6 | `provider` | `character varying(30)` | NO | `'imgbb'::character varying` |
| 7 | `sort_order` | `integer(32,0)` | NO | `0` |
| 8 | `mime_type` | `character varying(80)` | YES | `` |
| 9 | `size` | `integer(32,0)` | YES | `` |
| 10 | `created_at` | `timestamp without time zone` | NO | `now()` |

Constraints:
- `2200_212063_10_not_null` (CHECK): ``
- `2200_212063_1_not_null` (CHECK): ``
- `2200_212063_2_not_null` (CHECK): ``
- `2200_212063_3_not_null` (CHECK): ``
- `2200_212063_4_not_null` (CHECK): ``
- `2200_212063_6_not_null` (CHECK): ``
- `2200_212063_7_not_null` (CHECK): ``
- `telegram_ops_draft_media_draft_id_fkey` (FOREIGN KEY): `draft_id` → `telegram_ops_drafts.id`
- `telegram_ops_draft_media_pkey` (PRIMARY KEY): `id` → `telegram_ops_draft_media.id`

Indexes:
- `idx_telegram_ops_draft_media_draft_sort`: `CREATE INDEX idx_telegram_ops_draft_media_draft_sort ON public.telegram_ops_draft_media USING btree (draft_id, sort_order)`
- `telegram_ops_draft_media_pkey`: `CREATE UNIQUE INDEX telegram_ops_draft_media_pkey ON public.telegram_ops_draft_media USING btree (id)`

### `telegram_ops_drafts`
- Relation type: BASE TABLE
- Columns: 19
- Constraints: 14
- Indexes: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('telegram_ops_drafts_id_seq'::regclass)` |
| 2 | `kind` | `character varying(30)` | NO | `` |
| 3 | `status` | `character varying(30)` | NO | `'composing'::character varying` |
| 4 | `step` | `character varying(40)` | YES | `` |
| 5 | `created_by_staff_user_id` | `integer(32,0)` | NO | `` |
| 6 | `telegram_user_id` | `character varying(32)` | NO | `` |
| 7 | `telegram_chat_id` | `character varying(32)` | NO | `` |
| 8 | `telegram_message_id` | `integer(32,0)` | YES | `` |
| 9 | `title` | `character varying(500)` | YES | `` |
| 10 | `content` | `text` | YES | `` |
| 11 | `announcement_type` | `character varying(20)` | YES | `` |
| 12 | `icon` | `character varying(10)` | YES | `` |
| 13 | `is_pinned` | `boolean` | NO | `false` |
| 14 | `published_post_id` | `integer(32,0)` | YES | `` |
| 15 | `published_announcement_id` | `integer(32,0)` | YES | `` |
| 16 | `push_notification_id` | `character varying(80)` | YES | `` |
| 17 | `expires_at` | `timestamp without time zone` | NO | `` |
| 18 | `created_at` | `timestamp without time zone` | NO | `now()` |
| 19 | `updated_at` | `timestamp without time zone` | NO | `now()` |

Constraints:
- `2200_212033_13_not_null` (CHECK): ``
- `2200_212033_17_not_null` (CHECK): ``
- `2200_212033_18_not_null` (CHECK): ``
- `2200_212033_19_not_null` (CHECK): ``
- `2200_212033_1_not_null` (CHECK): ``
- `2200_212033_2_not_null` (CHECK): ``
- `2200_212033_3_not_null` (CHECK): ``
- `2200_212033_5_not_null` (CHECK): ``
- `2200_212033_6_not_null` (CHECK): ``
- `2200_212033_7_not_null` (CHECK): ``
- `telegram_ops_drafts_created_by_staff_user_id_fkey` (FOREIGN KEY): `created_by_staff_user_id` → `users.user_id`
- `telegram_ops_drafts_published_announcement_id_fkey` (FOREIGN KEY): `published_announcement_id` → `announcements.id`
- `telegram_ops_drafts_published_post_id_fkey` (FOREIGN KEY): `published_post_id` → `posts.id`
- `telegram_ops_drafts_pkey` (PRIMARY KEY): `id` → `telegram_ops_drafts.id`

Indexes:
- `idx_telegram_ops_drafts_staff_created`: `CREATE INDEX idx_telegram_ops_drafts_staff_created ON public.telegram_ops_drafts USING btree (created_by_staff_user_id, created_at DESC)`
- `idx_telegram_ops_drafts_user_status`: `CREATE INDEX idx_telegram_ops_drafts_user_status ON public.telegram_ops_drafts USING btree (telegram_user_id, status)`
- `telegram_ops_drafts_pkey`: `CREATE UNIQUE INDEX telegram_ops_drafts_pkey ON public.telegram_ops_drafts USING btree (id)`

### `telegram_ops_staff_links`
- Relation type: BASE TABLE
- Columns: 9
- Constraints: 10
- Indexes: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('telegram_ops_staff_links_id_seq'::regclass)` |
| 2 | `telegram_user_id` | `character varying(32)` | NO | `` |
| 3 | `telegram_username` | `character varying(120)` | YES | `` |
| 4 | `staff_user_id` | `integer(32,0)` | NO | `` |
| 5 | `is_active` | `boolean` | NO | `true` |
| 6 | `created_by_admin_id` | `integer(32,0)` | YES | `` |
| 7 | `last_seen_at` | `timestamp without time zone` | YES | `` |
| 8 | `created_at` | `timestamp without time zone` | NO | `now()` |
| 9 | `updated_at` | `timestamp without time zone` | NO | `now()` |

Constraints:
- `2200_212010_1_not_null` (CHECK): ``
- `2200_212010_2_not_null` (CHECK): ``
- `2200_212010_4_not_null` (CHECK): ``
- `2200_212010_5_not_null` (CHECK): ``
- `2200_212010_8_not_null` (CHECK): ``
- `2200_212010_9_not_null` (CHECK): ``
- `telegram_ops_staff_links_created_by_admin_id_fkey` (FOREIGN KEY): `created_by_admin_id` → `users.user_id`
- `telegram_ops_staff_links_staff_user_id_fkey` (FOREIGN KEY): `staff_user_id` → `users.user_id`
- `telegram_ops_staff_links_pkey` (PRIMARY KEY): `id` → `telegram_ops_staff_links.id`
- `telegram_ops_staff_links_telegram_user_id_key` (UNIQUE): `telegram_user_id` → `telegram_ops_staff_links.telegram_user_id`

Indexes:
- `idx_telegram_ops_staff_links_staff_user`: `CREATE INDEX idx_telegram_ops_staff_links_staff_user ON public.telegram_ops_staff_links USING btree (staff_user_id)`
- `telegram_ops_staff_links_pkey`: `CREATE UNIQUE INDEX telegram_ops_staff_links_pkey ON public.telegram_ops_staff_links USING btree (id)`
- `telegram_ops_staff_links_telegram_user_id_key`: `CREATE UNIQUE INDEX telegram_ops_staff_links_telegram_user_id_key ON public.telegram_ops_staff_links USING btree (telegram_user_id)`

### `url_click_logs`
- Relation type: BASE TABLE
- Comment: Bảng log click vào URL rút gọn
- Columns: 16
- Constraints: 5
- Indexes: 6
- Triggers: 1

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `log_id` | `integer(32,0)` | NO | `nextval('url_click_logs_log_id_seq'::regclass)` |
| 2 | `url_id` | `integer(32,0)` | NO | `` |
| 3 | `ip_address` | `character varying(45)` | YES | `` |
| 4 | `user_agent` | `text` | YES | `` |
| 5 | `referrer` | `text` | YES | `` |
| 6 | `country_code` | `character varying(5)` | YES | `` |
| 7 | `city` | `character varying(100)` | YES | `` |
| 8 | `device_type` | `character varying(20)` | YES | `` |
| 9 | `browser` | `character varying(50)` | YES | `` |
| 10 | `os` | `character varying(50)` | YES | `` |
| 11 | `clicked_at` | `timestamp without time zone` | YES | `now()` |
| 12 | `latitude` | `numeric(10,7)` | YES | `` |
| 13 | `longitude` | `numeric(10,7)` | YES | `` |
| 14 | `device_fingerprint` | `character varying(50)` | YES | `` |
| 15 | `fingerprint_confidence` | `integer(32,0)` | YES | `0` |
| 16 | `clicker_user_id` | `integer(32,0)` | YES | `` |

Constraints:
- `2200_17047_1_not_null` (CHECK): ``
- `2200_17047_2_not_null` (CHECK): ``
- `url_click_logs_clicker_user_id_fkey` (FOREIGN KEY): `clicker_user_id` → `users.user_id`
- `url_click_logs_url_id_fkey` (FOREIGN KEY): `url_id` → `shortened_urls.url_id`
- `url_click_logs_pkey` (PRIMARY KEY): `log_id` → `url_click_logs.log_id`

Indexes:
- `idx_url_click_logs_clicked_at`: `CREATE INDEX idx_url_click_logs_clicked_at ON public.url_click_logs USING btree (clicked_at)`
- `idx_url_click_logs_clicker_user`: `CREATE INDEX idx_url_click_logs_clicker_user ON public.url_click_logs USING btree (clicker_user_id) WHERE (clicker_user_id IS NOT NULL)`
- `idx_url_click_logs_fingerprint`: `CREATE INDEX idx_url_click_logs_fingerprint ON public.url_click_logs USING btree (device_fingerprint) WHERE (device_fingerprint IS NOT NULL)`
- `idx_url_click_logs_url_id`: `CREATE INDEX idx_url_click_logs_url_id ON public.url_click_logs USING btree (url_id)`
- `idx_url_click_logs_url_id_clicked_at`: `CREATE INDEX idx_url_click_logs_url_id_clicked_at ON public.url_click_logs USING btree (url_id, clicked_at)`
- `url_click_logs_pkey`: `CREATE UNIQUE INDEX url_click_logs_pkey ON public.url_click_logs USING btree (log_id)`

Triggers:
- `trigger_update_click_count`: AFTER INSERT — `EXECUTE FUNCTION update_click_count()`

### `user_blocks`
- Relation type: BASE TABLE
- Columns: 4
- Constraints: 11
- Indexes: 4

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `block_id` | `integer(32,0)` | NO | `nextval('user_blocks_block_id_seq'::regclass)` |
| 2 | `blocker_user_id` | `integer(32,0)` | NO | `` |
| 3 | `blocked_user_id` | `integer(32,0)` | NO | `` |
| 4 | `created_at` | `timestamp without time zone` | NO | `now()` |

Constraints:
- `2200_211061_1_not_null` (CHECK): ``
- `2200_211061_2_not_null` (CHECK): ``
- `2200_211061_3_not_null` (CHECK): ``
- `2200_211061_4_not_null` (CHECK): ``
- `chk_user_blocks_not_self` (CHECK): `` → `user_blocks.blocked_user_id`
- `chk_user_blocks_not_self` (CHECK): `` → `user_blocks.blocker_user_id`
- `fk_user_blocks_blocked` (FOREIGN KEY): `blocked_user_id` → `users.user_id`
- `fk_user_blocks_blocker` (FOREIGN KEY): `blocker_user_id` → `users.user_id`
- `user_blocks_pkey` (PRIMARY KEY): `block_id` → `user_blocks.block_id`
- `uq_user_blocks_blocker_blocked` (UNIQUE): `blocker_user_id, blocked_user_id` → `user_blocks.blocked_user_id`
- `uq_user_blocks_blocker_blocked` (UNIQUE): `blocker_user_id, blocked_user_id` → `user_blocks.blocker_user_id`

Indexes:
- `idx_user_blocks_blocked`: `CREATE INDEX idx_user_blocks_blocked ON public.user_blocks USING btree (blocked_user_id)`
- `idx_user_blocks_blocker`: `CREATE INDEX idx_user_blocks_blocker ON public.user_blocks USING btree (blocker_user_id)`
- `uq_user_blocks_blocker_blocked`: `CREATE UNIQUE INDEX uq_user_blocks_blocker_blocked ON public.user_blocks USING btree (blocker_user_id, blocked_user_id)`
- `user_blocks_pkey`: `CREATE UNIQUE INDEX user_blocks_pkey ON public.user_blocks USING btree (block_id)`

### `user_devices`
- Relation type: BASE TABLE
- Comment: Persistent device registry for push notifications and trusted devices
- Columns: 17
- Constraints: 10
- Indexes: 7

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('user_devices_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `device_id` | `character varying(255)` | NO | `` |
| 4 | `device_name` | `character varying(100)` | YES | `` |
| 5 | `device_type` | `character varying(20)` | NO | `'unknown'::character varying` |
| 6 | `platform` | `character varying(30)` | NO | `'web'::character varying` |
| 7 | `browser` | `character varying(100)` | YES | `` |
| 8 | `os` | `character varying(100)` | YES | `` |
| 9 | `app_version` | `character varying(20)` | YES | `` |
| 10 | `push_token` | `text` | YES | `` |
| 11 | `push_provider` | `character varying(20)` | YES | `` |
| 12 | `is_trusted` | `boolean` | NO | `false` |
| 13 | `trusted_at` | `timestamp without time zone` | YES | `` |
| 14 | `last_ip` | `character varying(45)` | YES | `` |
| 15 | `last_active_at` | `timestamp without time zone` | YES | `now()` |
| 16 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 17 | `updated_at` | `timestamp without time zone` | YES | `now()` |

Constraints:
- `2200_18416_12_not_null` (CHECK): ``
- `2200_18416_1_not_null` (CHECK): ``
- `2200_18416_2_not_null` (CHECK): ``
- `2200_18416_3_not_null` (CHECK): ``
- `2200_18416_5_not_null` (CHECK): ``
- `2200_18416_6_not_null` (CHECK): ``
- `user_devices_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `user_devices_pkey` (PRIMARY KEY): `id` → `user_devices.id`
- `uq_user_devices_user_device` (UNIQUE): `user_id, device_id` → `user_devices.device_id`
- `uq_user_devices_user_device` (UNIQUE): `user_id, device_id` → `user_devices.user_id`

Indexes:
- `idx_user_devices_device_id`: `CREATE INDEX idx_user_devices_device_id ON public.user_devices USING btree (device_id)`
- `idx_user_devices_last_active`: `CREATE INDEX idx_user_devices_last_active ON public.user_devices USING btree (last_active_at DESC)`
- `idx_user_devices_platform`: `CREATE INDEX idx_user_devices_platform ON public.user_devices USING btree (platform)`
- `idx_user_devices_push_token`: `CREATE INDEX idx_user_devices_push_token ON public.user_devices USING btree (push_token) WHERE (push_token IS NOT NULL)`
- `idx_user_devices_user_id`: `CREATE INDEX idx_user_devices_user_id ON public.user_devices USING btree (user_id)`
- `uq_user_devices_user_device`: `CREATE UNIQUE INDEX uq_user_devices_user_device ON public.user_devices USING btree (user_id, device_id)`
- `user_devices_pkey`: `CREATE UNIQUE INDEX user_devices_pkey ON public.user_devices USING btree (id)`

### `user_login_history`
- Relation type: BASE TABLE
- Comment: Tracks all login attempts for security auditing and fraud detection
- Columns: 16
- Constraints: 6
- Indexes: 5

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('user_login_history_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | YES | `` |
| 3 | `email` | `character varying(255)` | NO | `` |
| 4 | `ip_address` | `character varying(45)` | YES | `` |
| 5 | `user_agent` | `text` | YES | `` |
| 6 | `device_type` | `character varying(20)` | YES | `` |
| 7 | `browser` | `character varying(50)` | YES | `` |
| 8 | `os` | `character varying(50)` | YES | `` |
| 9 | `country` | `character varying(100)` | YES | `` |
| 10 | `city` | `character varying(100)` | YES | `` |
| 11 | `login_method` | `character varying(20)` | NO | `'password'::character varying` |
| 12 | `status` | `character varying(20)` | NO | `'success'::character varying` |
| 13 | `failure_reason` | `character varying(100)` | YES | `` |
| 14 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 15 | `browser_version` | `character varying(20)` | YES | `` |
| 16 | `os_version` | `character varying(30)` | YES | `` |

Constraints:
- `2200_18183_11_not_null` (CHECK): ``
- `2200_18183_12_not_null` (CHECK): ``
- `2200_18183_1_not_null` (CHECK): ``
- `2200_18183_3_not_null` (CHECK): ``
- `user_login_history_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `user_login_history_pkey` (PRIMARY KEY): `id` → `user_login_history.id`

Indexes:
- `idx_login_history_email`: `CREATE INDEX idx_login_history_email ON public.user_login_history USING btree (email, created_at DESC)`
- `idx_login_history_ip`: `CREATE INDEX idx_login_history_ip ON public.user_login_history USING btree (ip_address, created_at DESC)`
- `idx_login_history_status`: `CREATE INDEX idx_login_history_status ON public.user_login_history USING btree (status, created_at DESC)`
- `idx_login_history_user_id`: `CREATE INDEX idx_login_history_user_id ON public.user_login_history USING btree (user_id, created_at DESC)`
- `user_login_history_pkey`: `CREATE UNIQUE INDEX user_login_history_pkey ON public.user_login_history USING btree (id)`

### `user_mfa_settings`
- Relation type: BASE TABLE
- Columns: 9
- Constraints: 5
- Indexes: 3

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('user_mfa_settings_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `mfa_type` | `character varying(20)` | NO | `` |
| 4 | `secret_key` | `character varying(255)` | YES | `` |
| 5 | `backup_codes` | `ARRAY` | YES | `` |
| 6 | `is_enabled` | `boolean` | YES | `false` |
| 7 | `verified_at` | `timestamp without time zone` | YES | `` |
| 8 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 9 | `updated_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |

Constraints:
- `2200_28025_1_not_null` (CHECK): ``
- `2200_28025_2_not_null` (CHECK): ``
- `2200_28025_3_not_null` (CHECK): ``
- `user_mfa_settings_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `user_mfa_settings_pkey` (PRIMARY KEY): `id` → `user_mfa_settings.id`

Indexes:
- `idx_mfa_enabled`: `CREATE INDEX idx_mfa_enabled ON public.user_mfa_settings USING btree (is_enabled)`
- `idx_mfa_user`: `CREATE INDEX idx_mfa_user ON public.user_mfa_settings USING btree (user_id)`
- `user_mfa_settings_pkey`: `CREATE UNIQUE INDEX user_mfa_settings_pkey ON public.user_mfa_settings USING btree (id)`

### `user_notifications`
- Relation type: BASE TABLE
- Columns: 9
- Constraints: 8
- Indexes: 2

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `notification_id` | `integer(32,0)` | NO | `nextval('user_notifications_notification_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `title` | `character varying(255)` | NO | `` |
| 4 | `message` | `text` | NO | `` |
| 5 | `type` | `character varying(20)` | YES | `'system'::character varying` |
| 6 | `is_read` | `boolean` | YES | `false` |
| 7 | `link_url` | `character varying(255)` | YES | `` |
| 8 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 9 | `metadata` | `jsonb` | NO | `'{}'::jsonb` |

Constraints:
- `2200_17055_1_not_null` (CHECK): ``
- `2200_17055_2_not_null` (CHECK): ``
- `2200_17055_3_not_null` (CHECK): ``
- `2200_17055_4_not_null` (CHECK): ``
- `2200_17055_9_not_null` (CHECK): ``
- `user_notifications_type_check` (CHECK): `` → `user_notifications.type`
- `user_notifications_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `user_notifications_pkey` (PRIMARY KEY): `notification_id` → `user_notifications.notification_id`

Indexes:
- `idx_notifications_user_read`: `CREATE INDEX idx_notifications_user_read ON public.user_notifications USING btree (user_id, is_read)`
- `user_notifications_pkey`: `CREATE UNIQUE INDEX user_notifications_pkey ON public.user_notifications USING btree (notification_id)`

### `user_ranks`
- Relation type: BASE TABLE
- Comment: User rank configuration with weighted cashback distribution
- Columns: 16
- Constraints: 14
- Indexes: 2

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `rank_id` | `integer(32,0)` | NO | `nextval('user_ranks_rank_id_seq'::regclass)` |
| 2 | `rank_code` | `character varying(20)` | NO | `` |
| 3 | `rank_name` | `character varying(50)` | NO | `` |
| 4 | `rank_name_vi` | `character varying(50)` | NO | `` |
| 5 | `min_orders` | `integer(32,0)` | NO | `0` |
| 6 | `cashback_min_percent` | `numeric(5,2)` | NO | `` |
| 7 | `cashback_max_percent` | `numeric(5,2)` | NO | `` |
| 8 | `cashback_weight_low` | `numeric(5,2)` | NO | `` |
| 9 | `cashback_weight_high` | `numeric(5,2)` | NO | `` |
| 10 | `weight_factor` | `numeric(3,2)` | NO | `0.70` |
| 11 | `badge_color` | `character varying(20)` | NO | `` |
| 12 | `badge_icon` | `character varying(50)` | YES | `` |
| 13 | `display_order` | `integer(32,0)` | NO | `0` |
| 14 | `is_active` | `boolean` | YES | `true` |
| 15 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 16 | `updated_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |

Constraints:
- `2200_17065_10_not_null` (CHECK): ``
- `2200_17065_11_not_null` (CHECK): ``
- `2200_17065_13_not_null` (CHECK): ``
- `2200_17065_1_not_null` (CHECK): ``
- `2200_17065_2_not_null` (CHECK): ``
- `2200_17065_3_not_null` (CHECK): ``
- `2200_17065_4_not_null` (CHECK): ``
- `2200_17065_5_not_null` (CHECK): ``
- `2200_17065_6_not_null` (CHECK): ``
- `2200_17065_7_not_null` (CHECK): ``
- `2200_17065_8_not_null` (CHECK): ``
- `2200_17065_9_not_null` (CHECK): ``
- `user_ranks_pkey` (PRIMARY KEY): `rank_id` → `user_ranks.rank_id`
- `user_ranks_rank_code_key` (UNIQUE): `rank_code` → `user_ranks.rank_code`

Indexes:
- `user_ranks_pkey`: `CREATE UNIQUE INDEX user_ranks_pkey ON public.user_ranks USING btree (rank_id)`
- `user_ranks_rank_code_key`: `CREATE UNIQUE INDEX user_ranks_rank_code_key ON public.user_ranks USING btree (rank_code)`

### `user_referral_tiers`
- Relation type: BASE TABLE
- Comment: Tier hiện tại của user trong hệ thống giới thiệu
- Columns: 8
- Constraints: 12
- Indexes: 4

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('user_referral_tiers_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `tier_id` | `integer(32,0)` | NO | `` |
| 4 | `referral_count` | `integer(32,0)` | NO | `0` |
| 5 | `total_earnings` | `numeric(12,2)` | NO | `0` |
| 6 | `achieved_at` | `timestamp without time zone` | NO | `now()` |
| 7 | `expires_at` | `timestamp without time zone` | YES | `` |
| 8 | `is_current` | `boolean` | NO | `true` |

Constraints:
- `2200_18566_1_not_null` (CHECK): ``
- `2200_18566_2_not_null` (CHECK): ``
- `2200_18566_3_not_null` (CHECK): ``
- `2200_18566_4_not_null` (CHECK): ``
- `2200_18566_5_not_null` (CHECK): ``
- `2200_18566_6_not_null` (CHECK): ``
- `2200_18566_8_not_null` (CHECK): ``
- `user_referral_tiers_tier_id_fkey` (FOREIGN KEY): `tier_id` → `referral_tiers.id`
- `user_referral_tiers_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `user_referral_tiers_pkey` (PRIMARY KEY): `id` → `user_referral_tiers.id`
- `user_referral_tiers_user_id_tier_id_key` (UNIQUE): `user_id, tier_id` → `user_referral_tiers.tier_id`
- `user_referral_tiers_user_id_tier_id_key` (UNIQUE): `user_id, tier_id` → `user_referral_tiers.user_id`

Indexes:
- `idx_user_referral_tiers_tier`: `CREATE INDEX idx_user_referral_tiers_tier ON public.user_referral_tiers USING btree (tier_id)`
- `idx_user_referral_tiers_user`: `CREATE INDEX idx_user_referral_tiers_user ON public.user_referral_tiers USING btree (user_id) WHERE (is_current = true)`
- `user_referral_tiers_pkey`: `CREATE UNIQUE INDEX user_referral_tiers_pkey ON public.user_referral_tiers USING btree (id)`
- `user_referral_tiers_user_id_tier_id_key`: `CREATE UNIQUE INDEX user_referral_tiers_user_id_tier_id_key ON public.user_referral_tiers USING btree (user_id, tier_id)`

### `user_sessions`
- Relation type: BASE TABLE
- Comment: Active user sessions linked to refresh token JTIs
- Columns: 13
- Constraints: 6
- Indexes: 4

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | NO | `nextval('user_sessions_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `jti` | `character varying(255)` | NO | `` |
| 4 | `device_type` | `character varying(50)` | YES | `` |
| 5 | `browser` | `character varying(100)` | YES | `` |
| 6 | `os` | `character varying(100)` | YES | `` |
| 7 | `ip_address` | `character varying(45)` | YES | `` |
| 8 | `login_method` | `character varying(20)` | YES | `'password'::character varying` |
| 9 | `last_active_at` | `timestamp without time zone` | YES | `now()` |
| 10 | `created_at` | `timestamp without time zone` | YES | `now()` |
| 11 | `expires_at` | `timestamp without time zone` | NO | `` |
| 12 | `is_revoked` | `boolean` | YES | `false` |
| 13 | `revoked_at` | `timestamp without time zone` | YES | `` |

Constraints:
- `2200_18205_11_not_null` (CHECK): ``
- `2200_18205_1_not_null` (CHECK): ``
- `2200_18205_2_not_null` (CHECK): ``
- `2200_18205_3_not_null` (CHECK): ``
- `user_sessions_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `user_sessions_pkey` (PRIMARY KEY): `id` → `user_sessions.id`

Indexes:
- `idx_user_sessions_active`: `CREATE INDEX idx_user_sessions_active ON public.user_sessions USING btree (user_id, is_revoked) WHERE (is_revoked = false)`
- `idx_user_sessions_jti`: `CREATE INDEX idx_user_sessions_jti ON public.user_sessions USING btree (jti)`
- `idx_user_sessions_user_id`: `CREATE INDEX idx_user_sessions_user_id ON public.user_sessions USING btree (user_id)`
- `user_sessions_pkey`: `CREATE UNIQUE INDEX user_sessions_pkey ON public.user_sessions USING btree (id)`

### `users`
- Relation type: BASE TABLE
- Columns: 33
- Constraints: 14
- Indexes: 17

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `user_id` | `integer(32,0)` | NO | `nextval('users_user_id_seq'::regclass)` |
| 2 | `email` | `character varying(255)` | NO | `` |
| 3 | `password_hash` | `character varying(255)` | YES | `` |
| 4 | `full_name` | `character varying(100)` | NO | `` |
| 5 | `phone` | `character varying(20)` | YES | `` |
| 6 | `balance` | `numeric(10,2)` | YES | `0.00` |
| 7 | `is_verified` | `boolean` | YES | `false` |
| 8 | `referral_code` | `character varying(20)` | YES | `` |
| 9 | `referred_by` | `integer(32,0)` | YES | `` |
| 10 | `created_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 11 | `updated_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 12 | `role` | `character varying(20)` | YES | `'user'::character varying` |
| 13 | `bank_name` | `character varying(100)` | YES | `` |
| 14 | `bank_account_number` | `character varying(50)` | YES | `` |
| 15 | `bank_account_name` | `character varying(100)` | YES | `` |
| 16 | `google_id` | `character varying(255)` | YES | `` |
| 17 | `rank_code` | `character varying(20)` | YES | `'trainee'::character varying` |
| 18 | `total_orders` | `integer(32,0)` | YES | `0` |
| 19 | `total_cashback_earned` | `numeric(12,2)` | YES | `0` |
| 20 | `rank_updated_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 21 | `facebook_id` | `character varying(255)` | YES | `` |
| 22 | `avatar_url` | `character varying(500)` | YES | `` |
| 23 | `avatar` | `character varying(500)` | YES | `` |
| 24 | `api_token` | `character varying(64)` | YES | `` |
| 25 | `coin_balance` | `bigint(64,0)` | YES | `0` |
| 26 | `telegram_id` | `character varying(50)` | YES | `` |
| 27 | `failed_login_count` | `integer(32,0)` | YES | `0` |
| 28 | `locked_until` | `timestamp without time zone` | YES | `` |
| 29 | `account_status` | `character varying(20)` | YES | `'active'::character varying` |
| 30 | `password_changed_at` | `timestamp without time zone` | YES | `` |
| 31 | `withdrawal_otp_enabled` | `boolean` | NO | `false` |
| 32 | `deletion_requested_at` | `timestamp without time zone` | YES | `` |
| 33 | `scheduled_deletion_at` | `timestamp without time zone` | YES | `` |

Constraints:
- `2200_17075_1_not_null` (CHECK): ``
- `2200_17075_2_not_null` (CHECK): ``
- `2200_17075_31_not_null` (CHECK): ``
- `2200_17075_4_not_null` (CHECK): ``
- `chk_account_status` (CHECK): `` → `users.account_status`
- `fk_users_rank` (FOREIGN KEY): `rank_code` → `user_ranks.rank_code`
- `users_referred_by_fkey` (FOREIGN KEY): `referred_by` → `users.user_id`
- `users_pkey` (PRIMARY KEY): `user_id` → `users.user_id`
- `users_api_token_key` (UNIQUE): `api_token` → `users.api_token`
- `users_email_key` (UNIQUE): `email` → `users.email`
- `users_facebook_id_key` (UNIQUE): `facebook_id` → `users.facebook_id`
- `users_google_id_key` (UNIQUE): `google_id` → `users.google_id`
- `users_referral_code_key` (UNIQUE): `referral_code` → `users.referral_code`
- `users_telegram_id_key` (UNIQUE): `telegram_id` → `users.telegram_id`

Indexes:
- `idx_users_account_status`: `CREATE INDEX idx_users_account_status ON public.users USING btree (account_status)`
- `idx_users_api_token`: `CREATE INDEX idx_users_api_token ON public.users USING btree (api_token)`
- `idx_users_email`: `CREATE INDEX idx_users_email ON public.users USING btree (email)`
- `idx_users_facebook_id`: `CREATE INDEX idx_users_facebook_id ON public.users USING btree (facebook_id)`
- `idx_users_google_id`: `CREATE INDEX idx_users_google_id ON public.users USING btree (google_id)`
- `idx_users_rank_code`: `CREATE INDEX idx_users_rank_code ON public.users USING btree (rank_code)`
- `idx_users_referral_code`: `CREATE INDEX idx_users_referral_code ON public.users USING btree (referral_code)`
- `idx_users_role`: `CREATE INDEX idx_users_role ON public.users USING btree (role)`
- `idx_users_telegram_id`: `CREATE INDEX idx_users_telegram_id ON public.users USING btree (telegram_id)`
- `idx_users_total_orders`: `CREATE INDEX idx_users_total_orders ON public.users USING btree (total_orders)`
- `users_api_token_key`: `CREATE UNIQUE INDEX users_api_token_key ON public.users USING btree (api_token)`
- `users_email_key`: `CREATE UNIQUE INDEX users_email_key ON public.users USING btree (email)`
- `users_facebook_id_key`: `CREATE UNIQUE INDEX users_facebook_id_key ON public.users USING btree (facebook_id)`
- `users_google_id_key`: `CREATE UNIQUE INDEX users_google_id_key ON public.users USING btree (google_id)`
- `users_pkey`: `CREATE UNIQUE INDEX users_pkey ON public.users USING btree (user_id)`
- `users_referral_code_key`: `CREATE UNIQUE INDEX users_referral_code_key ON public.users USING btree (referral_code)`
- `users_telegram_id_key`: `CREATE UNIQUE INDEX users_telegram_id_key ON public.users USING btree (telegram_id)`

### `v_recent_security_activity`
- Relation type: VIEW
- Columns: 8
- Constraints: 0
- Indexes: 0

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `id` | `integer(32,0)` | YES | `` |
| 2 | `event_type` | `character varying(50)` | YES | `` |
| 3 | `severity` | `character varying(20)` | YES | `` |
| 4 | `ip_address` | `character varying(45)` | YES | `` |
| 5 | `action_taken` | `character varying(100)` | YES | `` |
| 6 | `created_at` | `timestamp without time zone` | YES | `` |
| 7 | `user_email` | `character varying(255)` | YES | `` |
| 8 | `user_name` | `character varying(100)` | YES | `` |

### `v_security_metrics`
- Relation type: VIEW
- Columns: 8
- Constraints: 0
- Indexes: 0

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `today_events` | `bigint(64,0)` | YES | `` |
| 2 | `active_critical` | `bigint(64,0)` | YES | `` |
| 3 | `blocked_ips` | `bigint(64,0)` | YES | `` |
| 4 | `whitelisted_ips` | `bigint(64,0)` | YES | `` |
| 5 | `pending_approvals` | `bigint(64,0)` | YES | `` |
| 6 | `unread_alerts` | `bigint(64,0)` | YES | `` |
| 7 | `brute_force_24h` | `bigint(64,0)` | YES | `` |
| 8 | `mfa_enabled_users` | `bigint(64,0)` | YES | `` |

### `v_share_deal_click_order_match`
- Relation type: VIEW
- Columns: 13
- Constraints: 0
- Indexes: 0

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `share_deal_id` | `integer(32,0)` | YES | `` |
| 2 | `share_code` | `character varying(20)` | YES | `` |
| 3 | `sharer_user_id` | `integer(32,0)` | YES | `` |
| 4 | `short_url_id` | `integer(32,0)` | YES | `` |
| 5 | `share_deal_item_id` | `bigint(64,0)` | YES | `` |
| 6 | `share_deal_shop_id` | `bigint(64,0)` | YES | `` |
| 7 | `click_log_id` | `integer(32,0)` | YES | `` |
| 8 | `click_user_id` | `integer(32,0)` | YES | `` |
| 9 | `click_ip` | `character varying(45)` | YES | `` |
| 10 | `click_fingerprint` | `character varying(50)` | YES | `` |
| 11 | `click_time` | `timestamp without time zone` | YES | `` |
| 12 | `clicker_ref_code` | `character varying(20)` | YES | `` |
| 13 | `clicker_email` | `character varying(255)` | YES | `` |

### `v_suspicious_fingerprints`
- Relation type: VIEW
- Columns: 7
- Constraints: 0
- Indexes: 0

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `fingerprint` | `character varying(50)` | YES | `` |
| 2 | `user_count` | `bigint(64,0)` | YES | `` |
| 3 | `ip_count` | `bigint(64,0)` | YES | `` |
| 4 | `total_logs` | `bigint(64,0)` | YES | `` |
| 5 | `first_seen` | `timestamp without time zone` | YES | `` |
| 6 | `last_seen` | `timestamp without time zone` | YES | `` |
| 7 | `contexts` | `ARRAY` | YES | `` |

### `withdrawal_requests`
- Relation type: BASE TABLE
- Columns: 10
- Constraints: 9
- Indexes: 2

| # | Column | Type | Nullable | Default |
|---:|---|---|---|---|
| 1 | `withdrawal_id` | `integer(32,0)` | NO | `nextval('withdrawal_requests_withdrawal_id_seq'::regclass)` |
| 2 | `user_id` | `integer(32,0)` | NO | `` |
| 3 | `amount` | `numeric(10,2)` | NO | `` |
| 4 | `method` | `character varying(50)` | NO | `` |
| 5 | `account_details` | `jsonb` | NO | `` |
| 6 | `status` | `character varying(20)` | YES | `'pending'::character varying` |
| 7 | `requested_at` | `timestamp without time zone` | YES | `CURRENT_TIMESTAMP` |
| 8 | `processed_at` | `timestamp without time zone` | YES | `` |
| 9 | `completed_at` | `timestamp without time zone` | YES | `` |
| 10 | `admin_note` | `text` | YES | `` |

Constraints:
- `2200_17100_1_not_null` (CHECK): ``
- `2200_17100_2_not_null` (CHECK): ``
- `2200_17100_3_not_null` (CHECK): ``
- `2200_17100_4_not_null` (CHECK): ``
- `2200_17100_5_not_null` (CHECK): ``
- `withdrawal_requests_method_check` (CHECK): `` → `withdrawal_requests.method`
- `withdrawal_requests_status_check` (CHECK): `` → `withdrawal_requests.status`
- `withdrawal_requests_user_id_fkey` (FOREIGN KEY): `user_id` → `users.user_id`
- `withdrawal_requests_pkey` (PRIMARY KEY): `withdrawal_id` → `withdrawal_requests.withdrawal_id`

Indexes:
- `idx_withdrawals_user_status`: `CREATE INDEX idx_withdrawals_user_status ON public.withdrawal_requests USING btree (user_id, status)`
- `withdrawal_requests_pkey`: `CREATE UNIQUE INDEX withdrawal_requests_pkey ON public.withdrawal_requests USING btree (withdrawal_id)`