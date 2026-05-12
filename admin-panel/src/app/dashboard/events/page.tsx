'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { eventsService, type GameEvent, type GameMinigame, type GameEventPrize } from '@/lib/api';
import AdminLayout from '@/components/layout/AdminLayout';
import { GameFileUpload } from '@/components/media/GameFileUpload';
import {
  Gamepad2,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Calendar,
  Users,
  Coins,
  Trophy,
  Eye,
  EyeOff,
  Star,
  Play,
  Pause,
  CheckCircle,
  XCircle,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Dices,
  Gift,
  Target,
  Zap,
  Clock,
  BarChart3,
  ExternalLink,
} from 'lucide-react';

// ─── Types ─────────────────────────────────────

const EVENT_STATUSES = [
  { value: 'draft', label: 'Nháp', color: 'bg-gray-100 text-gray-700' },
  { value: 'scheduled', label: 'Đã lên lịch', color: 'bg-blue-100 text-blue-700' },
  { value: 'active', label: 'Đang diễn ra', color: 'bg-green-100 text-green-700' },
  { value: 'paused', label: 'Tạm dừng', color: 'bg-yellow-100 text-yellow-700' },
  { value: 'ended', label: 'Đã kết thúc', color: 'bg-gray-100 text-gray-500' },
  { value: 'cancelled', label: 'Đã hủy', color: 'bg-red-100 text-red-700' },
];

const EVENT_TYPES = [
  { value: 'minigame', label: '🎮 Minigame' },
  { value: 'campaign', label: '🎁 Campaign' },
  { value: 'checkin', label: '📅 Điểm danh' },
  { value: 'flash_reward', label: '⚡ Flash Reward' },
  { value: 'seasonal', label: '🎄 Seasonal' },
];

const GAME_TYPES = [
  { value: 'lucky_wheel', label: '🎡 Vòng quay may mắn' },
  { value: 'scratch_card', label: '🎫 Cào thẻ' },
  { value: 'flip_card', label: '🃏 Lật thẻ' },
  { value: 'quiz', label: '❓ Trắc nghiệm' },
  { value: 'shake', label: '📱 Lắc hạt gạo' },
  { value: 'slot_machine', label: '🎰 Slot Machine' },
  { value: 'catch_game', label: '🪙 Hứng hạt gạo (Phaser)' },
  { value: 'memory_match', label: '🧠 Trí nhớ (Phaser)' },
  { value: 'bubble_pop', label: '🫧 Bắn bóng (Phaser)' },
  { value: 'custom', label: '🔧 Custom Game' },
];

