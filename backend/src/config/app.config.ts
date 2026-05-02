export const appConfig = () => ({
  // App settings
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3000', 10),
  apiPrefix: process.env.API_PREFIX || 'api/v1',

  // Database
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    name: process.env.DB_DATABASE || 'cashback_platform',
  },

  // Redis
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || '',
  },

  // JWT
  jwt: {
    secret: process.env.JWT_SECRET || 'super-secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'refresh-secret',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  },

  // Cashback settings
  cashback: {
    minWithdrawalAmount: parseInt(
      process.env.MIN_WITHDRAWAL_AMOUNT || '10000',
      10,
    ),
    referralBonus: parseInt(process.env.REFERRAL_BONUS || '50000', 10),
    commissionUserRate: parseInt(process.env.COMMISSION_USER_RATE || '60', 10),
    commissionPlatformRate: parseInt(
      process.env.COMMISSION_PLATFORM_RATE || '40',
      10,
    ),
    clickTrackingTtlDays: parseInt(
      process.env.CLICK_TRACKING_TTL_DAYS || '30',
      10,
    ),
    cashbackPendingDays: parseInt(
      process.env.CASHBACK_PENDING_DAYS || '30',
      10,
    ),
  },

  // Frontend URL
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3001',
});

export type AppConfig = ReturnType<typeof appConfig>;
