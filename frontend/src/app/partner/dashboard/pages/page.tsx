'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import api from '@/lib/api';
import {
  FileText,
  Plus,
  Trash2,
  ExternalLink,
  Eye,
  MousePointerClick,
  Loader2,
  X,
  ToggleLeft,
  ToggleRight,
  AlertTriangle,
  Settings,
  Save,
  Palette,
  Image,
  Globe,
  MessageCircle,
  Phone,
  Layout,
  Share2,
  Link,
  Lock,
  Tag,
  Send,
} from 'lucide-react';

interface FloatingIcon {
  type: 'zalo' | 'messenger' | 'phone' | 'telegram';
  url: string;
}

interface PageSettings {
  primaryColor?: string;
  fontFamily?: string;
  logoUrl?: string;
  faviconUrl?: string;
  floatingIcons?: FloatingIcon[];
}

interface LandingPage {
  pageId: number;
  slug: string;
  title: string;
  isPublished: boolean;
  views?: number;
  clicks?: number;
  seoTitle?: string;
  seoDescription?: string;
  ogImage?: string;
  contentJson?: PageSettings;
  createdAt?: string;
}

interface PartnerProfile {
  nickname?: string;
  tier?: string;
  pagesLimit?: number;
}

const fontOptions = [
  { value: 'Inter', label: 'Inter' },
  { value: 'Roboto', label: 'Roboto' },
  { value: 'Poppins', label: 'Poppins' },
  { value: 'Open Sans', label: 'Open Sans' },
];

const iconTypes = [
  { value: 'zalo' as const, label: 'Zalo', icon: MessageCircle },
  { value: 'messenger' as const, label: 'Messenger', icon: MessageCircle },
  { value: 'phone' as const, label: 'Điện thoại', icon: Phone },
  { value: 'telegram' as const, label: 'Telegram', icon: Send },
];

