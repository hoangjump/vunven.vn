import axios, { AxiosError, AxiosInstance } from 'axios';
import { setAuthCookies, clearAuthCookies } from '@/lib/auth-cookies';
import { getApiBaseUrl, getApiOrigin } from './utils';

const API_URL = getApiBaseUrl();

/**
 * Axios instance with default configuration
 */
const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

/**
 * Request interceptor to add auth token
 */
api.interceptors.request.use(
  (config) => {
    const token = typeof window !== 'undefined' 
      ? localStorage.getItem('accessToken') 
      : null;
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/**
 * Response interceptor for error handling
 */
interface RetryableRequest {
  _retry?: boolean;
  headers: Record<string, string>;
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequest | undefined;

    // Handle 401 errors (token expired) - only retry once
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      
      // Try to refresh token
      const refreshToken = localStorage.getItem('refreshToken');
      
      if (refreshToken) {
        try {
          const response = await axios.post(`${API_URL}/auth/refresh`, {
            refreshToken,
          });
          
          const { accessToken, refreshToken: newRefreshToken } = response.data.data;
          localStorage.setItem('accessToken', accessToken);
          
          // Store new refresh token (token rotation)
          if (newRefreshToken) {
            localStorage.setItem('refreshToken', newRefreshToken);
          }
          
          // Sync cookies for cross-subdomain auth
          setAuthCookies(accessToken, newRefreshToken || refreshToken);
          
          // Retry original request with new token
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        } catch {
          // Refresh failed, clear tokens and redirect to login
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          clearAuthCookies();
          if (typeof window !== 'undefined') {
            window.location.href = '/login';
          }
        }
      } else {
        // No refresh token, redirect to login
        localStorage.removeItem('accessToken');
        clearAuthCookies();
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
      }
    }

    return Promise.reject(error);
  }
);

export function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: unknown; error?: unknown } | undefined;
    const message = data?.message || data?.error;
    if (typeof message === 'string' && message.trim()) return message;
  }

  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
}

export default api;

/**
 * API Response type
 */
export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}

/**
 * Paginated response type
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

export interface AccessTradeCampaignLink {
  slug: string;
  name: string;
  fallbackUrl?: string | null;
  coverImageUrl: string;
  cashbackLabel: string;
  sortOrder: number;
}

export interface AccessTradeCampaignLinkGenerateResponse {
  success: boolean;
  shortLink?: string;
  slug: string;
  userRefCode?: string;
  message?: string;
}

/**
 * Merchant Service
 */
export const merchantService = {
  getMerchants: async (params?: {
    featured?: boolean;
    limit?: number;
    sortBy?: string;
    category?: string;
    search?: string;
  }) => {
    try {
      if (params?.featured) {
        const response = await api.get('/merchants/featured', { params: { limit: params.limit } });
        return response.data;
      }
      const { featured: _f, ...rest } = params ?? {};
      const response = await api.get('/merchants', { params: rest });
      return response.data;
    } catch (error) {
      console.error('Failed to fetch merchants:', error);
      return { data: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 } };
    }
  },

  getMerchantBySlug: async (slug: string) => {
    try {
      const response = await api.get(`/merchants/${slug}`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch merchant:', error);
      return { data: null };
    }
  },
};

/**
 * AccessTrade User Orders Service
 */
export const accessTradeUserService = {
  getMyOrders: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    region?: string;
  }) => {
    try {
      const response = await api.get('/accesstrade/my-orders', { params });
      return response.data;
    } catch (error) {
      console.error('Failed to fetch AT orders:', error);
      return { data: [], meta: { total: 0, page: 1, limit: 20, totalPages: 0 } };
    }
  },

  getMySummary: async () => {
    try {
      const response = await api.get('/accesstrade/my-summary');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch AT summary:', error);
      return { totalOrders: 0, pendingCount: 0, approvedCount: 0, rejectedCount: 0, totalCashback: 0, pendingCashback: 0, byRegion: {} };
    }
  },
};

