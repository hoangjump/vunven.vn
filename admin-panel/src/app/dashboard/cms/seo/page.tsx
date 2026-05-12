'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import AdminLayout from '@/components/layout/AdminLayout';
import { getApiBaseUrl } from '@/lib/utils';
import {
  Save,
  Search,
  Globe,
  FileText,
  Image,
  AlertCircle,
  CheckCircle,
  RefreshCw,
  Plus,
  Tag,
  Eye,
  EyeOff,
  Twitter,
  Facebook,
} from 'lucide-react';

interface SeoData {
  title: string;
  description: string;
  keywords: string[];
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
  canonical?: string;
  noIndex?: boolean;
  noFollow?: boolean;
  structuredData?: any;
}

interface PageSeoItem {
  pageKey: string;
  label: string;
  path: string;
  seo: SeoData;
}

const defaultPages: { pageKey: string; label: string; path: string }[] = [
  { pageKey: 'home', label: 'Trang chủ', path: '/' },
  { pageKey: 'blog', label: 'Blog', path: '/blog' },
  { pageKey: 'deals', label: 'Deal hot', path: '/deals' },
  { pageKey: 'merchants', label: 'Cửa hàng', path: '/merchants' },
  { pageKey: 'about', label: 'Giới thiệu', path: '/about' },
  { pageKey: 'contact', label: 'Liên hệ', path: '/contact' },
  { pageKey: 'faq', label: 'Câu hỏi thường gặp', path: '/faq' },
  { pageKey: 'careers', label: 'Tuyển dụng', path: '/careers' },
  { pageKey: 'press', label: 'Tin tức', path: '/press' },
  { pageKey: 'guides', label: 'Hướng dẫn', path: '/guides' },
];

const API_URL = getApiBaseUrl();

