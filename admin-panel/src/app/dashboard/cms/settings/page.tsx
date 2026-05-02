'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import AdminLayout from '@/components/layout/AdminLayout';
import { cmsAdminService, CmsSetting } from '@/lib/api';
import {
  Save,
  Settings,
  Mail,
  Phone,
  MapPin,
  Clock,
  Globe,
  Facebook,
  AlertCircle,
  CheckCircle,
  RefreshCw,
} from 'lucide-react';

interface SettingsForm {
  site_name: string;
  site_tagline: string;
  site_description: string;
  contact_email: string;
  contact_phone: string;
  contact_hotline: string;
  contact_address: string;
  working_hours: string;
  social_facebook: string;
  social_youtube: string;
  social_tiktok: string;
  social_zalo: string;
  social_instagram: string;
  social_telegram: string;
  footer_text: string;
  seo_keywords: string;
  google_analytics_id: string;
  facebook_pixel_id: string;
  cashback_rate_display: string;
  minimum_withdrawal: string;
}

const defaultSettings: SettingsForm = {
  site_name: 'Vun Vén Rewards',
  site_tagline: 'Nền tảng hạt gạo thưởng mua sắm hàng đầu Việt Nam',
  site_description: 'Nền tảng hạt gạo thưởng mua sắm hàng đầu Việt Nam',
  contact_email: '',
  contact_phone: '',
  contact_hotline: '',
  contact_address: '',
  working_hours: '',
  social_facebook: '',
  social_youtube: '',
  social_tiktok: '',
  social_zalo: '',
  social_instagram: '',
  social_telegram: '',
  footer_text: '',
  seo_keywords: '',
  google_analytics_id: '',
  facebook_pixel_id: '',
  cashback_rate_display: '60-90%',
  minimum_withdrawal: '10000',
};