export const accessTradeCampaignService = {
  getCampaignLinks: async (surface?: 'web_homepage' | 'ios_dashboard' | 'ios_page') => {
    try {
      const response = await api.get('/accesstrade/campaign-links', {
        params: surface ? { surface } : undefined,
      });
      return (response.data?.data || []) as AccessTradeCampaignLink[];
    } catch (error) {
      console.error('Failed to fetch AccessTrade campaign links:', error);
      return [];
    }
  },

  generateCampaignLink: async (slug: string): Promise<AccessTradeCampaignLinkGenerateResponse> => {
    const response = await api.post('/accesstrade/campaign-links/generate', { slug });
    return response.data;
  },
};

/**
 * Transaction Service
 */
export const transactionService = {
  getMyTransactions: async (params?: { 
    limit?: number; 
    page?: number;
    status?: string;
  }) => {
    try {
      const response = await api.get('/cashback/transactions', { params });
      // API returns { success, data: { data: [], meta: {} } }
      const result = response.data;
      return {
        data: result?.data?.data || result?.data || [],
        meta: result?.data?.meta || result?.meta || { total: 0, page: 1, limit: 10, totalPages: 0 }
      };
    } catch (error) {
      console.error('Failed to fetch transactions:', error);
      return { data: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 } };
    }
  },

  getTransactionById: async (id: number) => {
    try {
      const response = await api.get(`/transactions/${id}`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch transaction:', error);
      return { data: null };
    }
  },
};

/**
 * Category Service
 */
export const categoryService = {
  getCategories: async () => {
    try {
      const response = await api.get('/categories');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch categories:', error);
      return { data: [] };
    }
  },
};

/**
 * Coupon Service - via Backend proxy (token kept server-side)
 */
export const couponService = {
  getCoupons: async (params?: {
    page?: number;
    limit?: number;
    campaign?: string;
    short_time_left?: boolean;
  }) => {
    try {
      const response = await api.get('/coupons', {
        params: {
          page: params?.page || 1,
          limit: params?.limit || 20,
          campaign: params?.campaign || '4751584435713464237',
          short_time_left: params?.short_time_left || false,
        },
      });
      return response.data;
    } catch (error) {
      console.error('Failed to fetch coupons:', error);
      return { count: 0, data: [] };
    }
  },
};

/**
 * Shopee Affiliate Link Service
 * Tạo affiliate link từ link Shopee gốc
 */
export const shopeeService = {
  /**
   * Generate affiliate link từ link Shopee (authenticated - có subid2)
   */
  generateAffiliateLink: async (originalLink: string, region: string = 'vn', subId3?: string) => {
    const response = await api.post('/shopee/generate-link', {
      originalLink,
      region,
      ...(subId3 ? { subId3 } : {}),
    });
    return response.data;
  },

  /**
   * Generate affiliate link public (không cần auth - không kèm subid2)
   * Dùng cho user chưa đăng nhập
   * Note: /facebook endpoint is excluded from /api/v1 prefix
   */
  generatePublicLink: async (originalLink: string, subid1: string = 'VunVenDeals', subid2?: string) => {
    const response = await axios.get(`${getApiOrigin()}/facebook`, {
      params: { url: originalLink, subid1, ...(subid2 ? { subid2 } : {}) },
    });
    return response.data;
  },

  /**
   * Generate nhiều links cùng lúc
   */
  generateAffiliateLinksBatch: async (links: string[], region: string = 'vn') => {
    const response = await api.post('/shopee/generate-links-batch', {
      links,
      region,
    });
    return response.data;
  },
};

/**
 * URL Shortener Service
 * Rút gọn link affiliate để dễ chia sẻ
 */
export const urlShortenerService = {
  /**
   * Tạo link rút gọn
   */
  createShortUrl: async (data: {
    originalUrl: string;
    customCode?: string;
    title?: string;
    expiresAt?: string;
  }) => {
    const response = await api.post('/url-shortener', data);
    return response.data;
  },

  /**
   * Lấy analytics của link
   */
  getAnalytics: async (shortCode: string) => {
    const response = await api.get(`/url-shortener/${shortCode}/analytics`);
    return response.data;
  },

  /**
   * Lấy danh sách link của user
   */
  getMyUrls: async (params?: { page?: number; limit?: number }) => {
    const response = await api.get('/url-shortener', { params });
    return response.data;
  },
};