export default function SeoManagementPage() {
  const router = useRouter();
  const { isAuthenticated, token } = useAuthStore();
  const [pages, setPages] = useState<PageSeoItem[]>([]);
  const [selectedPage, setSelectedPage] = useState<PageSeoItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [keywordInput, setKeywordInput] = useState('');

  const fetchAllSeo = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/admin/cms/seo`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      const data = await response.json();
      
      // Merge với default pages
      const pagesWithSeo = defaultPages.map(page => ({
        ...page,
        seo: data[page.pageKey] || getDefaultSeo(page.pageKey),
      }));
      
      setPages(pagesWithSeo);
      if (pagesWithSeo.length > 0 && !selectedPage) {
        setSelectedPage(pagesWithSeo[0]);
      }
    } catch (err) {
      console.error('Error fetching SEO:', err);
      // Use defaults on error
      const pagesWithDefaults = defaultPages.map(page => ({
        ...page,
        seo: getDefaultSeo(page.pageKey),
      }));
      setPages(pagesWithDefaults);
      if (pagesWithDefaults.length > 0 && !selectedPage) {
        setSelectedPage(pagesWithDefaults[0]);
      }
    } finally {
      setLoading(false);
    }
  }, [token, selectedPage]);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    fetchAllSeo();
  }, [isAuthenticated, router, fetchAllSeo]);

  const getDefaultSeo = (pageKey: string): SeoData => {
    const defaults: Record<string, SeoData> = {
      home: {
        title: 'Vun Vén - Hoàn Tiền Mua Sắm Online | Cashback Shopee, Lazada, Tiki',
        description: 'Nền tảng hạt gạo thưởng cashback hàng đầu Việt Nam. Mua sắm Shopee, Lazada, Tiki và nhận hạt gạo thưởng lên đến 30%.',
        keywords: ['cashback', 'hạt gạo thưởng', 'Vun Vén', 'shopee cashback'],
        ogImage: 'https://vunven.vn/og-home.jpg',
        canonical: 'https://vunven.vn',
      },
      blog: {
        title: 'Blog Vun Vén - Mẹo Tiết Kiệm, Săn Deal, Cashback | VunVen.vn',
        description: 'Blog chia sẻ mẹo tiết kiệm, hướng dẫn săn deal, cách nhận cashback hiệu quả.',
        keywords: ['blog Vun Vén', 'mẹo tiết kiệm', 'săn deal shopee'],
        ogImage: 'https://vunven.vn/og-image.svg?v=20260503',
        canonical: 'https://vunven.vn/blog',
      },
      deals: {
        title: 'Deal Hot Hôm Nay - Săn Khuyến Mãi Giảm Giá | VunVen.vn',
        description: 'Tổng hợp deal hot, mã giảm giá, voucher khuyến mãi từ Shopee, Lazada, Tiki.',
        keywords: ['deal hot', 'mã giảm giá', 'voucher'],
        ogImage: 'https://vunven.vn/og-deals.jpg',
        canonical: 'https://vunven.vn/deals',
      },
    };
    
    return defaults[pageKey] || {
      title: 'Vun Vén - Cashback & Hoàn Tiền Mua Sắm',
      description: 'Nền tảng hạt gạo thưởng mua sắm online hàng đầu Việt Nam.',
      keywords: ['cashback', 'hạt gạo thưởng'],
      ogImage: 'https://vunven.vn/og-default.jpg',
      canonical: `https://vunven.vn/${pageKey}`,
    };
  };

  const handleSave = async () => {
    if (!selectedPage) return;
    
    try {
      setSaving(true);
      setError(null);
      
      const response = await fetch(`${API_URL}/admin/cms/seo/${selectedPage.pageKey}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(selectedPage.seo),
      });
      
      if (!response.ok) {
        throw new Error('Failed to save SEO settings');
      }
      
      setSuccess('Đã lưu cấu hình SEO thành công!');
      
      // Update pages list
      setPages(prev => prev.map(p => 
        p.pageKey === selectedPage.pageKey ? selectedPage : p
      ));
      
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('Error saving SEO:', err);
      setError('Không thể lưu cấu hình SEO. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  };

  const updateSeoField = (field: keyof SeoData, value: any) => {
    if (!selectedPage) return;
    setSelectedPage({
      ...selectedPage,
      seo: {
        ...selectedPage.seo,
        [field]: value,
      },
    });
  };

  const addKeyword = () => {
    if (!keywordInput.trim() || !selectedPage) return;
    const keywords = [...(selectedPage.seo.keywords || []), keywordInput.trim()];
    updateSeoField('keywords', keywords);
    setKeywordInput('');
  };

  const removeKeyword = (index: number) => {
    if (!selectedPage) return;
    const keywords = selectedPage.seo.keywords.filter((_, i) => i !== index);
    updateSeoField('keywords', keywords);
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 animate-spin text-orange-500" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <Search className="w-6 h-6 text-orange-500" />
              Quản lý SEO
            </h1>
            <p className="text-gray-500 mt-1">
              Tối ưu metadata cho các trang trên website
            </p>
          </div>
          <button
            onClick={handleSave}
            disabled={saving || !selectedPage}
            className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:opacity-50"
          >
            {saving ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Lưu thay đổi
          </button>
        </div>

        {/* Alerts */}
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
            <AlertCircle className="w-5 h-5" />
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2 text-green-700">
            <CheckCircle className="w-5 h-5" />
            {success}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Pages List */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow p-4">
              <h2 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Các trang
              </h2>
              <div className="space-y-2">
                {pages.map((page) => (
                  <button
                    key={page.pageKey}
                    onClick={() => setSelectedPage(page)}
                    className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                      selectedPage?.pageKey === page.pageKey
                        ? 'bg-orange-100 text-orange-700 border border-orange-300'
                        : 'hover:bg-gray-100 text-gray-700'
                    }`}
                  >
                    <div className="font-medium">{page.label}</div>
                    <div className="text-xs text-gray-500">{page.path}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* SEO Form */}
          {selectedPage && (
            <div className="lg:col-span-3 space-y-6">
              {/* Basic SEO */}
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <Globe className="w-5 h-5 text-orange-500" />
                  SEO cơ bản - {selectedPage.label}
                </h2>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Title Tag <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={selectedPage.seo.title || ''}
                      onChange={(e) => updateSeoField('title', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                      placeholder="Title hiển thị trên Google..."
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      {(selectedPage.seo.title?.length || 0)}/60 ký tự (khuyến nghị)
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Meta Description <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={selectedPage.seo.description || ''}
                      onChange={(e) => updateSeoField('description', e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                      placeholder="Mô tả ngắn gọn về trang..."
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      {(selectedPage.seo.description?.length || 0)}/160 ký tự (khuyến nghị)
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Keywords
                    </label>
                    <div className="flex gap-2 mb-2">
                      <input
                        type="text"
                        value={keywordInput}
                        onChange={(e) => setKeywordInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addKeyword())}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                        placeholder="Thêm keyword..."
                      />
                      <button
                        onClick={addKeyword}
                        className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(selectedPage.seo.keywords || []).map((keyword, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center gap-1 px-2 py-1 bg-orange-100 text-orange-700 rounded-full text-sm"
                        >
                          <Tag className="w-3 h-3" />
                          {keyword}
                          <button
                            onClick={() => removeKeyword(index)}
                            className="ml-1 hover:text-orange-900"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Canonical URL
                    </label>
                    <input
                      type="text"
                      value={selectedPage.seo.canonical || ''}
                      onChange={(e) => updateSeoField('canonical', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                      placeholder="https://vunven.vn/..."
                    />
                  </div>
                </div>
              </div>

              {/* Open Graph */}
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <Facebook className="w-5 h-5 text-blue-600" />
                  Open Graph (Facebook, Messenger, Zalo...)
                </h2>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      OG Title
                    </label>
                    <input
                      type="text"
                      value={selectedPage.seo.ogTitle || ''}
                      onChange={(e) => updateSeoField('ogTitle', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                      placeholder="Để trống sẽ dùng Title Tag"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      OG Description
                    </label>
                    <textarea
                      value={selectedPage.seo.ogDescription || ''}
                      onChange={(e) => updateSeoField('ogDescription', e.target.value)}
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                      placeholder="Để trống sẽ dùng Meta Description"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      OG Image URL
                    </label>
                    <input
                      type="text"
                      value={selectedPage.seo.ogImage || ''}
                      onChange={(e) => updateSeoField('ogImage', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                      placeholder="https://vunven.vn/og-image.svg?v=20260503"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Kích thước khuyến nghị: 1200x630px
                    </p>
                    {selectedPage.seo.ogImage && (
                      <div className="mt-2">
                        <img
                          src={selectedPage.seo.ogImage}
                          alt="OG Preview"
                          className="max-w-xs rounded border"
                          onError={(e) => (e.currentTarget.style.display = 'none')}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Twitter Card */}
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <Twitter className="w-5 h-5 text-sky-500" />
                  Twitter Card
                </h2>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Twitter Title
                    </label>
                    <input
                      type="text"
                      value={selectedPage.seo.twitterTitle || ''}
                      onChange={(e) => updateSeoField('twitterTitle', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                      placeholder="Để trống sẽ dùng OG Title"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Twitter Description
                    </label>
                    <textarea
                      value={selectedPage.seo.twitterDescription || ''}
                      onChange={(e) => updateSeoField('twitterDescription', e.target.value)}
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                      placeholder="Để trống sẽ dùng OG Description"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Twitter Image URL
                    </label>
                    <input
                      type="text"
                      value={selectedPage.seo.twitterImage || ''}
                      onChange={(e) => updateSeoField('twitterImage', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                      placeholder="Để trống sẽ dùng OG Image"
                    />
                  </div>
                </div>
              </div>

              {/* Advanced */}
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <Eye className="w-5 h-5 text-gray-600" />
                  Cài đặt nâng cao
                </h2>
                
                <div className="space-y-4">
                  <div className="flex items-center gap-6">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedPage.seo.noIndex || false}
                        onChange={(e) => updateSeoField('noIndex', e.target.checked)}
                        className="w-4 h-4 text-orange-500 rounded focus:ring-orange-500"
                      />
                      <span className="text-sm text-gray-700">
                        <EyeOff className="w-4 h-4 inline mr-1" />
                        noindex (không cho Google index)
                      </span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedPage.seo.noFollow || false}
                        onChange={(e) => updateSeoField('noFollow', e.target.checked)}
                        className="w-4 h-4 text-orange-500 rounded focus:ring-orange-500"
                      />
                      <span className="text-sm text-gray-700">
                        nofollow (không follow links)
                      </span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Preview */}
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="font-semibold text-gray-800 mb-4">
                  📱 Preview trên Google
                </h2>
                <div className="bg-gray-50 p-4 rounded-lg border">
                  <div className="text-blue-700 text-lg hover:underline cursor-pointer">
                    {selectedPage.seo.title || 'Title Tag của bạn'}
                  </div>
                  <div className="text-green-700 text-sm">
                    {selectedPage.seo.canonical || `https://vunven.vn${selectedPage.path}`}
                  </div>
                  <div className="text-gray-600 text-sm mt-1">
                    {selectedPage.seo.description || 'Meta description của bạn sẽ hiển thị ở đây...'}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