export default function CmsSettingsPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [settings, setSettings] = useState<SettingsForm>(defaultSettings);
  const [originalSettings, setOriginalSettings] = useState<SettingsForm>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [hasChanges, setHasChanges] = useState(false);

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true);
      const response = await cmsAdminService.getSettings();
      // Handle multiple formats: object directly, array, or {success, data}
      const data = response.data || response;
      const settingsMap: SettingsForm = { ...defaultSettings };
      
      if (Array.isArray(data)) {
        // Format: [{key: 'site_name', value: '...'}, ...]
        data.forEach((setting: CmsSetting) => {
          if (setting.key in settingsMap) {
            (settingsMap as any)[setting.key] = setting.value || '';
          }
        });
      } else if (data && typeof data === 'object') {
        // Format: {site_name: '...', contact_email: '...', ...}
        Object.keys(data).forEach((key) => {
          if (key in settingsMap) {
            (settingsMap as any)[key] = data[key] !== null && data[key] !== undefined ? String(data[key]) : '';
          }
        });
      }
      
      setSettings(settingsMap);
      setOriginalSettings(settingsMap);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể tải cài đặt');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchSettings();
    }
  }, [isAuthenticated, fetchSettings]);

  useEffect(() => {
    const changed = Object.keys(settings).some(
      (key) => settings[key as keyof SettingsForm] !== originalSettings[key as keyof SettingsForm]
    );
    setHasChanges(changed);
  }, [settings, originalSettings]);

  const handleChange = (key: keyof SettingsForm, value: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
      setSuccess(null);

      // Save each changed setting
      const changedKeys = Object.keys(settings).filter(
        (key) => settings[key as keyof SettingsForm] !== originalSettings[key as keyof SettingsForm]
      );

      for (const key of changedKeys) {
        await cmsAdminService.updateSetting(key, settings[key as keyof SettingsForm]);
      }

      setOriginalSettings(settings);
      setSuccess('Đã lưu cài đặt thành công!');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể lưu cài đặt');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setSettings(originalSettings);
  };

  if (!isAuthenticated) return null;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Cài đặt CMS</h1>
            <p className="text-gray-600">Cấu hình thông tin website</p>
          </div>
          <div className="flex items-center gap-3">
            {hasChanges && (
              <button
                onClick={handleReset}
                className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <RefreshCw className="h-4 w-4" />
                Hoàn tác
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={!hasChanges || saving}
              className="flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Lưu thay đổi
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-red-500" />
            <p className="text-red-600">{error}</p>
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-3">
            <CheckCircle className="h-5 w-5 text-green-500" />
            <p className="text-green-600">{success}</p>
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-xl p-8 shadow-sm text-center">
            <div className="animate-spin h-8 w-8 border-4 border-red-500 border-t-transparent rounded-full mx-auto" />
            <p className="mt-4 text-gray-600">Đang tải...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* General Settings */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="bg-gray-50 px-6 py-4 border-b flex items-center gap-2">
                <Settings className="h-5 w-5 text-gray-500" />
                <h2 className="font-semibold text-gray-900">Thông tin chung</h2>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tên website
                  </label>
                  <input
                    type="text"
                    value={settings.site_name}
                    onChange={(e) => handleChange('site_name', e.target.value)}
                    placeholder="Vun Vén Rewards"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tagline (Slogan)
                  </label>
                  <input
                    type="text"
                    value={settings.site_tagline}
                    onChange={(e) => handleChange('site_tagline', e.target.value)}
                    placeholder="Nền tảng hạt gạo thưởng mua sắm hàng đầu Việt Nam"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Mô tả ngắn
                  </label>
                  <textarea
                    value={settings.site_description}
                    onChange={(e) => handleChange('site_description', e.target.value)}
                    rows={3}
                    placeholder="Nền tảng hạt gạo thưởng mua sắm hàng đầu Việt Nam"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Footer text
                  </label>
                  <input
                    type="text"
                    value={settings.footer_text}
                    onChange={(e) => handleChange('footer_text', e.target.value)}
                    placeholder="© 2024 Vun Vén Rewards. All rights reserved."
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
              </div>
            </div>

            {/* Contact Settings */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="bg-gray-50 px-6 py-4 border-b flex items-center gap-2">
                <Phone className="h-5 w-5 text-gray-500" />
                <h2 className="font-semibold text-gray-900">Thông tin liên hệ</h2>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    Email liên hệ
                  </label>
                  <input
                    type="email"
                    value={settings.contact_email}
                    onChange={(e) => handleChange('contact_email', e.target.value)}
                    placeholder="support@example.com"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
                    <Phone className="h-4 w-4" />
                    Số điện thoại
                  </label>
                  <input
                    type="text"
                    value={settings.contact_phone}
                    onChange={(e) => handleChange('contact_phone', e.target.value)}
                    placeholder="1900 xxxx"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
                    <Phone className="h-4 w-4" />
                    Hotline
                  </label>
                  <input
                    type="text"
                    value={settings.contact_hotline}
                    onChange={(e) => handleChange('contact_hotline', e.target.value)}
                    placeholder="1900 xxxx"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Địa chỉ
                  </label>
                  <input
                    type="text"
                    value={settings.contact_address}
                    onChange={(e) => handleChange('contact_address', e.target.value)}
                    placeholder="123 Đường ABC, Quận 1, TP.HCM"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Giờ làm việc
                  </label>
                  <input
                    type="text"
                    value={settings.working_hours}
                    onChange={(e) => handleChange('working_hours', e.target.value)}
                    placeholder="Thứ 2 - Thứ 6: 9:00 - 18:00"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
              </div>
            </div>

            {/* Social Media */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="bg-gray-50 px-6 py-4 border-b flex items-center gap-2">
                <Globe className="h-5 w-5 text-gray-500" />
                <h2 className="font-semibold text-gray-900">Mạng xã hội</h2>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
                    <Facebook className="h-4 w-4" />
                    Facebook
                  </label>
                  <input
                    type="url"
                    value={settings.social_facebook}
                    onChange={(e) => handleChange('social_facebook', e.target.value)}
                    placeholder="https://facebook.com/..."
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    YouTube
                  </label>
                  <input
                    type="url"
                    value={settings.social_youtube}
                    onChange={(e) => handleChange('social_youtube', e.target.value)}
                    placeholder="https://youtube.com/..."
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    TikTok
                  </label>
                  <input
                    type="url"
                    value={settings.social_tiktok}
                    onChange={(e) => handleChange('social_tiktok', e.target.value)}
                    placeholder="https://tiktok.com/..."
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Zalo
                  </label>
                  <input
                    type="text"
                    value={settings.social_zalo}
                    onChange={(e) => handleChange('social_zalo', e.target.value)}
                    placeholder="https://zalo.me/..."
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Instagram
                  </label>
                  <input
                    type="url"
                    value={settings.social_instagram}
                    onChange={(e) => handleChange('social_instagram', e.target.value)}
                    placeholder="https://instagram.com/..."
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Telegram
                  </label>
                  <input
                    type="url"
                    value={settings.social_telegram}
                    onChange={(e) => handleChange('social_telegram', e.target.value)}
                    placeholder="https://t.me/..."
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
              </div>
            </div>

            {/* SEO Settings */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="bg-gray-50 px-6 py-4 border-b flex items-center gap-2">
                <Globe className="h-5 w-5 text-gray-500" />
                <h2 className="font-semibold text-gray-900">SEO & Analytics</h2>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    SEO Keywords
                  </label>
                  <textarea
                    value={settings.seo_keywords}
                    onChange={(e) => handleChange('seo_keywords', e.target.value)}
                    rows={3}
                    placeholder="cashback, hạt gạo thưởng, mua sắm online, shopee affiliate"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Phân cách bằng dấu phẩy
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Google Analytics ID
                  </label>
                  <input
                    type="text"
                    value={settings.google_analytics_id}
                    onChange={(e) => handleChange('google_analytics_id', e.target.value)}
                    placeholder="G-XXXXXXXXXX"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Facebook Pixel ID
                  </label>
                  <input
                    type="text"
                    value={settings.facebook_pixel_id}
                    onChange={(e) => handleChange('facebook_pixel_id', e.target.value)}
                    placeholder="XXXXXXXXXXXXXXXXX"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
              </div>
            </div>

            {/* Business Settings */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="bg-gray-50 px-6 py-4 border-b flex items-center gap-2">
                <Settings className="h-5 w-5 text-gray-500" />
                <h2 className="font-semibold text-gray-900">Cài đặt Cashback</h2>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Hiển thị mức hạt gạo thưởng
                  </label>
                  <input
                    type="text"
                    value={settings.cashback_rate_display}
                    onChange={(e) => handleChange('cashback_rate_display', e.target.value)}
                    placeholder="60-90%"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Hiển thị trên trang chủ và quảng cáo
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Số tiền rút tối thiểu (VNĐ)
                  </label>
                  <input
                    type="number"
                    value={settings.minimum_withdrawal}
                    onChange={(e) => handleChange('minimum_withdrawal', e.target.value)}
                    placeholder="50000"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Số tiền tối thiểu để người dùng có thể rút
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