/**
 * CMS Service
 * Quản lý nội dung tĩnh: FAQ, Careers, Press, Guide
 */
export const cmsService = {
  /**
   * Lấy danh mục
   */
  getCategories: async (type?: string) => {
    const response = await api.get('/cms/categories', { params: { type } });
    return response.data;
  },

  /**
   * Lấy bài viết (blog, press, guide)
   */
  getPosts: async (params?: {
    type?: string;
    categoryId?: number;
    featured?: boolean;
    limit?: number;
    page?: number;
  }) => {
    const response = await api.get('/cms/posts', { params });
    return response.data;
  },

  /**
   * Lấy chi tiết bài viết
   */
  getPostBySlug: async (slug: string) => {
    const response = await api.get(`/cms/posts/${slug}`);
    return response.data;
  },

  /**
   * Lấy danh sách bài viết blog
   */
  getBlogPosts: async (params?: {
    categoryId?: number;
    featured?: boolean;
    limit?: number;
    page?: number;
    search?: string;
  }) => {
    const response = await api.get('/cms/blog', { params });
    return response.data;
  },

  /**
   * Lấy chi tiết bài viết blog theo slug
   */
  getBlogPostBySlug: async (slug: string) => {
    const response = await api.get(`/cms/blog/${slug}`);
    return response.data;
  },

  /**
   * Lấy bài viết liên quan
   */
  getRelatedPosts: async (postId: number, limit?: number) => {
    const response = await api.get(`/cms/blog/${postId}/related`, { params: { limit } });
    return response.data;
  },

  /**
   * Lấy danh mục blog
   */
  getBlogCategories: async () => {
    const response = await api.get('/cms/categories', { params: { type: 'blog' } });
    return response.data;
  },

  /**
   * Lấy tin tức báo chí
   */
  getPressReleases: async (params?: { limit?: number; page?: number }) => {
    const response = await api.get('/cms/press', { params });
    return response.data;
  },

  /**
   * Lấy hướng dẫn sử dụng
   */
  getGuides: async (params?: { categoryId?: number; limit?: number }) => {
    const response = await api.get('/cms/guides', { params });
    return response.data;
  },

  /**
   * Lấy danh sách tuyển dụng
   */
  getCareers: async (params?: {
    department?: string;
    featured?: boolean;
    limit?: number;
    page?: number;
  }) => {
    const response = await api.get('/cms/careers', { params });
    return response.data;
  },

  /**
   * Lấy chi tiết vị trí tuyển dụng
   */
  getCareerBySlug: async (slug: string) => {
    const response = await api.get(`/cms/careers/${slug}`);
    return response.data;
  },

  /**
   * Lấy FAQ
   */
  getFaqs: async (params?: { categoryId?: number; featured?: boolean; grouped?: boolean }) => {
    const response = await api.get('/cms/faqs', { params });
    return response.data;
  },

  /**
   * Đánh giá FAQ có hữu ích không
   */
  markFaqHelpful: async (faqId: number, helpful: boolean) => {
    const response = await api.post(`/cms/faqs/${faqId}/helpful`, { helpful });
    return response.data;
  },

  /**
   * Lấy cài đặt công khai
   */
  getSettings: async (group?: string) => {
    const response = await api.get('/cms/settings', { params: { group } });
    return response.data;
  },

  /**
   * Gửi form liên hệ
   */
  submitContact: async (data: {
    fullName: string;
    email: string;
    phone?: string;
    category?: string;
    subject: string;
    message: string;
  }) => {
    const response = await api.post('/cms/contact', data);
    return response.data;
  },

  /**
   * Gửi đơn đăng ký hợp tác
   */
  submitPartnership: async (data: {
    companyName: string;
    contactName: string;
    email: string;
    phone?: string;
    website?: string;
    partnershipType: string;
    description: string;
  }) => {
    const response = await api.post('/cms/partnership', data);
    return response.data;
  },
};

