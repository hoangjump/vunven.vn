import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api, { ApiResponse } from '@/lib/api';
import { setAuthCookies, clearAuthCookies } from '@/lib/auth-cookies';

interface User {
  userId: number;
  email: string;
  fullName: string;
  balance: number;
  isVerified: boolean;
  referralCode?: string;
  avatar?: string | null;
  phone?: string | null;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  // Auth modal state
  authModalOpen: boolean;
  authModalMode: 'login' | 'register';
  openAuthModal: (mode?: 'login' | 'register') => void;
  closeAuthModal: () => void;

  // Actions
  login: (email: string, password: string, turnstileToken?: string) => Promise<void>;
  loginWithGoogle: (idToken: string, referralCode?: string) => Promise<void>;
  loginWithFacebook: (accessToken: string, messengerPsid?: string, referralCode?: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  setTokens: (accessToken: string, refreshToken: string) => void;
}

interface RegisterData {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  referralCode?: string;
  turnstileToken?: string;
}

interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: User;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: true, // Start as true — resolved after hydration

      // Auth modal
      authModalOpen: false,
      authModalMode: 'login',
      openAuthModal: (mode = 'login') => set({ authModalOpen: true, authModalMode: mode }),
      closeAuthModal: () => set({ authModalOpen: false }),

      login: async (email: string, password: string, turnstileToken?: string) => {
        set({ isLoading: true });
        try {
          const response = await api.post<ApiResponse<AuthResponse>>(
            '/auth/login',
            { email, password, turnstileToken }
          );
          
          const { accessToken, refreshToken, user } = response.data.data!;
          
          localStorage.setItem('accessToken', accessToken);
          localStorage.setItem('refreshToken', refreshToken);
          setAuthCookies(accessToken, refreshToken);
          
          set({
            user,
            accessToken,
            refreshToken,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      loginWithGoogle: async (idToken: string, referralCode?: string) => {
        set({ isLoading: true });
        try {
          const url = referralCode 
            ? `/auth/google?ref=${encodeURIComponent(referralCode)}`
            : '/auth/google';
          
          const response = await api.post<ApiResponse<AuthResponse>>(
            url,
            { idToken }
          );
          
          const { accessToken, refreshToken, user } = response.data.data!;
          
          localStorage.setItem('accessToken', accessToken);
          localStorage.setItem('refreshToken', refreshToken);
          setAuthCookies(accessToken, refreshToken);
          
          set({
            user,
            accessToken,
            refreshToken,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      loginWithFacebook: async (fbAccessToken: string, messengerPsid?: string, referralCode?: string) => {
        set({ isLoading: true });
        try {
          const params = new URLSearchParams();
          if (referralCode) params.append('ref', referralCode);
          if (messengerPsid) params.append('messenger_psid', messengerPsid);
          
          const url = params.toString() 
            ? `/auth/facebook?${params.toString()}`
            : '/auth/facebook';
          
          const response = await api.post<ApiResponse<AuthResponse>>(
            url,
            { accessToken: fbAccessToken }
          );
          
          const { accessToken, refreshToken, user } = response.data.data!;
          
          localStorage.setItem('accessToken', accessToken);
          localStorage.setItem('refreshToken', refreshToken);
          setAuthCookies(accessToken, refreshToken);
          
          set({
            user,
            accessToken,
            refreshToken,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      register: async (data: RegisterData) => {
        set({ isLoading: true });
        try {
          const response = await api.post<ApiResponse<AuthResponse>>(
            '/auth/register',
            data
          );
          
          const { accessToken, refreshToken, user } = response.data.data!;
          
          localStorage.setItem('accessToken', accessToken);
          localStorage.setItem('refreshToken', refreshToken);
          setAuthCookies(accessToken, refreshToken);
          
          set({
            user,
            accessToken,
            refreshToken,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      logout: () => {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        clearAuthCookies();
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
        });
      },

      refreshUser: async () => {
        try {
          const response = await api.get<ApiResponse<User>>('/users/me');
          set({ user: response.data.data! });
        } catch {
          get().logout();
        }
      },

      setTokens: (accessToken: string, refreshToken: string) => {
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);
        setAuthCookies(accessToken, refreshToken);
        set({ accessToken, refreshToken, isAuthenticated: true });
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => {
        return (state) => {
          // Hydration complete — stop loading
          if (state) {
            state.isLoading = false;
            // Re-sync cookies on every hydration so subdomains always have fresh tokens
            if (state.isAuthenticated && state.accessToken && state.refreshToken) {
              setAuthCookies(state.accessToken, state.refreshToken);
            }
          }
        };
      },
    }
  )
);
