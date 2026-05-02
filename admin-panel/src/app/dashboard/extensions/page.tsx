'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminLayout from '@/components/layout/AdminLayout';
import { useAuthStore } from '@/lib/store';
import {
  mobileExtensionsService,
  MobileExtensionItem,
} from '@/lib/api';
import {
  AlertCircle,
  CheckCircle,
  Edit,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  X,
} from 'lucide-react';

const platformOptions = ['ios', 'android', 'web', 'all'];
const renderTypeOptions = ['shortcut_item', 'banner_card', 'feature_card'];
const actionTypeOptions = [
  'native_module',
  'webview',
  'deeplink',
  'external_url',
] as const;

const defaultConfig = {
  trackingSource: 'VunVenFacebook',
  facebookPostUrl: 'https://www.facebook.com/share/p/187cEUCxJL/',
  supportText: 'Hỗ trợ link sản phẩm, shop, deal, voucher từ Shopee',
  trackingNote:
    'Link chỉ tracking nguồn VunVenFacebook, không tracking user cụ thể.',
  steps: [
    'Dán link Shopee vào ô nhập',
    'Nhấn Tạo Link để lấy link nhận hạt gạo',
    'Mở bài viết Facebook mẫu và dán link vừa tạo',
  ],
  generator: {
    title: 'Tạo Link Shopee cho Facebook',
    subtitle: 'Tạo link nhận hạt gạo và dán vào bài viết Facebook mẫu',
    inputLabel: 'Link Shopee gốc',
    inputPlaceholder: 'https://shopee.vn/product/...',
    submitLabel: 'Tạo Link',
    loadingLabel: 'Đang tạo...',
    successTitle: 'Link đã tạo thành công',
    copyLabel: 'Copy',
    copiedLabel: 'Đã copy!',
    openFacebookCtaTitle: 'Đăng lên Facebook ngay',
    openFacebookCtaSubtitle: 'Mở bài viết mẫu để comment link',
    articleCtaTitle: 'Bấm vào đây để mở bài viết',
    articleCtaSubtitle: 'Dán link ngay dưới bài viết này để nhận voucher MXH',
  },
};

const defaultForm = {
  moduleKey: 'facebook_offer',
  displayName: 'Facebook Offer',
  placement: 'home.shortcuts',
  renderType: 'shortcut_item',
  icon: 'facebook_offer',
  title: 'Facebook 22%',
  subtitle: 'Tạo link nhận hạt gạo để dán vào bài viết Facebook mẫu',
  description: 'Mở rộng native cho tính năng tạo link Facebook',
  actionType: 'native_module',
  actionValue: 'facebook_offer',
  supportedPlatforms: 'ios',
  sortOrder: 10,
  isActive: true,
  startAt: '',
  endAt: '',
  configJson: JSON.stringify(defaultConfig, null, 2),
};