/**
 * User Rank Service
 * Quản lý hệ thống rank người dùng
 */
export interface RankConfig {
  code: string;
  name: string;
  nameVi: string;
  minOrders: number;
  cashbackMinPercent: number;
  cashbackMaxPercent: number;
  cashbackWeightLow: number;
  cashbackWeightHigh: number;
  weightFactor: number;
  badgeColor: string;
  badgeIcon: string;
  avgCashback: number;
  companyRetention: number;
  cashbackBonus: number; // Bonus % compared to base rank
}

export interface UserRankInfo {
  currentRank: RankConfig;
  nextRank: RankConfig | null;
  totalOrders: number;
  ordersToNextRank: number;
  progress: number;
}

export const rankService = {
  /**
   * Lấy rank info của user hiện tại
   */
  getMyRank: async (): Promise<{ success: boolean; data: UserRankInfo }> => {
    const response = await api.get('/users/rank');
    return response.data;
  },

  /**
   * Lấy danh sách tất cả ranks
   */
  getAllRanks: async (): Promise<{ success: boolean; data: RankConfig[] }> => {
    const response = await api.get('/users/ranks');
    return response.data;
  },
};

// ============ Social Feed Types ============
export interface PostUser {
  userId: number;
  fullName: string;
  email?: string;
  role: 'user' | 'admin' | 'staff' | 'employee' | 'bot';
  avatar?: string;
}

export interface Post {
  id: string;
  userId: number;
  user?: PostUser;
  // Legacy fields for backward compatibility
  authorId?: string;
  authorType?: 'employee' | 'bot' | 'admin' | 'staff' | 'user';
  authorName?: string;
  authorAvatar?: string;
  content: string;
  contentType?: 'text' | 'image' | 'video' | 'poll';
  postType?: 'text' | 'image' | 'video' | 'poll';
  imageUrl?: string;
  videoUrl?: string;
  mediaUrl?: string;
  media?: Array<{
    id?: number;
    type: 'image';
    url: string;
    provider?: string | null;
    sortOrder?: number;
  }>;
  isPinned?: boolean;
  isPublished?: boolean;
  likesCount: number;
  commentsCount: number;
  isLiked?: boolean;
  poll?: Poll;
  createdAt: string;
  updatedAt: string;
}

export interface Poll {
  id: string;
  question: string;
  options: PollOption[];
  endsAt?: string;
  totalVotes: number;
  userVotedOptionId?: string;
}

export interface PollOption {
  id: string;
  text: string;
  votesCount: number;
  percentage: number;
}

export interface PostComment {
  id: string;
  postId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  content: string;
  parentId?: string;
  replies?: PostComment[];
  createdAt: string;
}

export interface ChatRoom {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  onlineCount?: number;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  userId: string;
  userName: string;
  userRole?: 'user' | 'admin' | 'staff' | 'employee' | 'bot';
  userAvatar?: string;
  content: string;
  imageUrl?: string;
  createdAt: string;
}

// ============ Social Feed Service ============
export const socialFeedService = {
  /**
   * Lấy danh sách bài đăng
   */
  getFeed: async (params?: { page?: number; limit?: number }): Promise<ApiResponse<{ posts: Post[]; total: number }>> => {
    const response = await api.get('/social-feed', { params });
    return response.data;
  },

  /**
   * Lấy chi tiết bài đăng
   */
  getPost: async (postId: string): Promise<ApiResponse<Post>> => {
    const response = await api.get(`/social-feed/${postId}`);
    return response.data;
  },

  /**
   * Toggle like bài đăng
   */
  toggleLike: async (postId: string): Promise<ApiResponse<{ liked: boolean; likesCount: number }>> => {
    const response = await api.post(`/social-feed/${postId}/like`);
    return response.data;
  },

  /**
   * Lấy comments của bài đăng
   */
  getComments: async (postId: string, params?: { page?: number; limit?: number }): Promise<ApiResponse<{ comments: PostComment[]; total: number }>> => {
    const response = await api.get(`/social-feed/${postId}/comments`, { params });
    return response.data;
  },

  /**
   * Tạo comment
   */
  createComment: async (postId: string, data: { content: string; parentId?: string }): Promise<ApiResponse<PostComment>> => {
    const response = await api.post(`/social-feed/${postId}/comments`, data);
    return response.data;
  },

  /**
   * Vote poll
   */
  votePoll: async (postId: string, optionId: string): Promise<ApiResponse<Poll>> => {
    const response = await api.post(`/social-feed/${postId}/poll/vote`, { optionId });
    return response.data;
  },
};

