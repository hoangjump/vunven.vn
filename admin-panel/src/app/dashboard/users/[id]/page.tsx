'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import AdminLayout from '@/components/layout/AdminLayout';
import { adminService } from '@/lib/api';
import {
  ArrowLeft, User, Mail, Phone, Shield, Star, Wallet,
  Lock, Trash2, Save, RefreshCw, ChevronLeft, ChevronRight,
  Calendar, CheckCircle, XCircle, AlertTriangle, Award,
  TrendingUp, CreditCard, Edit3, History, Crown, Plus, Building2,
  Camera, Upload, X, Image as ImageIcon
} from 'lucide-react';

interface BankAccount {
  bankAccountId: number;
  userId: number;
  bankCode: string;
  bankName: string;
  bankShortName: string;
  bankLogo?: string;
  accountNumber: string;
  accountHolderName: string;
  isDefault: boolean;
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

interface UserDetail {
  userId: number;
  email: string;
  fullName: string;
  phone?: string;
  avatar?: string;
  role: string;
  isVerified: boolean;
  balance: string | number;
  coinBalance?: number;
  referralCode?: string;
  referredBy?: number;
  rankCode?: string;
  rankUpdatedAt?: string;
  totalOrders?: number;
  totalCashbackEarned?: string | number;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountName?: string;
  googleId?: string | null;
  facebookId?: string | null;
  createdAt: string;
  updatedAt?: string;
}

interface Transaction {
  transactionId: number;
  orderAmount: number;
  cashbackAmount: number;
  status: string;
  merchantName?: string;
  merchant?: { name: string };
  createdAt: string;
}

type TabType = 'info' | 'bank' | 'balance' | 'role' | 'rank' | 'password' | 'transactions' | 'login-history' | 'danger';

interface LoginHistory {
  id: number;
  ipAddress: string;
  deviceType: string;
  browser: string;
  browserVersion: string;
  os: string;
  osVersion: string;
  country: string;
  city: string;
  loginMethod: string;
  status: 'success' | 'failed' | 'blocked' | 'locked';
  failureReason: string;
  createdAt: string;
}

const ROLES = [
  { value: 'user', label: 'Người dùng', color: 'bg-blue-100 text-blue-800', icon: User },
  { value: 'staff', label: 'Nhân viên', color: 'bg-yellow-100 text-yellow-800', icon: Shield },
  { value: 'super_admin', label: 'Super Admin', color: 'bg-purple-100 text-purple-800', icon: Crown },
  { value: 'bot', label: 'Bot', color: 'bg-gray-100 text-gray-800', icon: RefreshCw },
];

const RANKS = [
  { value: 'trainee', label: 'Trainee', color: 'bg-gray-100 text-gray-700', emoji: '🌱' },
  { value: 'expert', label: 'Expert', color: 'bg-blue-100 text-blue-700', emoji: '⭐' },
  { value: 'elite', label: 'Elite', color: 'bg-purple-100 text-purple-700', emoji: '💎' },
  { value: 'champion', label: 'Champion', color: 'bg-orange-100 text-orange-700', emoji: '🏆' },
  { value: 'master', label: 'Master', color: 'bg-red-100 text-red-700', emoji: '👑' },
];

export default function UserDetailPage() {
  const router = useRouter();
  const params = useParams();
  const userId = params.id as string;
  const { isAuthenticated } = useAuthStore();

  const [user, setUser] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>('info');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Coin balance
  const [coinBalance, setCoinBalance] = useState<number>(0);

  // Form states
  const [editForm, setEditForm] = useState({ fullName: '', email: '', phone: '', isVerified: false });
  const [balanceForm, setBalanceForm] = useState({ amount: '', reason: '' });
  const [selectedRole, setSelectedRole] = useState('');
  const [selectedRank, setSelectedRank] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState('');

  // Avatar upload
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);

  // Transactions
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [txLoading, setTxLoading] = useState(false);
  const [txPage, setTxPage] = useState(1);
  const [txTotal, setTxTotal] = useState(0);
  const [txTotalPages, setTxTotalPages] = useState(0);

  // Bank accounts
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [bankLoading, setBankLoading] = useState(false);
  const [editingBankId, setEditingBankId] = useState<number | null>(null);
  const [bankForm, setBankForm] = useState({
    bankCode: '', bankName: '', bankShortName: '', bankLogo: '',
    accountNumber: '', accountHolderName: '', isDefault: false,
  });
  const [showAddBank, setShowAddBank] = useState(false);