export default function PartnerPagesPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuthStore();

  const [loading, setLoading] = useState(true);
  const [pages, setPages] = useState<LandingPage[]>([]);
  const [profile, setProfile] = useState<PartnerProfile | null>(null);
  const [error, setError] = useState('');

  // Create form
  const [showCreate, setShowCreate] = useState(false);
  const [newSlug, setNewSlug] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  // Delete confirm
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Toggle
  const [toggling, setToggling] = useState<number | null>(null);

  // Settings inline expand (pageId or null)
  const [settingsPage, setSettingsPage] = useState<LandingPage | null>(null);
  const [expandedPageId, setExpandedPageId] = useState<number | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSuccess, setSettingsSuccess] = useState('');
  const [settingsError, setSettingsError] = useState('');

  // Settings form state
  const [pageMode, setPageMode] = useState<'facebook' | 'youtube'>('facebook');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [ogImage, setOgImage] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#f97316');
  const [fontFamily, setFontFamily] = useState('Inter');
  const [logoUrl, setLogoUrl] = useState('');
  const [faviconUrl, setFaviconUrl] = useState('');
  const [floatingIcons, setFloatingIcons] = useState<FloatingIcon[]>([]);

  // Facebook mode config
  const [fbTitle, setFbTitle] = useState('');
  const [fbDescription, setFbDescription] = useState('');
  const [fbButtonText, setFbButtonText] = useState('Tiếp tục');
  const [fbRedirectUrl, setFbRedirectUrl] = useState('');
  const [fbBackgroundImageUrl, setFbBackgroundImageUrl] = useState('');
  const [fbAutoRedirect, setFbAutoRedirect] = useState(0);
  const [scriptUrl, setScriptUrl] = useState('');
  const [scriptSecret, setScriptSecret] = useState('');

  // SubId tracking per page
  const [subId1, setSubId1] = useState('');
  const [subId2, setSubId2] = useState('');
  const [subId3, setSubId3] = useState('');
  const [subId4, setSubId4] = useState('');
  const [subId5, setSubId5] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.push('/login?redirect=/partner/dashboard/pages');
      return;
    }
    loadData();
  }, [isAuthenticated, authLoading]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [pagesRes, profileRes] = await Promise.allSettled([
        api.get('/partner/pages'),
        api.get('/partner/profile'),
      ]);
      if (pagesRes.status === 'fulfilled') {
        const data = pagesRes.value.data.data || pagesRes.value.data;
        setPages(Array.isArray(data) ? data : data.pages || []);
      }
      if (profileRes.status === 'fulfilled') {
        setProfile(profileRes.value.data.data || profileRes.value.data);
      }
    } catch {
      setError('Không thể tải danh sách pages.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSlug.trim() || !newTitle.trim()) {
      setCreateError('Vui lòng nhập đầy đủ slug và tiêu đề.');
      return;
    }
    setCreating(true);
    setCreateError('');
    try {
      await api.post('/partner/pages', { slug: newSlug.trim(), title: newTitle.trim() });
      setNewSlug('');
      setNewTitle('');
      setShowCreate(false);
      await loadData();
    } catch (err: any) {
      setCreateError(err?.response?.data?.message || 'Tạo page thất bại.');
    } finally {
      setCreating(false);
    }
  };

  const handleTogglePublish = async (page: LandingPage) => {
    setToggling(page.pageId);
    try {
      await api.put(`/partner/pages/${page.pageId}`, { isPublished: !page.isPublished });
      setPages(pages.map((p) => (p.pageId === page.pageId ? { ...p, isPublished: !p.isPublished } : p)));
    } catch {
      setError('Cập nhật thất bại.');
    } finally {
      setToggling(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await api.delete(`/partner/pages/${deleteId}`);
      setPages(pages.filter((p) => p.pageId !== deleteId));
      setDeleteId(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Xóa page thất bại.');
    } finally {
      setDeleting(false);
    }
  };

  // --- Settings modal ---

  const toggleSettings = (page: LandingPage) => {
    if (expandedPageId === page.pageId) {
      setExpandedPageId(null);
      setSettingsPage(null);
      return;
    }
    setExpandedPageId(page.pageId);
    setSettingsPage(page);
    setSettingsSuccess('');
    setSettingsError('');
    const content = (page.contentJson || {}) as Record<string, unknown>;
    setPageMode((content.mode as string) === 'youtube' ? 'youtube' : 'facebook');
    setSeoTitle(page.seoTitle || '');
    setSeoDescription(page.seoDescription || '');
    setOgImage(page.ogImage || '');
    setPrimaryColor((content.primaryColor as string) || '#f97316');
    setFontFamily((content.fontFamily as string) || 'Inter');
    setLogoUrl((content.logoUrl as string) || '');
    setFaviconUrl((content.faviconUrl as string) || '');
    setFloatingIcons((content.floatingIcons as FloatingIcon[]) || []);
    const fb = (content.facebook || {}) as Record<string, unknown>;
    setFbTitle((fb.title as string) || '');
    setFbDescription((fb.description as string) || '');
    setFbButtonText((fb.buttonText as string) || 'Tiếp tục');
    setFbRedirectUrl((fb.redirectUrl as string) || '');
    setFbBackgroundImageUrl((fb.backgroundImageUrl as string) || '');
    setFbAutoRedirect((fb.autoRedirectSeconds as number) || 0);
    setScriptUrl((content.scriptUrl as string) || '');
    setScriptSecret((content.scriptSecret as string) || '');
    setSubId1((content.subId1 as string) || '');
    setSubId2((content.subId2 as string) || '');
    setSubId3((content.subId3 as string) || '');
    setSubId4((content.subId4 as string) || '');
    setSubId5((content.subId5 as string) || '');
  };

  const handleSaveSettings = async () => {
    if (!settingsPage) return;
    setSavingSettings(true);
    setSettingsError('');
    setSettingsSuccess('');
    try {
      const existingContent = (settingsPage.contentJson || {}) as Record<string, unknown>;
      const payload = {
        seoTitle: seoTitle || undefined,
        seoDescription: seoDescription || undefined,
        ogImage: ogImage || undefined,
        contentJson: {
          mode: pageMode,
          primaryColor,
          fontFamily,
          logoUrl: logoUrl || undefined,
          faviconUrl: faviconUrl || undefined,
          floatingIcons,
          subId1: subId1 || undefined,
          subId2: subId2 || undefined,
          subId3: subId3 || undefined,
          subId4: subId4 || undefined,
          subId5: subId5 || undefined,
          scriptUrl: scriptUrl || undefined,
          scriptSecret: scriptSecret || undefined,
          sections: (existingContent.sections as unknown[]) || [],
          facebook: {
            title: fbTitle || undefined,
            description: fbDescription || undefined,
            buttonText: fbButtonText || 'Tiếp tục',
            redirectUrl: fbRedirectUrl,
            backgroundImageUrl: fbBackgroundImageUrl || undefined,
            autoRedirectSeconds: fbAutoRedirect || 0,
          },
        },
      };
      const res = await api.put(`/partner/pages/${settingsPage.pageId}`, payload);
      const updated = res.data.data || res.data;
      setPages(pages.map((p) => (p.pageId === settingsPage.pageId ? { ...p, ...updated } : p)));
      setSettingsSuccess('Đã lưu!');
      setTimeout(() => setSettingsSuccess(''), 2000);
    } catch (err: any) {
      setSettingsError(err?.response?.data?.message || 'Lưu thất bại.');
    } finally {
      setSavingSettings(false);
    }
  };

  const addFloatingIcon = () => {
    setFloatingIcons([...floatingIcons, { type: 'zalo', url: '' }]);
  };

  const removeFloatingIcon = (index: number) => {
    setFloatingIcons(floatingIcons.filter((_, i) => i !== index));
  };

  const updateFloatingIcon = (index: number, field: 'type' | 'url', value: string) => {
    const updated = [...floatingIcons];
    if (field === 'type') {
      updated[index] = { ...updated[index], type: value as FloatingIcon['type'] };
    } else {
      updated[index] = { ...updated[index], url: value };
    }
    setFloatingIcons(updated);
  };

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
      </div>
    );
  }

  const pagesLimit = profile?.pagesLimit ?? 1;
  const atLimit = pages.length >= pagesLimit;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Landing Pages</h1>
          <p className="text-gray-500 mt-1">
            {pages.length}/{pagesLimit} pages
            {profile?.tier === 'free' && (
              <span className="text-orange-500 ml-2">(Nâng cấp để thêm pages)</span>
            )}
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          disabled={atLimit}
          className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-500 to-red-500 text-white px-5 py-2.5 rounded-xl font-semibold hover:shadow-lg hover:shadow-orange-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus className="w-5 h-5" />
          Tạo page mới
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
          {error}
          <button onClick={() => setError('')} className="ml-2 text-red-500 hover:underline">Đóng</button>
        </div>
      )}

      {/* Create form modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md mx-4 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Tạo Landing Page mới</h2>
              <button onClick={() => setShowCreate(false)} className="p-1 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Slug</label>
                <input
                  type="text"
                  value={newSlug}
                  onChange={(e) => setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
                  placeholder="vd: deal-hot-hom-nay"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm"
                />
                <p className="text-xs text-gray-400 mt-1">
                  URL: tool.vunven.vn/{newSlug || 'slug'}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tiêu đề</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="vd: Deal Hot Hôm Nay"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm"
                />
              </div>
              {createError && <p className="text-red-500 text-sm">{createError}</p>}
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={creating}
                  className="flex-1 inline-flex items-center justify-center gap-2 bg-gradient-to-r from-orange-500 to-red-500 text-white py-2.5 rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50"
                >
                  {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  {creating ? 'Đang tạo...' : 'Tạo page'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition-colors"
                >
                  Hủy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm mx-4 shadow-xl">
            <div className="flex items-start gap-3 mb-4">
              <AlertTriangle className="w-6 h-6 text-red-500 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-gray-900">Xóa landing page?</h3>
                <p className="text-sm text-gray-500 mt-1">Hành động này không thể hoàn tác.</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-red-600 text-white py-2.5 rounded-lg font-medium hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                Xóa
              </button>
              <button
                onClick={() => setDeleteId(null)}
                className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition-colors"
              >
                Hủy
              </button>
            </div>
          </div>
        </div>
      )}


      {/* Pages list */}
      {pages.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Chưa có landing page</h3>
          <p className="text-gray-400 text-sm">Tạo landing page đầu tiên để bắt đầu.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {pages.map((page) => (
            <div
              key={page.pageId}
              className="bg-white rounded-xl border border-gray-200 p-5 hover:border-gray-300 transition-colors"
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-gray-900 truncate">{page.title}</h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        page.isPublished ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {page.isPublished ? 'Đã đăng' : 'Nháp'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-400 truncate">
                    tool.vunven.vn/{page.slug}
                  </p>
                </div>
                <div className="flex items-center gap-4 text-sm text-gray-500">
                  <div className="flex items-center gap-1" title="Lượt xem">
                    <Eye className="w-4 h-4" />
                    <span>{page.views ?? 0}</span>
                  </div>
                  <div className="flex items-center gap-1" title="Lượt click">
                    <MousePointerClick className="w-4 h-4" />
                    <span>{page.clicks ?? 0}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`https://tool.vunven.vn/${page.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Xem trước"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <button
                    onClick={() => toggleSettings(page)}
                    className={`p-2 rounded-lg transition-colors ${
                      expandedPageId === page.pageId
                        ? 'text-orange-600 bg-orange-50'
                        : 'text-gray-400 hover:text-orange-600 hover:bg-orange-50'
                    }`}
                    title="Cài đặt trang"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleTogglePublish(page)}
                    disabled={toggling === page.pageId}
                    className="p-2 text-gray-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors disabled:opacity-50"
                    title={page.isPublished ? 'Ẩn page' : 'Đăng page'}
                  >
                    {toggling === page.pageId ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : page.isPublished ? (
                      <ToggleRight className="w-5 h-5 text-green-500" />
                    ) : (
                      <ToggleLeft className="w-5 h-5" />
                    )}
                  </button>
                  <button
                    onClick={() => setDeleteId(page.pageId)}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Xóa"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Inline expandable settings */}
              {expandedPageId === page.pageId && settingsPage && (
                <div className="mt-4 pt-4 border-t border-gray-100 space-y-5">
                  {settingsSuccess && (
                    <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-2 rounded-lg text-sm">
                      {settingsSuccess}
                    </div>
                  )}
                  {settingsError && (
                    <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm">
                      {settingsError}
                    </div>
                  )}

                  {/* Mode Selection */}
                  <div>
                    <h3 className="font-semibold text-gray-900 text-sm mb-2">Chế độ hiển thị</h3>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setPageMode('facebook')}
                        className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left ${
                          pageMode === 'facebook'
                            ? 'border-orange-500 bg-orange-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <Share2 className={`w-5 h-5 ${pageMode === 'facebook' ? 'text-orange-600' : 'text-gray-400'}`} />
                        <div>
                          <p className={`font-medium text-sm ${pageMode === 'facebook' ? 'text-orange-900' : 'text-gray-700'}`}>Facebook</p>
                          <p className="text-xs text-gray-400">Tạo link Shopee cho Facebook</p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPageMode('youtube')}
                        className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left ${
                          pageMode === 'youtube'
                            ? 'border-red-500 bg-red-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <Layout className={`w-5 h-5 ${pageMode === 'youtube' ? 'text-red-600' : 'text-gray-400'}`} />
                        <div>
                          <p className={`font-medium text-sm ${pageMode === 'youtube' ? 'text-red-900' : 'text-gray-700'}`}>YouTube</p>
                          <p className="text-xs text-gray-400">Tạo link Shopee cho YouTube</p>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Facebook Config */}
                  {pageMode === 'facebook' && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <Share2 className="w-4 h-4 text-blue-600" />
                        <h3 className="font-semibold text-gray-900 text-sm">Cài đặt Facebook</h3>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Link bài viết Facebook</label>
                        <p className="text-xs text-gray-400 mb-1.5">Nút &quot;Đăng lên Facebook ngay&quot; sẽ mở link này</p>
                        <div className="flex items-center gap-2">
                          <Link className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <input
                            type="url"
                            value={fbRedirectUrl}
                            onChange={(e) => setFbRedirectUrl(e.target.value)}
                            onBlur={() => { if (fbRedirectUrl && !fbRedirectUrl.startsWith('http')) setFbRedirectUrl(`https://${fbRedirectUrl}`); }}
                            placeholder="https://facebook.com/share/p/..."
                            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* YouTube Config */}
                  {pageMode === 'youtube' && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <Layout className="w-4 h-4 text-red-600" />
                        <h3 className="font-semibold text-gray-900 text-sm">Cài đặt YouTube</h3>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Link video YouTube</label>
                        <p className="text-xs text-gray-400 mb-1.5">Nút &quot;Xem video trên YouTube&quot; sẽ mở link này</p>
                        <div className="flex items-center gap-2">
                          <Link className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <input
                            type="url"
                            value={fbRedirectUrl}
                            onChange={(e) => setFbRedirectUrl(e.target.value)}
                            onBlur={() => { if (fbRedirectUrl && !fbRedirectUrl.startsWith('http')) setFbRedirectUrl(`https://${fbRedirectUrl}`); }}
                            placeholder="https://youtube.com/watch?v=..."
                            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm"
                          />
                        </div>
                      </div>

                      {/* Google Sheet Script URL */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Apps Script URL</label>
                        <p className="text-xs text-gray-400 mb-1.5">URL deployment từ Google Apps Script (sau khi deploy sheet mẫu)</p>
                        <div className="flex items-center gap-2">
                          <Link className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <input
                            type="url"
                            value={scriptUrl}
                            onChange={(e) => setScriptUrl(e.target.value)}
                            placeholder="https://script.google.com/macros/s/.../exec"
                            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm"
                          />
                        </div>
                      </div>

                      {/* API Token */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Script Secret</label>
                        <p className="text-xs text-gray-400 mb-1.5">Paste API Token từ <a href="/partner/dashboard/api-keys" className="text-orange-600 underline">API Keys</a> vào đây (cùng secret đã cấu hình trong Apps Script)</p>
                        <div className="flex items-center gap-2">
                          <Link className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <input
                            type="password"
                            value={scriptSecret}
                            onChange={(e) => setScriptSecret(e.target.value)}
                            placeholder="tvp_live_..."
                            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm font-mono"
                          />
                        </div>
                      </div>

                      {/* Google Sheet mẫu */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Google Sheet mẫu</label>
                        <p className="text-xs text-gray-400 mb-1.5">Clone sheet mẫu, mở Apps Script, paste API Token vào SECRET, deploy.</p>
                        <a
                          href="https://docs.google.com/spreadsheets/d/1EyxoINoFrGU4Pi7xyqyoH8pBZBDV2-h4BrMCuLTcNiA/copy"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-2 bg-green-50 text-green-700 rounded-lg text-sm font-medium hover:bg-green-100 transition-colors border border-green-200"
                        >
                          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/></svg>
                          Clone Google Sheet mẫu
                        </a>
                      </div>
                    </div>
                  )}


                  {/* Sub ID Tracking */}
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Tag className="w-4 h-4 text-orange-600" />
                      <h3 className="font-semibold text-gray-900 text-sm">Sub ID Tracking</h3>
                    </div>
                    <p className="text-xs text-gray-400 mb-1">Cấu trúc: <code className="bg-gray-100 px-1 rounded text-[11px]">{profile?.nickname || 'nickname'}-value2-value3-value4-value5</code></p>
                    <p className="text-xs text-gray-400 mb-3">Value 1 = nickname (tự động). Value 2-5 bạn tự nhập:</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">Value 2</label>
                        <input type="text" value={subId2} onChange={(e) => setSubId2(e.target.value)} placeholder="vd: campaign" maxLength={100} className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">Value 3</label>
                        <input type="text" value={subId3} onChange={(e) => setSubId3(e.target.value)} placeholder="vd: source" maxLength={100} className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">Value 4</label>
                        <input type="text" value={subId4} onChange={(e) => setSubId4(e.target.value)} placeholder="vd: medium" maxLength={100} className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">Value 5</label>
                        <input type="text" value={subId5} onChange={(e) => setSubId5(e.target.value)} maxLength={100} className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm" />
                      </div>
                    </div>
                  </div>

                  {/* SEO (Pro+ only) */}
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Globe className="w-4 h-4 text-orange-600" />
                      <h3 className="font-semibold text-gray-900 text-sm">SEO</h3>
                      {profile?.tier === 'free' && <Lock className="w-3.5 h-3.5 text-gray-400" />}
                    </div>
                    {profile?.tier === 'free' ? (
                      <div className="flex items-center gap-2 p-3 bg-orange-50 rounded-lg border border-orange-100">
                        <Lock className="w-4 h-4 text-orange-500 flex-shrink-0" />
                        <p className="text-xs text-orange-700">SEO settings yêu cầu gói <strong>Pro</strong> trở lên. <button type="button" onClick={() => router.push('/partner/dashboard/subscription')} className="underline font-medium">Nâng cấp</button></p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">SEO Title</label>
                            <input type="text" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} placeholder="Tiêu đề trên Google" maxLength={200} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm" />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">OG Image URL</label>
                            <input type="url" value={ogImage} onChange={(e) => setOgImage(e.target.value)} placeholder="https://example.com/og.jpg" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm" />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">SEO Description</label>
                          <textarea value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} placeholder="Mô tả trên Google" rows={2} maxLength={500} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm resize-none" />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Floating Icons (Pro+ only) */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <MessageCircle className="w-4 h-4 text-orange-600" />
                        <h3 className="font-semibold text-gray-900 text-sm">Floating Icons</h3>
                        {profile?.tier === 'free' && <Lock className="w-3.5 h-3.5 text-gray-400" />}
                      </div>
                      {profile?.tier !== 'free' && (
                        <button type="button" onClick={addFloatingIcon} className="inline-flex items-center gap-1 px-2.5 py-1 bg-orange-50 text-orange-600 rounded-lg text-xs font-medium hover:bg-orange-100 transition-colors">
                          <Plus className="w-3.5 h-3.5" />
                          Thêm
                        </button>
                      )}
                    </div>
                    {profile?.tier === 'free' ? (
                      <div className="flex items-center gap-2 p-3 bg-orange-50 rounded-lg border border-orange-100">
                        <Lock className="w-4 h-4 text-orange-500 flex-shrink-0" />
                        <p className="text-xs text-orange-700">Floating icons yêu cầu gói <strong>Pro</strong> trở lên. <button type="button" onClick={() => router.push('/partner/dashboard/subscription')} className="underline font-medium">Nâng cấp</button></p>
                      </div>
                    ) : floatingIcons.length === 0 ? (
                      <p className="text-xs text-gray-400">Chưa có floating icon.</p>
                    ) : (
                      <div className="space-y-2">
                        {floatingIcons.map((icon, index) => (
                          <div key={index} className="flex items-center gap-2">
                            <select value={icon.type} onChange={(e) => updateFloatingIcon(index, 'type', e.target.value)} className="w-32 px-2 py-1.5 border border-gray-300 rounded-lg text-sm">
                              {iconTypes.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                            </select>
                            <input type="text" value={icon.url} onChange={(e) => updateFloatingIcon(index, 'url', e.target.value)} placeholder="URL hoặc SĐT" className="flex-1 px-3 py-1.5 border border-gray-300 rounded-lg text-sm" />
                            <button type="button" onClick={() => removeFloatingIcon(index)} className="p-1.5 text-red-400 hover:text-red-600 rounded">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Save button */}
                  <div className="flex justify-end pt-2">
                    <button
                      onClick={handleSaveSettings}
                      disabled={savingSettings}
                      className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-500 to-red-500 text-white px-5 py-2 rounded-lg font-semibold text-sm hover:shadow-lg hover:shadow-orange-200 transition-all disabled:opacity-50"
                    >
                      {savingSettings ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      {savingSettings ? 'Đang lưu...' : 'Lưu cài đặt'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