// ============ Chat Zones Service ============
export const chatZonesService = {
  /**
   * Lấy danh sách phòng chat
   */
  getRooms: async (): Promise<ApiResponse<ChatRoom[]>> => {
    const response = await api.get('/chat-zones/rooms');
    return response.data;
  },

  /**
   * Lấy chi tiết phòng chat
   */
  getRoom: async (roomId: string): Promise<ApiResponse<ChatRoom>> => {
    const response = await api.get(`/chat-zones/rooms/${roomId}`);
    return response.data;
  },

  /**
   * Lấy lịch sử tin nhắn
   */
  getMessages: async (roomId: string, params?: { page?: number; limit?: number; before?: string }): Promise<ApiResponse<{ messages: ChatMessage[]; total: number }>> => {
    const response = await api.get(`/chat-zones/rooms/${roomId}/messages`, { params });
    return response.data;
  },

  /**
   * Lấy danh sách online users
   */
  getOnlineUsers: async (roomId: string): Promise<ApiResponse<{ odto?: number; users?: string[] }>> => {
    const response = await api.get(`/chat-zones/rooms/${roomId}/online`);
    return response.data;
  },
};

/**
 * TikTok Shop Affiliate Link Service
 * Tạo affiliate link từ link TikTok Shop gốc
 */
export const tiktokShopService = {
  /**
   * Generate affiliate link từ link TikTok Shop
   */
  generateAffiliateLink: async (productUrl: string, options?: {
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
    utmContent?: string;
    sub1?: string;
    sub2?: string;
    sub3?: string;
    sub4?: string;
  }) => {
    const response = await api.post('/tiktokshop/generate-link', {
      productUrl,
      ...options,
    });
    return response.data;
  },

  /**
   * Kiểm tra xem URL có phải TikTok Shop không
   */
  checkUrl: async (url: string): Promise<{ isTikTokUrl: boolean }> => {
    const response = await api.get('/tiktokshop/check-url', {
      params: { url },
    });
    return response.data;
  },
};

/**
 * Tiki Service
 */
export const tikiService = {
  generateAffiliateLink: async (originalLink: string) => {
    const response = await api.post('/tiki/generate-link', { originalLink });
    return response.data;
  },
};