function getStatusBadge(status: string) {
  const s = EVENT_STATUSES.find(x => x.value === status) || EVENT_STATUSES[0];
  return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${s.color}`}>{s.label}</span>;
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function formatNumber(n: number) {
  return n.toLocaleString('vi-VN');
}

// ─── Default form states ───────────────────────

const defaultEventForm = {
  name: '',
  slug: '',
  shortDescription: '',
  description: '',
  type: 'minigame',
  status: 'draft',
  bannerUrl: '',
  thumbnailUrl: '',
  startDate: '',
  endDate: '',
  totalBudgetXu: 0,
  maxPlaysPerDay: 3,
  playCostXu: 0,
  isFeatured: false,
};

const defaultMinigameForm = {
  name: '',
  gameType: 'lucky_wheel',
  instructions: '',
  isActive: true,
  gameConfig: '{}',
  prizeConfig: '{}',
};

const defaultPrizeForm = {
  label: '',
  xuAmount: 0,
  probability: 0,
  maxWins: 0,
  color: '#f5a623',
  type: 'hạt gạo',
  isActive: true,
};

// ═══════════════════════════════════════════════════════
// MAIN PAGE
// ═══════════════════════════════════════════════════════

export default function EventsPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  // Dialog states
  const [eventDialogOpen, setEventDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<GameEvent | null>(null);
  const [eventForm, setEventForm] = useState(defaultEventForm);
  const [saving, setSaving] = useState(false);

  // Minigame dialog
  const [minigameDialogOpen, setMinigameDialogOpen] = useState(false);
  const [editingMinigame, setEditingMinigame] = useState<GameMinigame | null>(null);
  const [minigameForm, setMinigameForm] = useState(defaultMinigameForm);
  const [minigameEventId, setMinigameEventId] = useState<number>(0);

  // Prize dialog
  const [prizeDialogOpen, setPrizeDialogOpen] = useState(false);
  const [prizeForm, setPrizeForm] = useState(defaultPrizeForm);
  const [prizeEventId, setPrizeEventId] = useState<number>(0);

  // Expanded rows
  const [expandedEventIds, setExpandedEventIds] = useState<Set<number>>(new Set());

  // Notification
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  useEffect(() => {
    if (!isAuthenticated) router.push('/login');
  }, [isAuthenticated, router]);

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);
      const params: Record<string, string | number> = {};
      if (statusFilter) params.status = statusFilter;
      const res = await eventsService.getAll(params);
      const items = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.events)
          ? res.events
          : Array.isArray(res.items)
            ? res.items
            : [];
      setEvents(items);
    } catch (err: unknown) {
      console.error('Failed to fetch events:', err);
      showNotification('error', 'Không thể tải danh sách events');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    if (isAuthenticated) fetchEvents();
  }, [isAuthenticated, fetchEvents]);

  // ─── Toggle expanded row ───
  const toggleExpand = (id: number) => {
    setExpandedEventIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  // ─── Event CRUD ───
  const openCreateEvent = () => {
    setEditingEvent(null);
    setEventForm(defaultEventForm);
    setEventDialogOpen(true);
  };

  const openEditEvent = (event: GameEvent) => {
    setEditingEvent(event);
    setEventForm({
      name: event.name,
      slug: event.slug,
      shortDescription: event.shortDescription || '',
      description: event.description || '',
      type: event.type,
      status: event.status,
      bannerUrl: event.bannerUrl || '',
      thumbnailUrl: event.thumbnailUrl || '',
      startDate: event.startDate ? new Date(event.startDate).toISOString().slice(0, 16) : '',
      endDate: event.endDate ? new Date(event.endDate).toISOString().slice(0, 16) : '',
      totalBudgetXu: event.totalBudgetXu,
      maxPlaysPerDay: event.maxPlaysPerDay,
      playCostXu: event.playCostXu,
      isFeatured: event.isFeatured,
    });
    setEventDialogOpen(true);
  };

  const saveEvent = async () => {
    if (!eventForm.name || !eventForm.slug || !eventForm.startDate || !eventForm.endDate) {
      showNotification('error', 'Vui lòng điền đầy đủ tên, slug, ngày bắt đầu và kết thúc');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...eventForm,
        totalBudgetXu: Number(eventForm.totalBudgetXu),
        maxPlaysPerDay: Number(eventForm.maxPlaysPerDay),
        playCostXu: Number(eventForm.playCostXu),
      };
      if (editingEvent) {
        await eventsService.update(editingEvent.id, payload);
        showNotification('success', 'Cập nhật event thành công!');
      } else {
        await eventsService.create(payload);
        showNotification('success', 'Tạo event mới thành công!');
      }
      setEventDialogOpen(false);
      fetchEvents();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Lỗi khi lưu event';
      showNotification('error', msg);
    } finally {
      setSaving(false);
    }
  };

  const deleteEvent = async (id: number) => {
    if (!confirm('Xóa event này? Tất cả minigame, giải thưởng và lịch sử chơi sẽ bị xóa.')) return;
    try {
      await eventsService.delete(id);
      showNotification('success', 'Đã xóa event');
      fetchEvents();
    } catch {
      showNotification('error', 'Không thể xóa event');
    }
  };

  // ─── Minigame CRUD ───
  const openCreateMinigame = (eventId: number) => {
    setEditingMinigame(null);
    setMinigameEventId(eventId);
    setMinigameForm(defaultMinigameForm);
    setMinigameDialogOpen(true);
  };

  const openEditMinigame = (mg: GameMinigame) => {
    setEditingMinigame(mg);
    setMinigameEventId(mg.eventId);
    setMinigameForm({
      name: mg.name,
      gameType: mg.gameType,
      instructions: mg.instructions || '',
      isActive: mg.isActive,
      gameConfig: JSON.stringify(mg.gameConfig || {}, null, 2),
      prizeConfig: JSON.stringify(mg.prizeConfig || {}, null, 2),
    });
    setMinigameDialogOpen(true);
  };

  const saveMinigame = async () => {
    if (!minigameForm.name) {
      showNotification('error', 'Vui lòng nhập tên minigame');
      return;
    }
    setSaving(true);
    try {
      let gameConfig = {};
      let prizeConfig = {};
      try { gameConfig = JSON.parse(minigameForm.gameConfig); } catch { /* keep empty */ }
      try { prizeConfig = JSON.parse(minigameForm.prizeConfig); } catch { /* keep empty */ }
      
      const payload = {
        ...minigameForm,
        eventId: minigameEventId,
        gameConfig,
        prizeConfig,
      };
      if (editingMinigame) {
        await eventsService.updateMinigame(editingMinigame.id, payload);
        showNotification('success', 'Cập nhật minigame thành công!');
      } else {
        await eventsService.createMinigame(payload);
        showNotification('success', 'Tạo minigame mới thành công!');
      }
      setMinigameDialogOpen(false);
      fetchEvents();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Lỗi khi lưu minigame';
      showNotification('error', msg);
    } finally {
      setSaving(false);
    }
  };

  const deleteMinigame = async (id: number) => {
    if (!confirm('Xóa minigame này?')) return;
    try {
      await eventsService.deleteMinigame(id);
      showNotification('success', 'Đã xóa minigame');
      fetchEvents();
    } catch {
      showNotification('error', 'Không thể xóa minigame');
    }
  };

  // ─── Quick status change ───
  const quickStatusChange = async (event: GameEvent, newStatus: string) => {
    try {
      await eventsService.update(event.id, { status: newStatus } as Partial<GameEvent>);
      showNotification('success', `Đã chuyển trạng thái → ${EVENT_STATUSES.find(s => s.value === newStatus)?.label}`);
      fetchEvents();
    } catch {
      showNotification('error', 'Không thể cập nhật trạng thái');
    }
  };

  // ─── Prize management (inline via SQL for now, quick add) ───
  const addPrize = async () => {
    if (!prizeForm.label) {
      showNotification('error', 'Vui lòng nhập tên giải');
      return;
    }
    setSaving(true);
    try {
      // Use raw API since there's no dedicated prize endpoint yet
      await import('@/lib/api').then(({ api }) =>
        api.post(`/events/${prizeEventId}/prizes`, {
          ...prizeForm,
          xuAmount: Number(prizeForm.xuAmount),
          probability: Number(prizeForm.probability),
          maxWins: Number(prizeForm.maxWins),
        })
      );
      showNotification('success', 'Thêm giải thưởng thành công!');
      setPrizeDialogOpen(false);
      fetchEvents();
    } catch {
      // If no prize endpoint, use SQL approach
      showNotification('error', 'Endpoint chưa có — thêm giải qua SQL: INSERT INTO event_prizes (event_id, label, xu_amount, probability, color, type) VALUES (...)');
    } finally {
      setSaving(false);
    }
  };

  // ─── Auto-generate slug ───
  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd').replace(/Đ/g, 'D')
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  };

  // ═══════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
        </div>
      </AdminLayout>
    );
  }

  const stats = {
    total: events.length,
    active: events.filter(e => e.status === 'active').length,
    totalPlays: events.reduce((s, e) => s + (e.totalPlays || 0), 0),
    totalBudget: events.reduce((s, e) => s + (e.totalBudgetXu || 0), 0),
    totalSpent: events.reduce((s, e) => s + (e.spentXu || 0), 0),
  };

  return (
    <AdminLayout>
      {/* Notification */}
      {notification && (
        <div className={`fixed top-4 right-4 z-[100] px-4 py-3 rounded-xl shadow-lg text-sm font-medium flex items-center gap-2 animate-slide-down ${
          notification.type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
        }`}>
          {notification.type === 'success' ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
          {notification.message}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Gamepad2 className="h-6 w-6 text-emerald-500" />
            Quản lý Events & Minigames
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Tạo sự kiện, cấu hình minigame, quản lý giải thưởng cho events.vunven.vn
          </p>
        </div>
        <div className="flex gap-2">
          <a 
            href="https://events.vunven.vn" 
            target="_blank" 
            rel="noopener noreferrer"
            className="px-3 py-2 text-sm rounded-lg border border-gray-200 hover:bg-gray-50 flex items-center gap-2 text-gray-600"
          >
            <ExternalLink className="h-4 w-4" /> Xem Events Portal
          </a>
          <button
            onClick={fetchEvents}
            className="px-3 py-2 text-sm rounded-lg border border-gray-200 hover:bg-gray-50 flex items-center gap-2 text-gray-600"
          >
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
          <button
            onClick={openCreateEvent}
            className="px-4 py-2 text-sm rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-medium flex items-center gap-2 shadow-sm"
          >
            <Plus className="h-4 w-4" /> Tạo Event
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        {[
          { label: 'Tổng Events', value: stats.total, icon: Gamepad2, color: 'text-blue-500', bg: 'bg-blue-50' },
          { label: 'Đang diễn ra', value: stats.active, icon: Play, color: 'text-green-500', bg: 'bg-green-50' },
          { label: 'Tổng lượt chơi', value: formatNumber(stats.totalPlays), icon: Target, color: 'text-purple-500', bg: 'bg-purple-50' },
          { label: 'Ngân sách (hạt gạo)', value: formatNumber(stats.totalBudget), icon: Coins, color: 'text-orange-500', bg: 'bg-orange-50' },
          { label: 'Đã phát (hạt gạo)', value: formatNumber(stats.totalSpent), icon: Gift, color: 'text-red-500', bg: 'bg-red-50' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <div className={`p-1.5 rounded-lg ${stat.bg}`}>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </div>
              <span className="text-xs text-gray-500 font-medium">{stat.label}</span>
            </div>
            <p className="text-xl font-bold text-gray-900">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="flex gap-2 mb-4 flex-wrap">
        <button
          onClick={() => setStatusFilter('')}
          className={`px-3 py-1.5 text-xs rounded-full border transition-colors ${
            !statusFilter ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
          }`}
        >
          Tất cả
        </button>
        {EVENT_STATUSES.map(s => (
          <button
            key={s.value}
            onClick={() => setStatusFilter(s.value)}
            className={`px-3 py-1.5 text-xs rounded-full border transition-colors ${
              statusFilter === s.value ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Events List */}
      {events.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
          <Gamepad2 className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 mb-4">Chưa có event nào. Tạo event đầu tiên!</p>
          <button
            onClick={openCreateEvent}
            className="px-4 py-2 text-sm rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-medium inline-flex items-center gap-2"
          >
            <Plus className="h-4 w-4" /> Tạo Event
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((event) => {
            const isExpanded = expandedEventIds.has(event.id);
            const isActive = event.status === 'active';
            const now = new Date();
            const start = new Date(event.startDate);
            const end = new Date(event.endDate);
            const isInDateRange = now >= start && now <= end;

            return (
              <div key={event.id} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                {/* Event Row */}
                <div className="p-4 flex items-center gap-4">
                  {/* Thumbnail */}
                  <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-emerald-400 to-green-500 flex items-center justify-center text-white text-2xl flex-shrink-0 overflow-hidden">
                    {event.thumbnailUrl ? (
                      <img src={event.thumbnailUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      '🎮'
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-gray-900 truncate">{event.name}</h3>
                      {getStatusBadge(event.status)}
                      {event.isFeatured && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-yellow-100 text-yellow-700 font-medium flex items-center gap-0.5">
                          <Star className="h-3 w-3" /> Featured
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 truncate">{event.shortDescription || '—'}</p>
                    <div className="flex items-center gap-4 mt-1.5 text-xs text-gray-400">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatDate(event.startDate)} → {formatDate(event.endDate)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {formatNumber(event.totalParticipants || 0)} người
                      </span>
                      <span className="flex items-center gap-1">
                        <Target className="h-3 w-3" />
                        {formatNumber(event.totalPlays || 0)} lượt
                      </span>
                      <span className="flex items-center gap-1">
                        <Coins className="h-3 w-3" />
                        {formatNumber(event.spentXu || 0)} / {formatNumber(event.totalBudgetXu || 0)} hạt gạo
                      </span>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {/* Quick status toggles */}
                    {event.status === 'draft' && isInDateRange && (
                      <button
                        onClick={() => quickStatusChange(event, 'active')}
                        className="p-2 rounded-lg text-green-500 hover:bg-green-50 transition-colors"
                        title="Kích hoạt"
                      >
                        <Play className="h-4 w-4" />
                      </button>
                    )}
                    {event.status === 'active' && (
                      <button
                        onClick={() => quickStatusChange(event, 'paused')}
                        className="p-2 rounded-lg text-yellow-500 hover:bg-yellow-50 transition-colors"
                        title="Tạm dừng"
                      >
                        <Pause className="h-4 w-4" />
                      </button>
                    )}
                    {event.status === 'paused' && (
                      <button
                        onClick={() => quickStatusChange(event, 'active')}
                        className="p-2 rounded-lg text-green-500 hover:bg-green-50 transition-colors"
                        title="Tiếp tục"
                      >
                        <Play className="h-4 w-4" />
                      </button>
                    )}
                    {(event.status === 'active' || event.status === 'paused') && (
                      <button
                        onClick={() => quickStatusChange(event, 'ended')}
                        className="p-2 rounded-lg text-gray-400 hover:bg-gray-50 transition-colors"
                        title="Kết thúc"
                      >
                        <CheckCircle className="h-4 w-4" />
                      </button>
                    )}

                    <button
                      onClick={() => openEditEvent(event)}
                      className="p-2 rounded-lg text-blue-500 hover:bg-blue-50 transition-colors"
                      title="Chỉnh sửa"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => deleteEvent(event.id)}
                      className="p-2 rounded-lg text-red-400 hover:bg-red-50 transition-colors"
                      title="Xóa"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => toggleExpand(event.id)}
                      className="p-2 rounded-lg text-gray-400 hover:bg-gray-50 transition-colors"
                      title="Chi tiết"
                    >
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Expanded: Minigames + Prizes */}
                {isExpanded && (
                  <div className="border-t border-gray-100 bg-gray-50/50 p-4">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {/* Minigames */}
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="font-semibold text-sm text-gray-700 flex items-center gap-1.5">
                            <Dices className="h-4 w-4 text-purple-500" /> Minigames
                          </h4>
                          <button
                            onClick={() => openCreateMinigame(event.id)}
                            className="text-xs px-2 py-1 rounded-lg bg-purple-50 text-purple-600 hover:bg-purple-100 flex items-center gap-1"
                          >
                            <Plus className="h-3 w-3" /> Thêm
                          </button>
                        </div>
                        {(event.minigames || []).length === 0 ? (
                          <p className="text-xs text-gray-400 italic">Chưa có minigame nào</p>
                        ) : (
                          <div className="space-y-2">
                            {(event.minigames || []).map(mg => (
                              <div key={mg.id} className="bg-white rounded-lg p-3 border border-gray-100 flex items-center gap-3">
                                <span className="text-lg">{GAME_TYPES.find(t => t.value === mg.gameType)?.label.split(' ')[0] || '🎮'}</span>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium text-gray-800">{mg.name}</p>
                                  <p className="text-xs text-gray-400">{GAME_TYPES.find(t => t.value === mg.gameType)?.label || mg.gameType}</p>
                                </div>
                                <span className={`text-xs px-1.5 py-0.5 rounded-full ${mg.isActive ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
                                  {mg.isActive ? 'Active' : 'Off'}
                                </span>
                                <button onClick={() => openEditMinigame(mg)} className="p-1 text-blue-400 hover:text-blue-600">
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button onClick={() => deleteMinigame(mg.id)} className="p-1 text-red-400 hover:text-red-600">
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Prizes */}
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="font-semibold text-sm text-gray-700 flex items-center gap-1.5">
                            <Gift className="h-4 w-4 text-orange-500" /> Giải thưởng
                          </h4>
                          <button
                            onClick={() => { setPrizeEventId(event.id); setPrizeForm(defaultPrizeForm); setPrizeDialogOpen(true); }}
                            className="text-xs px-2 py-1 rounded-lg bg-orange-50 text-orange-600 hover:bg-orange-100 flex items-center gap-1"
                          >
                            <Plus className="h-3 w-3" /> Thêm
                          </button>
                        </div>
                        {(event.prizes || []).length === 0 ? (
                          <p className="text-xs text-gray-400 italic">Chưa có giải thưởng nào</p>
                        ) : (
                          <div className="space-y-2">
                            {(event.prizes || []).map(prize => (
                              <div key={prize.id} className="bg-white rounded-lg p-3 border border-gray-100 flex items-center gap-3">
                                <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: prize.color || '#f5a623' }} />
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium text-gray-800">{prize.label}</p>
                                  <p className="text-xs text-gray-400">
                                    {formatNumber(prize.xuAmount)} hạt gạo · {(prize.probability * 100).toFixed(2)}% · 
                                    {prize.maxWins > 0 ? ` ${prize.currentWins}/${prize.maxWins} wins` : ' Unlimited'}
                                  </p>
                                </div>
                                <span className={`text-xs px-1.5 py-0.5 rounded-full ${prize.isActive ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
                                  {prize.isActive ? 'On' : 'Off'}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Quick SQL hint */}
                        <div className="mt-3 p-2 rounded-lg bg-gray-100 text-[11px] text-gray-500 font-mono">
                          INSERT INTO event_prizes (event_id, label, xu_amount, probability, color, type)<br/>
                          VALUES ({event.id}, &apos;Giải X&apos;, 100, 0.1, &apos;#f5a623&apos;, &apos;hạt gạo&apos;);
                        </div>
                      </div>
                    </div>

                    {/* Event Config */}
                    <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                      <div className="bg-white rounded-lg p-2.5 border border-gray-100">
                        <span className="text-gray-400">Loại</span>
                        <p className="font-medium mt-0.5">{EVENT_TYPES.find(t => t.value === event.type)?.label || event.type}</p>
                      </div>
                      <div className="bg-white rounded-lg p-2.5 border border-gray-100">
                        <span className="text-gray-400">Lượt chơi/ngày</span>
                        <p className="font-medium mt-0.5">{event.maxPlaysPerDay} lượt</p>
                      </div>
                      <div className="bg-white rounded-lg p-2.5 border border-gray-100">
                        <span className="text-gray-400">Chi phí chơi</span>
                        <p className="font-medium mt-0.5">{event.playCostXu > 0 ? `${formatNumber(event.playCostXu)} hạt gạo` : 'Miễn phí'}</p>
                      </div>
                      <div className="bg-white rounded-lg p-2.5 border border-gray-100">
                        <span className="text-gray-400">Slug</span>
                        <p className="font-medium mt-0.5 text-blue-500">/events/{event.slug}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ═══════════════════════════════════════════════ */}
      {/* EVENT DIALOG */}
      {/* ═══════════════════════════════════════════════ */}
      {eventDialogOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setEventDialogOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 rounded-t-2xl">
              <h2 className="text-lg font-bold text-gray-900">
                {editingEvent ? 'Chỉnh sửa Event' : 'Tạo Event mới'}
              </h2>
            </div>
            <div className="p-6 space-y-4">
              {/* Name + Slug */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tên sự kiện *</label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    value={eventForm.name}
                    onChange={(e) => {
                      const name = e.target.value;
                      setEventForm(prev => ({
                        ...prev,
                        name,
                        slug: prev.slug || generateSlug(name),
                      }));
                    }}
                    placeholder="Vòng quay Tết 2026"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Slug *</label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    value={eventForm.slug}
                    onChange={(e) => setEventForm(prev => ({ ...prev, slug: e.target.value }))}
                    placeholder="vong-quay-tet-2026"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả ngắn</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                  value={eventForm.shortDescription}
                  onChange={(e) => setEventForm(prev => ({ ...prev, shortDescription: e.target.value }))}
                  placeholder="Quay vòng quay nhận hạt gạo đón Tết..."
                />
              </div>

              {/* Type + Status */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Loại sự kiện</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                    value={eventForm.type}
                    onChange={(e) => setEventForm(prev => ({ ...prev, type: e.target.value }))}
                  >
                    {EVENT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                    value={eventForm.status}
                    onChange={(e) => setEventForm(prev => ({ ...prev, status: e.target.value }))}
                  >
                    {EVENT_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Bắt đầu *</label>
                  <input
                    type="datetime-local"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                    value={eventForm.startDate}
                    onChange={(e) => setEventForm(prev => ({ ...prev, startDate: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Kết thúc *</label>
                  <input
                    type="datetime-local"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                    value={eventForm.endDate}
                    onChange={(e) => setEventForm(prev => ({ ...prev, endDate: e.target.value }))}
                  />
                </div>
              </div>

              {/* Budget + Plays */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ngân sách (hạt gạo)</label>
                  <input
                    type="number"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                    value={eventForm.totalBudgetXu}
                    onChange={(e) => setEventForm(prev => ({ ...prev, totalBudgetXu: Number(e.target.value) }))}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Lượt chơi/ngày</label>
                  <input
                    type="number"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                    value={eventForm.maxPlaysPerDay}
                    onChange={(e) => setEventForm(prev => ({ ...prev, maxPlaysPerDay: Number(e.target.value) }))}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Chi phí/lượt (hạt gạo)</label>
                  <input
                    type="number"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                    value={eventForm.playCostXu}
                    onChange={(e) => setEventForm(prev => ({ ...prev, playCostXu: Number(e.target.value) }))}
                  />
                </div>
              </div>

              {/* Images */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Banner URL</label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                    value={eventForm.bannerUrl}
                    onChange={(e) => setEventForm(prev => ({ ...prev, bannerUrl: e.target.value }))}
                    placeholder="https://cdn.vunven.vn/..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Thumbnail URL</label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                    value={eventForm.thumbnailUrl}
                    onChange={(e) => setEventForm(prev => ({ ...prev, thumbnailUrl: e.target.value }))}
                    placeholder="https://cdn.vunven.vn/..."
                  />
                </div>
              </div>

              {/* Featured toggle */}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="w-4 h-4 rounded border-gray-300 text-emerald-500 focus:ring-emerald-500"
                  checked={eventForm.isFeatured}
                  onChange={(e) => setEventForm(prev => ({ ...prev, isFeatured: e.target.checked }))}
                />
                <span className="text-sm text-gray-700">⭐ Featured (hiển thị nổi bật)</span>
              </label>
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 bg-white border-t border-gray-100 px-6 py-4 flex justify-end gap-3 rounded-b-2xl">
              <button
                onClick={() => setEventDialogOpen(false)}
                className="px-4 py-2 text-sm rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600"
              >
                Hủy
              </button>
              <button
                onClick={saveEvent}
                disabled={saving}
                className="px-4 py-2 text-sm rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-medium flex items-center gap-2 disabled:opacity-50"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingEvent ? 'Cập nhật' : 'Tạo mới'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════ */}
      {/* MINIGAME DIALOG */}
      {/* ═══════════════════════════════════════════════ */}
      {minigameDialogOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setMinigameDialogOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 rounded-t-2xl">
              <h2 className="text-lg font-bold text-gray-900">
                {editingMinigame ? 'Chỉnh sửa Minigame' : 'Thêm Minigame'}
              </h2>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tên minigame *</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                  value={minigameForm.name}
                  onChange={(e) => setMinigameForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Vòng quay may mắn"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Loại game</label>
                <select
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                  value={minigameForm.gameType}
                  onChange={(e) => setMinigameForm(prev => ({ ...prev, gameType: e.target.value }))}
                >
                  {GAME_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Hướng dẫn chơi</label>
                <textarea
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                  rows={3}
                  value={minigameForm.instructions}
                  onChange={(e) => setMinigameForm(prev => ({ ...prev, instructions: e.target.value }))}
                  placeholder="Bấm nút Quay để quay vòng quay..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Game Config (JSON)</label>
                <textarea
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-mono"
                  rows={5}
                  value={minigameForm.gameConfig}
                  onChange={(e) => setMinigameForm(prev => ({ ...prev, gameConfig: e.target.value }))}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Prize Config (JSON)</label>
                <textarea
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-mono"
                  rows={5}
                  value={minigameForm.prizeConfig}
                  onChange={(e) => setMinigameForm(prev => ({ ...prev, prizeConfig: e.target.value }))}
                />
              </div>

              {/* Hướng dẫn theo game type */}
              <div className="p-3 bg-gray-50 rounded-lg text-xs text-gray-500 space-y-1.5">
                <p className="font-semibold text-gray-700">💡 Hướng dẫn theo loại game:</p>
                {minigameForm.gameType === 'lucky_wheel' && (
                  <p>Vòng quay dùng CSS/SVG, không cần Phaser. Cấu hình giải thưởng qua bảng Prizes.</p>
                )}
                {minigameForm.gameType === 'catch_game' && (
                  <div>
                    <p>Game Phaser &quot;Hứng hạt gạo Rơi&quot; — đã có sẵn template.</p>
                    <p>Game Config mẫu:</p>
                    <code className="block bg-white p-1.5 rounded mt-1">{`{ "duration": 30000, "fallSpeed": 200, "xuPerCoin": 1 }`}</code>
                  </div>
                )}
                {minigameForm.gameType === 'custom' && (
                  <p>Upload file game HTML5 bên dưới → tự động set URL vào gameConfig.</p>
                )}
                {['memory_match', 'bubble_pop', 'scratch_card', 'flip_card', 'quiz', 'shake', 'slot_machine'].includes(minigameForm.gameType) && (
                  <p>⚠️ Game type này chưa có template. Cần code Phaser scene trong events-portal hoặc dùng type &quot;custom&quot; + iframe.</p>
                )}
              </div>

              {/* Game File Upload — chỉ hiện cho custom game type */}
              {minigameForm.gameType === 'custom' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">🎮 Upload file game</label>
                  <GameFileUpload
                    value={(() => {
                      try { return JSON.parse(minigameForm.gameConfig)?.gameUrl || ''; } catch { return ''; }
                    })()}
                    onChange={(url) => {
                      // Auto-update gameConfig.gameUrl
                      let config: Record<string, unknown> = {};
                      try { config = JSON.parse(minigameForm.gameConfig); } catch { /* ignore */ }
                      config.gameUrl = url;
                      setMinigameForm(prev => ({
                        ...prev,
                        gameConfig: JSON.stringify(config, null, 2),
                      }));
                    }}
                    gameName={minigameForm.name || undefined}
                  />
                </div>
              )}

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="w-4 h-4 rounded border-gray-300 text-emerald-500"
                  checked={minigameForm.isActive}
                  onChange={(e) => setMinigameForm(prev => ({ ...prev, isActive: e.target.checked }))}
                />
                <span className="text-sm text-gray-700">Active</span>
              </label>
            </div>

            <div className="sticky bottom-0 bg-white border-t border-gray-100 px-6 py-4 flex justify-end gap-3 rounded-b-2xl">
              <button onClick={() => setMinigameDialogOpen(false)} className="px-4 py-2 text-sm rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600">
                Hủy
              </button>
              <button onClick={saveMinigame} disabled={saving} className="px-4 py-2 text-sm rounded-lg bg-purple-500 hover:bg-purple-600 text-white font-medium flex items-center gap-2 disabled:opacity-50">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingMinigame ? 'Cập nhật' : 'Tạo mới'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════ */}
      {/* PRIZE DIALOG */}
      {/* ═══════════════════════════════════════════════ */}
      {prizeDialogOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setPrizeDialogOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="border-b border-gray-100 px-6 py-4 rounded-t-2xl">
              <h2 className="text-lg font-bold text-gray-900">Thêm giải thưởng</h2>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tên giải *</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                  value={prizeForm.label}
                  onChange={(e) => setPrizeForm(prev => ({ ...prev, label: e.target.value }))}
                  placeholder="50 hạt gạo"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Hạt gạo thưởng</label>
                  <input type="number" className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm" value={prizeForm.xuAmount} onChange={(e) => setPrizeForm(prev => ({ ...prev, xuAmount: Number(e.target.value) }))} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Xác suất (0-1)</label>
                  <input type="number" step="0.01" className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm" value={prizeForm.probability} onChange={(e) => setPrizeForm(prev => ({ ...prev, probability: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Max wins (0=∞)</label>
                  <input type="number" className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm" value={prizeForm.maxWins} onChange={(e) => setPrizeForm(prev => ({ ...prev, maxWins: Number(e.target.value) }))} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Màu sắc</label>
                  <input type="color" className="w-full h-10 border border-gray-200 rounded-lg" value={prizeForm.color} onChange={(e) => setPrizeForm(prev => ({ ...prev, color: e.target.value }))} />
                </div>
              </div>
            </div>
            <div className="border-t border-gray-100 px-6 py-4 flex justify-between items-center rounded-b-2xl">
              <p className="text-[11px] text-gray-400 font-mono max-w-[200px] truncate">
                event_id={prizeEventId}
              </p>
              <div className="flex gap-3">
                <button onClick={() => setPrizeDialogOpen(false)} className="px-4 py-2 text-sm rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600">Hủy</button>
                <button onClick={addPrize} disabled={saving} className="px-4 py-2 text-sm rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-medium flex items-center gap-2 disabled:opacity-50">
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Thêm giải
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick SQL Reference */}
      <div className="mt-8 bg-gray-50 rounded-xl p-4 border border-gray-100">
        <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1.5">
          <BarChart3 className="h-4 w-4 text-gray-400" /> Quick SQL Commands
        </h3>
        <div className="space-y-2 text-[11px] font-mono text-gray-500">
          <p>-- Xem tất cả events:</p>
          <code className="block bg-white p-2 rounded-lg border">SELECT id, name, status, start_date, end_date, total_plays FROM events ORDER BY created_at DESC;</code>
          <p>-- Kích hoạt event (thay ID):</p>
          <code className="block bg-white p-2 rounded-lg border">{`UPDATE events SET status = 'active' WHERE id = <EVENT_ID>;`}</code>
          <p>-- Thêm giải thưởng:</p>
          <code className="block bg-white p-2 rounded-lg border">{`INSERT INTO event_prizes (event_id, label, xu_amount, probability, color, type) VALUES (<EVENT_ID>, '100 hạt gạo', 100, 0.30, '#10b981', 'hạt gạo');`}</code>
          <p>-- Xem lịch sử chơi:</p>
          <code className="block bg-white p-2 rounded-lg border">SELECT gp.*, u.full_name FROM game_plays gp JOIN users u ON u.user_id = gp.user_id ORDER BY gp.created_at DESC LIMIT 20;</code>
        </div>
      </div>
    </AdminLayout>
  );
}
