'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/lib/store';
import { rankService, UserRankInfo, coinsService, CoinBalance } from '@/lib/api';
import { RankBadge } from '@/components/rank';
import { BankAccountsManager } from '@/components/profile/BankAccountsManager';
import { AccountLinkingSection } from '@/components/profile/AccountLinkingSection';
import { FadeInView } from '@/components/ui/fade-in-view';
import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { AvatarUpload } from '@/components/profile/AvatarUpload';
import {
  User,
  Calendar,
  History,
  Pencil,
  Shield,
  Wallet,
  CheckCircle,
  XCircle,
  MessageCircle,
  Link as LinkIcon,
  Copy,
  ExternalLink,
  Key,
  Eye,
  ChevronRight,
  Bell,
  Share2,
  Smartphone,
  RefreshCw,
  LogOut,
  HelpCircle,
  Gift,
  TrendingUp,
  Zap,
} from 'lucide-react';
import api from '@/lib/api';

interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  avatar?: string;
  rank?: string;
  referralCode?: string;
  createdAt: string;
}

function Toast({ message, type, onClose }: { message: string; type: 'success' | 'error'; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);
  return (
    <div className={`fixed bottom-20 md:bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-auto z-50 flex items-center justify-center gap-2 px-4 py-3 rounded-sm shadow-card ${
      type === 'success' ? 'bg-vv-success text-white' : 'bg-vv-error text-white'
    }`}>
      {type === 'success' ? <CheckCircle className="h-5 w-5 flex-shrink-0" /> : <XCircle className="h-5 w-5 flex-shrink-0" />}
      <span className="text-body-sm font-medium">{message}</span>
    </div>
  );
}

function QuickAction({
  icon: Icon, label, onClick, color = 'orange', badge,
}: { icon: React.ElementType; label: string; onClick?: () => void; color?: 'orange' | 'blue' | 'green' | 'purple'; badge?: string; }) {
  const colorClasses = {
    orange: 'bg-[#fff7f0] text-vv-orange',
    blue: 'bg-[#f0f6ff] text-legal-link',
    green: 'bg-[#f0faf5] text-vv-success',
    purple: 'bg-[#f5f0ff] text-[#7c3aed]',
  };
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-2 p-3 rounded-sm hover:bg-surface-soft active:scale-95 transition-all relative">
      <div className={`w-11 h-11 rounded-sm ${colorClasses[color]} flex items-center justify-center`}>
        <Icon className="h-5 w-5" />
      </div>
      <span className="text-[11px] text-vv-textMuted font-medium text-center leading-tight">{label}</span>
      {badge && <span className="absolute top-1 right-1 bg-vv-error text-white text-[9px] px-1.5 py-0.5 rounded-full">{badge}</span>}
    </button>
  );
}

