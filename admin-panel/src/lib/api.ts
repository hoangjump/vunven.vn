import axios from 'axios';
import { getApiBaseUrl } from '@/lib/utils';

const API_URL = getApiBaseUrl();

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Helper to get token from zustand persisted storage
const getToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  
  try {
    const storage = localStorage.getItem('admin-auth-storage');
    if (storage) {
      const parsed = JSON.parse(storage);
      return parsed.state?.token || null;
    }
  } catch (e) {
    console.error('Failed to parse auth storage:', e);
  }
  return null;
};

// Add token to requests
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('admin-auth-storage');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export interface LoginCredentials {
  email: string;
  password: string;
  turnstileToken?: string;
}

export interface AdminUser {
  userId: number;
  email: string;
  fullName: string;
  role?: string;
}

export const authService = {
  async login(credentials: LoginCredentials) {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },

  async getProfile() {
    const response = await api.get('/auth/profile');
    return response.data;
  },

  logout() {
    localStorage.removeItem('admin-auth-storage');
  },
};

// Response from API - sensitive fields are hidden
export interface PlatformConfig {
  configId: number;
  platform: string;
  displayName: string;
  isActive: boolean;
  // Only shows if value exists, never shows actual value
  hasApiKey?: boolean;
  hasApiSecret?: boolean;
  hasAccessToken?: boolean;
  hasRefreshToken?: boolean;
  hasCookies?: boolean;
  commissionRate: number;
  cashbackRate: number;
  tokenExpiresAt?: string;
  lastVerifiedAt?: string;
  verificationStatus: string;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

// Form data for create/update - send actual values
export interface PlatformConfigFormData {
  platform?: string;
  displayName?: string;
  isActive?: boolean;
  apiKey?: string;
  apiSecret?: string;
  accessToken?: string;
  refreshToken?: string;
  cookies?: Record<string, any>;
  commissionRate?: number;
  cashbackRate?: number;
}

export interface AiSocialPushSettings {
  configId: number | null;
  platform: string;
  displayName: string;
  isActive: boolean;
  hasApiKey: boolean;
  enabled: boolean;
  provider: 'gemini';
  model: string;
  timeoutMs: number;
  riskThreshold: number;
  verificationStatus: string;
  updatedAt: string | null;
}

export interface AiSocialPushSettingsForm {
  enabled?: boolean;
  provider?: 'gemini';
  apiKey?: string;
  model?: string;
  timeoutMs?: number;
  riskThreshold?: number;
}

export const platformConfigService = {
  async getAll(params?: any) {
    const response = await api.get('/admin/platform-config', { params });
    return response.data;
  },

  async getOne(id: number) {
    const response = await api.get(`/admin/platform-config/${id}`);
    return response.data;
  },

  async create(data: PlatformConfigFormData) {
    const response = await api.post('/admin/platform-config', data);
    return response.data;
  },

  async update(id: number, data: PlatformConfigFormData) {
    const response = await api.put(`/admin/platform-config/${id}`, data);
    return response.data;
  },

  async delete(id: number) {
    const response = await api.delete(`/admin/platform-config/${id}`);
    return response.data;
  },

  async verify(id: number) {
    const response = await api.post(`/admin/platform-config/${id}/verify`);
    return response.data;
  },

  async getAiSocialPush() {
    const response = await api.get('/admin/platform-config/ai-social-push');
    return response.data;
  },

  async updateAiSocialPush(data: AiSocialPushSettingsForm) {
    const response = await api.put('/admin/platform-config/ai-social-push', data);
    return response.data;
  },
};

export const adminService = {
  async getStats() {
    const response = await api.get('/admin/stats');
    return response.data;
  },

  async getSystemStatus() {
    const response = await api.get('/admin/system-status');
    return response.data;
  },

  async reRegisterWebhooks() {
    const response = await api.post('/admin/re-register-webhooks');
    return response.data;
  },

  async getUsers(page: number = 1, limit: number = 20, search?: string) {
    const params: any = { page, limit };
    // Backend doesn't support search yet, only send if needed later
    const response = await api.get('/admin/users', { params });
    return response.data;
  },

  async getTransactions(page: number = 1, limit: number = 20, status?: string) {
    const params: any = { page, limit };
    if (status) params.status = status;
    const response = await api.get('/admin/transactions', { params });
    return response.data;
  },

  async getTransactionDetail(id: string | number) {
    const response = await api.get(`/admin/transactions/${id}`);
    return response.data;
  },

  async approveTransaction(id: string) {
    const response = await api.put(`/admin/transactions/${id}/approve`);
    return response.data;
  },

  async rejectTransaction(id: string, reason?: string) {
    const response = await api.put(`/admin/transactions/${id}/reject`, { reason: reason || 'Từ chối bởi admin' });
    return response.data;
  },

  async revokeTransaction(id: string, reason: string) {
    const response = await api.put(`/admin/transactions/${id}/revoke`, { reason });
    return response.data;
  },

  async getWithdrawals(page: number = 1, limit: number = 20, status?: string) {
    const params: any = { page, limit };
    if (status) params.status = status;
    const response = await api.get('/admin/withdrawals', { params });
    return response.data;
  },

  async processWithdrawal(id: string) {
    const response = await api.put(`/admin/withdrawals/${id}/process`);
    return response.data;
  },

  async approveWithdrawal(id: string, note?: string) {
    const response = await api.put(`/admin/withdrawals/${id}/complete`, { note });
    return response.data;
  },

  async rejectWithdrawal(id: string, reason: string) {
    const response = await api.put(`/admin/withdrawals/${id}/reject`, { reason });
    return response.data;
  },

  // ═══════════════════════════════════════════════
  // USER MANAGEMENT
  // ═══════════════════════════════════════════════

  async getUserById(id: number | string) {
    const response = await api.get(`/admin/users/${id}`);
    return response.data;
  },

  async updateUser(id: number | string, data: { fullName?: string; email?: string; phone?: string; isVerified?: boolean; avatar?: string }) {
    const response = await api.put(`/admin/users/${id}`, data);
    return response.data;
  },

  async uploadUserAvatar(userId: number | string, file: File) {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post(`/admin/users/${userId}/avatar`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  async removeUserAvatar(userId: number | string) {
    const response = await api.delete(`/admin/users/${userId}/avatar`);
    return response.data;
  },

  async deleteUser(id: number | string) {
    const response = await api.delete(`/admin/users/${id}`);
    return response.data;
  },

  async adjustBalance(id: number | string, amount: number, reason: string) {
    const response = await api.put(`/admin/users/${id}/balance`, { amount, reason });
    return response.data;
  },

  async adjustCoins(userId: number | string, amount: number, reason: string) {
    if (amount > 0) {
      const response = await api.post(`/coins/add?userId=${userId}`, {
        coins: amount,
        type: 'adjustment',
        description: reason,
      });
      return response.data;
    } else {
      const response = await api.post(`/coins/deduct?userId=${userId}`, {
        coins: Math.abs(amount),
        reason: reason,
      });
      return response.data;
    }
  },

  async getUserCoinBalance(userId: number | string) {
    const response = await api.get(`/coins/balance`, { params: { userId } });
    return response.data;
  },

  async changeRole(id: number | string, role: string) {
    const response = await api.put(`/admin/users/${id}/role`, { role });
    return response.data;
  },

  async changeRank(id: number | string, rankCode: string) {
    const response = await api.put(`/admin/users/${id}/rank`, { rankCode });
    return response.data;
  },

  async updateAccountStatus(
    id: number | string,
    status: 'active' | 'deletion_scheduled' | 'deleted',
    reason?: string,
  ) {
    const response = await api.put(`/admin/users/${id}/account-status`, { status, reason });
    return response.data;
  },

  async cancelAccountDeletion(id: number | string) {
    const response = await api.post(`/admin/users/${id}/cancel-deletion`);
    return response.data;
  },

  async resetPassword(id: number | string, newPassword: string) {
    const response = await api.put(`/admin/users/${id}/password`, { newPassword });
    return response.data;
  },

  async getUserTransactions(id: number | string, page: number = 1, limit: number = 20) {
    const response = await api.get(`/admin/users/${id}/transactions`, { params: { page, limit } });
    return response.data;
  },

  async getUserLoginHistory(id: number | string, page: number = 1, limit: number = 50) {
    const response = await api.get(`/auth/login-history/admin/user/${id}`, { params: { page, limit } });
    return response.data;
  },

  async updateTransaction(id: number | string, data: { status?: string; cashbackAmount?: number; orderAmount?: number; note?: string }) {
    const response = await api.put(`/admin/transactions/${id}/update`, data);
    return response.data;
  },

  // ═══════════════════════════════════════════════
  // USER BANK ACCOUNTS
  // ═══════════════════════════════════════════════

  async getUserBankAccounts(userId: number | string) {
    const response = await api.get(`/admin/users/${userId}/bank-accounts`);
    return response.data;
  },

  async createUserBankAccount(userId: number | string, data: {
    bankCode: string;
    bankName: string;
    bankShortName: string;
    bankLogo?: string;
    accountNumber: string;
    accountHolderName: string;
    isDefault?: boolean;
  }) {
    const response = await api.post(`/admin/users/${userId}/bank-accounts`, data);
    return response.data;
  },

  async updateUserBankAccount(userId: number | string, bankAccountId: number | string, data: {
    bankCode?: string;
    bankName?: string;
    bankShortName?: string;
    bankLogo?: string;
    accountNumber?: string;
    accountHolderName?: string;
    isDefault?: boolean;
  }) {
    const response = await api.put(`/admin/users/${userId}/bank-accounts/${bankAccountId}`, data);
    return response.data;
  },

  async deleteUserBankAccount(userId: number | string, bankAccountId: number | string) {
    const response = await api.delete(`/admin/users/${userId}/bank-accounts/${bankAccountId}`);
    return response.data;
  },

  async setDefaultUserBankAccount(userId: number | string, bankAccountId: number | string) {
    const response = await api.put(`/admin/users/${userId}/bank-accounts/${bankAccountId}/set-default`);
    return response.data;
  },
};

// ========================================
// CMS Service
// ========================================

export interface CmsCategory {
  categoryId: number;
  name: string;
  slug: string;
  type: 'blog' | 'press' | 'career' | 'partnership' | 'faq' | 'guide';
  description?: string;
  icon?: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface CmsPost {
  postId: number;
  title: string;
  slug: string;
  type: 'blog' | 'press' | 'guide' | 'faq';
  categoryId?: number;
  category?: CmsCategory;
  excerpt?: string;
  content: string;
  featuredImage?: string;
  authorId?: number;
  metaTitle?: string;
  metaDescription?: string;
  status: 'draft' | 'published' | 'archived';
  viewCount: number;
  isFeatured: boolean;
  publishedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CmsCareer {
  careerId: number;
  title: string;
  slug: string;
  department: string;
  location: string;
  employmentType: 'full-time' | 'part-time' | 'contract' | 'internship' | 'remote';
  experienceLevel: 'fresher' | 'junior' | 'mid' | 'senior' | 'lead' | 'manager';
  salaryRange?: string;
  description: string;
  requirements: string;
  benefits: string;
  applicationEmail?: string;
  status: 'draft' | 'published' | 'closed';
  isFeatured?: boolean;
  expiresAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CmsContact {
  contactId: number;
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  category: 'general' | 'support' | 'partnership' | 'press' | 'feedback' | 'complaint';
  message: string;
  status: 'new' | 'read' | 'replied' | 'resolved' | 'spam';
  reply?: string;
  repliedBy?: number;
  repliedAt?: string;
  ipAddress?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CmsPartnership {
  partnershipId: number;
  companyName: string;
  contactName: string;
  email: string;
  phone?: string;
  website?: string;
  partnershipType: 'merchant' | 'affiliate' | 'advertiser' | 'technology' | 'other';
  message?: string;
  status: 'pending' | 'reviewing' | 'approved' | 'rejected';
  notes?: string;
  reviewedBy?: number;
  reviewedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CmsFaq {
  faqId: number;
  question: string;
  answer: string;
  categoryId?: number;
  category?: CmsCategory;
  sortOrder: number;
  isFeatured: boolean;
  isActive: boolean;
  helpfulCount: number;
  notHelpfulCount: number;
  viewCount: number;
  createdAt: string;
  updatedAt?: string;
}

export interface CmsSetting {
  id: number;
  key: string;
  value: any;
  description?: string;
}

export interface CmsStats {
  totalPosts: number;
  totalCareers: number;
  openCareers: number;
  totalContacts: number;
  pendingContacts: number;
  totalPartnerships: number;
  pendingPartnerships: number;
  totalFaqs: number;
}

export const cmsAdminService = {
  // Stats
  async getStats(): Promise<{ success: boolean; data: CmsStats }> {
    const response = await api.get('/admin/cms/stats');
    return response.data;
  },

  // Categories
  async getCategories(type?: string): Promise<{ success: boolean; data: CmsCategory[] }> {
    const params = type ? { type } : {};
    const response = await api.get('/admin/cms/categories', { params });
    return response.data;
  },

  // Posts
  async getPosts(params?: { type?: string; status?: string; page?: number; limit?: number }): Promise<{ success: boolean; data: CmsPost[]; total: number }> {
    const response = await api.get('/admin/cms/posts', { params });
    return response.data;
  },

  async createPost(data: Partial<CmsPost>): Promise<{ success: boolean; data: CmsPost }> {
    const response = await api.post('/admin/cms/posts', data);
    return response.data;
  },

  async updatePost(id: number, data: Partial<CmsPost>): Promise<{ success: boolean; data: CmsPost }> {
    const response = await api.put(`/admin/cms/posts/${id}`, data);
    return response.data;
  },

  async deletePost(id: number): Promise<{ success: boolean }> {
    const response = await api.delete(`/admin/cms/posts/${id}`);
    return response.data;
  },

  // Careers
  async getCareers(params?: { status?: string; page?: number; limit?: number }): Promise<{ success: boolean; data: CmsCareer[]; total: number }> {
    const response = await api.get('/admin/cms/careers', { params });
    return response.data;
  },

  async createCareer(data: Partial<CmsCareer>): Promise<{ success: boolean; data: CmsCareer }> {
    const response = await api.post('/admin/cms/careers', data);
    return response.data;
  },

  async updateCareer(id: number, data: Partial<CmsCareer>): Promise<{ success: boolean; data: CmsCareer }> {
    const response = await api.put(`/admin/cms/careers/${id}`, data);
    return response.data;
  },

  async deleteCareer(id: number): Promise<{ success: boolean }> {
    const response = await api.delete(`/admin/cms/careers/${id}`);
    return response.data;
  },

  // Contacts
  async getContacts(params?: { status?: string; page?: number; limit?: number }): Promise<{ success: boolean; data: CmsContact[]; total: number }> {
    const response = await api.get('/admin/cms/contacts', { params });
    return response.data;
  },

  async updateContactStatus(id: number, status: string): Promise<{ success: boolean }> {
    const response = await api.put(`/admin/cms/contacts/${id}/status`, { status });
    return response.data;
  },

  async replyContact(id: number, reply: string): Promise<{ success: boolean }> {
    const response = await api.post(`/admin/cms/contacts/${id}/reply`, { reply });
    return response.data;
  },

  // Partnerships
  async getPartnerships(params?: { status?: string; page?: number; limit?: number }): Promise<{ success: boolean; data: CmsPartnership[]; total: number }> {
    const response = await api.get('/admin/cms/partnerships', { params });
    return response.data;
  },

  async updatePartnershipStatus(id: number, status: string, notes?: string): Promise<{ success: boolean }> {
    const response = await api.put(`/admin/cms/partnerships/${id}/status`, { status, notes });
    return response.data;
  },

  // FAQs
  async getFaqs(params?: { categoryId?: number; page?: number; limit?: number }): Promise<{ success: boolean; data: CmsFaq[]; total: number }> {
    const response = await api.get('/admin/cms/faqs', { params });
    return response.data;
  },

  async createFaq(data: Partial<CmsFaq>): Promise<{ success: boolean; data: CmsFaq }> {
    const response = await api.post('/admin/cms/faqs', data);
    return response.data;
  },

  async updateFaq(id: number, data: Partial<CmsFaq>): Promise<{ success: boolean; data: CmsFaq }> {
    const response = await api.put(`/admin/cms/faqs/${id}`, data);
    return response.data;
  },

  async deleteFaq(id: number): Promise<{ success: boolean }> {
    const response = await api.delete(`/admin/cms/faqs/${id}`);
    return response.data;
  },

  // Settings
  async getSettings(): Promise<{ success: boolean; data: CmsSetting[] }> {
    const response = await api.get('/admin/cms/settings');
    return response.data;
  },

  async updateSetting(key: string, value: any): Promise<{ success: boolean }> {
    const response = await api.put(`/admin/cms/settings/${key}`, { value });
    return response.data;
  },
};

// =================== COIN SYSTEM ===================

export interface CoinConfig {
  id: number;
  cashbackRate: number;
  withdrawRate: number;
  voucherRate: number;
  minWithdrawCoins: number;
  platformCommissionPercent: number;
  userCommissionPercent: number;
  referralBonusCoins: number;
  refereeBonusCoins: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CoinStats {
  totalCoinsIssued: number;
  totalCoinsRedeemed: number;
  totalCoinsWithdrawn: number;
  activeCoins: number;
  activeUsers: number;
}

export interface RewardStats {
  totalRewards: number;
  activeRewards: number;
  totalRedemptions: number;
  totalCoinsSpent: number;
}

export interface Reward {
  id: number;
  name: string;
  description?: string;
  type: 'voucher_shopee' | 'voucher_lazada' | 'voucher_tiki' | 'voucher_grab' | 'phone_card' | 'gift' | 'lucky_draw';
  coinCost: number;
  vndValue: number;
  imageUrl?: string;
  stock: number;
  redeemedCount: number;
  limitPerUser: number;
  isFeatured: boolean;
  sortOrder: number;
  isActive: boolean;
  validFrom?: string;
  validUntil?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export const coinsService = {
  // Config management
  async getConfig(): Promise<CoinConfig> {
    const response = await api.get('/coins/config');
    return response.data;
  },

  async updateConfig(data: Partial<CoinConfig>): Promise<CoinConfig> {
    const response = await api.put('/coins/config', data);
    return response.data;
  },

  // Stats
  async getStats(): Promise<CoinStats> {
    const response = await api.get('/coins/stats');
    return response.data;
  },

  // User management
  async addCoinsToUser(userId: number, data: {
    coins: number;
    type: 'bonus' | 'adjustment';
    description?: string;
  }) {
    const response = await api.post(`/coins/add?userId=${userId}`, data);
    return response.data;
  },

  async deductCoinsFromUser(userId: number, data: {
    coins: number;
    reason: string;
  }) {
    const response = await api.post(`/coins/deduct?userId=${userId}`, data);
    return response.data;
  },

  async migrateUserBalance(userId: number) {
    const response = await api.post(`/coins/migrate?userId=${userId}`);
    return response.data;
  },
};

export const rewardsService = {
  // Reward CRUD
  async getAll(params?: { type?: string; activeOnly?: boolean; page?: number; limit?: number }) {
    const response = await api.get('/rewards/all', { params });
    return response.data;
  },

  async getById(id: number): Promise<Reward> {
    const response = await api.get(`/rewards/${id}`);
    return response.data;
  },

  async create(data: Partial<Reward>): Promise<Reward> {
    const response = await api.post('/rewards', data);
    return response.data;
  },

  async update(id: number, data: Partial<Reward>): Promise<Reward> {
    const response = await api.put(`/rewards/${id}`, data);
    return response.data;
  },

  // Stats
  async getStats(): Promise<RewardStats> {
    const response = await api.get('/rewards/stats');
    return response.data;
  },
};

// ═══════════════════════════════════════════════
// Events & Minigames
// ═══════════════════════════════════════════════

export interface GameEvent {
  id: number;
  name: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  type: string;
  status: string;
  bannerUrl: string | null;
  thumbnailUrl: string | null;
  startDate: string;
  endDate: string;
  totalBudgetXu: number;
  spentXu: number;
  maxPlaysPerDay: number;
  playCostXu: number;
  minRank: string | null;
  requireVerified: boolean;
  isFeatured: boolean;
  sortOrder: number;
  config: Record<string, unknown>;
  totalPlays: number;
  totalParticipants: number;
  minigames?: GameMinigame[];
  prizes?: GameEventPrize[];
  createdAt: string;
  updatedAt: string;
}

export interface GameMinigame {
  id: number;
  eventId: number;
  name: string;
  gameType: string;
  instructions: string | null;
  thumbnailUrl: string | null;
  isActive: boolean;
  gameConfig: Record<string, unknown>;
  prizeConfig: Record<string, unknown>;
  sortOrder: number;
  createdAt: string;
}

export interface GameEventPrize {
  id: number;
  eventId: number;
  label: string;
  xuAmount: number;
  probability: number;
  maxWins: number;
  currentWins: number;
  imageUrl: string | null;
  color: string | null;
  type: string;
  sortOrder: number;
  isActive: boolean;
}

export const eventsService = {
  async getAll(params?: { status?: string; type?: string; page?: number; limit?: number }) {
    const response = await api.get('/events', { params });
    return response.data;
  },

  async getById(id: number) {
    const response = await api.get(`/events/${id}`);
    return response.data;
  },

  async create(data: Partial<GameEvent>) {
    const response = await api.post('/events', data);
    return response.data;
  },

  async update(id: number, data: Partial<GameEvent>) {
    const response = await api.put(`/events/${id}`, data);
    return response.data;
  },

  async delete(id: number) {
    const response = await api.delete(`/events/${id}`);
    return response.data;
  },

  // Minigames
  async createMinigame(data: Partial<GameMinigame>) {
    const response = await api.post('/minigames', data);
    return response.data;
  },

  async updateMinigame(id: number, data: Partial<GameMinigame>) {
    const response = await api.put(`/minigames/${id}`, data);
    return response.data;
  },

  async deleteMinigame(id: number) {
    const response = await api.delete(`/minigames/${id}`);
    return response.data;
  },
};

// ===================== Announcements =====================
export interface Announcement {
  id: number;
  title: string;
  content: string;
  type: 'info' | 'update' | 'promo' | 'warning' | 'maintenance';
  icon?: string;
  imageUrl?: string | null;
  isPinned: boolean;
  isActive: boolean;
  authorId: number;
  publishedAt: string;
  likeCount: number;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
}

export const announcementsAdminService = {
  async getAll(params?: { limit?: number; page?: number }) {
    const response = await api.get('/announcements/admin/all', { params });
    return response.data;
  },

  async getById(id: number) {
    const response = await api.get(`/announcements/${id}`);
    return response.data;
  },

  async create(data: {
    title: string;
    content: string;
    type?: string;
    icon?: string;
    imageUrl?: string | null;
    isPinned?: boolean;
  }) {
    const response = await api.post('/announcements', data);
    return response.data;
  },

  async update(id: number, data: {
    title?: string;
    content?: string;
    type?: string;
    icon?: string;
    imageUrl?: string | null;
    isPinned?: boolean;
    isActive?: boolean;
  }) {
    const response = await api.put(`/announcements/${id}`, data);
    return response.data;
  },

  async delete(id: number) {
    const response = await api.delete(`/announcements/${id}`);
    return response.data;
  },

  async uploadImage(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/announcements/admin/upload-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },
};

// ===================== Social Channels =====================
export interface SocialChannelItem {
  id: number;
  name: string;
  description: string | null;
  url: string;
  platform: string;
  icon: string;
  members: string | null;
  badge: string | null;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export const socialChannelsService = {
  async getAll() {
    const response = await api.get('/social-channels/admin/all');
    return response.data;
  },

  async create(data: Partial<SocialChannelItem>) {
    const response = await api.post('/social-channels', data);
    return response.data;
  },

  async update(id: number, data: Partial<SocialChannelItem>) {
    const response = await api.put(`/social-channels/${id}`, data);
    return response.data;
  },

  async delete(id: number) {
    const response = await api.delete(`/social-channels/${id}`);
    return response.data;
  },
};

// ===================== Mobile Extensions =====================
export interface MobileExtensionItem {
  id: number;
  moduleKey: string;
  displayName: string;
  placement: string;
  renderType: string;
  icon: string | null;
  title: string | null;
  subtitle: string | null;
  description: string | null;
  actionType: 'native_module' | 'webview' | 'deeplink' | 'external_url';
  actionValue: string | null;
  supportedPlatforms: string[];
  configJson: Record<string, unknown>;
  isActive: boolean;
  sortOrder: number;
  startAt: string | null;
  endAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export const mobileExtensionsService = {
  async getAll() {
    const response = await api.get('/admin/mobile-extensions');
    return response.data;
  },

  async create(data: Partial<MobileExtensionItem>) {
    const response = await api.post('/admin/mobile-extensions', data);
    return response.data;
  },

  async update(id: number, data: Partial<MobileExtensionItem>) {
    const response = await api.put(`/admin/mobile-extensions/${id}`, data);
    return response.data;
  },

  async delete(id: number) {
    const response = await api.delete(`/admin/mobile-extensions/${id}`);
    return response.data;
  },
};

// ===================== Flash Deals (Admin) =====================
export const flashDealsAdminService = {
  async getAll(params?: { page?: number; limit?: number; status?: string }) {
    const response = await api.get('/managed-deals/admin/all', { params });
    return response.data;
  },
  async getStats() {
    const response = await api.get('/managed-deals/admin/stats');
    return response.data;
  },
  async getById(id: number) {
    const response = await api.get(`/managed-deals/${id}`);
    return response.data;
  },
  async create(data: Record<string, unknown>) {
    const response = await api.post('/managed-deals', data);
    return response.data;
  },
  async update(id: number, data: Record<string, unknown>) {
    const response = await api.put(`/managed-deals/${id}`, data);
    return response.data;
  },
  async delete(id: number) {
    const response = await api.delete(`/managed-deals/${id}`);
    return response.data;
  },
  async toggleActive(id: number) {
    const response = await api.put(`/managed-deals/${id}/toggle`);
    return response.data;
  },
};

// ===================== Support Tickets (Admin) =====================
export const supportTicketAdminService = {
  async getAll(params?: { page?: number; limit?: number; status?: string; category?: string }) {
    const response = await api.get('/support-tickets/admin/all', { params });
    return response.data;
  },
  async getStats() {
    const response = await api.get('/support-tickets/admin/stats');
    return response.data;
  },
  async getById(id: number) {
    const response = await api.get(`/support-tickets/admin/${id}`);
    return response.data;
  },
  async reply(id: number, data: { message: string }) {
    const response = await api.post(`/support-tickets/admin/${id}/reply`, data);
    return response.data;
  },
  async updateStatus(id: number, status: string) {
    const response = await api.put(`/support-tickets/admin/${id}/status`, { status });
    return response.data;
  },
  async assign(id: number, staffId: number) {
    const response = await api.put(`/support-tickets/admin/${id}/assign`, { staffId });
    return response.data;
  },
  async updatePriority(id: number, priority: string) {
    const response = await api.put(`/support-tickets/admin/${id}/priority`, { priority });
    return response.data;
  },
};

// ===================== Platform Coupons (Admin) =====================
export const couponAdminService = {
  async getAll(params?: { page?: number; limit?: number; status?: string }) {
    const response = await api.get('/platform-coupons/admin/list', { params });
    return response.data;
  },
  async getStats() {
    const response = await api.get('/platform-coupons/admin/stats');
    return response.data;
  },
  async getById(id: number) {
    const response = await api.get(`/platform-coupons/admin/${id}`);
    return response.data;
  },
  async create(data: Record<string, unknown>) {
    const response = await api.post('/platform-coupons/admin', data);
    return response.data;
  },
  async update(id: number, data: Record<string, unknown>) {
    const response = await api.put(`/platform-coupons/admin/${id}`, data);
    return response.data;
  },
  async delete(id: number) {
    const response = await api.delete(`/platform-coupons/admin/${id}`);
    return response.data;
  },
  async toggleActive(id: number, isActive: boolean) {
    const response = await api.put(`/platform-coupons/admin/${id}`, { isActive });
    return response.data;
  },
};

// ===================== Referral Tiers (Admin) =====================
export const referralTierAdminService = {
  async getAll() {
    const response = await api.get('/referral/admin/tiers');
    return response.data;
  },
  async create(data: Record<string, unknown>) {
    const response = await api.post('/referral/admin/tiers', data);
    return response.data;
  },
  async update(id: number, data: Record<string, unknown>) {
    const response = await api.put(`/referral/admin/tiers/${id}`, data);
    return response.data;
  },
  async delete(id: number) {
    const response = await api.delete(`/referral/admin/tiers/${id}`);
    return response.data;
  },
};

// ═══════════════════════════════════════════════════════════
// SECURITY & MFA
// ═══════════════════════════════════════════════════════════

export interface SecurityMetrics {
  activeThreats: number;
  blockedIPs: number;
  whitelistedIPs: number;
  pendingApprovals: number;
  unreadAlerts: number;
  todayEvents: number;
  failedLogins24h: number;
  mfaEnabledAdmins: number;
  lastSecurityEventAt?: string;
  lastAlertAt?: string;
  adminAuditLogs24h?: number;
}

export interface SecurityEvent {
  id: number;
  eventType: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  userId?: number;
  ipAddress?: string;
  userAgent?: string;
  details: Record<string, unknown>;
  actionTaken?: string;
  resolved: boolean;
  resolvedAt?: string;
  createdAt: string;
}

export interface SecurityAlert {
  id: number;
  alertType: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description?: string;
  metadata: Record<string, unknown>;
  isRead: boolean;
  isResolved: boolean;
  resolvedBy?: number;
  resolvedAt?: string;
  createdAt: string;
}

export interface IpWhitelist {
  id: number;
  ipAddress: string;
  cidr?: string;
  description?: string;
  createdBy?: number;
  createdAt: string;
  isActive: boolean;
}

export interface IpBlacklist {
  id: number;
  ipAddress: string;
  cidr?: string;
  reason?: string;
  threatType?: string;
  expiresAt?: string;
  createdBy?: number;
  createdAt: string;
  isActive: boolean;
}

export interface MfaStatus {
  isEnabled: boolean;
  mfaType?: 'totp' | 'telegram';
  hasBackupCodes: boolean;
  verifiedAt?: string;
}

export interface MfaSetupResponse {
  secret: string;
  qrCodeUrl: string;
  backupCodes: string[];
  mfaType: 'totp' | 'telegram';
}

export const securityService = {
  // Metrics
  async getMetrics(): Promise<SecurityMetrics> {
    const response = await api.get('/security/metrics');
    return response.data.data;
  },

  // Events
  async getEvents(params?: { page?: number; limit?: number; severity?: string; resolved?: boolean; eventType?: string; ipAddress?: string; userId?: number }): Promise<{ events: SecurityEvent[]; total: number }> {
    const response = await api.get('/security/events', { params });
    return response.data.data;
  },

  async resolveEvent(id: number): Promise<void> {
    await api.put('/security/events/resolve', { eventId: id });
  },

  // Alerts
  async getAlerts(params?: { page?: number; limit?: number; unread?: boolean; resolved?: boolean; severity?: string }): Promise<{ alerts: SecurityAlert[]; total: number }> {
    const response = await api.get('/security/alerts', { params });
    return response.data.data;
  },

  async markAlertRead(id: number): Promise<void> {
    await api.put(`/security/alerts/${id}/read`);
  },

  async resolveAlert(id: number): Promise<void> {
    await api.put(`/security/alerts/${id}/resolve`);
  },

  // IP Management
  async getWhitelist(): Promise<IpWhitelist[]> {
    const response = await api.get('/security/ip/whitelisted');
    return response.data.data;
  },

  async addToWhitelist(data: { ipAddress: string; cidr?: string; description?: string }): Promise<IpWhitelist> {
    const response = await api.post('/security/ip/whitelist', data);
    return response.data.data;
  },

  async removeFromWhitelist(ipAddress: string): Promise<void> {
    await api.delete('/security/ip/whitelist', { data: { ipAddress } });
  },

  async getBlacklist(): Promise<IpBlacklist[]> {
    const response = await api.get('/security/ip/blocked');
    return response.data.data;
  },

  async addToBlacklist(data: { ipAddress: string; cidr?: string; reason?: string; threatType?: string; expiresAt?: string }): Promise<IpBlacklist> {
    const response = await api.post('/security/ip/block', data);
    return response.data.data;
  },

  async removeFromBlacklist(ipAddress: string): Promise<void> {
    await api.post('/security/ip/unblock', { ipAddress });
  },

  // Threat feed
  async getThreatFeed(limit: number = 20): Promise<SecurityEvent[]> {
    const response = await api.get('/security/threats', { params: { limit } });
    return response.data.data;
  },

  async getDashboardQueue(): Promise<{
    events: SecurityEvent[];
    alerts: SecurityAlert[];
  }> {
    const [events, alerts] = await Promise.all([
      this.getEvents({ limit: 8, resolved: false }),
      this.getAlerts({ limit: 6, unread: true, resolved: false }),
    ]);
    return { events: events.events, alerts: alerts.alerts };
  },
};

export const mfaService = {
  // Status
  async getStatus(): Promise<MfaStatus> {
    const response = await api.get('/mfa/status');
    return response.data.data;
  },

  // Setup TOTP
  async setupTOTP(): Promise<MfaSetupResponse> {
    const response = await api.post('/mfa/setup/totp');
    return response.data.data;
  },

  // Verify during setup
  async verifyTOTP(code: string): Promise<{ success: boolean }> {
    const response = await api.post('/mfa/verify/totp', { code });
    return response.data.data;
  },

  // Enable MFA
  async enableMFA(code: string, mfaType?: 'totp' | 'telegram', backupCodes?: string[]): Promise<MfaStatus> {
    const response = await api.post('/mfa/enable', { code, mfaType, backupCodes });
    return response.data.data;
  },

  // Disable MFA
  async disableMFA(code: string): Promise<void> {
    const response = await api.post('/mfa/disable', { code });
    return response.data.data;
  },

  // Validate (during login)
  async validateMFA(code: string, backupCode?: string): Promise<{ valid: boolean }> {
    const response = await api.post('/mfa/validate', { code, backupCode });
    return response.data.data;
  },

  // Backup codes
  async getBackupCodes(): Promise<string[]> {
    const response = await api.get('/mfa/backup-codes');
    return response.data.data;
  },

  async regenerateBackupCodes(code: string): Promise<string[]> {
    const response = await api.post('/mfa/backup-codes/regenerate', { code });
    return response.data.data;
  },
};

// Payment Service (SePay)
export const paymentService = {
  // Get all payments (admin)
  async getPayments(params?: {
    page?: number;
    limit?: number;
    status?: string;
    paymentType?: string;
    search?: string;
  }): Promise<{ payments: PaymentRecord[]; total: number }> {
    const response = await api.get('/admin/payments', { params });
    return response.data.data || response.data;
  },

  // Get payment by order code
  async getPayment(orderCode: string): Promise<PaymentRecord> {
    const response = await api.get(`/payment/${orderCode}`);
    return response.data.data;
  },

  // Cancel payment
  async cancelPayment(orderCode: string): Promise<void> {
    await api.post(`/payment/${orderCode}/cancel`);
  },
};

// Types
export interface PaymentRecord {
  id: number;
  orderCode: string;
  amount: number;
  description: string;
  paymentStatus: 'PENDING' | 'PAID' | 'CANCELLED' | 'FAILED';
  paymentType: 'NAP_TIEN' | 'MUA_XU' | 'DICH_VU';
  transactionCode?: string;
  userId?: number;
  user?: {
    userId: number;
    email?: string;
    fullName?: string;
  };
  createdAt: string;
  paidAt?: string;
}

// ===================== Partner Management (Admin) =====================

export interface Partner {
  partnerId: number;
  userId: number;
  nickname: string;
  displayName: string;
  description?: string;
  tier: 'free' | 'pro' | 'ultra';
  status: 'active' | 'suspended' | 'pending';
  logoUrl?: string;
  faviconUrl?: string;
  websiteUrl?: string;
  fanpageUrl?: string;
  // Subscription
  subscriptionStartsAt?: string;
  subscriptionExpiresAt?: string;
  autoRenew?: boolean;
  // Affiliate IDs
  shopeeAffiliateId?: string;
  lazadaAffiliateId?: string;
  tiktokAffiliateId?: string;
  accesstradeId?: string;
  // Branding
  themeConfig?: Record<string, unknown>;
  seoTitle?: string;
  seoDescription?: string;
  ogImageUrl?: string;
  floatingIcons?: unknown[];
  // API Key
  apiKeyPrefix?: string;
  apiKeyCreatedAt?: string;
  apiKeyLastUsed?: string;
  // Timestamps
  createdAt: string;
  updatedAt?: string;
  user?: {
    userId: number;
    email: string;
    fullName: string;
  };
}

export interface PartnerStats {
  totalPartners: number;
  totalFree: number;
  totalPro: number;
  totalUltra: number;
  totalRevenue: number;
}

export interface PartnerDetail extends Partner {
  subscriptionHistory?: PartnerSubscription[];
  apiUsage?: PartnerApiUsage;
  landingPages?: PartnerLandingPage[];
}

export interface PartnerSubscription {
  id: number;
  partnerId: number;
  tier: string;
  startDate: string;
  endDate?: string;
  amount: number;
  status: string;
  createdAt: string;
}

export interface PartnerApiUsage {
  totalRequests: number;
  requestsToday: number;
  requestsThisMonth: number;
  lastRequestAt?: string;
}

export interface PartnerLandingPage {
  id: number;
  partnerId: number;
  title: string;
  slug: string;
  isActive: boolean;
  viewCount: number;
  createdAt: string;
}

export const partnerAdminService = {
  async getAll(params?: {
    page?: number;
    limit?: number;
    search?: string;
    tier?: string;
    status?: string;
  }): Promise<{ success: boolean; data: Partner[]; total: number; meta?: any }> {
    const response = await api.get('/admin/partners', { params });
    return response.data;
  },

  async getById(id: number | string): Promise<{ success: boolean; data: PartnerDetail }> {
    const response = await api.get(`/admin/partners/${id}`);
    return response.data;
  },

  async getStats(): Promise<{ success: boolean; data: PartnerStats }> {
    const response = await api.get('/admin/partners/stats');
    return response.data;
  },

  async updateStatus(id: number | string, status: 'active' | 'suspended'): Promise<{ success: boolean }> {
    const response = await api.put(`/admin/partners/${id}/status`, { status });
    return response.data;
  },

  async updateTier(id: number | string, tier: 'free' | 'pro' | 'ultra'): Promise<{ success: boolean }> {
    const response = await api.put(`/admin/partners/${id}/tier`, { tier });
    return response.data;
  },
};

// Extension License Admin Service
export interface ExtensionLicenseKey {
  id: number;
  licenseKey: string;
  userId: number | null;
  planId: number;
  billingCycle: string;
  status: string;
  maxDevices: number;
  activeDevices: { deviceId: string; activatedAt: string }[];
  activatedAt: string | null;
  expiresAt: string | null;
  revokedAt: string | null;
  revokeReason: string | null;
  notes: string | null;
  generatedBy: number | null;
  batchId: string | null;
  createdAt: string;
  plan?: { code: string; displayName: string; features: Record<string, unknown> };
  user?: { userId: number; email: string; fullName: string };
}

export interface ExtensionUsageLog {
  id: number;
  userId: number;
  licenseId: number | null;
  action: string;
  keyword: string | null;
  itemsCount: number;
  ipAddress: string | null;
  createdAt: string;
}

export const extensionLicenseService = {
  async getDashboard(): Promise<{ success: boolean; data: any }> {
    const response = await api.get('/admin/partner/extension/dashboard');
    return response.data;
  },

  async getKeys(params?: {
    status?: string;
    planId?: number;
    userId?: number;
    batchId?: string;
    page?: number;
    limit?: number;
  }): Promise<{ success: boolean; data: { items: ExtensionLicenseKey[]; total: number } }> {
    const response = await api.get('/admin/partner/extension/keys', { params });
    return response.data;
  },

  async generateKeys(body: { planId: number; count: number; billingCycle?: string; notes?: string }): Promise<{ success: boolean; data: { keys: string[]; count: number } }> {
    const response = await api.post('/admin/partner/extension/keys/generate', body);
    return response.data;
  },

  async revokeKey(keyId: number, reason?: string): Promise<{ success: boolean }> {
    const response = await api.put(`/admin/partner/extension/keys/${keyId}/revoke`, { reason });
    return response.data;
  },

  async extendKey(keyId: number, days: number): Promise<{ success: boolean }> {
    const response = await api.put(`/admin/partner/extension/keys/${keyId}/extend`, { days });
    return response.data;
  },

  async autoActivate(userId: number, planCode: string, billingCycle?: string): Promise<{ success: boolean; data: any }> {
    const response = await api.post(`/admin/partner/extension/users/${userId}/activate`, { planCode, billingCycle });
    return response.data;
  },

  async getUsage(params?: {
    userId?: number;
    action?: string;
    days?: number;
    page?: number;
    limit?: number;
  }): Promise<{ success: boolean; data: { items: ExtensionUsageLog[]; total: number } }> {
    const response = await api.get('/admin/partner/extension/usage', { params });
    return response.data;
  },
};

export interface OpsOverview {
  generatedAt: string;
  queues: {
    pendingReports: number;
    openTickets: number;
    pendingWithdrawals: number;
    pendingTransactions: number;
    pendingClaims: number;
    pendingDeletions: number;
  };
  security: {
    suspiciousLogins24h: number;
    unresolvedSecurityEvents: number;
    unreadSecurityAlerts: number;
  };
  users: {
    totalUsers: number;
    activeDevices30d: number;
    activeSessions: number;
  };
}

export interface OpsUserRef {
  userId?: number;
  email?: string;
  fullName?: string;
  role?: string;
  accountStatus?: string;
  createdAt?: string;
}

export interface OpsRiskUser {
  user: OpsUserRef;
  failedLoginCount24h: number;
  distinctIpCount24h: number;
  unresolvedSecurityEvents: number;
  activeSessions: number;
  activeDevices7d: number;
  deletionScheduled: boolean;
  riskScore: number;
  lastRiskAt: string | null;
  reasons: string[];
}

export interface OpsRiskUsersResponse {
  generatedAt: string;
  users: OpsRiskUser[];
}

export interface OpsSecurityQueue {
  generatedAt: string;
  events: SecurityEvent[];
  alerts: SecurityAlert[];
}

export interface OpsUserSummary {
  user: OpsUserRef & {
    phone?: string;
    balance?: number;
    coinBalance?: number;
    isVerified?: boolean;
    referralCode?: string;
    rankCode?: string;
    deletionRequestedAt?: string | null;
    scheduledDeletionAt?: string | null;
    hasGoogleId?: boolean;
    hasFacebookId?: boolean;
    hasApiToken?: boolean;
  };
  risk: {
    failedLogins24h: number;
    reportsMade: number;
    blocksMade: number;
    blocksReceived: number;
    unresolvedSecurityEvents: number;
    deletionScheduled: boolean;
  };
  devices: Array<Record<string, unknown>>;
  sessions: Array<Record<string, unknown>>;
  loginHistory: Array<Record<string, unknown>>;
  support: Array<Record<string, unknown>>;
  moderation: Record<string, unknown>;
  cashback: Record<string, unknown>;
  notifications: Record<string, unknown>;
  securityEvents: SecurityEvent[];
}

export interface OpsTimelineEvent {
  type: string;
  at: string;
  title: string;
  data: Record<string, unknown>;
}

export const opsService = {
  async getOverview(): Promise<{ success: boolean; data: OpsOverview }> {
    const response = await api.get('/admin/ops/overview');
    return response.data;
  },

  async getDataInventory(): Promise<{ success: boolean; data: any }> {
    const response = await api.get('/admin/ops/data-inventory');
    return response.data;
  },

  async getRiskUsers(limit = 50): Promise<{ success: boolean; data: OpsRiskUsersResponse }> {
    const response = await api.get('/admin/ops/risk/users', {
      params: { limit },
    });
    return response.data;
  },

  async getSecurityQueue(limit = 20): Promise<{ success: boolean; data: OpsSecurityQueue }> {
    const response = await api.get('/admin/ops/security-queue', {
      params: { limit },
    });
    return response.data;
  },

  async revokeUserSessions(userId: number | string, reason?: string): Promise<{ success: boolean; data: { revokedSessions: number } }> {
    const response = await api.post(`/admin/ops/users/${userId}/revoke-sessions`, { reason });
    return response.data;
  },

  async getUserSummary(userId: number | string): Promise<{ success: boolean; data: OpsUserSummary }> {
    const response = await api.get(`/admin/ops/users/${userId}/summary`);
    return response.data;
  },

  async getUserTimeline(userId: number | string): Promise<{ success: boolean; data: OpsTimelineEvent[] }> {
    const response = await api.get(`/admin/ops/users/${userId}/timeline`);
    return response.data;
  },
};
