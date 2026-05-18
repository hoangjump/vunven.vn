/**
 * Types for the Vun Vén Rewards
 */

// Re-export coupon types
export * from './coupon';

// User types
export interface User {
  userId: number;
  email: string;
  fullName: string;
  phone?: string;
  balance: number;
  isVerified: boolean;
  referralCode?: string;
  createdAt: string;
}

// Category types
export interface Category {
  categoryId: number;
  categoryName: string;
  slug: string;
  iconUrl?: string;
  displayOrder: number;
  isActive: boolean;
}

// Merchant types
export interface Merchant {
  // Standard fields
  merchantId: number;
  merchantName: string;
  logoUrl?: string;
  coverImageUrl?: string;
  description?: string;
  websiteUrl: string;
  categoryId?: number;
  category?: Category;
  commissionRate: number;
  isActive: boolean;
  isFeatured: boolean;
  clickCount: number;
  // API response aliases
  id?: number;
  name?: string;
  slug?: string;
  cashbackRate?: number;
}

// Cashback Offer types
export interface CashbackOffer {
  offerId: number;
  merchantId: number;
  merchant: Merchant;
  offerTitle: string;
  cashbackRate: number;
  cashbackType: 'percentage' | 'fixed';
  maxCashback?: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  termsConditions?: string;
}

// Transaction types
export type TransactionStatus = 'pending' | 'confirmed' | 'approved' | 'rejected' | 'paid';

export interface CashbackTransaction {
  transactionId: number;
  // Alias for common usage
  id?: number;
  userId: number;
  merchantId: number;
  merchant: Merchant;
  orderId: string;
  itemName?: string;
  orderAmount: number;
  cashbackAmount: number;
  cashbackRate?: number;
  status: TransactionStatus;
  purchaseDate: string;
  confirmedDate?: string;
  approvedDate?: string;
  rejectedDate?: string;
  estimatedApproveDate?: string;
  rejectionReason?: string;
  createdAt: string;
}

// Alias for convenience
export type Transaction = CashbackTransaction;

// Withdrawal types
export type WithdrawalStatus = 'pending' | 'processing' | 'completed' | 'rejected';
export type WithdrawalMethod = 'bank_transfer' | 'paypal' | 'ewallet' | 'voucher';

export interface WithdrawalRequest {
  withdrawalId: number;
  userId: number;
  amount: number;
  method: WithdrawalMethod;
  accountDetails: Record<string, string>;
  status: WithdrawalStatus;
  requestedAt: string;
  processedAt?: string;
  completedAt?: string;
  adminNote?: string;
}

// Notification types
export type NotificationType = 'cashback' | 'withdrawal' | 'system' | 'promotion';

export interface UserNotification {
  notificationId: number;
  userId: number;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  linkUrl?: string;
  createdAt: string;
}

// API Response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}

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

// Auth types
export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: User;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  referralCode?: string;
}

// Cashback Summary
export interface CashbackSummary {
  pending: number;
  confirmed: number;
  approved: number;
  total: number;
  balance: number;
}

// Referral Stats
export interface ReferralStats {
  totalReferrals: number;
  totalEarnings: number;
  pendingEarnings: number;
  referralCode: string;
}
