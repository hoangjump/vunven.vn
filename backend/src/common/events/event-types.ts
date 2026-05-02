/**
 * Application Event Types — all domain events in one place
 *
 * Naming convention: domain.action (dot-separated)
 * Payload interfaces define what data each event carries
 */

// ══════════════════════════════════════════════════════════
// Event Name Constants
// ══════════════════════════════════════════════════════════

export const AppEvents = {
  // ── User Events ──
  USER_REGISTERED: 'user.registered',
  USER_LOGIN: 'user.login',
  USER_LOGIN_FAILED: 'user.login.failed',
  USER_PROFILE_UPDATED: 'user.profile.updated',
  USER_RANK_CHANGED: 'user.rank.changed',
  USER_BANNED: 'user.banned',

  // ── Cashback Events ──
  CASHBACK_CREATED: 'cashback.created',
  CASHBACK_APPROVED: 'cashback.approved',
  CASHBACK_REJECTED: 'cashback.rejected',

  // ── Withdrawal Events ──
  WITHDRAWAL_REQUESTED: 'withdrawal.requested',
  WITHDRAWAL_APPROVED: 'withdrawal.approved',
  WITHDRAWAL_REJECTED: 'withdrawal.rejected',

  // ── Order Events ──
  ORDER_TRACKED: 'order.tracked',
  ORDER_CLAIM_SUBMITTED: 'order.claim.submitted',
  ORDER_CLAIM_APPROVED: 'order.claim.approved',
  ORDER_CLAIM_REJECTED: 'order.claim.rejected',

  // ── Referral Events ──
  REFERRAL_REGISTERED: 'referral.registered',
  REFERRAL_COMMISSION_EARNED: 'referral.commission.earned',

  // ── Click/Tracking Events ──
  CLICK_TRACKED: 'click.tracked',

  // ── Price Alert Events ──
  PRICE_ALERT_TRIGGERED: 'price.alert.triggered',

  // ── Admin Events ──
  ADMIN_ACTION: 'admin.action',

  // ── System Events ──
  SYSTEM_ERROR: 'system.error',
  SYSTEM_HEALTH_CHECK: 'system.health.check',
  CACHE_INVALIDATED: 'cache.invalidated',
} as const;

export type AppEventName = (typeof AppEvents)[keyof typeof AppEvents];

// ══════════════════════════════════════════════════════════
// Event Payload Interfaces
// ══════════════════════════════════════════════════════════

/** Base event metadata — all events extend this */
export interface BaseEventPayload {
  /** Timestamp of event */
  timestamp: Date;
  /** Optional source module */
  source?: string;
}

// ── User Events ──

export interface UserRegisteredEvent extends BaseEventPayload {
  userId: number;
  email: string;
  referralCode?: string;
}

export interface UserLoginEvent extends BaseEventPayload {
  userId: number;
  ip: string;
  userAgent: string;
  method: 'email' | 'google' | 'facebook';
}

export interface UserLoginFailedEvent extends BaseEventPayload {
  email: string;
  ip: string;
  reason: string;
}

export interface UserProfileUpdatedEvent extends BaseEventPayload {
  userId: number;
  fields: string[];
}

export interface UserRankChangedEvent extends BaseEventPayload {
  userId: number;
  oldRank: string;
  newRank: string;
}

export interface UserBannedEvent extends BaseEventPayload {
  userId: number;
  reason: string;
  bannedBy: number;
}

// ── Cashback Events ──

export interface CashbackCreatedEvent extends BaseEventPayload {
  transactionId: number;
  userId: number;
  merchantName: string;
  orderAmount: number;
  cashbackAmount: number;
  platform: string;
}

export interface CashbackApprovedEvent extends BaseEventPayload {
  transactionId: number;
  userId: number;
  cashbackAmount: number;
  xuAmount: number;
}

export interface CashbackRejectedEvent extends BaseEventPayload {
  transactionId: number;
  userId: number;
  reason: string;
}

// ── Withdrawal Events ──

export interface WithdrawalRequestedEvent extends BaseEventPayload {
  withdrawalId: number;
  userId: number;
  amount: number;
  bankName: string;
}