  // Login History
  const [loginHistory, setLoginHistory] = useState<LoginHistory[]>([]);
  const [loginHistoryLoading, setLoginHistoryLoading] = useState(false);
  const [loginHistoryTotal, setLoginHistoryTotal] = useState(0);

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 4000);
  };

  const fetchCoinBalance = useCallback(async () => {
    try {
      const res = await adminService.getUserCoinBalance(userId);
      if (res?.coinBalance !== undefined) {
        setCoinBalance(res.coinBalance);
      } else if (res?.data?.coinBalance !== undefined) {
        setCoinBalance(res.data.coinBalance);
      }
    } catch {
      // coin balance might not exist yet
    }
  }, [userId]);

  const fetchUser = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminService.getUserById(userId);
      if (res.success && res.data) {
        const u = res.data;
        setUser(u);
        setCoinBalance(u.coinBalance || 0);
        setEditForm({
          fullName: u.fullName || '',
          email: u.email || '',
          phone: u.phone || '',
          isVerified: u.isVerified || false,
        });
        setSelectedRole(u.role || 'user');
        setSelectedRank(u.rankCode || 'trainee');
      }
    } catch (err: any) {
      showMessage('error', err.response?.data?.message || 'Không thể tải thông tin người dùng');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const fetchTransactions = useCallback(async () => {
    try {
      setTxLoading(true);
      const res = await adminService.getUserTransactions(userId, txPage, 10);
      if (res.success && res.data) {
        setTransactions(res.data.data || []);
        setTxTotal(res.data.meta?.total || 0);
        setTxTotalPages(res.data.meta?.totalPages || 0);
      }
    } catch {
      setTransactions([]);
    } finally {
      setTxLoading(false);
    }
  }, [userId, txPage]);

  const fetchLoginHistory = useCallback(async () => {
    try {
      setLoginHistoryLoading(true);
      const res = await adminService.getUserLoginHistory(userId);
      const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setLoginHistory(list);
      setLoginHistoryTotal(res.total || list.length);
    } catch {
      setLoginHistory([]);
    } finally {
      setLoginHistoryLoading(false);
    }
  }, [userId]);

  const fetchBankAccounts = useCallback(async () => {
    try {
      setBankLoading(true);
      const res = await adminService.getUserBankAccounts(userId);
      if (res.success && res.data) {
        setBankAccounts(Array.isArray(res.data) ? res.data : []);
      }
    } catch {
      setBankAccounts([]);
    } finally {
      setBankLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!isAuthenticated) { router.push('/login'); return; }
    fetchUser();
  }, [isAuthenticated, fetchUser, router]);

  useEffect(() => {
    if (activeTab === 'transactions') fetchTransactions();
    if (activeTab === 'bank') fetchBankAccounts();
    if (activeTab === 'login-history') fetchLoginHistory();
  }, [activeTab, fetchTransactions, fetchBankAccounts, fetchLoginHistory]);

  const resetBankForm = () => {
    setBankForm({ bankCode: '', bankName: '', bankShortName: '', bankLogo: '', accountNumber: '', accountHolderName: '', isDefault: false });
    setEditingBankId(null);
    setShowAddBank(false);
  };

  const startEditBank = (account: BankAccount) => {
    setEditingBankId(account.bankAccountId);
    setBankForm({
      bankCode: account.bankCode,
      bankName: account.bankName,
      bankShortName: account.bankShortName,
      bankLogo: account.bankLogo || '',
      accountNumber: account.accountNumber,
      accountHolderName: account.accountHolderName,
      isDefault: account.isDefault,
    });
    setShowAddBank(false);
  };

  const handleSaveBank = async () => {
    if (!bankForm.bankCode || !bankForm.bankShortName || !bankForm.accountNumber || !bankForm.accountHolderName) {
      showMessage('error', 'Vui lòng điền đầy đủ thông tin ngân hàng');
      return;
    }
    setSaving(true);
    try {
      if (editingBankId) {
        await adminService.updateUserBankAccount(userId, editingBankId, bankForm);
        showMessage('success', 'Cập nhật tài khoản ngân hàng thành công');
      } else {
        await adminService.createUserBankAccount(userId, {
          ...bankForm,
          bankName: bankForm.bankName || bankForm.bankShortName,
        });
        showMessage('success', 'Thêm tài khoản ngân hàng thành công');
      }
      resetBankForm();
      fetchBankAccounts();
    } catch (err: any) {
      showMessage('error', err.response?.data?.message || 'Lỗi khi lưu tài khoản ngân hàng');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBank = async (bankAccountId: number) => {
    if (!confirm('Bạn có chắc muốn xoá tài khoản ngân hàng này?')) return;
    setSaving(true);
    try {
      await adminService.deleteUserBankAccount(userId, bankAccountId);
      showMessage('success', 'Xoá tài khoản ngân hàng thành công');
      fetchBankAccounts();
    } catch (err: any) {
      showMessage('error', err.response?.data?.message || 'Lỗi khi xoá');
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefaultBank = async (bankAccountId: number) => {
    setSaving(true);
    try {
      await adminService.setDefaultUserBankAccount(userId, bankAccountId);
      showMessage('success', 'Đặt tài khoản mặc định thành công');
      fetchBankAccounts();
    } catch (err: any) {
      showMessage('error', err.response?.data?.message || 'Lỗi');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showMessage('error', 'Vui lòng chọn file ảnh');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showMessage('error', 'Ảnh không được lớn hơn 10MB');
      return;
    }
    setAvatarUploading(true);
    try {
      const res = await adminService.uploadUserAvatar(userId, file);
      if (res.success) {
        showMessage('success', 'Cập nhật ảnh đại diện thành công');
        fetchUser();
      }
    } catch (err: any) {
      showMessage('error', err.response?.data?.message || 'Lỗi khi upload ảnh');
    } finally {
      setAvatarUploading(false);
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
    if (!confirm('Bạn có chắc muốn xoá ảnh đại diện?')) return;
    setAvatarUploading(true);
    try {
      const res = await adminService.removeUserAvatar(userId);
      if (res.success) {
        showMessage('success', 'Đã xoá ảnh đại diện');
        fetchUser();
      }
    } catch (err: any) {
      showMessage('error', err.response?.data?.message || 'Lỗi khi xoá ảnh');
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleUpdateInfo = async () => {
    setSaving(true);
    try {
      const res = await adminService.updateUser(userId, editForm);
      if (res.success) {
        showMessage('success', 'Cập nhật thông tin thành công');
        fetchUser();
      }
    } catch (err: any) {
      showMessage('error', err.response?.data?.message || 'Lỗi khi cập nhật');
    } finally {
      setSaving(false);
    }
  };

  const handleAdjustBalance = async () => {
    const amount = parseInt(balanceForm.amount);
    if (isNaN(amount) || amount === 0) {
      showMessage('error', 'Vui lòng nhập số hạt gạo hợp lệ');
      return;
    }
    if (!balanceForm.reason.trim()) {
      showMessage('error', 'Vui lòng nhập lý do điều chỉnh');
      return;
    }
    setSaving(true);
    try {
      await adminService.adjustCoins(userId, amount, balanceForm.reason);
      showMessage('success', `Điều chỉnh thành công (${amount > 0 ? '+' : ''}${amount.toLocaleString('vi-VN')} hạt gạo)`);
      setBalanceForm({ amount: '', reason: '' });
      fetchUser();
    } catch (err: any) {
      showMessage('error', err.response?.data?.message || 'Lỗi khi điều chỉnh số hạt gạo');
    } finally {
      setSaving(false);
    }
  };

  const handleChangeRole = async () => {
    if (selectedRole === user?.role) return;
    setSaving(true);
    try {
      const res = await adminService.changeRole(userId, selectedRole);
      if (res.success) {
        showMessage('success', `Đã thay đổi quyền thành "${ROLES.find(r => r.value === selectedRole)?.label}"`);
        fetchUser();
      }
    } catch (err: any) {
      showMessage('error', err.response?.data?.message || 'Lỗi khi thay đổi quyền');
    } finally {
      setSaving(false);
    }
  };

  const handleChangeRank = async () => {
    if (selectedRank === user?.rankCode) return;
    setSaving(true);
    try {
      const res = await adminService.changeRank(userId, selectedRank);
      if (res.success) {
        showMessage('success', `Đã thay đổi hạng thành "${RANKS.find(r => r.value === selectedRank)?.label}"`);
        fetchUser();
      }
    } catch (err: any) {
      showMessage('error', err.response?.data?.message || 'Lỗi khi thay đổi hạng');
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async () => {
    if (newPassword.length < 6) {
      showMessage('error', 'Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }
    if (newPassword !== confirmPassword) {
      showMessage('error', 'Mật khẩu xác nhận không khớp');
      return;
    }
    setSaving(true);
    try {
      const res = await adminService.resetPassword(userId, newPassword);
      if (res.success) {
        showMessage('success', 'Đặt lại mật khẩu thành công');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err: any) {
      showMessage('error', err.response?.data?.message || 'Lỗi khi đặt lại mật khẩu');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = async () => {
    if (deleteConfirm !== user?.email) {
      showMessage('error', 'Vui lòng nhập đúng email để xác nhận xoá');
      return;
    }
    setSaving(true);
    try {
      const res = await adminService.deleteUser(userId);
      if (res.success) {
        router.push('/dashboard/users');
      }
    } catch (err: any) {
      showMessage('error', err.response?.data?.message || 'Lỗi khi xoá tài khoản');
    } finally {
      setSaving(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
    });
  };

  const getStatusBadge = (status: string) => {
    const map: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-green-100 text-green-800',
      confirmed: 'bg-blue-100 text-blue-800',
      rejected: 'bg-red-100 text-red-800',
      cancelled: 'bg-gray-100 text-gray-800',
    };
    return map[status] || 'bg-gray-100 text-gray-800';
  };

  if (!isAuthenticated) return null;

  const tabs: { key: TabType; label: string; icon: any }[] = [
    { key: 'info', label: 'Thông tin', icon: Edit3 },
    { key: 'bank', label: 'Ngân hàng', icon: Building2 },
    { key: 'balance', label: 'Hạt gạo', icon: Wallet },
    { key: 'role', label: 'Quyền & Hạng', icon: Shield },
    { key: 'rank', label: 'Hạng thành viên', icon: Award },
    { key: 'transactions', label: 'Giao dịch', icon: History },
    { key: 'login-history', label: 'Lịch sử đăng nhập', icon: Calendar },
    { key: 'password', label: 'Mật khẩu', icon: Lock },
    { key: 'danger', label: 'Xoá tài khoản', icon: Trash2 },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Message Toast */}
        {message && (
          <div className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-lg shadow-lg text-white transition-all ${message.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}>
            {message.text}
          </div>
        )}

        {/* Back Button & Header */}
        <div className="flex items-center gap-4">
          <button onClick={() => router.push('/dashboard/users')} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Chi tiết người dùng</h1>
            <p className="text-gray-500 text-sm">ID: {userId}</p>
          </div>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-lg shadow p-6 animate-pulse">
                <div className="h-6 bg-gray-200 rounded w-1/3 mb-4" />
                <div className="h-4 bg-gray-200 rounded w-2/3" />
              </div>
            ))}
          </div>
        ) : user ? (
          <>
            {/* User Summary Card */}
            <div className="bg-white rounded-xl shadow-sm border p-6">
              <div className="flex items-start gap-6">
                {/* Avatar with upload overlay */}
                <div className="relative group shrink-0">
                  <div className="h-20 w-20 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-2xl font-bold overflow-hidden">
                    {user.avatar ? (
                      <img src={user.avatar} alt="" className="h-20 w-20 rounded-full object-cover" />
                    ) : (
                      user.fullName?.charAt(0) || user.email.charAt(0).toUpperCase()
                    )}
                  </div>
                  {/* Upload overlay */}
                  <div
                    onClick={() => avatarInputRef.current?.click()}
                    className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    {avatarUploading ? (
                      <RefreshCw className="h-5 w-5 text-white animate-spin" />
                    ) : (
                      <Camera className="h-5 w-5 text-white" />
                    )}
                  </div>
                  {/* Remove button */}
                  {user.avatar && (
                    <button
                      onClick={handleRemoveAvatar}
                      className="absolute -top-1 -right-1 h-6 w-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 shadow-sm"
                      title="Xoá ảnh đại diện"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-xl font-bold text-gray-900">{user.fullName || 'Chưa đặt tên'}</h2>
                  <p className="text-gray-500">{user.email}</p>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${ROLES.find(r => r.value === user.role)?.color || 'bg-gray-100 text-gray-800'}`}>
                      <Shield className="h-3 w-3" />
                      {ROLES.find(r => r.value === user.role)?.label || user.role}
                    </span>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${RANKS.find(r => r.value === user.rankCode)?.color || 'bg-gray-100 text-gray-700'}`}>
                      {RANKS.find(r => r.value === user.rankCode)?.emoji || '🌱'}{' '}
                      {RANKS.find(r => r.value === user.rankCode)?.label || user.rankCode || 'Trainee'}
                    </span>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${user.isVerified ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                      {user.isVerified ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                      {user.isVerified ? 'Đã xác thực' : 'Chưa xác thực'}
                    </span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-2xl font-bold text-orange-600">{(coinBalance || 0).toLocaleString('vi-VN')} hạt gạo</div>
                  <p className="text-xs text-gray-500 mt-1">Số dư hạt gạo hiện tại</p>
                </div>
              </div>

              {/* Stats Row */}
              <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mt-6 pt-6 border-t">
                <div className="text-center">
                  <div className="text-lg font-bold text-gray-900">{user.totalOrders || 0}</div>
                  <div className="text-xs text-gray-500">Đơn hàng</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-gray-900">{formatCurrency(parseFloat(String(user.totalCashbackEarned || 0)))}</div>
                  <div className="text-xs text-gray-500">Tổng hạt gạo thưởng</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-gray-900">{user.referralCode || '—'}</div>
                  <div className="text-xs text-gray-500">Mã giới thiệu</div>
                </div>
                <div className="text-center">
                  <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${user.googleId ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'}`}>
                    {user.googleId ? '✅' : '—'}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">Google</div>
                </div>
                <div className="text-center">
                  <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${user.facebookId ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-400'}`}>
                    {user.facebookId ? '✅' : '—'}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">Facebook</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-gray-900">{formatDate(user.createdAt)}</div>
                  <div className="text-xs text-gray-500">Ngày tham gia</div>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="bg-white rounded-xl shadow-sm border">
              <div className="border-b overflow-x-auto">
                <nav className="flex -mb-px">
                  {tabs.map(tab => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.key;
                    return (
                      <button
                        key={tab.key}
                        onClick={() => setActiveTab(tab.key)}
                        className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                          isActive
                            ? tab.key === 'danger'
                              ? 'border-red-500 text-red-600'
                              : 'border-blue-500 text-blue-600'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {tab.label}
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="p-6">
                {/* TAB: Thông tin cá nhân */}
                {activeTab === 'info' && (
                  <div className="max-w-2xl space-y-5">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Chỉnh sửa thông tin</h3>

                    {/* Avatar Upload Section */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Ảnh đại diện</label>
                      <div className="flex items-center gap-4">
                        <div className="relative group">
                          <div className="h-24 w-24 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-3xl font-bold overflow-hidden border-2 border-gray-200">
                            {user.avatar ? (
                              <img src={user.avatar} alt="" className="h-24 w-24 object-cover" />
                            ) : (
                              user.fullName?.charAt(0) || user.email.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div
                            onClick={() => avatarInputRef.current?.click()}
                            className="absolute inset-0 rounded-xl bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          >
                            {avatarUploading ? (
                              <RefreshCw className="h-6 w-6 text-white animate-spin" />
                            ) : (
                              <Camera className="h-6 w-6 text-white" />
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col gap-2">
                          <button
                            onClick={() => avatarInputRef.current?.click()}
                            disabled={avatarUploading}
                            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 disabled:opacity-50 transition-colors"
                          >
                            <Upload className="h-4 w-4" />
                            {avatarUploading ? 'Đang tải...' : 'Tải ảnh mới'}
                          </button>
                          {user.avatar && (
                            <button
                              onClick={handleRemoveAvatar}
                              disabled={avatarUploading}
                              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50 transition-colors"
                            >
                              <Trash2 className="h-4 w-4" />
                              Xoá ảnh
                            </button>
                          )}
                          <p className="text-xs text-gray-400">PNG, JPG, WebP. Tối đa 10MB.</p>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Họ và tên</label>
                      <input
                        type="text"
                        value={editForm.fullName}
                        onChange={e => setEditForm({ ...editForm, fullName: e.target.value })}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                      <input
                        type="email"
                        value={editForm.email}
                        onChange={e => setEditForm({ ...editForm, email: e.target.value })}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Số điện thoại</label>
                      <input
                        type="text"
                        value={editForm.phone}
                        onChange={e => setEditForm({ ...editForm, phone: e.target.value })}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Chưa có"
                      />
                    </div>
                    <div className="flex items-center gap-3">
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editForm.isVerified}
                          onChange={e => setEditForm({ ...editForm, isVerified: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                      </label>
                      <span className="text-sm font-medium text-gray-700">Đã xác thực</span>
                    </div>

                    <button
                      onClick={handleUpdateInfo}
                      disabled={saving}
                      className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                    >
                      {saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                      Lưu thay đổi
                    </button>
                  </div>
                )}

                {/* TAB: Ngân hàng */}
                {activeTab === 'bank' && (
                  <div className="space-y-5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold text-gray-900">Tài khoản ngân hàng</h3>
                      <button
                        onClick={() => { resetBankForm(); setShowAddBank(true); }}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm transition-colors"
                      >
                        <Plus className="h-4 w-4" /> Thêm tài khoản
                      </button>
                    </div>

                    {bankLoading ? (
                      <div className="space-y-3">
                        {[1, 2].map(i => (
                          <div key={i} className="bg-gray-50 rounded-lg p-4 animate-pulse">
                            <div className="h-5 bg-gray-200 rounded w-1/3 mb-2" />
                            <div className="h-4 bg-gray-200 rounded w-1/2" />
                          </div>
                        ))}
                      </div>
                    ) : bankAccounts.length === 0 && !showAddBank ? (
                      <div className="text-center py-12 text-gray-400">
                        <Building2 className="h-12 w-12 mx-auto mb-3 opacity-50" />
                        <p className="text-sm">Chưa có tài khoản ngân hàng nào</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {bankAccounts.map(account => (
                          <div
                            key={account.bankAccountId}
                            className={`relative rounded-xl border p-4 transition-all ${
                              account.isDefault
                                ? 'border-blue-300 bg-blue-50/50 shadow-sm'
                                : 'border-gray-200 bg-white hover:border-gray-300'
                            } ${editingBankId === account.bankAccountId ? 'ring-2 ring-blue-400' : ''}`}
                          >
                            {editingBankId === account.bankAccountId ? (
                              /* Editing form inline */
                              <div className="space-y-3">
                                <div className="flex items-center justify-between mb-2">
                                  <h4 className="text-sm font-semibold text-blue-700">Chỉnh sửa tài khoản</h4>
                                  <button onClick={resetBankForm} className="text-xs text-gray-500 hover:text-gray-700">Huỷ</button>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                  <div>
                                    <label className="block text-xs font-medium text-gray-600 mb-1">Mã NH</label>
                                    <input type="text" value={bankForm.bankCode} onChange={e => setBankForm({ ...bankForm, bankCode: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" placeholder="VCB, TCB, MB..." />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-medium text-gray-600 mb-1">Tên ngắn</label>
                                    <input type="text" value={bankForm.bankShortName} onChange={e => setBankForm({ ...bankForm, bankShortName: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" placeholder="Vietcombank" />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-medium text-gray-600 mb-1">Tên đầy đủ</label>
                                    <input type="text" value={bankForm.bankName} onChange={e => setBankForm({ ...bankForm, bankName: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" placeholder="Ngân hàng TMCP..." />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-medium text-gray-600 mb-1">Số tài khoản</label>
                                    <input type="text" value={bankForm.accountNumber} onChange={e => setBankForm({ ...bankForm, accountNumber: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-medium text-gray-600 mb-1">Chủ tài khoản</label>
                                    <input type="text" value={bankForm.accountHolderName} onChange={e => setBankForm({ ...bankForm, accountHolderName: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-medium text-gray-600 mb-1">Logo URL</label>
                                    <input type="text" value={bankForm.bankLogo} onChange={e => setBankForm({ ...bankForm, bankLogo: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent" placeholder="https://..." />
                                  </div>
                                </div>
                                <div className="flex justify-end gap-2 pt-2">
                                  <button onClick={resetBankForm} className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50">Huỷ</button>
                                  <button onClick={handleSaveBank} disabled={saving} className="flex items-center gap-1.5 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
                                    {saving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Lưu
                                  </button>
                                </div>
                              </div>
                            ) : (
                              /* Display mode */
                              <div className="flex items-center gap-4">
                                {account.bankLogo ? (
                                  <img src={account.bankLogo} alt={account.bankShortName} className="h-10 w-10 rounded-lg object-contain bg-white border p-1" />
                                ) : (
                                  <div className="h-10 w-10 rounded-lg bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500">{account.bankCode}</div>
                                )}
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="font-semibold text-gray-900">{account.bankShortName}</span>
                                    {account.isDefault && (
                                      <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-medium">Mặc định</span>
                                    )}
                                    {account.isVerified && (
                                      <CheckCircle className="h-4 w-4 text-green-500" />
                                    )}
                                  </div>
                                  <div className="text-sm text-gray-600 mt-0.5">
                                    <span className="font-mono">{account.accountNumber}</span>
                                    <span className="mx-2 text-gray-300">|</span>
                                    <span>{account.accountHolderName}</span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  {!account.isDefault && (
                                    <button
                                      onClick={() => handleSetDefaultBank(account.bankAccountId)}
                                      className="px-3 py-1.5 text-xs text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                      title="Đặt mặc định"
                                    >
                                      Mặc định
                                    </button>
                                  )}
                                  <button
                                    onClick={() => startEditBank(account)}
                                    className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                    title="Sửa"
                                  >
                                    <Edit3 className="h-4 w-4" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteBank(account.bankAccountId)}
                                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                    title="Xoá"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Add new bank account form */}
                    {showAddBank && (
                      <div className="rounded-xl border-2 border-dashed border-blue-300 bg-blue-50/30 p-5 space-y-3">
                        <h4 className="text-sm font-semibold text-blue-700 mb-3">Thêm tài khoản mới</h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Mã NH *</label>
                            <input type="text" value={bankForm.bankCode} onChange={e => setBankForm({ ...bankForm, bankCode: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white" placeholder="VCB, TCB, MB..." />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Tên ngắn *</label>
                            <input type="text" value={bankForm.bankShortName} onChange={e => setBankForm({ ...bankForm, bankShortName: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white" placeholder="Vietcombank" />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Tên đầy đủ</label>
                            <input type="text" value={bankForm.bankName} onChange={e => setBankForm({ ...bankForm, bankName: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white" placeholder="Ngân hàng TMCP..." />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Số tài khoản *</label>
                            <input type="text" value={bankForm.accountNumber} onChange={e => setBankForm({ ...bankForm, accountNumber: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white" />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Chủ tài khoản *</label>
                            <input type="text" value={bankForm.accountHolderName} onChange={e => setBankForm({ ...bankForm, accountHolderName: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white" />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Logo URL</label>
                            <input type="text" value={bankForm.bankLogo} onChange={e => setBankForm({ ...bankForm, bankLogo: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white" placeholder="https://cdn.vietqr.io/img/VCB.png" />
                          </div>
                        </div>
                        <div className="flex items-center gap-3 pt-1">
                          <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                            <input type="checkbox" checked={bankForm.isDefault} onChange={e => setBankForm({ ...bankForm, isDefault: e.target.checked })} className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                            Đặt làm mặc định
                          </label>
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                          <button onClick={resetBankForm} className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50">Huỷ</button>
                          <button onClick={handleSaveBank} disabled={saving} className="flex items-center gap-1.5 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
                            {saving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} Thêm
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Old bank info from users table (legacy) */}
                    {(user.bankName || user.bankAccountNumber) && (
                      <div className="mt-6 pt-4 border-t border-dashed border-gray-200">
                        <p className="text-xs text-gray-400 mb-2">⚠️ Dữ liệu cũ (từ bảng users — không còn sử dụng)</p>
                        <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-500">
                          <span>{user.bankName}</span>
                          {user.bankAccountNumber && <span className="mx-2">|</span>}
                          <span className="font-mono">{user.bankAccountNumber}</span>
                          {user.bankAccountName && <span className="mx-2">|</span>}
                          <span>{user.bankAccountName}</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB: Số dư */}
                {activeTab === 'balance' && (
                  <div className="max-w-2xl space-y-5">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Điều chỉnh hạt gạo</h3>

                    <div className="bg-gradient-to-r from-orange-50 to-amber-50 rounded-xl p-6 border border-orange-200">
                      <div className="text-sm text-orange-600 font-medium">Số dư hạt gạo hiện tại</div>
                      <div className="text-3xl font-bold text-orange-700 mt-1">{(coinBalance || 0).toLocaleString('vi-VN')} hạt gạo</div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Số hạt gạo điều chỉnh</label>
                      <input
                        type="number"
                        value={balanceForm.amount}
                        onChange={e => setBalanceForm({ ...balanceForm, amount: e.target.value })}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        placeholder="Nhập số dương để cộng, số âm để trừ"
                      />
                      <p className="text-xs text-gray-500 mt-1">VD: 100 để cộng 100 hạt gạo | -50 để trừ 50 hạt gạo</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Lý do <span className="text-red-500">*</span></label>
                      <textarea
                        value={balanceForm.reason}
                        onChange={e => setBalanceForm({ ...balanceForm, reason: e.target.value })}
                        rows={3}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        placeholder="Nhập lý do điều chỉnh..."
                      />
                    </div>
                    <button
                      onClick={handleAdjustBalance}
                      disabled={saving}
                      className="flex items-center gap-2 px-6 py-2.5 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50 transition-colors"
                    >
                      {saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Wallet className="h-4 w-4" />}
                      Điều chỉnh hạt gạo
                    </button>
                  </div>
                )}

                {/* TAB: Quyền */}
                {activeTab === 'role' && (
                  <div className="max-w-2xl space-y-5">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Thay đổi quyền</h3>

                    <div className="bg-blue-50 rounded-lg p-4 mb-4">
                      <p className="text-sm text-blue-700">
                        Quyền hiện tại:{' '}
                        <span className="font-bold">{ROLES.find(r => r.value === user.role)?.label || user.role}</span>
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {ROLES.map(role => (
                        <button
                          key={role.value}
                          onClick={() => setSelectedRole(role.value)}
                          className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all ${
                            selectedRole === role.value
                              ? 'border-blue-500 bg-blue-50 shadow-sm'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                        >
                          <div className={`p-2 rounded-lg ${role.color}`}>
                            <role.icon className="h-5 w-5" />
                          </div>
                          <div className="text-left">
                            <div className="font-medium text-gray-900">{role.label}</div>
                            <div className="text-xs text-gray-500">{role.value}</div>
                          </div>
                          {selectedRole === role.value && (
                            <CheckCircle className="h-5 w-5 text-blue-500 ml-auto" />
                          )}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={handleChangeRole}
                      disabled={saving || selectedRole === user.role}
                      className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                    >
                      {saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Shield className="h-4 w-4" />}
                      Thay đổi quyền
                    </button>
                  </div>
                )}

                {/* TAB: Hạng thành viên */}
                {activeTab === 'rank' && (
                  <div className="max-w-2xl space-y-5">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Thay đổi hạng thành viên</h3>

                    <div className="bg-purple-50 rounded-lg p-4 mb-4">
                      <p className="text-sm text-purple-700">
                        Hạng hiện tại:{' '}
                        <span className="font-bold">
                          {RANKS.find(r => r.value === user.rankCode)?.emoji}{' '}
                          {RANKS.find(r => r.value === user.rankCode)?.label || user.rankCode || 'Trainee'}
                        </span>
                        {user.rankUpdatedAt && (
                          <span className="ml-2 text-purple-500">(cập nhật: {formatDate(user.rankUpdatedAt)})</span>
                        )}
                      </p>
                    </div>

                    <div className="space-y-3">
                      {RANKS.map(rank => (
                        <button
                          key={rank.value}
                          onClick={() => setSelectedRank(rank.value)}
                          className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${
                            selectedRank === rank.value
                              ? 'border-purple-500 bg-purple-50 shadow-sm'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                        >
                          <span className="text-2xl">{rank.emoji}</span>
                          <div className="text-left flex-1">
                            <div className="font-semibold text-gray-900">{rank.label}</div>
                            <div className="text-xs text-gray-500">{rank.value}</div>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${rank.color}`}>
                            {rank.label}
                          </span>
                          {selectedRank === rank.value && (
                            <CheckCircle className="h-5 w-5 text-purple-500" />
                          )}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={handleChangeRank}
                      disabled={saving || selectedRank === user.rankCode}
                      className="flex items-center gap-2 px-6 py-2.5 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 transition-colors"
                    >
                      {saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Award className="h-4 w-4" />}
                      Thay đổi hạng
                    </button>
                  </div>
                )}

                {/* TAB: Giao dịch */}
                {activeTab === 'transactions' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-gray-900">Lịch sử giao dịch</h3>
                      <span className="text-sm text-gray-500">Tổng: {txTotal} giao dịch</span>
                    </div>

                    {txLoading ? (
                      <div className="space-y-3">
                        {[1, 2, 3].map(i => (
                          <div key={i} className="h-16 bg-gray-100 rounded-lg animate-pulse" />
                        ))}
                      </div>
                    ) : transactions.length === 0 ? (
                      <div className="text-center py-12 text-gray-400">
                        <History className="h-12 w-12 mx-auto mb-3" />
                        <p>Chưa có giao dịch nào</p>
                      </div>
                    ) : (
                      <>
                        <div className="overflow-x-auto">
                          <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                              <tr>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Merchant</th>
                                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Đơn hàng</th>
                                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Cashback</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trạng thái</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ngày</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                              {transactions.map(tx => (
                                <tr key={tx.transactionId} className="hover:bg-gray-50">
                                  <td className="px-4 py-3 text-sm text-gray-600">#{tx.transactionId}</td>
                                  <td className="px-4 py-3 text-sm font-medium text-gray-900">{tx.merchant?.name || tx.merchantName || '—'}</td>
                                  <td className="px-4 py-3 text-sm text-right text-gray-900">{formatCurrency(tx.orderAmount)}</td>
                                  <td className="px-4 py-3 text-sm text-right font-semibold text-green-600">{formatCurrency(tx.cashbackAmount)}</td>
                                  <td className="px-4 py-3">
                                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusBadge(tx.status)}`}>{tx.status}</span>
                                  </td>
                                  <td className="px-4 py-3 text-sm text-gray-500">{formatDate(tx.createdAt)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        {txTotalPages > 1 && (
                          <div className="flex items-center justify-between pt-4 border-t">
                            <span className="text-sm text-gray-500">Trang {txPage}/{txTotalPages}</span>
                            <div className="flex gap-2">
                              <button
                                onClick={() => setTxPage(p => Math.max(1, p - 1))}
                                disabled={txPage === 1}
                                className="p-2 border rounded-lg disabled:opacity-50 hover:bg-gray-50"
                              >
                                <ChevronLeft className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => setTxPage(p => Math.min(txTotalPages, p + 1))}
                                disabled={txPage === txTotalPages}
                                className="p-2 border rounded-lg disabled:opacity-50 hover:bg-gray-50"
                              >
                                <ChevronRight className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* TAB: Lịch sử đăng nhập */}
                {activeTab === 'login-history' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold text-gray-900">Lịch sử đăng nhập</h3>
                      <span className="text-sm text-gray-500">{loginHistoryTotal} bản ghi</span>
                    </div>
                    {loginHistoryLoading ? (
                      <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500" /></div>
                    ) : loginHistory.length === 0 ? (
                      <div className="text-center py-10 text-gray-500">Chưa có lịch sử đăng nhập</div>
                    ) : (
                      <div className="space-y-2">
                        {loginHistory.map(item => (
                          <div key={item.id} className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className={`w-2 h-2 rounded-full shrink-0 ${item.status === 'success' ? 'bg-green-500' : item.status === 'failed' ? 'bg-red-500' : 'bg-yellow-500'}`} />
                              <div>
                                <p className="text-sm font-medium text-gray-800">
                                  {item.browser || '—'}{item.browserVersion ? ` ${item.browserVersion}` : ''} · {item.os || '—'}{item.osVersion ? ` ${item.osVersion}` : ''} · {item.deviceType || '—'}
                                </p>
                                <p className="text-xs text-gray-500">
                                  IP: {item.ipAddress || '—'}
                                  {item.city ? ` • ${item.city}` : ''}
                                  {item.country ? `, ${item.country}` : ''}
                                  {' · '}{item.loginMethod || '—'}
                                  {item.failureReason ? ` · ${item.failureReason}` : ''}
                                </p>
                              </div>
                            </div>
                            <div className="text-right shrink-0 ml-4">
                              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${item.status === 'success' ? 'bg-green-100 text-green-700' : item.status === 'failed' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                {item.status === 'success' ? 'Thành công' : item.status === 'failed' ? 'Thất bại' : item.status}
                              </span>
                              <p className="text-xs text-gray-400 mt-1">
                                {item.createdAt ? new Date(item.createdAt).toLocaleString('vi-VN') : '—'}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB: Mật khẩu */}
                {activeTab === 'password' && (
                  <div className="max-w-md space-y-5">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Đặt lại mật khẩu</h3>

                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5 shrink-0" />
                        <p className="text-sm text-yellow-800">Mật khẩu mới sẽ thay thế mật khẩu hiện tại. Người dùng sẽ cần dùng mật khẩu mới để đăng nhập.</p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Mật khẩu mới</label>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={e => setNewPassword(e.target.value)}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Tối thiểu 6 ký tự"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Xác nhận mật khẩu</label>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={e => setConfirmPassword(e.target.value)}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Nhập lại mật khẩu"
                      />
                    </div>

                    <button
                      onClick={handleResetPassword}
                      disabled={saving || !newPassword || !confirmPassword}
                      className="flex items-center gap-2 px-6 py-2.5 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50 transition-colors"
                    >
                      {saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                      Đặt lại mật khẩu
                    </button>
                  </div>
                )}

                {/* TAB: Xoá tài khoản */}
                {activeTab === 'danger' && (
                  <div className="max-w-md space-y-5">
                    <h3 className="text-lg font-semibold text-red-600 mb-4">Vùng nguy hiểm</h3>

                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5 shrink-0" />
                        <div>
                          <p className="text-sm font-medium text-red-800">Hành động này không thể hoàn tác!</p>
                          <p className="text-sm text-red-700 mt-1">
                            Xoá tài khoản sẽ xoá vĩnh viễn tất cả dữ liệu liên quan, bao gồm: thông tin cá nhân, lịch sử giao dịch, số dư, và mã giới thiệu.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Nhập email <span className="font-bold text-red-600">{user.email}</span> để xác nhận
                      </label>
                      <input
                        type="text"
                        value={deleteConfirm}
                        onChange={e => setDeleteConfirm(e.target.value)}
                        className="w-full px-4 py-2.5 border border-red-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                        placeholder={user.email}
                      />
                    </div>

                    <button
                      onClick={handleDeleteUser}
                      disabled={saving || deleteConfirm !== user.email}
                      className="flex items-center gap-2 px-6 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors"
                    >
                      {saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                      Xoá tài khoản vĩnh viễn
                    </button>
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="text-center py-12">
            <XCircle className="h-16 w-16 mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 text-lg">Không tìm thấy người dùng</p>
            <button onClick={() => router.push('/dashboard/users')} className="mt-4 text-blue-600 hover:underline">
              Quay lại danh sách
            </button>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