function MenuItem({
  icon: Icon, label, description, onClick, href, badge, status, danger,
}: { icon: React.ElementType; label: string; description?: string; onClick?: () => void; href?: string; badge?: string; status?: 'linked' | 'unlinked' | 'active'; danger?: boolean; }) {
  const content = (
    <div className={`flex items-center gap-3 px-4 py-3.5 hover:bg-surface-soft active:bg-surface-strong transition-colors border-b border-hairline last:border-b-0 ${danger ? 'text-vv-error' : ''}`}>
      <div className={`w-9 h-9 rounded-sm flex items-center justify-center flex-shrink-0 ${danger ? 'bg-red-50' : 'bg-surface-soft'}`}>
        <Icon className={`h-4 w-4 ${danger ? 'text-vv-error' : 'text-vv-textMuted'}`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-body-sm font-medium ${danger ? 'text-vv-error' : 'text-ink'}`}>{label}</p>
        {description && <p className="text-caption-sm text-vv-textMuted truncate mt-0.5">{description}</p>}
      </div>
      <div className="flex items-center gap-2">
        {badge && <Badge variant="secondary" className="bg-[#fff0f3] text-vv-error text-[10px] px-1.5 py-0.5">{badge}</Badge>}
        {status === 'linked' && <span className="text-[11px] font-medium text-vv-success bg-[#f0faf5] px-2 py-1 rounded-full flex items-center gap-1"><CheckCircle className="h-3 w-3" />Đã kết nối</span>}
        {status === 'unlinked' && <span className="text-[11px] font-medium text-vv-textMuted">Chưa kết nối</span>}
        {status === 'active' && <span className="text-[11px] font-medium text-vv-orange bg-[#fff7f0] px-2 py-1 rounded-full flex items-center gap-1"><Zap className="h-3 w-3" />Hoạt động</span>}
        <ChevronRight className="h-4 w-4 text-vv-textMuted" />
      </div>
    </div>
  );
  if (href) return <Link href={href}>{content}</Link>;
  return <button onClick={onClick} className="w-full text-left">{content}</button>;
}

export default function ProfilePage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: loading, refreshUser, logout } = useAuthStore();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [rankInfo, setRankInfo] = useState<UserRankInfo | null>(null);
  const [coinBalance, setCoinBalance] = useState<CoinBalance | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showApiDialog, setShowApiDialog] = useState(false);

  const showToast = (message: string, type: 'success' | 'error') => setToast({ message, type });

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([fetchProfile(), fetchRankInfo(), fetchCoinBalance(), fetchTelegramStatus(), fetchMessengerStatus(), fetchApiTokenStatus()]);
    setIsRefreshing(false);
    showToast('Đã cập nhật thông tin', 'success');
  };

  const handleLogout = async () => { await logout(); router.push('/login'); };

  const shareReferral = async () => {
    const referralLink = `https://vunven.vn/ref/${profile?.referralCode}`;
    const shareText = `🎁 Kiếm tiền hoàn lại khi mua sắm online!\n\nĐăng ký VunVen qua link này để nhận ngay 10.000đ:\n${referralLink}`;
    if (navigator.share) {
      try { await navigator.share({ title: 'Vun Vén', text: shareText, url: referralLink }); }
      catch { copyToClipboard(referralLink); }
    } else { copyToClipboard(referralLink); }
  };

  const [showPersonalDialog, setShowPersonalDialog] = useState(false);
  const [personalForm, setPersonalForm] = useState({ fullName: '', phone: '', avatar: '' });
  const [savingPersonal, setSavingPersonal] = useState(false);

  const [showTelegramDialog, setShowTelegramDialog] = useState(false);
  const [telegramCode, setTelegramCode] = useState('');
  const [verifyingTelegram, setVerifyingTelegram] = useState(false);
  const [telegramLinked, setTelegramLinked] = useState(false);
  const [telegramLinkedName, setTelegramLinkedName] = useState('');

  const [messengerLinked, setMessengerLinked] = useState(false);

  const [showUnlinkTelegramDialog, setShowUnlinkTelegramDialog] = useState(false);
  const [showUnlinkMessengerDialog, setShowUnlinkMessengerDialog] = useState(false);
  const [unlinkingTelegram, setUnlinkingTelegram] = useState(false);
  const [unlinkingMessenger, setUnlinkingMessenger] = useState(false);

  const [apiToken, setApiToken] = useState<string | null>(null);
  const [hasApiToken, setHasApiToken] = useState(false);
  const [maskedToken, setMaskedToken] = useState<string | null>(null);
  const [showFullToken, setShowFullToken] = useState(false);
  const [generatingToken, setGeneratingToken] = useState(false);

  useEffect(() => { if (!loading && !isAuthenticated) router.push('/login'); }, [loading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchProfile(); fetchRankInfo(); fetchCoinBalance();
      fetchTelegramStatus(); fetchMessengerStatus(); fetchApiTokenStatus();
    }
  }, [isAuthenticated]);

  const fetchTelegramStatus = async () => {
    try {
      const res = await api.get('/telegram-bot/status');
      const data = res.data?.data || res.data;
      setTelegramLinked(data?.linked || false);
      setTelegramLinkedName(data?.linkedName || '');
    } catch { setTelegramLinked(false); setTelegramLinkedName(''); }
  };

  const fetchMessengerStatus = async () => {
    try {
      const res = await api.get('/messenger-bot/status');
      const data = res.data?.data || res.data;
      setMessengerLinked(data?.linked || false);
    } catch { setMessengerLinked(false); }
  };

  const fetchApiTokenStatus = async () => {
    try {
      const res = await api.get('/users/api-token');
      const data = res.data?.data || res.data;
      setHasApiToken(data?.hasToken || false);
      setMaskedToken(data?.maskedToken || null);
      if (!data?.token) { setApiToken(null); setShowFullToken(false); }
    } catch { setHasApiToken(false); setMaskedToken(null); }
  };

  const fetchRankInfo = async () => {
    try { const res = await rankService.getMyRank(); if (res.success) setRankInfo(res.data); } catch {}
  };

  const fetchCoinBalance = async () => {
    try { const balance = await coinsService.getBalance(); setCoinBalance(balance); } catch {}
  };

  const fetchProfile = async () => {
    try {
      const res = await api.get('/users/me');
      const userData = res.data?.data || res.data;
      setProfile(userData);
      setPersonalForm({ fullName: userData.fullName || '', phone: userData.phone || '', avatar: userData.avatar || '' });
    } catch { showToast('Không thể tải thông tin tài khoản', 'error'); }
    finally { setIsLoading(false); }
  };

  const handleSavePersonal = async () => {
    setSavingPersonal(true);
    try {
      const updateData: Record<string, string> = {};
      if (personalForm.fullName) updateData.fullName = personalForm.fullName;
      if (personalForm.phone) updateData.phone = personalForm.phone;
      if (personalForm.avatar) updateData.avatar = personalForm.avatar;
      await api.put('/users/me', updateData);
      await fetchProfile();
      await refreshUser();
      setShowPersonalDialog(false);
      showToast('Đã cập nhật thông tin cá nhân', 'success');
    } catch { showToast('Không thể cập nhật thông tin', 'error'); }
    finally { setSavingPersonal(false); }
  };

  const handleVerifyTelegramCode = async () => {
    if (!telegramCode.trim()) { showToast('Vui lòng nhập mã liên kết từ Telegram bot', 'error'); return; }
    setVerifyingTelegram(true);
    try {
      const res = await api.post('/telegram-bot/verify-code', { code: telegramCode });
      if (res.data?.success) {
        await fetchProfile(); await fetchTelegramStatus();
        setShowTelegramDialog(false); setTelegramCode('');
        showToast('Liên kết Telegram thành công!', 'success');
      } else { showToast(res.data?.message || 'Mã không hợp lệ', 'error'); }
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      showToast(err.response?.data?.message || 'Mã không hợp lệ hoặc đã hết hạn', 'error');
    } finally { setVerifyingTelegram(false); }
  };

  const handleUnlinkTelegram = async () => {
    setUnlinkingTelegram(true);
    try { await api.delete('/telegram-bot/unlink'); await fetchTelegramStatus(); showToast('Đã hủy liên kết Telegram', 'success'); }
    catch { showToast('Không thể hủy liên kết', 'error'); }
    finally { setUnlinkingTelegram(false); setShowUnlinkTelegramDialog(false); }
  };

  const handleUnlinkMessenger = async () => {
    setUnlinkingMessenger(true);
    try { await api.delete('/messenger-bot/unlink'); await fetchMessengerStatus(); showToast('Đã hủy liên kết Messenger', 'success'); }
    catch { showToast('Không thể hủy liên kết', 'error'); }
    finally { setUnlinkingMessenger(false); setShowUnlinkMessengerDialog(false); }
  };

  const handleGenerateApiToken = async () => {
    setGeneratingToken(true);
    try {
      const res = await api.post('/users/api-token');
      const data = res.data?.data || res.data;
      if (data?.token) { setApiToken(data.token); setHasApiToken(true); setShowFullToken(true); showToast('Token mới đã được tạo. Hãy lưu lại ngay!', 'success'); }
    } catch { showToast('Không thể tạo token', 'error'); }
    finally { setGeneratingToken(false); }
  };

  const handleRevokeApiToken = async () => {
    try { await api.delete('/users/api-token'); setApiToken(null); setHasApiToken(false); setMaskedToken(null); setShowFullToken(false); showToast('Đã hủy token', 'success'); }
    catch { showToast('Không thể hủy token', 'error'); }
  };

  const copyToClipboard = (text: string, label?: string) => { navigator.clipboard.writeText(text); showToast(label || 'Đã sao chép', 'success'); };

  const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString('vi-VN', { year: 'numeric', month: 'long', day: 'numeric' });

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
  };

  if (loading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-vv-orange"></div>
      </div>
    );
  }

  return (
    <>
      {/* ==================== MOBILE LAYOUT ==================== */}
      <div className="md:hidden min-h-screen bg-surface-soft pb-20">
        <div className="bg-canvas">
          <div className="px-4 py-3 flex items-center justify-between border-b border-hairline">
            <h1 className="text-title-md text-ink">Tài khoản</h1>
            <div className="flex gap-1">
              <button onClick={handleRefresh} className="p-2.5 rounded-full hover:bg-surface-soft active:scale-95 transition-all" disabled={isRefreshing}>
                <RefreshCw className={`h-5 w-5 text-vv-textMuted ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>
              <button onClick={() => router.push('/notifications')} className="p-2.5 rounded-full hover:bg-surface-soft active:scale-95 transition-all relative">
                <Bell className="h-5 w-5 text-vv-textMuted" />
                <span className="absolute top-2 right-2 w-2 h-2 bg-vv-error rounded-full"></span>
              </button>
            </div>
          </div>
          <div className="px-4 py-5">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16 border-2 border-hairline">
                <AvatarImage src={profile?.avatar} />
                <AvatarFallback className="bg-surface-soft text-vv-orange text-lg font-semibold">{getInitials(profile?.fullName)}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <h2 className="text-display-sm text-ink truncate">{profile?.fullName || 'Chưa cập nhật'}</h2>
                <p className="text-body-sm text-vv-textMuted truncate">{profile?.email}</p>
                <div className="mt-1.5">{rankInfo && <Link href="/rank"><RankBadge rank={rankInfo.currentRank} size="sm" /></Link>}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 py-3">
          <div className="bg-vv-orange rounded-md p-4 text-white shadow-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/80 text-body-sm">Số dư hạt gạo khả dụng</p>
                <p className="text-3xl font-bold mt-0.5">{(coinBalance?.coinBalance || 0).toLocaleString()} <span className="text-lg font-medium">hạt gạo</span></p>
                <p className="text-white/70 text-caption-sm mt-1">≈ {(coinBalance?.vndEquivalent || 0).toLocaleString()}đ</p>
              </div>
              <Link href="/doi-thuong" className="bg-white/20 px-4 py-2.5 rounded-sm text-body-sm font-semibold hover:bg-white/30 active:scale-95 transition-all flex items-center gap-2">
                <Wallet className="h-4 w-4" />Đổi thưởng
              </Link>
            </div>
          </div>
        </div>

        <div className="px-4 py-2">
          <div className="bg-canvas rounded-md p-3 shadow-card">
            <div className="grid grid-cols-4 gap-1">
              <QuickAction icon={Gift} label="Giới thiệu" color="orange" onClick={shareReferral} />
              <QuickAction icon={TrendingUp} label="Hạng" color="purple" onClick={() => router.push('/rank')} />
              <QuickAction icon={Smartphone} label="Shortcuts" color="blue" onClick={() => setShowApiDialog(true)} />
              <QuickAction icon={HelpCircle} label="Hỗ trợ" color="green" onClick={() => window.open('https://t.me/VunVenBot', '_blank')} />
            </div>
          </div>
        </div>

        {profile?.referralCode && (
          <div className="px-4 py-2">
            <div className="bg-canvas rounded-md p-4 shadow-card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-caption text-vv-textMuted uppercase tracking-wide font-medium">Mã giới thiệu</p>
                  <p className="text-display-sm text-ink font-mono mt-0.5">{profile.referralCode}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => copyToClipboard(profile?.referralCode || '', 'Đã sao chép')} className="p-2.5 rounded-sm bg-surface-soft hover:bg-surface-strong active:scale-95 transition-all">
                    <Copy className="h-5 w-5 text-vv-textMuted" />
                  </button>
                  <button onClick={shareReferral} className="px-4 py-2 rounded-sm bg-vv-orange hover:bg-vv-orangeHover text-white text-body-sm font-semibold flex items-center gap-1.5 active:scale-95 transition-all">
                    <Share2 className="h-4 w-4" />Chia sẻ
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="px-4 py-3 space-y-3">
          <div className="bg-canvas rounded-md shadow-card overflow-hidden">
            <div className="px-4 py-3 border-b border-hairline">
              <p className="text-caption text-vv-textMuted uppercase tracking-wide font-semibold">Thông tin cá nhân</p>
            </div>
            <div>
              <MenuItem icon={User} label="Họ và tên" description={profile?.fullName || 'Chưa cập nhật'} onClick={() => setShowPersonalDialog(true)} />
              <MenuItem icon={User} label="Email" description={profile?.email} />
              <MenuItem icon={Smartphone} label="Số điện thoại" description={profile?.phone || 'Chưa cập nhật'} badge={profile?.phone ? 'Momo' : undefined} onClick={() => setShowPersonalDialog(true)} />
            </div>
          </div>

          <BankAccountsManager onToast={showToast} />

          <div className="bg-canvas rounded-md shadow-card overflow-hidden">
            <div className="px-4 py-3 border-b border-hairline">
              <p className="text-caption text-vv-textMuted uppercase tracking-wide font-semibold">Kết nối &amp; Thông báo</p>
            </div>
            <div>
              <MenuItem icon={MessageCircle} label="Telegram" description={telegramLinked ? telegramLinkedName || 'Đã kết nối' : 'Nhận thông báo qua Telegram'} status={telegramLinked ? 'linked' : 'unlinked'} onClick={() => telegramLinked ? setShowUnlinkTelegramDialog(true) : setShowTelegramDialog(true)} />
              <MenuItem icon={MessageCircle} label="Messenger" description={messengerLinked ? 'Đã kết nối' : 'Nhận thông báo qua Messenger'} status={messengerLinked ? 'linked' : 'unlinked'} onClick={() => messengerLinked ? setShowUnlinkMessengerDialog(true) : window.open('https://m.me/VunVenVN', '_blank')} />
            </div>
          </div>

          <div className="bg-canvas rounded-md shadow-card overflow-hidden">
            <div className="px-4 py-3 border-b border-hairline">
              <p className="text-caption text-vv-textMuted uppercase tracking-wide font-semibold">Công cụ</p>
            </div>
            <div>
              <MenuItem icon={Key} label="API Token (Shortcuts)" description={hasApiToken ? 'Token đã được tạo' : 'Tạo link nhanh từ iPhone'} status={hasApiToken ? 'active' : undefined} onClick={() => setShowApiDialog(true)} />
              <MenuItem icon={TrendingUp} label="Xem hạng thành viên" description={rankInfo ? `${rankInfo.currentRank.name} - ${rankInfo.totalOrders} đơn` : 'Xem ưu đãi theo hạng'} href="/rank" />
            </div>
          </div>

          <div className="bg-canvas rounded-md shadow-card overflow-hidden">
            <div className="px-4 py-3 border-b border-hairline">
              <p className="text-caption text-vv-textMuted uppercase tracking-wide font-semibold">Tài khoản</p>
            </div>
            <div>
              <MenuItem icon={HelpCircle} label="Trung tâm hỗ trợ" description="Hướng dẫn sử dụng & FAQ" onClick={() => window.open('https://vunven.vn/faq', '_blank')} />
              <MenuItem icon={Shield} label="Bảo mật" description="Đổi mật khẩu" href="/change-password" />
              <MenuItem icon={History} label="Lịch sử đăng nhập" description="Xem các lần đăng nhập gần đây" href="/settings/login-history" />
              <MenuItem icon={Smartphone} label="Thiết bị tin cậy" description="Quản lý thiết bị đã đăng nhập" href="/settings/devices" />
              <MenuItem icon={Shield} label="Quản lý phiên" description="Xem và thu hồi phiên đăng nhập" href="/settings/sessions" />
              <MenuItem icon={Bell} label="Tùy chỉnh thông báo" description="Bật/tắt thông báo theo loại" href="/settings/notifications" />
              <MenuItem icon={LogOut} label="Đăng xuất" onClick={handleLogout} danger />
            </div>
          </div>

          <p className="text-center text-caption-sm text-vv-textMuted py-4">VunVen v2.0.0 • Made with ❤️ in Vietnam</p>
        </div>
      </div>

      {/* ==================== DESKTOP LAYOUT ==================== */}
      <div className="hidden min-h-screen bg-canvas md:block">
        <div className="container mx-auto px-4 py-8 max-w-[1280px]">
          <div className="grid grid-cols-1 gap-8 desktop:grid-cols-[240px_1fr]">
            {/* Left sidebar */}
            <aside className="hidden desktop:block">
              <nav className="sticky top-24 space-y-1">
                <Link href="/profile" className="flex items-center gap-3 rounded-sm px-3 py-2.5 text-body-sm font-medium text-ink bg-surface-soft">
                  <User className="h-4 w-4" />Hồ sơ
                </Link>
                <Link href="/settings/notifications" className="flex items-center gap-3 rounded-sm px-3 py-2.5 text-body-sm text-ink hover:bg-surface-soft">
                  <Bell className="h-4 w-4" />Thông báo
                </Link>
                <Link href="/settings/sessions" className="flex items-center gap-3 rounded-sm px-3 py-2.5 text-body-sm text-ink hover:bg-surface-soft">
                  <Shield className="h-4 w-4" />Phiên đăng nhập
                </Link>
                <Link href="/settings/devices" className="flex items-center gap-3 rounded-sm px-3 py-2.5 text-body-sm text-ink hover:bg-surface-soft">
                  <Smartphone className="h-4 w-4" />Thiết bị
                </Link>
                <Link href="/settings/login-history" className="flex items-center gap-3 rounded-sm px-3 py-2.5 text-body-sm text-ink hover:bg-surface-soft">
                  <History className="h-4 w-4" />Lịch sử đăng nhập
                </Link>
                <Link href="/change-password" className="flex items-center gap-3 rounded-sm px-3 py-2.5 text-body-sm text-ink hover:bg-surface-soft">
                  <Key className="h-4 w-4" />Đổi mật khẩu
                </Link>
                <div className="pt-2 border-t border-hairline mt-2">
                  <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-body-sm text-vv-error hover:bg-surface-soft">
                    <LogOut className="h-4 w-4" />Đăng xuất
                  </button>
                </div>
              </nav>
            </aside>

            {/* Right content */}
            <div className="space-y-6">
              {/* Profile header card */}
              <FadeInView direction="up">
              <div className="rounded-md border border-hairline bg-canvas p-6 shadow-card">
                <div className="flex items-start gap-5">
                  <Avatar className="h-20 w-20 flex-shrink-0 border-2 border-hairline bg-surface-soft">
                    <AvatarImage src={profile?.avatar} />
                    <AvatarFallback className="bg-surface-soft text-vv-orange text-xl font-semibold">{getInitials(profile?.fullName)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-display-lg text-ink">{profile?.fullName || 'Chưa cập nhật'}</h2>
                    <p className="text-body-sm text-vv-textMuted mb-3">{profile?.email}</p>
                    {rankInfo && <Link href="/rank"><RankBadge rank={rankInfo.currentRank} size="md" /></Link>}
                    <div className="mt-4 flex items-center gap-4 text-body-sm text-vv-textMuted">
                      <span className="flex items-center gap-1.5"><Calendar className="h-4 w-4" />{profile?.createdAt ? formatDate(profile.createdAt) : 'N/A'}</span>
                      {profile?.referralCode && <span className="font-mono text-vv-orange font-medium">{profile.referralCode}</span>}
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => setShowPersonalDialog(true)} className="flex-shrink-0 flex items-center gap-1.5 border-hairline bg-canvas text-ink hover:bg-surface-soft">
                    <Pencil className="h-4 w-4" />Sửa
                  </Button>
                </div>
              </div>
              </FadeInView>

              {/* Personal Info card */}
              <FadeInView direction="up" delay={0.05}>
              <div className="rounded-md border border-hairline bg-canvas p-6 shadow-card">
                <h3 className="text-title-md text-ink mb-4">Thông tin cá nhân</h3>
                <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2">
                  <div>
                    <p className="text-caption text-vv-textMuted mb-1">Họ và tên</p>
                    <p className="text-body-md text-ink font-medium">{profile?.fullName || 'Chưa cập nhật'}</p>
                  </div>
                  <div>
                    <p className="text-caption text-vv-textMuted mb-1">Email</p>
                    <p className="text-body-md text-ink">{profile?.email}</p>
                  </div>
                  <div>
                    <p className="text-caption text-vv-textMuted mb-1">Số điện thoại</p>
                    <div className="flex items-center gap-2">
                      <p className="text-body-md text-ink">{profile?.phone || 'Chưa cập nhật'}</p>
                      {profile?.phone && <span className="text-xs font-semibold bg-[#fff0f3] text-vv-error px-1.5 py-0.5 rounded-xs">Momo</span>}
                    </div>
                  </div>
                </div>
              </div>
              </FadeInView>

              {/* Bank Accounts */}
              <FadeInView direction="up" delay={0.1}>
              <BankAccountsManager onToast={showToast} />
              </FadeInView>

              {/* Connections card */}
              <div className="rounded-md border border-hairline bg-canvas shadow-card">
                <div className="px-6 py-4 border-b border-hairline">
                  <h3 className="text-title-md text-ink">Kết nối &amp; Thông báo</h3>
                </div>
                <div className="divide-y divide-hairline">
                  <div className="flex items-center justify-between px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-sm bg-surface-soft flex items-center justify-center flex-shrink-0">
                        <MessageCircle className="h-4 w-4 text-vv-textMuted" />
                      </div>
                      <div>
                        <p className="text-body-sm font-medium text-ink">Telegram</p>
                        <p className="text-caption-sm text-vv-textMuted">{telegramLinked ? (telegramLinkedName || 'Đã kết nối') : 'Nhận thông báo qua Telegram'}</p>
                      </div>
                    </div>
                    {telegramLinked ? (
                      <Button variant="outline" size="sm" onClick={() => setShowUnlinkTelegramDialog(true)} className="border-hairline text-vv-error hover:bg-surface-soft">Hủy liên kết</Button>
                    ) : (
                      <Button variant="outline" size="sm" onClick={() => setShowTelegramDialog(true)} className="border-hairline text-ink hover:bg-surface-soft">
                        <LinkIcon className="h-3.5 w-3.5 mr-1.5" />Liên kết
                      </Button>
                    )}
                  </div>
                  <div className="flex items-center justify-between px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-sm bg-surface-soft flex items-center justify-center flex-shrink-0">
                        <MessageCircle className="h-4 w-4 text-vv-textMuted" />
                      </div>
                      <div>
                        <p className="text-body-sm font-medium text-ink">Messenger</p>
                        <p className="text-caption-sm text-vv-textMuted">{messengerLinked ? 'Đã kết nối' : 'Nhận thông báo qua Messenger'}</p>
                      </div>
                    </div>
                    {messengerLinked ? (
                      <Button variant="outline" size="sm" onClick={() => setShowUnlinkMessengerDialog(true)} className="border-hairline text-vv-error hover:bg-surface-soft">Hủy liên kết</Button>
                    ) : (
                      <Button variant="outline" size="sm" onClick={() => window.open('https://m.me/VunVenVN', '_blank')} className="border-hairline text-ink hover:bg-surface-soft">
                        <ExternalLink className="h-3.5 w-3.5 mr-1.5" />Mở Messenger
                      </Button>
                    )}
                  </div>
                  <div className="flex items-center justify-between px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-sm bg-surface-soft flex items-center justify-center flex-shrink-0">
                        <Key className="h-4 w-4 text-vv-textMuted" />
                      </div>
                      <div>
                        <p className="text-body-sm font-medium text-ink">API Token (Shortcuts)</p>
                        <p className="text-caption-sm text-vv-textMuted">{hasApiToken ? (maskedToken || 'Token đã được tạo') : 'Tạo link nhanh từ iPhone'}</p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => setShowApiDialog(true)} className="border-hairline text-ink hover:bg-surface-soft">
                      {hasApiToken ? 'Quản lý' : 'Tạo token'}
                    </Button>
                  </div>
                </div>
              </div>

              {/* Security links card */}
              <div className="rounded-md border border-hairline bg-canvas shadow-card">
                <div className="px-6 py-4 border-b border-hairline">
                  <h3 className="text-title-md text-ink">Bảo mật</h3>
                </div>
                <div className="divide-y divide-hairline">
                  {[
                    { icon: Key, title: 'Đổi mật khẩu', description: 'Cập nhật mật khẩu tài khoản', href: '/change-password' },
                    { icon: History, title: 'Lịch sử đăng nhập', description: 'Kiểm tra IP, thiết bị và thời gian đăng nhập', href: '/settings/login-history' },
                    { icon: Shield, title: 'Quản lý phiên', description: 'Xem và thu hồi phiên đăng nhập', href: '/settings/sessions' },
                    { icon: Smartphone, title: 'Thiết bị tin cậy', description: 'Quản lý thiết bị đã đăng nhập', href: '/settings/devices' },
                    { icon: Bell, title: 'Tùy chỉnh thông báo', description: 'Bật/tắt thông báo theo loại và kênh', href: '/settings/notifications' },
                  ].map((item) => (
                    <Link key={item.href} href={item.href} className="flex items-center gap-3 px-6 py-4 transition-colors hover:bg-surface-soft">
                      <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-sm bg-surface-soft text-vv-textMuted">
                        <item.icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-body-sm font-medium text-ink">{item.title}</p>
                        <p className="text-caption-sm text-vv-textMuted">{item.description}</p>
                      </div>
                      <ChevronRight className="h-4 w-4 flex-shrink-0 text-vv-textMuted" />
                    </Link>
                  ))}
                </div>
              </div>

              {/* Account Linking */}
              <AccountLinkingSection onToast={showToast} />
            </div>
          </div>
        </div>
      </div>

      {/* Personal Info Dialog */}
      <Dialog open={showPersonalDialog} onOpenChange={setShowPersonalDialog}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-md rounded-md border-hairline shadow-card">
          <DialogHeader>
            <DialogTitle className="text-title-md text-ink">Chỉnh sửa thông tin</DialogTitle>
            <DialogDescription className="text-body-sm text-vv-textMuted">Cập nhật ảnh đại diện và thông tin cá nhân</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="flex justify-center py-2">
              <AvatarUpload
                currentAvatar={personalForm.avatar}
                userName={personalForm.fullName || 'User'}
                size="lg"
                onUploadSuccess={(url) => setPersonalForm({ ...personalForm, avatar: url })}
                onUploadError={(err) => showToast(err.message, 'error')}
              />
            </div>
            <TextInput
              label="Họ và tên"
              id="fullName"
              value={personalForm.fullName}
              onChange={(e) => setPersonalForm({ ...personalForm, fullName: e.target.value })}
              placeholder="Nguyễn Văn A"
            />
            <TextInput
              label="Số điện thoại"
              id="phone"
              value={personalForm.phone}
              onChange={(e) => setPersonalForm({ ...personalForm, phone: e.target.value })}
              placeholder="0912345678"
              inputMode="tel"
              helper="💡 Số điện thoại này cũng được dùng làm số Momo nhận tiền"
            />
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setShowPersonalDialog(false)} disabled={savingPersonal} className="border-hairline text-ink hover:bg-surface-soft">Hủy</Button>
            <Button onClick={handleSavePersonal} disabled={savingPersonal} className="bg-vv-orange text-white hover:bg-vv-orangeHover">
              {savingPersonal ? 'Đang lưu...' : 'Lưu thay đổi'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Telegram Linking Dialog */}
      <Dialog open={showTelegramDialog} onOpenChange={setShowTelegramDialog}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-md rounded-md border-hairline shadow-card">
          <DialogHeader>
            <DialogTitle className="text-title-md text-ink">Liên kết Telegram</DialogTitle>
            <DialogDescription className="text-body-sm text-vv-textMuted">Nhận thông báo cashback, đơn hàng qua Telegram</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="rounded-sm border border-hairline bg-surface-soft p-4">
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-vv-orange text-white flex items-center justify-center text-body-sm font-bold flex-shrink-0">1</div>
                <div className="flex-1">
                  <p className="text-body-sm font-medium text-ink">Mở Telegram Bot</p>
                  <p className="text-caption-sm text-vv-textMuted mb-3">Nhấn Start và chọn &quot;🔑 Lấy mã đăng nhập&quot;</p>
                  <a href="https://t.me/VunVenBot" target="_blank" rel="noopener noreferrer">
                    <Button className="bg-vv-orange text-white hover:bg-vv-orangeHover h-11 rounded-sm">
                      <ExternalLink className="h-4 w-4 mr-2" />Mở @VunVenBot
                    </Button>
                  </a>
                </div>
              </div>
            </div>
            <div className="rounded-sm border border-hairline bg-surface-soft p-4">
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-vv-orange text-white flex items-center justify-center text-body-sm font-bold flex-shrink-0">2</div>
                <div className="flex-1">
                  <p className="text-body-sm font-medium text-ink">Nhập mã từ Bot</p>
                  <p className="text-caption-sm text-vv-textMuted mb-3">Mã 6 số có hiệu lực trong 5 phút</p>
                  <TextInput value={telegramCode} onChange={(e) => setTelegramCode(e.target.value.toUpperCase())} placeholder="000000" className="font-mono text-center text-2xl tracking-[0.5em]" maxLength={6} inputMode="numeric" />
                </div>
              </div>
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => { setShowTelegramDialog(false); setTelegramCode(''); }} disabled={verifyingTelegram} className="border-hairline text-ink hover:bg-surface-soft">Hủy</Button>
            <Button onClick={handleVerifyTelegramCode} disabled={verifyingTelegram || telegramCode.length < 6} className="bg-vv-orange text-white hover:bg-vv-orangeHover">
              {verifyingTelegram ? 'Đang xác thực...' : 'Xác nhận liên kết'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* API Token Dialog */}
      <Dialog open={showApiDialog} onOpenChange={setShowApiDialog}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-lg rounded-md border-hairline shadow-card max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-title-md text-ink">iPhone Shortcuts</DialogTitle>
            <DialogDescription className="text-body-sm text-vv-textMuted">Tạo affiliate link nhanh từ iPhone mà không cần mở app</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {hasApiToken ? (
              <>
                <div className="bg-ink rounded-sm p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-vv-textMuted text-caption font-medium">API Token</span>
                    {showFullToken && apiToken ? (
                      <Button variant="ghost" size="sm" onClick={() => copyToClipboard(apiToken, 'Đã sao chép token')} className="h-8 text-vv-success hover:bg-white/10 rounded-sm">
                        <Copy className="h-4 w-4 mr-1.5" />Sao chép
                      </Button>
                    ) : (
                      <Button variant="ghost" size="sm" onClick={handleGenerateApiToken} disabled={generatingToken} className="h-8 text-vv-orange hover:bg-white/10 rounded-sm">
                        <RefreshCw className={`h-4 w-4 mr-1.5 ${generatingToken ? 'animate-spin' : ''}`} />Tạo mới
                      </Button>
                    )}
                  </div>
                  <div className="font-mono text-body-sm text-vv-success break-all leading-relaxed bg-black/30 p-3 rounded-xs">
                    {showFullToken && apiToken ? apiToken : maskedToken || '••••••••••••••••••••••••••••••••'}
                  </div>
                  {showFullToken && apiToken && (
                    <div className="mt-3 flex items-center gap-2 text-vv-orange text-caption-sm bg-[#fff7f0] p-2 rounded-xs">
                      <Eye className="h-4 w-4" />Token chỉ hiển thị một lần. Hãy lưu lại ngay!
                    </div>
                  )}
                </div>
                <Button variant="outline" onClick={handleRevokeApiToken} className="w-full border-hairline text-vv-error hover:bg-surface-soft">
                  <XCircle className="h-4 w-4 mr-2" />Hủy token hiện tại
                </Button>
              </>
            ) : (
              <div className="text-center py-6">
                <div className="w-20 h-20 mx-auto bg-surface-soft rounded-md flex items-center justify-center mb-4">
                  <Smartphone className="h-10 w-10 text-vv-orange" />
                </div>
                <h3 className="text-title-md text-ink mb-2">Tạo link nhanh từ iPhone</h3>
                <p className="text-body-sm text-vv-textMuted mb-6 px-4">Sử dụng iPhone Shortcuts để tạo affiliate link chỉ với một chạm</p>
                <Button onClick={handleGenerateApiToken} disabled={generatingToken} className="bg-vv-orange text-white hover:bg-vv-orangeHover h-12 px-8 rounded-sm">
                  {generatingToken ? <><RefreshCw className="h-4 w-4 mr-2 animate-spin" />Đang tạo...</> : <><Key className="h-4 w-4 mr-2" />Tạo API Token</>}
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Toast */}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Unlink Telegram Dialog */}
      <AlertDialog open={showUnlinkTelegramDialog} onOpenChange={setShowUnlinkTelegramDialog}>
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md rounded-md border-hairline shadow-card">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-title-md text-ink text-center">Hủy liên kết Telegram?</AlertDialogTitle>
            <AlertDialogDescription className="text-body-sm text-vv-textMuted text-center">
              Bạn sẽ không còn nhận được thông báo qua Telegram. Bạn có thể liên kết lại bất cứ lúc nào.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <AlertDialogCancel disabled={unlinkingTelegram} className="border-hairline text-ink hover:bg-surface-soft">Không</AlertDialogCancel>
            <AlertDialogAction onClick={handleUnlinkTelegram} disabled={unlinkingTelegram} className="bg-vv-error text-white hover:bg-vv-errorHover">
              {unlinkingTelegram ? 'Đang hủy...' : 'Hủy liên kết'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Unlink Messenger Dialog */}
      <AlertDialog open={showUnlinkMessengerDialog} onOpenChange={setShowUnlinkMessengerDialog}>
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md rounded-md border-hairline shadow-card">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-title-md text-ink text-center">Hủy liên kết Messenger?</AlertDialogTitle>
            <AlertDialogDescription className="text-body-sm text-vv-textMuted text-center">
              Bạn sẽ không còn nhận được thông báo qua Messenger. Bạn có thể liên kết lại bất cứ lúc nào.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <AlertDialogCancel disabled={unlinkingMessenger} className="border-hairline text-ink hover:bg-surface-soft">Không</AlertDialogCancel>
            <AlertDialogAction onClick={handleUnlinkMessenger} disabled={unlinkingMessenger} className="bg-vv-error text-white hover:bg-vv-errorHover">
              {unlinkingMessenger ? 'Đang hủy...' : 'Hủy liên kết'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