export interface WithdrawalApprovedEvent extends BaseEventPayload {
  withdrawalId: number;
  userId: number;
  amount: number;
}

export interface WithdrawalRejectedEvent extends BaseEventPayload {
  withdrawalId: number;
  userId: number;
  reason: string;
}

// ── Order Events ──

export interface OrderTrackedEvent extends BaseEventPayload {
  userId: number;
  orderId: string;
  platform: string;
  merchantName: string;
  amount: number;
}

export interface OrderClaimEvent extends BaseEventPayload {
  claimId: number;
  userId: number;
  orderId: string;
  platform: string;
}

// ── Referral Events ──

export interface ReferralRegisteredEvent extends BaseEventPayload {
  referrerId: number;
  referredUserId: number;
  referralCode: string;
}

export interface ReferralCommissionEvent extends BaseEventPayload {
  referrerId: number;
  fromUserId: number;
  commissionAmount: number;
  transactionId: number;
}

// ── Click Events ──

export interface ClickTrackedEvent extends BaseEventPayload {
  userId?: number;
  merchantId: number;
  platform: string;
  url: string;
}

// ── Price Alert Events ──

export interface PriceAlertTriggeredEvent extends BaseEventPayload {
  alertId: number;
  userId: number;
  productUrl: string;
  targetPrice: number;
  currentPrice: number;
}

// ── Admin Events ──

export interface AdminActionEvent extends BaseEventPayload {
  adminId: number;
  action: string;
  targetType: string;
  targetId: number | string;
  details?: Record<string, unknown>;
}

// ── System Events ──

export interface SystemErrorEvent extends BaseEventPayload {
  module: string;
  error: string;
  stack?: string;
  context?: Record<string, unknown>;
}

export interface CacheInvalidatedEvent extends BaseEventPayload {
  prefix: string;
  keysDeleted: number;
}

// ══════════════════════════════════════════════════════════
// Event Map — type-safe event name → payload mapping
// ══════════════════════════════════════════════════════════

export interface EventMap {
  [AppEvents.USER_REGISTERED]: UserRegisteredEvent;
  [AppEvents.USER_LOGIN]: UserLoginEvent;
  [AppEvents.USER_LOGIN_FAILED]: UserLoginFailedEvent;
  [AppEvents.USER_PROFILE_UPDATED]: UserProfileUpdatedEvent;
  [AppEvents.USER_RANK_CHANGED]: UserRankChangedEvent;
  [AppEvents.USER_BANNED]: UserBannedEvent;

  [AppEvents.CASHBACK_CREATED]: CashbackCreatedEvent;
  [AppEvents.CASHBACK_APPROVED]: CashbackApprovedEvent;
  [AppEvents.CASHBACK_REJECTED]: CashbackRejectedEvent;

  [AppEvents.WITHDRAWAL_REQUESTED]: WithdrawalRequestedEvent;
  [AppEvents.WITHDRAWAL_APPROVED]: WithdrawalApprovedEvent;
  [AppEvents.WITHDRAWAL_REJECTED]: WithdrawalRejectedEvent;

  [AppEvents.ORDER_TRACKED]: OrderTrackedEvent;
  [AppEvents.ORDER_CLAIM_SUBMITTED]: OrderClaimEvent;
  [AppEvents.ORDER_CLAIM_APPROVED]: OrderClaimEvent;
  [AppEvents.ORDER_CLAIM_REJECTED]: OrderClaimEvent;

  [AppEvents.REFERRAL_REGISTERED]: ReferralRegisteredEvent;
  [AppEvents.REFERRAL_COMMISSION_EARNED]: ReferralCommissionEvent;

  [AppEvents.CLICK_TRACKED]: ClickTrackedEvent;

  [AppEvents.PRICE_ALERT_TRIGGERED]: PriceAlertTriggeredEvent;

  [AppEvents.ADMIN_ACTION]: AdminActionEvent;

  [AppEvents.SYSTEM_ERROR]: SystemErrorEvent;
  [AppEvents.SYSTEM_HEALTH_CHECK]: BaseEventPayload;
  [AppEvents.CACHE_INVALIDATED]: CacheInvalidatedEvent;
}
