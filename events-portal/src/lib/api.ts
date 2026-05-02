/**
 * Shared API client — same as frontend/src/lib/api.ts
 * Used by Header (coinsService), Footer (cmsService), and auth store.
 */
import axios, { AxiosError, AxiosInstance } from 'axios';
import { setAuthCookies } from '@/lib/auth-cookies';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1';

const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

// Request interceptor — add auth token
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
  (error) => Promise.reject(error)
);

// Response interceptor — auto refresh token
interface RetryableRequest {
  _retry?: boolean;
  headers: Record<string, string>;
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequest | undefined;
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        try {
          const response = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
          const { accessToken, refreshToken: newRefreshToken } = response.data.data;
          localStorage.setItem('accessToken', accessToken);
          if (newRefreshToken) localStorage.setItem('refreshToken', newRefreshToken);
          // Sync cookies for cross-subdomain auth
          setAuthCookies(accessToken, newRefreshToken || refreshToken);
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        } catch {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}

// ─── Hạt gạo System ─────────────────────────────────────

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

export const coinsService = {
  getBalance: async (): Promise<CoinBalance> => {
    const response = await api.get('/coins/balance');
    return response.data;
  },
};

// ─── CMS Service ───────────────────────────────────────

export const cmsService = {
  getSettings: async (group?: string) => {
    const response = await api.get('/cms/settings', { params: { group } });
    return response.data;
  },
};