function toDatetimeLocal(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (num: number) => String(num).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function MobileExtensionsPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [items, setItems] = useState<MobileExtensionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingItem, setEditingItem] = useState<MobileExtensionItem | null>(
    null,
  );
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [form, setForm] = useState(defaultForm);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    window.setTimeout(() => setToast(null), 3000);
  }, []);

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true);
      const res = await mobileExtensionsService.getAll();
      setItems(res.data || []);
    } catch {
      showToast('error', 'Không thể tải danh sách mở rộng');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      void fetchItems();
    }
  }, [fetchItems, isAuthenticated]);

  const openCreate = () => {
    setEditingItem(null);
    setForm(defaultForm);
    setShowModal(true);
  };

  const openEdit = (item: MobileExtensionItem) => {
    setEditingItem(item);
    setForm({
      moduleKey: item.moduleKey,
      displayName: item.displayName,
      placement: item.placement,
      renderType: item.renderType,
      icon: item.icon || '',
      title: item.title || '',
      subtitle: item.subtitle || '',
      description: item.description || '',
      actionType: item.actionType,
      actionValue: item.actionValue || '',
      supportedPlatforms: (item.supportedPlatforms || []).join(', '),
      sortOrder: item.sortOrder,
      isActive: item.isActive,
      startAt: toDatetimeLocal(item.startAt),
      endAt: toDatetimeLocal(item.endAt),
      configJson: JSON.stringify(item.configJson || {}, null, 2),
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.moduleKey.trim() || !form.displayName.trim()) {
      showToast('error', 'Module key và tên hiển thị là bắt buộc');
      return;
    }

    let parsedConfig: Record<string, unknown> = {};
    try {
      parsedConfig = form.configJson.trim()
        ? JSON.parse(form.configJson)
        : {};
    } catch {
      showToast('error', 'configJson không phải JSON hợp lệ');
      return;
    }

    const payload = {
      moduleKey: form.moduleKey.trim(),
      displayName: form.displayName.trim(),
      placement: form.placement.trim(),
      renderType: form.renderType.trim(),
      icon: form.icon.trim() || null,
      title: form.title.trim() || null,
      subtitle: form.subtitle.trim() || null,
      description: form.description.trim() || null,
      actionType: form.actionType as MobileExtensionItem['actionType'],
      actionValue: form.actionValue.trim() || null,
      supportedPlatforms: form.supportedPlatforms
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean),
      sortOrder: Number(form.sortOrder) || 0,
      isActive: form.isActive,
      startAt: form.startAt || null,
      endAt: form.endAt || null,
      configJson: parsedConfig,
    };

    try {
      setSaving(true);
      if (editingItem) {
        await mobileExtensionsService.update(editingItem.id, payload);
        showToast('success', 'Đã cập nhật mục mở rộng');
      } else {
        await mobileExtensionsService.create(payload);
        showToast('success', 'Đã tạo mục mở rộng');
      }
      setShowModal(false);
      await fetchItems();
    } catch {
      showToast('error', 'Không thể lưu dữ liệu');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await mobileExtensionsService.delete(id);
      setDeleteConfirm(null);
      showToast('success', 'Đã xoá mục mở rộng');
      await fetchItems();
    } catch {
      showToast('error', 'Không thể xoá mục mở rộng');
    }
  };

  const activeCount = useMemo(
    () => items.filter((item) => item.isActive).length,
    [items],
  );

  return (
    <AdminLayout>
      {toast && (
        <div
          className={`fixed right-4 top-4 z-50 flex items-center gap-2 rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lg ${
            toast.type === 'success' ? 'bg-emerald-500' : 'bg-red-500'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          {toast.message}
        </div>
      )}

      <div className="max-w-6xl p-6">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Mở rộng</h1>
            <p className="mt-1 text-sm text-gray-500">
              Quản lý shortcut/module native cho mobile. Admin chỉ cấu hình,
              app sẽ render theo module đã được hỗ trợ sẵn.
            </p>
          </div>
          <button
            onClick={openCreate}
            className="flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-600"
          >
            <Plus className="h-4 w-4" />
            Thêm mục mở rộng
          </button>
        </div>

        <div className="mb-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-gray-200 bg-white p-5">
            <p className="text-sm text-gray-500">Tổng số module</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">{items.length}</p>
          </div>
          <div className="rounded-2xl border border-gray-200 bg-white p-5">
            <p className="text-sm text-gray-500">Đang bật</p>
            <p className="mt-2 text-3xl font-bold text-emerald-600">{activeCount}</p>
          </div>
          <div className="rounded-2xl border border-gray-200 bg-white p-5">
            <p className="text-sm text-gray-500">Placement đang dùng</p>
            <p className="mt-2 text-lg font-semibold text-gray-900">
              {items[0]?.placement || 'home.shortcuts'}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="py-20 text-center text-gray-400">Đang tải...</div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white py-20 text-center text-gray-400">
            Chưa có mục mở rộng nào
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  <th className="px-4 py-3">Module</th>
                  <th className="px-4 py-3">Placement</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Platform</th>
                  <th className="px-4 py-3">Thứ tự</th>
                  <th className="px-4 py-3 text-center">Hiển thị</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((item) => (
                  <tr key={item.id} className={!item.isActive ? 'opacity-60' : ''}>
                    <td className="px-4 py-3">
                      <div>
                        <div className="font-medium text-gray-900">
                          {item.displayName}
                        </div>
                        <div className="text-xs text-gray-500">
                          {item.moduleKey}
                        </div>
                        {item.title && (
                          <div className="mt-1 text-xs text-gray-400">
                            {item.title}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {item.placement}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      <div>{item.actionType}</div>
                      <div className="text-xs text-gray-400">
                        {item.actionValue || '—'}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {(item.supportedPlatforms || []).join(', ') || '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {item.sortOrder}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {item.isActive ? (
                        <Eye className="mx-auto h-4 w-4 text-emerald-500" />
                      ) : (
                        <EyeOff className="mx-auto h-4 w-4 text-gray-300" />
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEdit(item)}
                          className="rounded-lg p-1.5 text-blue-500 transition-colors hover:bg-blue-50"
                          title="Sửa"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        {deleteConfirm === item.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleDelete(item.id)}
                              className="rounded bg-red-500 px-2 py-1 text-xs text-white"
                            >
                              Xoá
                            </button>
                            <button
                              onClick={() => setDeleteConfirm(null)}
                              className="rounded bg-gray-200 px-2 py-1 text-xs text-gray-700"
                            >
                              Huỷ
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setDeleteConfirm(item.id)}
                            className="rounded-lg p-1.5 text-red-400 transition-colors hover:bg-red-50"
                            title="Xoá"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 px-4 py-8">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-gray-200 bg-white px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  {editingItem ? 'Cập nhật mục mở rộng' : 'Thêm mục mở rộng'}
                </h2>
                <p className="text-sm text-gray-500">
                  Module native do app hỗ trợ sẵn, admin chỉ cấu hình metadata.
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-4 px-6 py-5 md:grid-cols-2">
              {[
                ['moduleKey', 'Module key'],
                ['displayName', 'Tên hiển thị'],
                ['placement', 'Placement'],
                ['icon', 'Icon'],
                ['title', 'Title'],
                ['subtitle', 'Subtitle'],
                ['description', 'Description'],
                ['actionValue', 'Action value'],
              ].map(([key, label]) => (
                <div key={key} className={key === 'description' ? 'md:col-span-2' : ''}>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    {label}
                  </label>
                  {key === 'description' || key === 'subtitle' ? (
                    <textarea
                      value={form[key as keyof typeof form] as string}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          [key]: event.target.value,
                        }))
                      }
                      rows={3}
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-400"
                    />
                  ) : (
                    <input
                      value={form[key as keyof typeof form] as string}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          [key]: event.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-400"
                    />
                  )}
                </div>
              ))}

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Render type
                </label>
                <select
                  value={form.renderType}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, renderType: event.target.value }))
                  }
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-400"
                >
                  {renderTypeOptions.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Action type
                </label>
                <select
                  value={form.actionType}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, actionType: event.target.value }))
                  }
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-400"
                >
                  {actionTypeOptions.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Platforms
                </label>
                <input
                  value={form.supportedPlatforms}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      supportedPlatforms: event.target.value,
                    }))
                  }
                  placeholder={platformOptions.join(', ')}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-400"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Sort order
                </label>
                <input
                  type="number"
                  value={form.sortOrder}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      sortOrder: Number(event.target.value),
                    }))
                  }
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-400"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Start at
                </label>
                <input
                  type="datetime-local"
                  value={form.startAt}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, startAt: event.target.value }))
                  }
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-400"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  End at
                </label>
                <input
                  type="datetime-local"
                  value={form.endAt}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, endAt: event.target.value }))
                  }
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-400"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  configJson
                </label>
                <textarea
                  value={form.configJson}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, configJson: event.target.value }))
                  }
                  rows={14}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 font-mono text-xs outline-none focus:border-orange-400"
                />
              </div>

              <div className="md:col-span-2">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-700">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, isActive: event.target.checked }))
                    }
                    className="rounded border-gray-300 text-orange-500 focus:ring-orange-400"
                  />
                  Bật module này
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-gray-200 px-6 py-4">
              <button
                onClick={() => setShowModal(false)}
                className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700"
              >
                Huỷ
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {saving ? 'Đang lưu...' : editingItem ? 'Cập nhật' : 'Tạo mới'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
