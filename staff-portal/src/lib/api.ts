import axios, { AxiosError } from 'axios';
import { getApiBaseUrl } from '@/lib/utils';

const API_URL = getApiBaseUrl();

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('staff_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Handle auth errors with token refresh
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
      const refreshToken = typeof window !== 'undefined'
        ? localStorage.getItem('staff_refresh_token')
        : null;

      if (refreshToken) {
        try {
          const response = await axios.post(`${API_URL}/auth/refresh`, {
            refreshToken,
          });

          const { accessToken, refreshToken: newRefreshToken } = response.data.data;
          localStorage.setItem('staff_token', accessToken);

          // Store new refresh token (token rotation)
          if (newRefreshToken) {
            localStorage.setItem('staff_refresh_token', newRefreshToken);
          }

          // Retry original request with new token
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        } catch {
          // Refresh failed, clear tokens and redirect to login
          localStorage.removeItem('staff_token');
          localStorage.removeItem('staff_refresh_token');
          localStorage.removeItem('staff_user');
          if (typeof window !== 'undefined') {
            window.location.href = '/login';
          }
        }
      } else {
        // No refresh token, redirect to login
        localStorage.removeItem('staff_token');
        localStorage.removeItem('staff_user');
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
      }
    }

    return Promise.reject(error);
  }
);

// Staff Auth API
export const staffAuthApi = {
  login: async (email: string, password: string, turnstileToken?: string) => {
    const response = await api.post('/auth/login', { email, password, turnstileToken });
    return response.data;
  },
};

// Staff Permission API  
export const staffApi = {
  getModules: async () => {
    const response = await api.get('/admin/staff/config/modules');
    return response.data;
  },
  
  getMyPermissions: async () => {
    const response = await api.get('/admin/staff/me');
    return response.data;
  },
};

// CMS API for Staff
export const cmsApi = {
  // Categories
  getCategories: async (type?: string) => {
    const response = await api.get('/admin/cms/categories', { params: { type } });
    return response.data;
  },

  // Posts
  getPosts: async (params?: any) => {
    const response = await api.get('/admin/cms/posts', { params });
    return response.data;
  },
  createPost: async (data: any) => {
    const response = await api.post('/admin/cms/posts', data);
    return response.data;
  },
  updatePost: async (id: number, data: any) => {
    const response = await api.put(`/admin/cms/posts/${id}`, data);
    return response.data;
  },
  deletePost: async (id: number) => {
    const response = await api.delete(`/admin/cms/posts/${id}`);
    return response.data;
  },
  
  // Careers
  getCareers: async (params?: any) => {
    const response = await api.get('/admin/cms/careers', { params });
    return response.data;
  },
  createCareer: async (data: any) => {
    const response = await api.post('/admin/cms/careers', data);
    return response.data;
  },
  updateCareer: async (id: number, data: any) => {
    const response = await api.put(`/admin/cms/careers/${id}`, data);
    return response.data;
  },
  deleteCareer: async (id: number) => {
    const response = await api.delete(`/admin/cms/careers/${id}`);
    return response.data;
  },
  
  // Contacts
  getContacts: async (params?: any) => {
    const response = await api.get('/admin/cms/contacts', { params });
    return response.data;
  },
  updateContactStatus: async (id: number, status: string) => {
    const response = await api.put(`/admin/cms/contacts/${id}/status`, { status });
    return response.data;
  },
  
  // Partnerships
  getPartnerships: async (params?: any) => {
    const response = await api.get('/admin/cms/partnerships', { params });
    return response.data;
  },
  updatePartnershipStatus: async (id: number, status: string, notes?: string) => {
    const response = await api.put(`/admin/cms/partnerships/${id}/status`, { status, notes });
    return response.data;
  },
  
  // FAQs
  getFaqs: async (params?: any) => {
    const response = await api.get('/admin/cms/faqs', { params });
    return response.data;
  },
  createFaq: async (data: any) => {
    const response = await api.post('/admin/cms/faqs', data);
    return response.data;
  },
  updateFaq: async (id: number, data: any) => {
    const response = await api.put(`/admin/cms/faqs/${id}`, data);
    return response.data;
  },
  deleteFaq: async (id: number) => {
    const response = await api.delete(`/admin/cms/faqs/${id}`);
    return response.data;
  },
};

// Social API for Staff
export const socialApi = {
  // Social Feed
  getPosts: async (params?: any) => {
    const response = await api.get('/admin/social-feed', { params });
    return response.data;
  },
  createAnnouncement: async (data: { content: string; imageUrl?: string }) => {
    const response = await api.post('/admin/social-feed/announcement', data);
    return response.data;
  },
  deletePost: async (id: number) => {
    const response = await api.delete(`/admin/social-feed/${id}`);
    return response.data;
  },
  toggleVisibility: async (id: number) => {
    const response = await api.patch(`/admin/social-feed/${id}/toggle-visibility`);
    return response.data;
  },
  
  // Chat Zones
  getChatZones: async () => {
    const response = await api.get('/admin/chat-zones');
    return response.data;
  },
  createChatZone: async (data: any) => {
    const response = await api.post('/admin/chat-zones', data);
    return response.data;
  },
  updateChatZone: async (id: number, data: any) => {
    const response = await api.put(`/admin/chat-zones/${id}`, data);
    return response.data;
  },
  deleteChatZone: async (id: number) => {
    const response = await api.delete(`/admin/chat-zones/${id}`);
    return response.data;
  },
  getMessages: async (zoneId: number, params?: any) => {
    const response = await api.get(`/admin/chat-zones/${zoneId}/messages`, { params });
    return response.data;
  },
  deleteMessage: async (messageId: number) => {
    const response = await api.delete(`/admin/chat-zones/messages/${messageId}`);
    return response.data;
  },
};

export const opsApi = {
  getOverview: async () => {
    const response = await api.get('/admin/ops/overview');
    return response.data;
  },
  getDataInventory: async () => {
    const response = await api.get('/admin/ops/data-inventory');
    return response.data;
  },
  getRiskUsers: async (limit = 25) => {
    const response = await api.get('/admin/ops/risk/users', {
      params: { limit },
    });
    return response.data;
  },
  getUserSummary: async (userId: number | string) => {
    const response = await api.get(`/admin/ops/users/${userId}/summary`);
    return response.data;
  },
};
