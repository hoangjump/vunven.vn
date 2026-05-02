-- Fix columns to camelCase for TypeORM entity mapping

-- Shopee configs
ALTER TABLE shopee_configs RENAME COLUMN display_name TO "displayName";
ALTER TABLE shopee_configs RENAME COLUMN integration_method TO "integrationMethod";
ALTER TABLE shopee_configs RENAME COLUMN app_id TO "appId";
ALTER TABLE shopee_configs RENAME COLUMN app_secret TO "appSecret";
ALTER TABLE shopee_configs RENAME COLUMN access_token TO "accessToken";
ALTER TABLE shopee_configs RENAME COLUMN refresh_token TO "refreshToken";
ALTER TABLE shopee_configs RENAME COLUMN token_expires_at TO "tokenExpiresAt";
ALTER TABLE shopee_configs RENAME COLUMN affiliate_id TO "affiliateId";
ALTER TABLE shopee_configs RENAME COLUMN platform_cashback_percentage TO "platformCashbackPercentage";
ALTER TABLE shopee_configs RENAME COLUMN category_rates TO "categoryRates";
ALTER TABLE shopee_configs RENAME COLUMN api_base_url TO "apiBaseUrl";
ALTER TABLE shopee_configs RENAME COLUMN auto_sync_enabled TO "autoSyncEnabled";
ALTER TABLE shopee_configs RENAME COLUMN sync_interval_minutes TO "syncIntervalMinutes";
ALTER TABLE shopee_configs RENAME COLUMN last_sync_at TO "lastSyncAt";
ALTER TABLE shopee_configs RENAME COLUMN last_sync_status TO "lastSyncStatus";
ALTER TABLE shopee_configs RENAME COLUMN last_sync_error TO "lastSyncError";
ALTER TABLE shopee_configs RENAME COLUMN is_active TO "isActive";
ALTER TABLE shopee_configs RENAME COLUMN verification_status TO "verificationStatus";
ALTER TABLE shopee_configs RENAME COLUMN verified_at TO "verifiedAt";
ALTER TABLE shopee_configs RENAME COLUMN created_at TO "createdAt";
ALTER TABLE shopee_configs RENAME COLUMN updated_at TO "updatedAt";

-- AccessTrade configs
ALTER TABLE accesstrade_configs RENAME COLUMN display_name TO "displayName";
ALTER TABLE accesstrade_configs RENAME COLUMN access_key TO "accessKey";
ALTER TABLE accesstrade_configs RENAME COLUMN secret_key TO "secretKey";
ALTER TABLE accesstrade_configs RENAME COLUMN publisher_id TO "publisherId";
ALTER TABLE accesstrade_configs RENAME COLUMN website_id TO "websiteId";
ALTER TABLE accesstrade_configs RENAME COLUMN sub_id1_label TO "subId1Label";
ALTER TABLE accesstrade_configs RENAME COLUMN sub_id2_label TO "subId2Label";
ALTER TABLE accesstrade_configs RENAME COLUMN sub_id3_label TO "subId3Label";
ALTER TABLE accesstrade_configs RENAME COLUMN default_commission_rate TO "defaultCommissionRate";
ALTER TABLE accesstrade_configs RENAME COLUMN cashback_rate TO "cashbackRate";
ALTER TABLE accesstrade_configs RENAME COLUMN merchant_rates TO "merchantRates";
ALTER TABLE accesstrade_configs RENAME COLUMN api_base_url TO "apiBaseUrl";
ALTER TABLE accesstrade_configs RENAME COLUMN dashboard_url TO "dashboardUrl";
ALTER TABLE accesstrade_configs RENAME COLUMN auto_sync_enabled TO "autoSyncEnabled";
ALTER TABLE accesstrade_configs RENAME COLUMN sync_interval_minutes TO "syncIntervalMinutes";
ALTER TABLE accesstrade_configs RENAME COLUMN last_sync_at TO "lastSyncAt";
ALTER TABLE accesstrade_configs RENAME COLUMN last_sync_status TO "lastSyncStatus";
ALTER TABLE accesstrade_configs RENAME COLUMN last_sync_error TO "lastSyncError";
ALTER TABLE accesstrade_configs RENAME COLUMN last_sync_count TO "lastSyncCount";
ALTER TABLE accesstrade_configs RENAME COLUMN is_active TO "isActive";
ALTER TABLE accesstrade_configs RENAME COLUMN verification_status TO "verificationStatus";
ALTER TABLE accesstrade_configs RENAME COLUMN verified_at TO "verifiedAt";
ALTER TABLE accesstrade_configs RENAME COLUMN created_at TO "createdAt";
ALTER TABLE accesstrade_configs RENAME COLUMN updated_at TO "updatedAt";
