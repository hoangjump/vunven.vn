'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/lib/store';
import { rankService, UserRankInfo, coinsService, CoinBalance } from '@/lib/api';
import { RankBadge } from '@/components/rank';
import { BankAccountsManager } from '@/components/profile/BankAccountsManager';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { AvatarUpload } from '@/components/profile/AvatarUpload';
import {
  User,
  Mail,
  Phone,
  Calendar,
  History,
  CreditCard,
  Building,
  Pencil,
  Shield,
  Crown,
  Star,
  Wallet,
  CheckCircle,
  XCircle,
  MessageCircle,
  Link as LinkIcon,
  Copy,
  ExternalLink,
  Key,
  Eye,
  EyeOff,
  ChevronRight,
  Settings,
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
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountName?: string;
  createdAt: string;
}

// Toast notification component - positioned for mobile
function Toast({ message, type, onClose }: { message: string; type: 'success' | 'error'; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`fixed bottom-20 md:bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-auto z-50 flex items-center justify-center gap-2 px-4 py-3 rounded-xl shadow-lg ${
      type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
    }`}>
      {type === 'success' ? <CheckCircle className="h-5 w-5 flex-shrink-0" /> : <XCircle className="h-5 w-5 flex-shrink-0" />}
      <span className="text-sm font-medium">{message}</span>
    </div>
  );
}

// Quick action button component for mobile
function QuickAction({ 
  icon: Icon, 
  label, 
  onClick, 
  color = 'orange',
  badge
}: { 
  icon: React.ElementType; 
  label: string; 
  onClick?: () => void;
  color?: 'orange' | 'blue' | 'green' | 'purple';
  badge?: string;
}) {
  const colorClasses = {
    orange: 'bg-orange-50 text-orange-500',
    blue: 'bg-blue-50 text-blue-500',
    green: 'bg-green-50 text-green-500',
    purple: 'bg-purple-50 text-purple-500',
  };

  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-gray-50 active:scale-95 transition-all relative"
    >
      <div className={`w-11 h-11 rounded-xl ${colorClasses[color]} flex items-center justify-center`}>
        <Icon className="h-5 w-5" />
      </div>
      <span className="text-[11px] text-gray-600 font-medium text-center leading-tight">{label}</span>
      {badge && (
        <span className="absolute top-1 right-1 bg-red-500 text-white text-[9px] px-1.5 py-0.5 rounded-full">
          {badge}
        </span>
      )}
    </button>
  );
}

