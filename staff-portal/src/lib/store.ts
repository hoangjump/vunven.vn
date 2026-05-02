import { create } from 'zustand';
import { useEffect, useState } from 'react';

interface User {
  userId: number;
  email: string;
  fullName: string;
  role: string;
  permissions?: Permission[];
}

interface Permission {
  module: string;
  canRead: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  permissions: Permission[];
  _hydrated: boolean;
  login: (user: User, token: string, refreshToken?: string, permissions?: Permission[]) => void;
  logout: () => void;
  setPermissions: (permissions: Permission[]) => void;
  hasPermission: (module: string, action: 'read' | 'create' | 'update' | 'delete') => boolean;
  _hydrate: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  // Initialize with defaults for SSR — hydrate from localStorage on client
  user: null,
  token: null,
  isAuthenticated: false,
  permissions: [],
  _hydrated: false,
    
  _hydrate: () => {
    if (typeof window === 'undefined' || get()._hydrated) return;
    const user = JSON.parse(localStorage.getItem('staff_user') || 'null');
    const token = localStorage.getItem('staff_token');
    const permissions = JSON.parse(localStorage.getItem('staff_permissions') || '[]');
    set({
      user,
      token,
      isAuthenticated: !!token,
      permissions,
      _hydrated: true,
    });
  },

  login: (user, token, refreshToken, permissions = []) => {
    localStorage.setItem('staff_user', JSON.stringify(user));
    localStorage.setItem('staff_token', token);
    if (refreshToken) {
      localStorage.setItem('staff_refresh_token', refreshToken);
    }
    localStorage.setItem('staff_permissions', JSON.stringify(permissions));
    set({ user, token, isAuthenticated: true, permissions });
  },
  
  logout: () => {
    localStorage.removeItem('staff_user');
    localStorage.removeItem('staff_token');
    localStorage.removeItem('staff_refresh_token');
    localStorage.removeItem('staff_permissions');
    set({ user: null, token: null, isAuthenticated: false, permissions: [] });
  },
  
  setPermissions: (permissions) => {
    localStorage.setItem('staff_permissions', JSON.stringify(permissions));
    set({ permissions });
  },
  
  hasPermission: (module, action) => {
    const { permissions, user } = get();
    
    // Super admin has all permissions
    if (user?.role === 'super_admin') {
      return true;
    }
    
    const perm = permissions.find(p => p.module === module);
    if (!perm) return false;
    
    switch (action) {
      case 'read': return perm.canRead;
      case 'create': return perm.canCreate;
      case 'update': return perm.canUpdate;
      case 'delete': return perm.canDelete;
      default: return false;
    }
  },
}));

/**
 * Hook to hydrate auth store from localStorage on client.
 * Call this in your root layout or top-level client component.
 * Returns true when hydration is complete.
 */
export function useAuthHydration(): boolean {
  const hydrate = useAuthStore((s) => s._hydrate);
  const hydrated = useAuthStore((s) => s._hydrated);
  
  useEffect(() => {
    hydrate();
  }, [hydrate]);
  
  return hydrated;
}
