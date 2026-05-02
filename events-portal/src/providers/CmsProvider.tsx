'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { cmsService } from '@/lib/api';

export interface CmsSettings {
  siteName: string;
  siteDescription: string;
  footerText: string;
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
  workingHours: string;
  facebookUrl: string;
  youtubeUrl: string;
  tiktokUrl: string;
  instagramUrl: string;
  zaloUrl: string;
  telegramUrl: string;
  seoKeywords: string;
  googleAnalyticsId: string;
  facebookPixelId: string;
}

interface CmsContextType {
  settings: CmsSettings | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

const defaultSettings: CmsSettings = {
  siteName: 'Vun Vén',
  siteDescription: 'Nền tảng hạt gạo thưởng mua sắm hàng đầu Việt Nam',
  footerText: '© 2026 Vun Vén. All rights reserved.',
  contactEmail: 'support@vunven.vn',
  contactPhone: '1900 xxxx',
  contactAddress: 'Tầng 12, Tháp A, Trụ Sở Điều Hành, Việt Nam',
  workingHours: 'Thứ 2 - Thứ 6: 9:00 - 18:00',
  facebookUrl: '',
  youtubeUrl: '',
  tiktokUrl: '',
  instagramUrl: '',
  zaloUrl: '',
  telegramUrl: '',
  seoKeywords: '',
  googleAnalyticsId: '',
  facebookPixelId: '',
};

const CmsContext = createContext<CmsContextType>({
  settings: defaultSettings,
  isLoading: true,
  error: null,
  refetch: async () => {},
});

export function CmsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<CmsSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSettings = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await cmsService.getSettings();
      const data = response.data || response;
      const transformed: CmsSettings = {
        siteName: data.site_name || defaultSettings.siteName,
        siteDescription: data.site_tagline || data.site_description || defaultSettings.siteDescription,
        footerText: data.footer_text || defaultSettings.footerText,
        contactEmail: data.contact_email || defaultSettings.contactEmail,
        contactPhone: data.contact_hotline || data.contact_phone || defaultSettings.contactPhone,
        contactAddress: data.contact_address || defaultSettings.contactAddress,
        workingHours: data.working_hours || defaultSettings.workingHours,
        facebookUrl: data.social_facebook || defaultSettings.facebookUrl,
        youtubeUrl: data.social_youtube || defaultSettings.youtubeUrl,
        tiktokUrl: data.social_tiktok || defaultSettings.tiktokUrl,
        instagramUrl: data.social_instagram || defaultSettings.instagramUrl,
        zaloUrl: data.social_zalo || defaultSettings.zaloUrl,
        telegramUrl: data.social_telegram || defaultSettings.telegramUrl,
        seoKeywords: data.seo_keywords || defaultSettings.seoKeywords,
        googleAnalyticsId: data.google_analytics_id || defaultSettings.googleAnalyticsId,
        facebookPixelId: data.facebook_pixel_id || defaultSettings.facebookPixelId,
      };
      setSettings(transformed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load settings';
      console.error('Failed to fetch CMS settings:', err);
      setError(message);
      setSettings(defaultSettings);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  return (
    <CmsContext.Provider value={{ settings, isLoading, error, refetch: fetchSettings }}>
      {children}
    </CmsContext.Provider>
  );
}

export function useCmsSettings() {
  const context = useContext(CmsContext);
  if (!context) throw new Error('useCmsSettings must be used within CmsProvider');
  return context;
}

export function useSiteName() {
  const { settings } = useCmsSettings();
  return settings?.siteName || defaultSettings.siteName;
}

export function useContactInfo() {
  const { settings } = useCmsSettings();
  return {
    email: settings?.contactEmail || defaultSettings.contactEmail,
    phone: settings?.contactPhone || defaultSettings.contactPhone,
    address: settings?.contactAddress || defaultSettings.contactAddress,
    workingHours: settings?.workingHours || defaultSettings.workingHours,
  };
}

export function useSocialLinks() {
  const { settings } = useCmsSettings();
  return {
    facebook: settings?.facebookUrl || '',
    youtube: settings?.youtubeUrl || '',
    tiktok: settings?.tiktokUrl || '',
    instagram: settings?.instagramUrl || '',
    zalo: settings?.zaloUrl || '',
    telegram: settings?.telegramUrl || '',
  };
}
