'use client';

import { useEffect, useMemo, useState } from 'react';
import AdminLayout from '@/components/layout/AdminLayout';
import { api } from '@/lib/api';
import { Bot, Link2, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';

interface TelegramOpsStaffLink {
  id: number;
  telegramUserId: string;
  telegramUsername: string | null;
  staffUserId: number;
  isActive: boolean;
  lastSeenAt: string | null;
  createdAt: string;
  staffUser?: {
    userId: number;
    email: string;
    fullName: string;
    role: string;
  };
}

export default function TelegramOpsPage() {
  const [links, setLinks] = useState<TelegramOpsStaffLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    telegramUserId: '',
    telegramUsername: '',
    staffUserId: '',
  });

  const activeCount = useMemo(
    () => links.filter((link) => link.isActive).length,
    [links],
  );

  useEffect(() => {
    fetchLinks();
  }, []);

  const fetchLinks = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/telegram-bot/ops/staff-links');
      setLinks(response.data.data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không tải được Telegram Ops links');
    } finally {
      setLoading(false);
    }
  };

  const createLink = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/telegram-bot/ops/staff-links', {
        telegramUserId: form.telegramUserId.trim(),
        telegramUsername: form.telegramUsername.trim() || undefined,
        staffUserId: Number(form.staffUserId),
      });
      setForm({ telegramUserId: '', telegramUsername: '', staffUserId: '' });
      await fetchLinks();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không lưu được link');
    } finally {
      setSaving(false);
    }
  };

  const toggleLink = async (link: TelegramOpsStaffLink) => {
    await api.patch(`/telegram-bot/ops/staff-links/${link.id}`, {
      isActive: !link.isActive,
    });
    await fetchLinks();
  };

  const deleteLink = async (id: number) => {
    if (!confirm('Xóa Telegram Ops link này?')) return;
    await api.delete(`/telegram-bot/ops/staff-links/${id}`);
    await fetchLinks();
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <section className="rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-orange-950 p-8 text-white shadow-lg">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-white/10 p-3">
              <Bot className="h-7 w-7 text-orange-300" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Telegram Ops</h1>
              <p className="mt-1 text-sm text-slate-300">
                Liên kết Telegram ID với staff account để đăng cộng đồng, thông báo và tạo push pending.
              </p>
            </div>
          </div>
        </section>

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Active staff</p>
            <p className="mt-2 text-3xl font-bold text-slate-950">{activeCount}</p>
          </div>
          <div className="rounded-2xl border bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Command</p>
            <p className="mt-2 font-mono text-lg font-bold text-orange-600">/ops</p>
          </div>
          <div className="rounded-2xl border bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Whoami</p>
            <p className="mt-2 font-mono text-lg font-bold text-blue-600">/whoami</p>
          </div>
        </div>

        <form onSubmit={createLink} className="rounded-2xl border bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <Link2 className="h-5 w-5 text-orange-500" />
            <h2 className="text-lg font-bold text-slate-950">Link staff Telegram</h2>
          </div>
          <div className="grid gap-3 md:grid-cols-4">
            <input
              className="rounded-xl border px-4 py-3 text-sm outline-none focus:border-orange-400"
              placeholder="Telegram user ID"
              value={form.telegramUserId}
              onChange={(e) => setForm((prev) => ({ ...prev, telegramUserId: e.target.value }))}
              required
            />
            <input
              className="rounded-xl border px-4 py-3 text-sm outline-none focus:border-orange-400"
              placeholder="Username optional"
              value={form.telegramUsername}
              onChange={(e) => setForm((prev) => ({ ...prev, telegramUsername: e.target.value }))}
            />
            <input
              className="rounded-xl border px-4 py-3 text-sm outline-none focus:border-orange-400"
              placeholder="Staff userId"
              value={form.staffUserId}
              onChange={(e) => setForm((prev) => ({ ...prev, staffUserId: e.target.value }))}
              required
            />
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-orange-500 px-4 py-3 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-60"
            >
              {saving ? 'Đang lưu...' : 'Lưu link'}
            </button>
          </div>
        </form>

        <section className="rounded-2xl border bg-white shadow-sm">
          <div className="flex items-center justify-between border-b px-5 py-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-slate-700" />
              <h2 className="text-lg font-bold text-slate-950">Staff links</h2>
            </div>
            <button
              onClick={fetchLinks}
              className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold hover:bg-slate-50"
            >
              <RefreshCw className="h-4 w-4" />
              Làm mới
            </button>
          </div>

          {loading ? (
            <div className="p-8 text-center text-slate-500">Đang tải...</div>
          ) : links.length === 0 ? (
            <div className="p-8 text-center text-slate-500">Chưa có Telegram staff link.</div>
          ) : (
            <div className="divide-y">
              {links.map((link) => (
                <div key={link.id} className="grid gap-4 px-5 py-4 md:grid-cols-[1.2fr_1fr_auto] md:items-center">
                  <div>
                    <p className="font-mono text-sm font-bold text-slate-950">{link.telegramUserId}</p>
                    <p className="mt-1 text-sm text-slate-500">
                      {link.telegramUsername ? `@${link.telegramUsername}` : 'Chưa có username'} · last seen:{' '}
                      {link.lastSeenAt ? new Date(link.lastSeenAt).toLocaleString('vi-VN') : 'chưa có'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {link.staffUser?.fullName || `Staff #${link.staffUserId}`}
                    </p>
                    <p className="text-sm text-slate-500">{link.staffUser?.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleLink(link)}
                      className={`rounded-xl px-3 py-2 text-sm font-bold ${
                        link.isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {link.isActive ? 'Active' : 'Disabled'}
                    </button>
                    <button
                      onClick={() => deleteLink(link.id)}
                      className="rounded-xl border p-2 text-slate-500 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}