export const lazadaService = {
  /**
   * Generate AccessTrade-backed affiliate link từ link Lazada
   */
  generateAffiliateLink: async (productUrl: string, options?: {
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
    utmContent?: string;
    sub1?: string;
    sub2?: string;
    sub3?: string;
  }) => {
    const response = await api.post('/lazada/generate-link', {
      productUrl,
      ...options,
    });
    return response.data;
  },

  /**
   * Kiểm tra xem URL có phải Lazada không
   */
  checkUrl: async (url: string): Promise<{ isLazadaUrl: boolean }> => {
    const response = await api.get('/lazada/check-url', {
      params: { url },
    });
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
}

export interface CoinBalance {
  coinBalance: number;
  pendingCoins: number;
  totalEarned: number;
  vndEquivalent: number;
  config: {
    cashbackRate: number;
    withdrawRate: number;
    voucherRate: number;
    minWithdrawCoins: number;
  };
}

export interface CoinTransaction {
  id: number;
  userId: number;
  amount: number;
  type: string;
  balanceBefore: number;
  balanceAfter: number;
  rateApplied: number;
  vndEquivalent: number;
  referenceType?: string;
  referenceId?: string;
  description: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface CoinCalculation {
  totalCommission: number;
  platformShare: number;
  userShare: number;
  coins: number;
}

export interface GoalJar {
  id: number;
  userId: number;
  name: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  targetAmount: number;
  currentAmount: number;
  status: 'active' | 'completed' | 'archived';
  sortOrder: number;
  dueDate: string | null;
  completedAt: string | null;
  archivedAt: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface GoalJarTransaction {
  id: number;
  jarId: number;
  userId: number;
  type: 'deposit' | 'withdraw' | 'auto_deposit' | 'adjustment';
  amount: number;
  jarBalanceAfter: number;
  description: string | null;
  createdAt: string;
}

export interface GoalJarSummary {
  totalBalance: number;
  reservedInJars: number;
  availableBalance: number;
  activeJarCount: number;
  completedJarCount: number;
}

export interface CreateGoalJarPayload {
  name: string;
  targetAmount: number;
  description?: string;
  icon?: string;
  color?: string;
  dueDate?: string;
  metadata?: Record<string, unknown>;
}

export interface UpdateGoalJarPayload extends Partial<CreateGoalJarPayload> {
  sortOrder?: number;
}

export interface GoalJarMovePayload {
  amount: number;
  description?: string;
}

/**
 * Coins Service
 * Manage coin (hạt gạo) balance and transactions
 */
export const goalJarsService = {
  getAll: async (params?: { status?: string }): Promise<{
    jars: GoalJar[];
    summary: GoalJarSummary;
  }> => {
    const response = await api.get('/goal-jars', { params });
    return response.data;
  },

  getSummary: async (): Promise<GoalJarSummary> => {
    const response = await api.get('/goal-jars/summary');
    return response.data;
  },

  getById: async (id: number): Promise<{
    jar: GoalJar;
    transactions: GoalJarTransaction[];
    summary: GoalJarSummary;
  }> => {
    const response = await api.get(`/goal-jars/${id}`);
    return response.data;
  },

  create: async (payload: CreateGoalJarPayload): Promise<{
    jar: GoalJar;
    summary: GoalJarSummary;
  }> => {
    const response = await api.post('/goal-jars', payload);
    return response.data;
  },

  update: async (id: number, payload: UpdateGoalJarPayload): Promise<GoalJar> => {
    const response = await api.patch(`/goal-jars/${id}`, payload);
    return response.data;
  },

  deposit: async (id: number, payload: GoalJarMovePayload): Promise<{
    jar: GoalJar;
    transaction: GoalJarTransaction;
    summary: GoalJarSummary;
  }> => {
    const idempotencyKey = `goal-jar-deposit-${id}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const response = await api.post(`/goal-jars/${id}/deposit`, payload, {
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    return response.data;
  },

  withdraw: async (id: number, payload: GoalJarMovePayload): Promise<{
    jar: GoalJar;
    transaction: GoalJarTransaction;
    summary: GoalJarSummary;
  }> => {
    const idempotencyKey = `goal-jar-withdraw-${id}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const response = await api.post(`/goal-jars/${id}/withdraw`, payload, {
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    return response.data;
  },

  archive: async (id: number): Promise<GoalJar> => {
    const response = await api.post(`/goal-jars/${id}/archive`);
    return response.data;
  },

  getTransactions: async (id: number, params?: { page?: number; limit?: number }): Promise<{
    transactions: GoalJarTransaction[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> => {
    const response = await api.get(`/goal-jars/${id}/transactions`, { params });
    return response.data;
  },
};

export const coinsService = {
  /**
   * Get coin system config
   */
  getConfig: async (): Promise<CoinConfig> => {
    const response = await api.get('/coins/config');
    return response.data;
  },

  /**
   * Get user's coin balance with rate info
   */
  getBalance: async (): Promise<CoinBalance> => {
    const response = await api.get('/coins/balance');
    return response.data;
  },

  /**
   * Calculate coins from VND (preview)
   */
  calculate: async (vndAmount: number): Promise<CoinCalculation> => {
    const response = await api.get('/coins/calculate', {
      params: { vnd: vndAmount },
    });
    return response.data;
  },

  /**
   * Get transaction history
   */
  getTransactions: async (params?: {
    type?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    transactions: CoinTransaction[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> => {
    const response = await api.get('/coins/transactions', { params });
    return response.data;
  },

  /**
   * Withdraw coins to money
   */
  withdraw: async (data: {
    coins: number;
    method: 'bank' | 'momo';
    bankAccountId?: number;
    momoPhone?: string;
    momoName?: string;
  }): Promise<{
    coinsDeducted: number;
    vndAmount: number;
    withdrawalId: number | null;
    transaction: CoinTransaction;
  }> => {
    const idempotencyKey = `withdraw-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const response = await api.post('/coins/withdraw', data, {
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    return response.data;
  },
};

// =================== REWARDS SYSTEM ===================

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
  limitPerUser?: number;
  isActive: boolean;
  isFeatured: boolean;
  validFrom?: string;
  validUntil?: string;
}

export interface RewardRedemption {
  id: number;
  userId: number;
  rewardId: number;
  coinSpent: number;
  vndValue: number;
  status: 'pending' | 'processing' | 'delivered' | 'cancelled' | 'expired';
  voucherCode?: string;
  voucherExpiresAt?: string;
  note?: string;
  createdAt: string;
}

/**
 * Rewards Service
 * Manage voucher/gift redemption with coins
 */
export const rewardsService = {
  /**
   * Get available rewards
   */
  getAvailable: async (params?: {
    type?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    rewards: Reward[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> => {
    const response = await api.get('/rewards', { params });
    return response.data;
  },

  /**
   * Get reward details
   */
  getById: async (id: number): Promise<Reward> => {
    const response = await api.get(`/rewards/${id}`);
    return response.data;
  },

  /**
   * Redeem a reward
   */
  redeem: async (rewardId: number, metadata?: Record<string, any>): Promise<{
    redemption: RewardRedemption;
    coinSpent: number;
    reward: Reward;
  }> => {
    const response = await api.post('/rewards/redeem', { rewardId, metadata });
    return response.data;
  },

  /**
   * Get my redemption history
   */
  getMyRedemptions: async (params?: {
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    redemptions: RewardRedemption[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> => {
    const response = await api.get('/rewards/redemptions/me', { params });
    return response.data;
  },
};

// ══════════════════════════════════════════════════════════
// Login History Service
// ══════════════════════════════════════════════════════════
export const loginHistoryService = {
  getMyHistory: async (params?: { page?: number; limit?: number }) => {
    const response = await api.get('/auth/login-history', { params });
    return response.data;
  },
};

// ══════════════════════════════════════════════════════════
// User Sessions Service
// ══════════════════════════════════════════════════════════
export const sessionService = {
  getMySessions: async () => {
    const response = await api.get('/auth/sessions');
    return response.data;
  },
  revokeSession: async (sessionId: number) => {
    const response = await api.delete(`/auth/sessions/${sessionId}`);
    return response.data;
  },
  revokeAllOther: async () => {
    const response = await api.post('/auth/sessions/revoke-others');
    return response.data;
  },
};

// ══════════════════════════════════════════════════════════
// Notification Preferences Service
// ══════════════════════════════════════════════════════════
export const notificationPrefService = {
  getPreferences: async () => {
    const response = await api.get('/notifications/preferences');
    return response.data;
  },
  updatePreferences: async (data: Record<string, unknown>) => {
    const response = await api.put('/notifications/preferences', data);
    return response.data;
  },
};

// ══════════════════════════════════════════════════════════
// User Devices Service
// ══════════════════════════════════════════════════════════
export const userDeviceService = {
  getMyDevices: async () => {
    const response = await api.get('/user-devices/my');
    return response.data;
  },
  removeDevice: async (deviceId: string) => {
    const response = await api.delete(`/user-devices/${deviceId}`);
    return response.data;
  },
  trustDevice: async (deviceId: string) => {
    const response = await api.put(`/user-devices/${deviceId}/trust`);
    return response.data;
  },
  untrustDevice: async (deviceId: string) => {
    const response = await api.put(`/user-devices/${deviceId}/untrust`);
    return response.data;
  },
};

// ══════════════════════════════════════════════════════════
// Support Tickets Service
// ══════════════════════════════════════════════════════════
export const supportTicketService = {
  create: async (data: { subject: string; message?: string; description?: string; category: string; attachments?: string[] }) => {
    const response = await api.post('/support-tickets', data);
    return response.data;
  },
  getMyTickets: async () => {
    const response = await api.get('/support-tickets/my');
    return response.data;
  },
  getMyTicketDetail: async (id: number) => {
    const response = await api.get(`/support-tickets/my/${id}`);
    return response.data;
  },
  reply: async (id: number, data: { message: string; attachments?: string[] }) => {
    const response = await api.post(`/support-tickets/my/${id}/reply`, data);
    return response.data;
  },
  close: async (id: number) => {
    const response = await api.put(`/support-tickets/my/${id}/close`);
    return response.data;
  },
};

// ══════════════════════════════════════════════════════════
// Platform Coupons Service
// ══════════════════════════════════════════════════════════
export const platformCouponService = {
  getPublicList: async (params?: { page?: number; limit?: number; platform?: string; search?: string }) => {
    const response = await api.get('/platform-coupons', { params });
    return response.data;
  },
  getFeatured: async () => {
    const response = await api.get('/platform-coupons/featured');
    return response.data;
  },
  getByCode: async (code: string) => {
    const response = await api.get(`/platform-coupons/code/${code}`);
    return response.data;
  },
  claim: async (code: string) => {
    const response = await api.post('/platform-coupons/claim', { code });
    return response.data;
  },
  getMyCoupons: async (status?: string) => {
    const response = await api.get('/platform-coupons/my', { params: { status } });
    return response.data;
  },
  useCoupon: async (claimId: number, data?: { orderId?: string }) => {
    const response = await api.put(`/platform-coupons/use/${claimId}`, data);
    return response.data;
  },
  removeClaim: async (claimId: number) => {
    const response = await api.delete(`/platform-coupons/claim/${claimId}`);
    return response.data;
  },
};

// ══════════════════════════════════════════════════════════
// Price Alerts Service
// ══════════════════════════════════════════════════════════
export const priceAlertService = {
  create: async (data: { productUrl: string; targetPrice: number; productName?: string; platform?: string }) => {
    const response = await api.post('/price-alerts', data);
    return response.data;
  },
  getMyAlerts: async (params?: { activeOnly?: boolean }) => {
    const response = await api.get('/price-alerts', { params });
    return response.data;
  },
  update: async (id: number, data: { targetPrice?: number; isActive?: boolean }) => {
    const response = await api.put(`/price-alerts/${id}`, data);
    return response.data;
  },
  delete: async (id: number) => {
    const response = await api.delete(`/price-alerts/${id}`);
    return response.data;
  },
};

// ══════════════════════════════════════════════════════════
// Referral Tiers Service
// ══════════════════════════════════════════════════════════
export const referralTierService = {
  getTiers: async () => {
    const response = await api.get('/referral/tiers');
    return response.data;
  },
  getMyTier: async () => {
    const response = await api.get('/referral/my-tier');
    return response.data;
  },
  getTierHistory: async () => {
    const response = await api.get('/referral/tier-history');
    return response.data;
  },
};

// ══════════════════════════════════════════════════════════
// Withdrawal Service (OTP + Limits)
// ══════════════════════════════════════════════════════════
export const withdrawalService = {
  requestOtp: async () => {
    const response = await api.post('/withdrawal/request-otp');
    return response.data;
  },
  verifyOtp: async (otp: string, withdrawalId: number) => {
    const response = await api.post('/withdrawal/verify-otp', { otp, withdrawalId });
    return response.data;
  },
  getMyLimits: async () => {
    const response = await api.get('/withdrawal/my-limits');
    return response.data;
  },
};
