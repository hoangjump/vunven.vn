/**
 * Base entity with common fields
 */
export interface BaseEntity {
  id: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Pagination params interface
 */
export interface PaginationParams {
  page: number;
  limit: number;
}

/**
 * Paginated response interface
 */
export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

/**
 * API Response interface
 */
export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}

/**
 * JWT Payload interface
 */
export interface JwtPayload {
  sub: number; // user_id
  email?: string; // M1: Optional — no longer included in JWT
  type: 'access' | 'refresh';
  iat?: number;
  exp?: number;
}

/**
 * Cashback Transaction Status
 */
export enum TransactionStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  PAID = 'paid',
}

/**
 * Withdrawal Status
 */
export enum WithdrawalStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  REJECTED = 'rejected',
}

/**
 * Withdrawal Method
 */
export enum WithdrawalMethod {
  BANK_TRANSFER = 'bank_transfer',
  PAYPAL = 'paypal',
  EWALLET = 'ewallet',
  VOUCHER = 'voucher',
}

/**
 * Cashback Type
 */
export enum CashbackType {
  PERCENTAGE = 'percentage',
  FIXED = 'fixed',
}

/**
 * Notification Type
 */
export enum NotificationType {
  CASHBACK = 'cashback',
  WITHDRAWAL = 'withdrawal',
  SYSTEM = 'system',
  PROMOTION = 'promotion',
}

/**
 * Admin Role
 */
export enum AdminRole {
  SUPER_ADMIN = 'super_admin',
  SUPPORT = 'support',
}