// Menu item component for mobile
function MenuItem({ 
  icon: Icon, 
  label, 
  description,
  onClick, 
  href,
  badge,
  status,
  danger
}: { 
  icon: React.ElementType; 
  label: string;
  description?: string;
  onClick?: () => void;
  href?: string;
  badge?: string;
  status?: 'linked' | 'unlinked' | 'active';
  danger?: boolean;
}) {
  const content = (
    <div className={`flex items-center gap-3 px-4 py-3.5 hover:bg-gray-50 active:bg-gray-100 transition-colors border-b border-gray-50 last:border-b-0 ${danger ? 'text-red-600' : ''}`}>
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
        danger ? 'bg-red-50' : 'bg-gray-100'
      }`}>
        <Icon className={`h-4.5 w-4.5 ${danger ? 'text-red-500' : 'text-gray-500'}`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`font-medium text-sm ${danger ? 'text-red-600' : 'text-gray-900'}`}>{label}</p>
        {description && <p className="text-xs text-gray-500 truncate mt-0.5">{description}</p>}
      </div>
      <div className="flex items-center gap-2">
        {badge && (
          <Badge variant="secondary" className="bg-pink-100 text-pink-600 text-[10px] px-1.5 py-0.5">
            {badge}
          </Badge>
        )}
        {status === 'linked' && (
          <span className="text-[11px] font-medium text-green-600 bg-green-50 px-2 py-1 rounded-full flex items-center gap-1">
            <CheckCircle className="h-3 w-3" />
            Đã kết nối
          </span>
        )}
        {status === 'unlinked' && (
          <span className="text-[11px] font-medium text-gray-500">Chưa kết nối</span>
        )}
        {status === 'active' && (
          <span className="text-[11px] font-medium text-orange-600 bg-orange-50 px-2 py-1 rounded-full flex items-center gap-1">
            <Zap className="h-3 w-3" />
            Hoạt động
          </span>
        )}
        <ChevronRight className="h-4 w-4 text-gray-300" />
      </div>
    </div>
  );

  if (href) {
    return <Link href={href}>{content}</Link>;
  }

  return <button onClick={onClick} className="w-full text-left">{content}</button>;
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: loading, refreshUser, logout } = useAuthStore();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [rankInfo, setRankInfo] = useState<UserRankInfo | null>(null);
  const [coinBalance, setCoinBalance] = useState<CoinBalance | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showApiDialog, setShowApiDialog] = useState(false);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([
      fetchProfile(),
      fetchRankInfo(),
      fetchCoinBalance(),
      fetchTelegramStatus(),
      fetchMessengerStatus(),
      fetchApiTokenStatus(),
    ]);
    setIsRefreshing(false);
    showToast('Đã cập nhật thông tin', 'success');
  };

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const shareReferral = async () => {
    const referralLink = `https://vunven.vn/ref/${profile?.referralCode}`;
    const shareText = `🎁 Kiếm tiền hoàn lại khi mua sắm online!\n\nĐăng ký VunVen qua link này để nhận ngay 10.000đ:\n${referralLink}\n\n✅ Hạt gạo thưởng Shopee, Lazada, TikTok Shop\n✅ Đổi thưởng về ngân hàng nhanh chóng`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Vun Vén - Tích hạt gạo khi mua sắm',
          text: shareText,
          url: referralLink,
        });
      } catch (err) {
        copyToClipboard(referralLink);
      }
    } else {
      copyToClipboard(referralLink);
    }
  };

  // Edit personal info dialog
  const [showPersonalDialog, setShowPersonalDialog] = useState(false);
  const [personalForm, setPersonalForm] = useState({
    fullName: '',
    phone: '',
    avatar: '',
  });
  const [savingPersonal, setSavingPersonal] = useState(false);

  // Telegram linking
  const [showTelegramDialog, setShowTelegramDialog] = useState(false);
  const [telegramCode, setTelegramCode] = useState('');
  const [verifyingTelegram, setVerifyingTelegram] = useState(false);
  const [generatedCode, setGeneratedCode] = useState('');
  const [telegramLinked, setTelegramLinked] = useState(false);
  const [telegramLinkedEmail, setTelegramLinkedEmail] = useState('');
  const [telegramLinkedName, setTelegramLinkedName] = useState('');

  // Messenger linking
  const [messengerLinked, setMessengerLinked] = useState(false);
  const [messengerLinkedName, setMessengerLinkedName] = useState('');
  const [messengerLinkedEmail, setMessengerLinkedEmail] = useState('');

  // Unlink confirmation dialogs
  const [showUnlinkTelegramDialog, setShowUnlinkTelegramDialog] = useState(false);
  const [showUnlinkMessengerDialog, setShowUnlinkMessengerDialog] = useState(false);
  const [unlinkingTelegram, setUnlinkingTelegram] = useState(false);
  const [unlinkingMessenger, setUnlinkingMessenger] = useState(false);

  // API Token (for iPhone Shortcuts)
  const [apiToken, setApiToken] = useState<string | null>(null);
  const [hasApiToken, setHasApiToken] = useState(false);
  const [maskedToken, setMaskedToken] = useState<string | null>(null);
  const [showFullToken, setShowFullToken] = useState(false);
  const [generatingToken, setGeneratingToken] = useState(false);

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
  }, [loading, isAuthenticated, router]);

  useEffect(() => {
    // Only fetch data when user is authenticated
    if (isAuthenticated) {
      fetchProfile();
      fetchRankInfo();
      fetchCoinBalance();
      fetchTelegramStatus();
      fetchMessengerStatus();
      fetchApiTokenStatus();
    }
  }, [isAuthenticated]);

  const fetchTelegramStatus = async () => {
    try {
      const res = await api.get('/telegram-bot/status');
      const data = res.data?.data || res.data;
      setTelegramLinked(data?.linked || false);
      setTelegramLinkedEmail(data?.linkedEmail || '');
      setTelegramLinkedName(data?.linkedName || '');
    } catch (err) {
      console.log('Could not fetch telegram status:', err);
      setTelegramLinked(false);
      setTelegramLinkedEmail('');
      setTelegramLinkedName('');
    }
  };

  const fetchMessengerStatus = async () => {
    try {
      const res = await api.get('/messenger-bot/status');
      const data = res.data?.data || res.data;
      setMessengerLinked(data?.linked || false);
      setMessengerLinkedName(data?.linkedName || '');
      setMessengerLinkedEmail(data?.linkedEmail || '');
    } catch (err) {
      console.log('Could not fetch messenger status:', err);
      setMessengerLinked(false);
      setMessengerLinkedName('');
      setMessengerLinkedEmail('');
    }
  };

  const fetchApiTokenStatus = async () => {
    try {
      const res = await api.get('/users/api-token');
      const data = res.data?.data || res.data;
      setHasApiToken(data?.hasToken || false);
      setMaskedToken(data?.maskedToken || null);
      // Only keep token if it was just generated (shown once)
      if (!data?.token) {
        setApiToken(null);
        setShowFullToken(false);
      }
    } catch (err) {
      console.log('Could not fetch API token status:', err);
      setHasApiToken(false);
      setMaskedToken(null);
    }
  };

  const fetchRankInfo = async () => {
    try {
      const res = await rankService.getMyRank();
      if (res.success) {
        setRankInfo(res.data);
      }
    } catch (err) {
      console.log('Could not fetch rank info:', err);
    }
  };

  const fetchCoinBalance = async () => {
    try {
      const balance = await coinsService.getBalance();
      setCoinBalance(balance);
    } catch (err) {
      console.log('Could not fetch coin balance:', err);
    }
  };

  const fetchProfile = async () => {
    try {
      const res = await api.get('/users/me');
      const userData = res.data?.data || res.data;
      setProfile(userData);
      setPersonalForm({
        fullName: userData.fullName || '',
        phone: userData.phone || '',
        avatar: userData.avatar || '',
      });
    } catch (error) {
      console.error('Error fetching profile:', error);
      showToast('Không thể tải thông tin tài khoản', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSavePersonal = async () => {
    setSavingPersonal(true);
    try {
      // Only send non-empty values
      const updateData: Record<string, string> = {};
      if (personalForm.fullName) updateData.fullName = personalForm.fullName;
      if (personalForm.phone) updateData.phone = personalForm.phone;
      if (personalForm.avatar) updateData.avatar = personalForm.avatar;
      
      await api.put('/users/me', updateData);
      await fetchProfile();
      await refreshUser(); // Refresh global user state to update Header
      setShowPersonalDialog(false);
      showToast('Đã cập nhật thông tin cá nhân', 'success');
    } catch (error) {
      console.error('Error updating personal info:', error);
      showToast('Không thể cập nhật thông tin', 'error');
    } finally {
      setSavingPersonal(false);
    }
  };

  const handleGenerateTelegramCode = async () => {
    try {
      const res = await api.post('/telegram-bot/generate-code');
      const data = res.data?.data || res.data;
      if (data?.code) {
        setGeneratedCode(data.code);
        showToast('Mã liên kết đã được tạo', 'success');
      }
    } catch (error) {
      console.error('Error generating code:', error);
      showToast('Không thể tạo mã liên kết', 'error');
    }
  };

  const handleVerifyTelegramCode = async () => {
    if (!telegramCode.trim()) {
      showToast('Vui lòng nhập mã liên kết từ Telegram bot', 'error');
      return;
    }
    setVerifyingTelegram(true);
    try {
      const res = await api.post('/telegram-bot/verify-code', { code: telegramCode });
      if (res.data?.success) {
        await fetchProfile();
        await fetchTelegramStatus();
        setShowTelegramDialog(false);
        setTelegramCode('');
        showToast('Liên kết Telegram thành công!', 'success');
      } else {
        showToast(res.data?.message || 'Mã không hợp lệ', 'error');
      }
    } catch (error: any) {
      console.error('Error verifying Telegram:', error);
      showToast(error.response?.data?.message || 'Mã không hợp lệ hoặc đã hết hạn', 'error');
    } finally {
      setVerifyingTelegram(false);
    }
  };

  const handleUnlinkTelegram = async () => {
    setUnlinkingTelegram(true);
    try {
      await api.delete('/telegram-bot/unlink');
      await fetchTelegramStatus();
      showToast('Đã hủy liên kết Telegram', 'success');
    } catch (error) {
      console.error('Error unlinking Telegram:', error);
      showToast('Không thể hủy liên kết', 'error');
    } finally {
      setUnlinkingTelegram(false);
      setShowUnlinkTelegramDialog(false);
    }
  };

  const handleUnlinkMessenger = async () => {
    setUnlinkingMessenger(true);
    try {
      await api.delete('/messenger-bot/unlink');
      await fetchMessengerStatus();
      showToast('Đã hủy liên kết Messenger', 'success');
    } catch (error) {
      console.error('Error unlinking Messenger:', error);
      showToast('Không thể hủy liên kết', 'error');
    } finally {
      setUnlinkingMessenger(false);
      setShowUnlinkMessengerDialog(false);
    }
  };

  const handleGenerateApiToken = async () => {
    setGeneratingToken(true);
    try {
      const res = await api.post('/users/api-token');
      const data = res.data?.data || res.data;
      if (data?.token) {
        setApiToken(data.token);
        setHasApiToken(true);
        setShowFullToken(true);
        showToast('Token mới đã được tạo. Hãy lưu lại ngay!', 'success');
      }
    } catch (error) {
      console.error('Error generating API token:', error);
      showToast('Không thể tạo token', 'error');
    } finally {
      setGeneratingToken(false);
    }
  };

  const handleRevokeApiToken = async () => {
    try {
      await api.delete('/users/api-token');
      setApiToken(null);
      setHasApiToken(false);
      setMaskedToken(null);
      setShowFullToken(false);
      showToast('Đã hủy token', 'success');
    } catch (error) {
      console.error('Error revoking API token:', error);
      showToast('Không thể hủy token', 'error');
    }
  };

  const copyToClipboard = (text: string, label?: string) => {
    navigator.clipboard.writeText(text);
    showToast(label || 'Đã sao chép', 'success');
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (loading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <>
      {/* ==================== MOBILE LAYOUT ==================== */}
      <div className="md:hidden min-h-screen bg-gray-100 pb-20">
        {/* Mobile Header */}
        <div className="bg-white">
          {/* Top Bar */}
          <div className="px-4 py-3 flex items-center justify-between border-b border-gray-100">
            <h1 className="text-lg font-bold text-gray-900">Tài khoản</h1>
            <div className="flex gap-1">
              <button
                onClick={handleRefresh}
                className="p-2.5 rounded-full hover:bg-gray-100 active:scale-95 transition-all"
                disabled={isRefreshing}
              >
                <RefreshCw className={`h-5 w-5 text-gray-600 ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={() => router.push('/notifications')}
                className="p-2.5 rounded-full hover:bg-gray-100 active:scale-95 transition-all relative"
              >
                <Bell className="h-5 w-5 text-gray-600" />
                <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>
            </div>
          </div>

          {/* User Profile Section */}
          <div className="px-4 py-5">
            <div className="flex items-center gap-4">
              <div className="relative">
                <Avatar className="h-16 w-16 border-2 border-orange-200">
                  <AvatarImage src={profile?.avatar} />
                  <AvatarFallback className="bg-orange-100 text-orange-600 text-lg font-bold">
                    {getInitials(profile?.fullName)}
                  </AvatarFallback>
                </Avatar>
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-xl font-bold text-gray-900 truncate">
                  {profile?.fullName || 'Chưa cập nhật'}
                </h2>
                <p className="text-gray-500 text-sm truncate">{profile?.email}</p>
                <div className="mt-1.5 flex items-center gap-2">
                  {rankInfo && (
                    <Link href="/rank">
                      <RankBadge rank={rankInfo.currentRank} size="sm" />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Điểm Balance Card */}
        <div className="px-4 py-3">
          <div className="bg-gradient-to-r from-orange-500 to-amber-500 rounded-2xl p-4 text-white shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/80 text-sm">Số dư hạt gạo khả dụng</p>
                <p className="text-3xl font-bold mt-0.5">
                  {(coinBalance?.coinBalance || 0).toLocaleString()} <span className="text-lg font-medium">hạt gạo</span>
                </p>
                <p className="text-white/70 text-xs mt-1">≈ {(coinBalance?.vndEquivalent || 0).toLocaleString()}đ</p>
              </div>
              <Link 
                href="/doi-thuong"
                className="bg-white/20 backdrop-blur-sm px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-white/30 active:scale-95 transition-all flex items-center gap-2"
              >
                <Wallet className="h-4 w-4" />
                Đổi thưởng
              </Link>
            </div>
          </div>
        </div>

        {/* Quick Actions Grid */}
        <div className="px-4 py-2">
          <div className="bg-white rounded-2xl p-3 shadow-sm">
            <div className="grid grid-cols-4 gap-1">
              <QuickAction
                icon={Gift}
                label="Giới thiệu"
                color="orange"
                onClick={shareReferral}
              />
              <QuickAction
                icon={TrendingUp}
                label="Hạng"
                color="purple"
                onClick={() => router.push('/rank')}
              />
              <QuickAction
                icon={Smartphone}
                label="Shortcuts"
                color="blue"
                onClick={() => setShowApiDialog(true)}
              />
              <QuickAction
                icon={HelpCircle}
                label="Hỗ trợ"
                color="green"
                onClick={() => window.open('https://t.me/VunVenBot', '_blank')}
              />
            </div>
          </div>
        </div>

        {/* Referral Code */}
        {profile?.referralCode && (
          <div className="px-4 py-2">
            <div className="bg-white rounded-2xl p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Mã giới thiệu</p>
                  <p className="text-xl font-bold text-gray-900 font-mono mt-0.5">
                    {profile.referralCode}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => copyToClipboard(profile?.referralCode || '', 'Đã sao chép')}
                    className="p-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 active:scale-95 transition-all"
                  >
                    <Copy className="h-5 w-5 text-gray-600" />
                  </button>
                  <button
                    onClick={shareReferral}
                    className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold flex items-center gap-1.5 active:scale-95 transition-all"
                  >
                    <Share2 className="h-4 w-4" />
                    Chia sẻ
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      {/* Main Menu */}
      <div className="px-4 py-3 space-y-3">
        {/* Personal Info Section */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Thông tin cá nhân</p>
          </div>
          <div>
            <MenuItem
              icon={User}
              label="Họ và tên"
              description={profile?.fullName || 'Chưa cập nhật'}
              onClick={() => setShowPersonalDialog(true)}
            />
            <MenuItem
              icon={Mail}
              label="Email"
              description={profile?.email}
            />
            <MenuItem
              icon={Phone}
              label="Số điện thoại"
              description={profile?.phone || 'Chưa cập nhật'}
              badge={profile?.phone ? 'Momo' : undefined}
              onClick={() => setShowPersonalDialog(true)}
            />
          </div>
        </div>

        {/* Bank Accounts Section */}
        <BankAccountsManager onToast={showToast} />

        {/* Connections Section */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Kết nối & Thông báo</p>
          </div>
          <div>
            <MenuItem
              icon={MessageCircle}
              label="Telegram"
              description={telegramLinked ? telegramLinkedName || 'Đã kết nối' : 'Nhận thông báo qua Telegram'}
              status={telegramLinked ? 'linked' : 'unlinked'}
              onClick={() => telegramLinked ? setShowUnlinkTelegramDialog(true) : setShowTelegramDialog(true)}
            />
            <MenuItem
              icon={MessageCircle}
              label="Messenger"
              description={messengerLinked ? 'Đã kết nối' : 'Nhận thông báo qua Messenger'}
              status={messengerLinked ? 'linked' : 'unlinked'}
              onClick={() => messengerLinked ? setShowUnlinkMessengerDialog(true) : window.open('https://m.me/VunVenVN', '_blank')}
            />
          </div>
        </div>

        {/* Tools Section */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Công cụ</p>
          </div>
          <div>
            <MenuItem
              icon={Key}
              label="API Token (Shortcuts)"
              description={hasApiToken ? 'Token đã được tạo' : 'Tạo link nhanh từ iPhone'}
              status={hasApiToken ? 'active' : undefined}
              onClick={() => setShowApiDialog(true)}
            />
            <MenuItem
              icon={TrendingUp}
              label="Xem hạng thành viên"
              description={rankInfo ? `${rankInfo.currentRank.name} - ${rankInfo.totalOrders} đơn` : 'Xem ưu đãi theo hạng'}
              href="/rank"
            />
          </div>
        </div>

        {/* Account Section */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Tài khoản</p>
          </div>
          <div>
            <MenuItem
              icon={HelpCircle}
              label="Trung tâm hỗ trợ"
              description="Hướng dẫn sử dụng & FAQ"
              onClick={() => window.open('https://vunven.vn/faq', '_blank')}
            />
            <MenuItem
              icon={Shield}
              label="Bảo mật"
              description="Đổi mật khẩu"
              href="/change-password"
            />
            <MenuItem
              icon={History}
              label="Lịch sử đăng nhập"
              description="Xem các lần đăng nhập gần đây"
              href="/settings/login-history"
            />
            <MenuItem
              icon={Smartphone}
              label="Thiết bị tin cậy"
              description="Quản lý thiết bị đã đăng nhập"
              href="/settings/devices"
            />
            <MenuItem
              icon={Shield}
              label="Quản lý phiên"
              description="Xem và thu hồi phiên đăng nhập"
              href="/settings/sessions"
            />
            <MenuItem
              icon={Bell}
              label="Tùy chỉnh thông báo"
              description="Bật/tắt thông báo theo loại"
              href="/settings/notifications"
            />
            <MenuItem
              icon={Bell}
              label="Cảnh báo giá"
              description="Quản lý thông báo giảm giá"
              href="/price-alerts"
            />
            <MenuItem
              icon={LogOut}
              label="Đăng xuất"
              onClick={handleLogout}
              danger
            />
          </div>
        </div>

        {/* App Version */}
        <p className="text-center text-xs text-gray-400 py-4">
          VunVen v2.0.0 • Made with ❤️ in Vietnam
        </p>
      </div>
      </div>

      {/* ==================== DESKTOP LAYOUT ==================== */}
      <div className="hidden md:block min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-white border-b">
          <div className="container mx-auto px-4 py-6">
            <h2 className="text-2xl font-bold text-gray-900">Cài đặt tài khoản</h2>
            <p className="text-gray-500 mt-1">Quản lý thông tin cá nhân và cài đặt bảo mật</p>
          </div>
        </div>

        <div className="container mx-auto px-4 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - Profile Card */}
            <div className="lg:col-span-1">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex flex-col items-center text-center">
                    <Avatar className="h-24 w-24 mb-4">
                      <AvatarImage src={profile?.avatar} />
                      <AvatarFallback className="bg-orange-100 text-orange-600 text-2xl">
                        {getInitials(profile?.fullName)}
                      </AvatarFallback>
                    </Avatar>
                    <h2 className="text-xl font-semibold text-gray-900">
                      {profile?.fullName || 'Chưa cập nhật'}
                    </h2>
                    <p className="text-gray-500 text-sm mb-3">{profile?.email}</p>
                    {rankInfo ? (
                      <Link href="/rank">
                        <RankBadge rank={rankInfo.currentRank} size="md" />
                      </Link>
                    ) : (
                      <Badge className="bg-amber-600 text-white flex items-center gap-1">
                        <Shield className="h-3 w-3" />
                        Đang tải...
                      </Badge>
                    )}

                    <div className="w-full mt-6 pt-6 border-t">
                      <div className="flex items-center justify-between py-2">
                        <span className="text-gray-500 text-sm flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          Ngày tham gia
                        </span>
                        <span className="text-gray-900 text-sm font-medium">
                          {profile?.createdAt ? formatDate(profile.createdAt) : 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span className="text-gray-500 text-sm flex items-center gap-2">
                          <User className="h-4 w-4" />
                          Mã giới thiệu
                        </span>
                        <span className="text-orange-600 text-sm font-mono font-medium">
                          {profile?.referralCode || 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Column - Info Sections */}
            <div className="lg:col-span-2 space-y-6">
              {/* Personal Info */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <User className="h-5 w-5 text-orange-500" />
                    Thông tin cá nhân
                  </CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowPersonalDialog(true)}
                    className="flex items-center gap-1"
                  >
                    <Pencil className="h-4 w-4" />
                    Sửa
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <Label className="text-gray-500 text-sm">Họ và tên</Label>
                      <p className="text-gray-900 font-medium">
                        {profile?.fullName || 'Chưa cập nhật'}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-gray-500 text-sm">Email</Label>
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-gray-400" />
                        <p className="text-gray-900">{profile?.email}</p>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-gray-500 text-sm">Số điện thoại</Label>
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-gray-400" />
                        <p className="text-gray-900">
                          {profile?.phone || 'Chưa cập nhật'}
                        </p>
                        {profile?.phone && (
                          <Badge variant="secondary" className="bg-pink-100 text-pink-600 text-xs">
                            Momo
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Security & Notifications */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Settings className="h-5 w-5 text-orange-500" />
                    Bảo mật & thông báo
                  </CardTitle>
                </CardHeader>
                <CardContent className="divide-y divide-gray-100 p-0">
                  {[
                    {
                      icon: Shield,
                      title: 'Đổi mật khẩu',
                      description: 'Cập nhật mật khẩu tài khoản',
                      href: '/change-password',
                    },
                    {
                      icon: History,
                      title: 'Lịch sử đăng nhập',
                      description: 'Kiểm tra IP, thiết bị và thời gian đăng nhập',
                      href: '/settings/login-history',
                    },
                    {
                      icon: Shield,
                      title: 'Quản lý phiên',
                      description: 'Xem và thu hồi phiên đăng nhập',
                      href: '/settings/sessions',
                    },
                    {
                      icon: Smartphone,
                      title: 'Thiết bị tin cậy',
                      description: 'Quản lý thiết bị đã đăng nhập',
                      href: '/settings/devices',
                    },
                    {
                      icon: Bell,
                      title: 'Tùy chỉnh thông báo',
                      description: 'Bật/tắt thông báo theo loại và kênh',
                      href: '/settings/notifications',
                    },
                  ].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="flex items-center gap-3 px-5 py-4 transition-colors hover:bg-gray-50"
                    >
                      <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-500">
                        <item.icon className="h-4.5 w-4.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-gray-900">{item.title}</p>
                        <p className="mt-0.5 text-sm text-gray-500">{item.description}</p>
                      </div>
                      <ChevronRight className="h-4 w-4 flex-shrink-0 text-gray-300" />
                    </Link>
                  ))}
                </CardContent>
              </Card>

              {/* Bank Accounts */}
              <BankAccountsManager onToast={showToast} />

              {/* Telegram Linking */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <MessageCircle className="h-5 w-5 text-blue-500" />
                    Liên kết Telegram
                  </CardTitle>
                  {telegramLinked ? (
                    <Badge className="bg-green-100 text-green-700">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Đã liên kết
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="bg-gray-100 text-gray-500">
                      Chưa liên kết
                    </Badge>
                  )}
                </CardHeader>
                <CardContent>
                  {telegramLinked ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg border border-green-200">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center">
                            <MessageCircle className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">
                              {telegramLinkedName || 'Telegram đã được liên kết'}
                            </p>
                            <p className="text-sm text-gray-500">
                              {telegramLinkedEmail ? `📧 ${telegramLinkedEmail}` : 'Bạn sẽ nhận thông báo qua Telegram'}
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowUnlinkTelegramDialog(true)}
                          className="text-red-600 border-red-200 hover:bg-red-50"
                        >
                          Hủy liên kết
                        </Button>
                      </div>
                      <p className="text-sm text-gray-500">
                        💡 Telegram sẽ thông báo khi có cashback mới, đơn hàng được duyệt, hoặc khi bạn đổi thưởng thành công.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="text-center py-4">
                        <MessageCircle className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                        <p className="text-gray-600 mb-2">
                          Liên kết Telegram để nhận thông báo
                        </p>
                        <p className="text-sm text-gray-500 mb-4">
                          Bạn sẽ nhận thông báo cashback, đơn hàng và đổi thưởng qua Telegram
                        </p>
                        <Button
                          onClick={() => setShowTelegramDialog(true)}
                          className="bg-blue-500 hover:bg-blue-600 text-white"
                        >
                          <LinkIcon className="h-4 w-4 mr-2" />
                          Liên kết Telegram
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Messenger Linking */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <MessageCircle className="h-5 w-5 text-purple-500" />
                    Liên kết Messenger
                  </CardTitle>
                  {messengerLinked ? (
                    <Badge className="bg-green-100 text-green-700">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Đã liên kết
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="bg-gray-100 text-gray-500">
                      Chưa liên kết
                    </Badge>
                  )}
                </CardHeader>
                <CardContent>
                  {messengerLinked ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg border border-green-200">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-purple-500 flex items-center justify-center">
                            <MessageCircle className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">
                              {messengerLinkedName || 'Messenger đã được liên kết'}
                            </p>
                            <p className="text-sm text-gray-500">
                              {messengerLinkedEmail ? `📧 ${messengerLinkedEmail}` : 'Bạn sẽ nhận thông báo qua Messenger'}
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowUnlinkMessengerDialog(true)}
                          className="text-red-600 border-red-200 hover:bg-red-50"
                        >
                          Hủy liên kết
                        </Button>
                      </div>
                      <p className="text-sm text-gray-500">
                        💡 Messenger sẽ thông báo khi có cashback mới, đơn hàng được duyệt, hoặc khi bạn đổi thưởng thành công.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="text-center py-4">
                        <MessageCircle className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                        <p className="text-gray-600 mb-2">
                          Liên kết Messenger để nhận thông báo
                        </p>
                        <p className="text-sm text-gray-500 mb-4">
                          Nhắn tin cho <strong>@Vun Vén</strong> trên Messenger và bấm &quot;Đăng nhập&quot;
                        </p>
                        <Button
                          onClick={() => window.open('https://m.me/VunVenVN', '_blank')}
                          className="bg-purple-500 hover:bg-purple-600 text-white"
                        >
                          <ExternalLink className="h-4 w-4 mr-2" />
                          Mở Messenger
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* API Token for iPhone Shortcuts */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Key className="h-5 w-5 text-orange-500" />
                    API Token (Shortcuts)
                  </CardTitle>
                  {hasApiToken ? (
                    <Badge className="bg-green-100 text-green-700">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Đã tạo
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="bg-gray-100 text-gray-500">
                      Chưa tạo
                    </Badge>
                  )}
                </CardHeader>
                <CardContent>
                  {hasApiToken ? (
                    <div className="space-y-4">
                      <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-gray-700">Token của bạn:</span>
                          <div className="flex gap-2">
                            {showFullToken && apiToken ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => copyToClipboard(apiToken, 'Đã sao chép token')}
                                className="h-8"
                              >
                                <Copy className="h-4 w-4 mr-1" />
                                Sao chép
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={handleGenerateApiToken}
                                disabled={generatingToken}
                                className="h-8 text-orange-600"
                              >
                                Tạo token mới
                              </Button>
                            )}
                          </div>
                        </div>
                        <div className="font-mono text-sm bg-gray-900 text-green-400 p-3 rounded break-all">
                          {showFullToken && apiToken ? apiToken : maskedToken || '••••••••••••••••'}
                        </div>
                        {showFullToken && apiToken && (
                          <p className="text-xs text-orange-600 mt-2">
                            ⚠️ Token chỉ hiển thị một lần. Hãy lưu lại ngay!
                          </p>
                        )}
                      </div>
                      <div className="flex justify-between items-center">
                        <p className="text-sm text-gray-500">
                          Sử dụng token này trong iPhone Shortcuts & Extension
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleRevokeApiToken}
                          className="text-red-600 border-red-200 hover:bg-red-50"
                        >
                          Hủy token
                        </Button>
                      </div>

                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="text-center py-4">
                        <Key className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                        <p className="text-gray-600 mb-2">
                          Tạo API Token để dùng với iPhone Shortcuts
                        </p>
                        <p className="text-sm text-gray-500 mb-4">
                          Token cho phép bạn tạo affiliate link nhanh từ Shortcuts mà không cần đăng nhập
                        </p>
                        <Button
                          onClick={handleGenerateApiToken}
                          disabled={generatingToken}
                          className="bg-orange-500 hover:bg-orange-600 text-white"
                        >
                          <Key className="h-4 w-4 mr-2" />
                          {generatingToken ? 'Đang tạo...' : 'Tạo API Token'}
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Security Note */}
              <Card className="bg-blue-50 border-blue-100">
                <CardContent className="pt-4">
                  <div className="flex gap-3">
                    <Shield className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-blue-900">Bảo mật thông tin</h4>
                      <p className="text-sm text-blue-700 mt-1">
                        Thông tin ngân hàng của bạn được mã hóa và chỉ sử dụng cho mục đích đổi thưởng.
                        Chúng tôi cam kết bảo mật thông tin của bạn theo tiêu chuẩn cao nhất.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>

      {/* Personal Info Dialog */}
      <Dialog open={showPersonalDialog} onOpenChange={setShowPersonalDialog}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-md rounded-2xl border-0 shadow-xl">
          <DialogHeader className="pb-2">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-100 to-amber-100 flex items-center justify-center shadow-sm">
                <User className="h-6 w-6 text-orange-600" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold text-gray-900">Chỉnh sửa thông tin</DialogTitle>
                <DialogDescription className="text-sm text-gray-500">
                  Cập nhật ảnh đại diện và thông tin cá nhân
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="flex justify-center py-2">
              <AvatarUpload
                currentAvatar={personalForm.avatar}
                userName={personalForm.fullName || 'User'}
                size="lg"
                onUploadSuccess={(url) =>
                  setPersonalForm({ ...personalForm, avatar: url })
                }
                onUploadError={(err) => showToast(err.message, 'error')}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fullName" className="text-sm font-medium text-gray-700">Họ và tên</Label>
              <Input
                id="fullName"
                value={personalForm.fullName}
                onChange={(e) =>
                  setPersonalForm({ ...personalForm, fullName: e.target.value })
                }
                placeholder="Nguyễn Văn A"
                className="h-12 rounded-xl border-gray-200 bg-gray-50 focus:bg-white transition-colors"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone" className="text-sm font-medium text-gray-700">Số điện thoại</Label>
              <Input
                id="phone"
                value={personalForm.phone}
                onChange={(e) =>
                  setPersonalForm({ ...personalForm, phone: e.target.value })
                }
                placeholder="0912345678"
                className="h-12 rounded-xl border-gray-200 bg-gray-50 focus:bg-white transition-colors"
                inputMode="tel"
              />
              <p className="text-xs text-gray-400 flex items-center gap-1">
                <span>💡</span> Số điện thoại này cũng được dùng làm số Momo nhận tiền
              </p>
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setShowPersonalDialog(false)}
              disabled={savingPersonal}
              className="h-12 sm:h-11 rounded-xl border-gray-200 hover:bg-gray-50"
            >
              Hủy
            </Button>
            <Button
              onClick={handleSavePersonal}
              disabled={savingPersonal}
              className="h-12 sm:h-11 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 shadow-md"
            >
              {savingPersonal ? 'Đang lưu...' : 'Lưu thay đổi'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Telegram Linking Dialog */}
      <Dialog open={showTelegramDialog} onOpenChange={setShowTelegramDialog}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-md rounded-2xl border-0 shadow-xl">
          <DialogHeader className="pb-2">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-md">
                <MessageCircle className="h-6 w-6 text-white" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold text-gray-900">Liên kết Telegram</DialogTitle>
                <DialogDescription className="text-sm text-gray-500">
                  Nhận thông báo cashback, đơn hàng qua Telegram
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="space-y-3 py-2">
            {/* Step 1 */}
            <div className="bg-gradient-to-br from-gray-50 to-white rounded-2xl p-4 border border-gray-100">
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-white flex items-center justify-center text-sm font-bold flex-shrink-0 shadow-sm">
                  1
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-900">Mở Telegram Bot</p>
                  <p className="text-sm text-gray-500 mb-3">
                    Nhấn Start và chọn "🔑 Lấy mã đăng nhập"
                  </p>
                  <a
                    href="https://t.me/VunVenBot"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block"
                  >
                    <Button className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white h-11 rounded-xl shadow-md">
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Mở @VunVenBot
                    </Button>
                  </a>
                </div>
              </div>
            </div>

            {/* Step 2 */}
            <div className="bg-gradient-to-br from-gray-50 to-white rounded-2xl p-4 border border-gray-100">
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-white flex items-center justify-center text-sm font-bold flex-shrink-0 shadow-sm">
                  2
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-900">Nhập mã từ Bot</p>
                  <p className="text-sm text-gray-500 mb-3">
                    Mã 6 số có hiệu lực trong 5 phút
                  </p>
                  <Input
                    value={telegramCode}
                    onChange={(e) => setTelegramCode(e.target.value.toUpperCase())}
                    placeholder="000000"
                    className="font-mono text-center text-2xl tracking-[0.5em] h-14 rounded-xl border-gray-200 bg-white shadow-inner"
                    maxLength={6}
                    inputMode="numeric"
                  />
                </div>
              </div>
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowTelegramDialog(false);
                setTelegramCode('');
              }}
              disabled={verifyingTelegram}
              className="h-12 sm:h-11 rounded-xl border-gray-200 hover:bg-gray-50"
            >
              Hủy
            </Button>
            <Button
              onClick={handleVerifyTelegramCode}
              disabled={verifyingTelegram || telegramCode.length < 6}
              className="h-12 sm:h-11 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 shadow-md"
            >
              {verifyingTelegram ? 'Đang xác thực...' : 'Xác nhận liên kết'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* API Token Dialog */}
      <Dialog open={showApiDialog} onOpenChange={setShowApiDialog}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-lg rounded-2xl border-0 shadow-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader className="pb-2">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-100 to-amber-100 flex items-center justify-center shadow-sm">
                <Smartphone className="h-6 w-6 text-orange-600" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold text-gray-900">iPhone Shortcuts</DialogTitle>
                <DialogDescription className="text-sm text-gray-500">
                  Tạo affiliate link nhanh từ iPhone mà không cần mở app
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          
          <div className="space-y-4 py-2">
            {hasApiToken ? (
              <>
                {/* Token Display */}
                <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-4 shadow-lg">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-gray-400 text-sm font-medium">API Token</span>
                    {showFullToken && apiToken ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(apiToken, 'Đã sao chép token')}
                        className="h-8 text-green-400 hover:text-green-300 hover:bg-gray-700/50 rounded-lg"
                      >
                        <Copy className="h-4 w-4 mr-1.5" />
                        Sao chép
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleGenerateApiToken}
                        disabled={generatingToken}
                        className="h-8 text-orange-400 hover:text-orange-300 hover:bg-gray-700/50 rounded-lg"
                      >
                        <RefreshCw className={`h-4 w-4 mr-1.5 ${generatingToken ? 'animate-spin' : ''}`} />
                        Tạo mới
                      </Button>
                    )}
                  </div>
                  <div className="font-mono text-sm text-green-400 break-all leading-relaxed bg-black/30 p-3 rounded-xl">
                    {showFullToken && apiToken ? apiToken : maskedToken || '••••••••••••••••••••••••••••••••'}
                  </div>
                  {showFullToken && apiToken && (
                    <div className="mt-3 flex items-center gap-2 text-orange-400 text-xs bg-orange-500/10 p-2 rounded-lg">
                      <Eye className="h-4 w-4" />
                      Token chỉ hiển thị một lần. Hãy lưu lại ngay!
                    </div>
                  )}
                </div>



                <Button
                  variant="outline"
                  onClick={handleRevokeApiToken}
                  className="w-full text-red-600 border-red-200 hover:bg-red-50 h-12 rounded-xl"
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Hủy token hiện tại
                </Button>
              </>
            ) : (
              <div className="text-center py-6">
                <div className="w-20 h-20 mx-auto bg-gradient-to-br from-orange-100 to-amber-100 rounded-3xl flex items-center justify-center mb-4 shadow-lg">
                  <Smartphone className="h-10 w-10 text-orange-500" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">
                  Tạo link nhanh từ iPhone
                </h3>
                <p className="text-gray-500 mb-6 text-sm px-4">
                  Sử dụng iPhone Shortcuts để tạo affiliate link chỉ với một chạm, không cần mở app
                </p>
                <Button
                  onClick={handleGenerateApiToken}
                  disabled={generatingToken}
                  className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white h-12 px-8 rounded-xl shadow-lg"
                >
                  {generatingToken ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Đang tạo...
                    </>
                  ) : (
                    <>
                      <Key className="h-4 w-4 mr-2" />
                      Tạo API Token
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Toast Notification */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Unlink Telegram Confirmation Dialog */}
      <AlertDialog open={showUnlinkTelegramDialog} onOpenChange={setShowUnlinkTelegramDialog}>
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md rounded-2xl border-0 shadow-xl">
          <AlertDialogHeader>
            <div className="w-14 h-14 mx-auto bg-red-100 rounded-2xl flex items-center justify-center mb-2">
              <MessageCircle className="h-7 w-7 text-red-500" />
            </div>
            <AlertDialogTitle className="text-center text-lg font-bold">Hủy liên kết Telegram?</AlertDialogTitle>
            <AlertDialogDescription className="text-center text-gray-500">
              Bạn sẽ không còn nhận được thông báo về đơn hàng, cashback qua Telegram nữa.
              Bạn có thể liên kết lại bất cứ lúc nào.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <AlertDialogCancel disabled={unlinkingTelegram} className="h-11 rounded-xl border-gray-200 hover:bg-gray-50">Không</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleUnlinkTelegram}
              disabled={unlinkingTelegram}
              className="h-11 rounded-xl bg-red-600 hover:bg-red-700"
            >
              {unlinkingTelegram ? 'Đang hủy...' : 'Hủy liên kết'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Unlink Messenger Confirmation Dialog */}
      <AlertDialog open={showUnlinkMessengerDialog} onOpenChange={setShowUnlinkMessengerDialog}>
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md rounded-2xl border-0 shadow-xl">
          <AlertDialogHeader>
            <div className="w-14 h-14 mx-auto bg-red-100 rounded-2xl flex items-center justify-center mb-2">
              <MessageCircle className="h-7 w-7 text-red-500" />
            </div>
            <AlertDialogTitle className="text-center text-lg font-bold">Hủy liên kết Messenger?</AlertDialogTitle>
            <AlertDialogDescription className="text-center text-gray-500">
              Bạn sẽ không còn nhận được thông báo về đơn hàng, cashback qua Messenger nữa.
              Bạn có thể liên kết lại bất cứ lúc nào.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <AlertDialogCancel disabled={unlinkingMessenger} className="h-11 rounded-xl border-gray-200 hover:bg-gray-50">Không</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleUnlinkMessenger}
              disabled={unlinkingMessenger}
              className="h-11 rounded-xl bg-red-600 hover:bg-red-700"
            >
              {unlinkingMessenger ? 'Đang hủy...' : 'Hủy liên kết'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
