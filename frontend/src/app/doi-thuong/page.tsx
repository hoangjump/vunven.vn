'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/lib/store';
import api, { coinsService, CoinBalance, withdrawalService } from '@/lib/api';
import { WithdrawalMethod, WithdrawalRequest } from '@/types';
import toast from 'react-hot-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import FadeIn from '@/components/animata/effects/fade-in';
import {
  Building2,
  Smartphone,
  AlertTriangle,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowRight,
  History,
  CreditCard,
  Settings,
  Plus,
  Coins,
  Shield,
  Info,
  ChevronRight,
} from 'lucide-react';

// Interface cho tài khoản ngân hàng
interface BankAccount {
  bankAccountId: number;
  bankCode: string;
  bankName: string;
  bankShortName: string;
  bankLogo: string | null;
  accountNumber: string;
  accountHolderName: string;
  isDefault: boolean;
  isVerified: boolean;
}

const MIN_WITHDRAWAL = 1000;
const QUICK_AMOUNTS = [1000, 2000, 5000, 10000, 20000, 50000];

const formatXu = (amount: number) => `${amount.toLocaleString('vi-VN')} hạt gạo`;

const withdrawalMethods: {
  value: WithdrawalMethod;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
  fields: { name: string; label: string; placeholder: string; type?: 'text' | 'select'; options?: string[] }[];
}[] = [
  {
    value: 'bank_transfer',
    label: 'Chuyển khoản ngân hàng',
    shortLabel: 'Ngân hàng',
    icon: <Building2 className="h-5 w-5" />,
    fields: [
      { name: 'bank_name', label: 'Tên ngân hàng', placeholder: 'VD: Vietcombank' },
      { name: 'account_number', label: 'Số tài khoản', placeholder: 'VD: 1234567890' },
      { name: 'account_name', label: 'Tên chủ tài khoản', placeholder: 'VD: NGUYEN VAN A' },
    ],
  },
  {
    value: 'ewallet',
    label: 'Ví MoMo',
    shortLabel: 'Ví MoMo',
    icon: <Smartphone className="h-5 w-5" />,
    fields: [
      { name: 'phone_number', label: 'Số điện thoại MoMo', placeholder: 'VD: 0912345678' },
      { name: 'account_name', label: 'Tên tài khoản', placeholder: 'VD: NGUYEN VAN A' },
    ],
  },
];

async function getWithdrawalHistory() {
  const response = await api.get('/withdrawal/history');
  return response.data?.data?.data || response.data?.data || response.data || [];
}

async function getBankAccounts(): Promise<BankAccount[]> {
  const response = await api.get('/bank-accounts');
  return response.data?.data || response.data || [];
}

export default function WithdrawalPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, refreshUser } = useAuthStore();

  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<WithdrawalMethod>('bank_transfer');
  const [accountDetails, setAccountDetails] = useState<Record<string, string>>({});
  const [selectedBankAccountId, setSelectedBankAccountId] = useState<number | null>(null);
  const [useManualInput, setUseManualInput] = useState(false);

  // OTP verification state
  const [showOtp, setShowOtp] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [pendingWithdrawalId, setPendingWithdrawalId] = useState<number | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  const { data: coinBalance } = useQuery<CoinBalance>({
    queryKey: ['coinBalance'],
    queryFn: () => coinsService.getBalance(),
    enabled: isAuthenticated,
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
  });

  const { data: withdrawals = [], isLoading: loadingHistory } = useQuery<WithdrawalRequest[]>({
    queryKey: ['withdrawals'],
    queryFn: getWithdrawalHistory,
    enabled: isAuthenticated,
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
  });

  const { data: bankAccounts = [], isLoading: loadingBankAccounts } = useQuery<BankAccount[]>({
    queryKey: ['bankAccounts'],
    queryFn: getBankAccounts,
    enabled: isAuthenticated,
  });

  const { data: withdrawLimits } = useQuery({
    queryKey: ['withdrawLimits'],
    queryFn: async () => {
      const res = await withdrawalService.getMyLimits();
      return res.data || null;
    },
    enabled: isAuthenticated,
  });

  useEffect(() => {
    if (bankAccounts.length > 0 && method === 'bank_transfer' && !selectedBankAccountId) {
      const defaultAccount = bankAccounts.find(a => a.isDefault);
      if (defaultAccount) {
        setSelectedBankAccountId(defaultAccount.bankAccountId);
      }
    }
  }, [bankAccounts, method, selectedBankAccountId]);

  const mutation = useMutation({
    mutationFn: (data: { coins: number; method: 'bank' | 'momo'; bankAccountId?: number; momoPhone?: string; momoName?: string }) => 
      coinsService.withdraw(data),
    onSuccess: (result) => {
      toast.success(`Rút ${result.coinsDeducted.toLocaleString('vi-VN')} hạt gạo = ${result.vndAmount.toLocaleString('vi-VN')} đ thành công!`);
      queryClient.invalidateQueries({ queryKey: ['withdrawals'] });
      queryClient.invalidateQueries({ queryKey: ['coinBalance'] });
      refreshUser();
      setAmount('');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Có lỗi xảy ra khi gửi yêu cầu');
    },
  });

  const selectedMethod = withdrawalMethods.find((m) => m.value === method);
  const numAmount = Number(amount) || 0;
  const balance = coinBalance?.coinBalance || 0;
  const minWithdraw = coinBalance?.config?.minWithdrawCoins || MIN_WITHDRAWAL;
  const withdrawRate = coinBalance?.config?.withdrawRate || 10;
  
  const bankTransferValid = method === 'bank_transfer' && (
    selectedBankAccountId || 
    (useManualInput && accountDetails['bank_name'] && accountDetails['account_number'] && accountDetails['account_name'])
  );
  const ewalletValid = method === 'ewallet' && selectedMethod?.fields.every((f) => accountDetails[f.name]?.trim());
  const canWithdraw = numAmount >= minWithdraw && numAmount <= balance && (bankTransferValid || ewalletValid);

  const handleSubmit = () => {
    if (!canWithdraw) return;
    const coinMethod: 'bank' | 'momo' | 'zalopay' = 
      method === 'bank_transfer' ? 'bank' : 'momo';
    mutation.mutate({
      coins: numAmount,
      method: coinMethod,
      bankAccountId: selectedBankAccountId || undefined,      ...(method === 'ewallet' ? {
        momoPhone: accountDetails['phone_number'],
        momoName: accountDetails['account_name'],
      } : {}),    });
  };

  const handleRequestOtp = async () => {
    try {
      setOtpSending(true);
      await withdrawalService.requestOtp();
      toast.success('Mã OTP đã được gửi qua Telegram');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Không thể gửi OTP');
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpCode || !pendingWithdrawalId) return;
    try {
      setOtpVerifying(true);
      await withdrawalService.verifyOtp(otpCode, pendingWithdrawalId);
      toast.success('Xác thực OTP thành công! Yêu cầu đổi thưởng đang được xử lý.');
      setShowOtp(false);
      setOtpCode('');
      setPendingWithdrawalId(null);
      queryClient.invalidateQueries({ queryKey: ['withdrawals'] });
      queryClient.invalidateQueries({ queryKey: ['coinBalance'] });
      refreshUser();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Mã OTP không đúng');
    } finally {
      setOtpVerifying(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return (
          <Badge className="bg-green-100 text-green-700 border border-green-200">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Hoàn thành
          </Badge>
        );
      case 'processing':
        return (
          <Badge className="bg-blue-100 text-blue-700 border border-blue-200">
            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
            Đang xử lý
          </Badge>
        );
      case 'pending':
        return (
          <Badge className="bg-yellow-100 text-yellow-700 border border-yellow-200">
            <Clock className="h-3 w-3 mr-1" />
            Chờ duyệt
          </Badge>
        );
      default:
        return (
          <Badge className="bg-red-100 text-red-700 border border-red-200">
            <XCircle className="h-3 w-3 mr-1" />
            Từ chối
          </Badge>
        );
    }
  };

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className="container max-w-7xl px-4 py-5 md:px-6 md:py-8">
      <FadeIn direction="down" duration={0.5}>
        <div className="mb-5">
          <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1.5 text-sm text-muted-foreground">
            <Link href="/dashboard" className="hover:text-foreground">Tổng quan</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-foreground">Đổi hạt gạo</span>
          </nav>
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-950 md:text-3xl">Đổi hạt gạo</h1>
              <p className="mt-1 text-sm text-muted-foreground">Đổi hạt gạo thành tiền thật. Tỷ giá hiện tại: 1 hạt gạo = {withdrawRate.toLocaleString()}đ</p>
            </div>
            <Button asChild variant="outline" size="sm" className="h-10 rounded-xl">
              <Link href="/profile">
                <Settings className="mr-2 h-4 w-4" />
                Quản lý tài khoản
              </Link>
            </Button>
          </div>
        </div>
      </FadeIn>

      <div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* Left Column */}
          <div className="space-y-5">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm sm:grid-cols-3">
              {[
                ['Số dư khả dụng', balance.toLocaleString('vi-VN'), 'hạt gạo', 'text-orange-600'],
                ['Quy đổi VND', (balance * withdrawRate).toLocaleString('vi-VN'), 'đ', 'text-green-600'],
                ['Tối thiểu rút', minWithdraw.toLocaleString('vi-VN'), 'hạt gạo', 'text-gray-950'],
              ].map(([label, value, unit, color]) => (
                <div key={label} className="border-b border-gray-100 p-4 last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0">
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
                  <p className={`mt-1 text-2xl font-bold ${color}`}>{value}</p>
                  <p className="mt-0.5 text-xs text-gray-400">{unit}</p>
                </div>
              ))}
            </div>

            {/* Withdrawal Limits Info */}
            {withdrawLimits && (
              <FadeIn direction="up" delay={0.15}>
                <div className="flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-sm">
                  <Info className="h-4 w-4 text-blue-500 flex-shrink-0" />
                  <div className="flex-1">
                    <span className="text-blue-800">
                      Hạn mức rút: <strong>{(withdrawLimits.dailyUsed || 0).toLocaleString('vi-VN')}</strong>/{(withdrawLimits.dailyLimit || 0).toLocaleString('vi-VN')} hạt gạo/ngày
                      {withdrawLimits.monthlyLimit > 0 && (
                        <> • <strong>{(withdrawLimits.monthlyUsed || 0).toLocaleString('vi-VN')}</strong>/{(withdrawLimits.monthlyLimit || 0).toLocaleString('vi-VN')} hạt gạo/tháng</>
                      )}
                    </span>
                  </div>
                  <Shield className="h-4 w-4 text-blue-400 flex-shrink-0" />
                </div>
              </FadeIn>
            )}

            {/* Amount Input Card */}
            <FadeIn direction="up" delay={0.2}>
              <Card className="rounded-xl border-gray-200 shadow-sm">
                <CardHeader className="border-b border-gray-100">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Coins className="h-5 w-5 text-orange-500" />
                    Số hạt gạo muốn rút
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6 space-y-6">
                  <div className="flex gap-3">
                    <div className="flex-1 relative">
                      <Input
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="Nhập số hạt gạo"
                        min={minWithdraw}
                        max={balance}
                        className="h-14 rounded-xl border-gray-200 bg-white text-center text-2xl font-bold focus:border-orange-400"
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">hạt gạo</span>
                    </div>
                  </div>

                  {numAmount >= minWithdraw && (
                    <div className="rounded-xl border border-green-100 bg-green-50 p-4 text-center">
                      <p className="text-sm text-green-600 mb-1">Bạn sẽ nhận về</p>
                      <p className="text-3xl font-bold text-green-700">
                        {(numAmount * withdrawRate).toLocaleString('vi-VN')}đ
                      </p>
                    </div>
                  )}

                  {balance < minWithdraw && (
                    <div className="flex items-center gap-3 rounded-xl border border-yellow-200 bg-yellow-50 p-4">
                      <AlertTriangle className="h-5 w-5 text-yellow-600 flex-shrink-0" />
                      <p className="text-sm text-yellow-700">
                        Tối thiểu để rút là {formatXu(minWithdraw)}. Tiếp tục mua sắm để tích lũy thêm!
                      </p>
                    </div>
                  )}

                  {/* Quick Amount */}
                  <div className="flex flex-wrap gap-2">
                    {QUICK_AMOUNTS.filter(a => a >= minWithdraw && a <= balance).map((quickAmount) => (
                      <Button
                        key={quickAmount}
                        type="button"
                        variant={numAmount === quickAmount ? 'default' : 'outline'}
                        onClick={() => setAmount(quickAmount.toString())}
                        className={numAmount === quickAmount 
                          ? 'bg-orange-500 hover:bg-orange-600' 
                          : 'border-gray-200 text-orange-600 hover:bg-orange-50'}
                      >
                        {formatXu(quickAmount)}
                      </Button>
                    ))}
                    {balance >= minWithdraw && (
                      <Button
                        type="button"
                        variant={numAmount === balance ? 'default' : 'outline'}
                        onClick={() => setAmount(balance.toString())}
                        className={numAmount === balance 
                          ? 'bg-orange-500 hover:bg-orange-600' 
                          : 'border-gray-200 text-orange-600 hover:bg-orange-50'}
                      >
                        Tất cả
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </FadeIn>

            {/* Payment Method */}
            <FadeIn direction="up" delay={0.3}>
              <Card className="rounded-xl border-gray-200 shadow-sm">
                <CardHeader className="border-b border-gray-100">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <CreditCard className="h-5 w-5 text-orange-500" />
                    Phương thức nhận tiền
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6">
                  <div className="grid grid-cols-2 gap-4">
                    {withdrawalMethods.map((m) => (
                      <button
                        key={m.value}
                        type="button"
                        onClick={() => setMethod(m.value)}
                          className={`relative flex items-center gap-3 rounded-xl border p-4 text-left transition-all hover:border-gray-300 ${
                            method === m.value
                            ? 'border-orange-300 bg-orange-50'
                            : 'border-gray-200 bg-gray-50 hover:border-gray-300'
                        }`}
                      >
                        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                          method === m.value ? 'bg-white text-orange-600' : 'bg-white text-gray-500'
                        }`}>
                          {m.icon}
                        </div>
                        <span className={`font-semibold ${method === m.value ? 'text-orange-600' : 'text-gray-700'}`}>
                          {m.shortLabel}
                        </span>
                        {method === m.value && (
                          <div className="absolute top-3 right-3">
                            <CheckCircle2 className="h-5 w-5 text-orange-500" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </FadeIn>

            {/* Bank Account Selection */}
            {method === 'bank_transfer' && (
              <FadeIn direction="up" delay={0.35}>
              <Card className="rounded-xl border-gray-200 shadow-sm">
                  <CardHeader className="border-b border-gray-100 flex flex-row items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Building2 className="h-5 w-5 text-orange-500" />
                      Chọn tài khoản
                    </CardTitle>
                    <Link href="/profile" className="text-sm text-orange-500 hover:text-orange-600 font-medium flex items-center gap-1">
                      <Settings className="h-4 w-4" />
                      Quản lý
                    </Link>
                  </CardHeader>
                  <CardContent className="pt-6">
                    {loadingBankAccounts ? (
                      <div className="flex justify-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
                      </div>
                    ) : bankAccounts.length === 0 ? (
                      <div className="text-center py-8">
                        <div className="h-16 w-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                          <CreditCard className="h-8 w-8 text-gray-400" />
                        </div>
                        <p className="text-gray-500 font-medium">Chưa có tài khoản ngân hàng</p>
                        <Link href="/profile">
                          <Button className="mt-4 bg-orange-500 hover:bg-orange-600">
                            <Plus className="h-4 w-4 mr-2" />
                            Thêm tài khoản
                          </Button>
                        </Link>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {bankAccounts.map((account) => (
                          <button
                            key={account.bankAccountId}
                            type="button"
                            onClick={() => {
                              setSelectedBankAccountId(account.bankAccountId);
                              setUseManualInput(false);
                            }}
                            className={`w-full rounded-xl border p-4 text-left transition-all hover:border-gray-300 ${
                              selectedBankAccountId === account.bankAccountId
                                ? 'border-orange-300 bg-orange-50'
                                : 'border-gray-200 bg-gray-50 hover:border-gray-300'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                {account.bankLogo ? (
                                  <img src={account.bankLogo} alt={account.bankShortName} className="w-12 h-12 object-contain rounded-lg bg-white p-1 border" />
                                ) : (
                                  <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                                    <Building2 className="h-6 w-6 text-gray-400" />
                                  </div>
                                )}
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-semibold text-gray-900">{account.bankShortName}</span>
                                    {account.isDefault && (
                                      <span className="px-2 py-0.5 bg-orange-100 text-orange-600 text-xs font-medium rounded">
                                        Mặc định
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-sm text-gray-500 font-mono">{account.accountNumber}</p>
                                </div>
                              </div>
                              {selectedBankAccountId === account.bankAccountId && (
                                <CheckCircle2 className="h-6 w-6 text-orange-500" />
                              )}
                            </div>
                          </button>
                        ))}

                        <button
                          type="button"
                          onClick={() => {
                            setUseManualInput(true);
                            setSelectedBankAccountId(null);
                          }}
                          className={`w-full rounded-xl border border-dashed p-4 text-left transition-all ${
                            useManualInput
                              ? 'border-orange-300 bg-orange-50'
                              : 'border-gray-300 bg-gray-50 hover:border-gray-400'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center border">
                              <Plus className="h-6 w-6 text-gray-400" />
                            </div>
                            <span className="font-medium text-gray-600">Nhập thông tin khác</span>
                          </div>
                        </button>
                      </div>
                    )}

                    {useManualInput && (
                      <div className="mt-6 pt-6 border-t border-gray-200 space-y-4">
                        {withdrawalMethods[0].fields.map((field) => (
                          <div key={field.name}>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              {field.label} <span className="text-red-500">*</span>
                            </label>
                            <Input
                              type="text"
                              className="h-12 rounded-xl border-gray-200 focus:border-orange-400"
                              placeholder={field.placeholder}
                              value={accountDetails[field.name] || ''}
                              onChange={(e) =>
                                setAccountDetails({
                                  ...accountDetails,
                                  [field.name]: e.target.value,
                                })
                              }
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </FadeIn>
            )}

            {/* E-wallet fields */}
            {method === 'ewallet' && selectedMethod && (
              <FadeIn direction="up" delay={0.35}>
                <Card className="rounded-xl border-gray-200 shadow-sm">
                  <CardHeader className="border-b border-gray-100">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Smartphone className="h-5 w-5 text-orange-500" />
                      Thông tin MoMo
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-6 space-y-4">
                    {selectedMethod.fields.map((field) => (
                      <div key={field.name}>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {field.label} <span className="text-red-500">*</span>
                        </label>
                        {field.type === 'select' && field.options ? (
                          <select
                            aria-label={field.label}
                            className="h-12 w-full rounded-xl border border-gray-200 bg-white px-3 focus:border-orange-400"
                            value={accountDetails[field.name] || ''}
                            onChange={(e) =>
                              setAccountDetails({
                                ...accountDetails,
                                [field.name]: e.target.value,
                              })
                            }
                          >
                            <option value="">{field.placeholder}</option>
                            {field.options.map((opt) => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </select>
                        ) : (
                          <Input
                            type="text"
                            className="h-12 rounded-xl border-gray-200 focus:border-orange-400"
                            placeholder={field.placeholder}
                            value={accountDetails[field.name] || ''}
                            onChange={(e) =>
                              setAccountDetails({
                                ...accountDetails,
                                [field.name]: e.target.value,
                              })
                            }
                          />
                        )}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </FadeIn>
            )}

            {/* Submit Button */}
            <FadeIn direction="up" delay={0.4}>
              <Button
                type="button"
                onClick={handleSubmit}
                disabled={!canWithdraw || mutation.isPending}
                className="h-12 w-full rounded-xl bg-orange-500 text-base font-semibold hover:bg-orange-600 disabled:opacity-50"
              >
                {mutation.isPending ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    Đang xử lý...
                  </>
                ) : (
                  <>
                    Gửi yêu cầu rút hạt gạo
                    <ArrowRight className="h-5 w-5 ml-2" />
                  </>
                )}
              </Button>
            </FadeIn>
          </div>

          {/* Right Column - History */}
          <div className="lg:col-span-1">
            <FadeIn direction="left" delay={0.4}>
              <Card className="sticky top-4 rounded-xl border-gray-200 shadow-sm">
                <CardHeader className="border-b border-gray-100">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <History className="h-5 w-5 text-orange-500" />
                    Lịch sử rút hạt gạo
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                  {loadingHistory ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
                    </div>
                  ) : Array.isArray(withdrawals) && withdrawals.length > 0 ? (
                    <div className="max-h-[560px] space-y-2 overflow-y-auto">
                      {withdrawals.slice(0, 10).map((w) => {
                        const xuAmount = Number(w.amount) / withdrawRate;
                        const vndAmount = Number(w.amount);
                        return (
                        <div
                          key={w.withdrawalId}
	                          className="rounded-xl border border-gray-200 bg-gray-50 p-3 transition hover:border-gray-300"
                        >
                          <div className="flex justify-between items-start">
                            <div className="flex items-center gap-3">
	                              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white">
	                                <Building2 className={`h-5 w-5 ${
	                                  w.status === 'completed' ? 'text-green-500' :
	                                  w.status === 'pending' ? 'text-yellow-500' :
                                  w.status === 'processing' ? 'text-blue-500' : 'text-red-500'
                                }`} />
                              </div>
                              <div>
                                <p className="font-semibold text-gray-900">{formatXu(xuAmount)}</p>
                                <p className="text-xs text-gray-500">
                                  {new Date(w.requestedAt).toLocaleDateString('vi-VN', {
                                    day: '2-digit',
                                    month: '2-digit',
                                    year: 'numeric',
                                  })}
                                </p>
                              </div>
                            </div>
                          </div>
	                          <div className="mt-3 flex items-center justify-between border-t border-gray-200 pt-3">
                            {getStatusBadge(w.status)}
                            <span className="font-bold text-green-600">
                              {vndAmount.toLocaleString('vi-VN')}đ
                            </span>
                          </div>
                        </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="py-10 text-center">
                      <CreditCard className="mx-auto mb-4 h-8 w-8 text-gray-400" />
                      <p className="font-medium text-gray-600">Chưa có lịch sử rút hạt gạo</p>
                      <p className="mt-1 text-sm text-gray-400">
                        Yêu cầu rút hạt gạo sẽ hiển thị tại đây
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </FadeIn>
          </div>
        </div>
      </div>

      {/* OTP Verification Modal */}
      {showOtp && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="h-12 w-12 bg-orange-100 rounded-full flex items-center justify-center">
                <Shield className="h-6 w-6 text-orange-500" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900">Xác thực OTP</h3>
                <p className="text-sm text-gray-500">Nhập mã OTP đã gửi qua Telegram</p>
              </div>
            </div>

            <div className="space-y-4">
              <Input
                type="text"
                value={otpCode}
                onChange={e => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Nhập mã 6 số"
                className="text-center text-2xl tracking-[0.5em] font-bold h-14"
                maxLength={6}
                autoFocus
              />

              <Button
                onClick={handleVerifyOtp}
                disabled={otpVerifying || otpCode.length < 6}
                className="w-full bg-orange-500 hover:bg-orange-600 h-12"
              >
                {otpVerifying ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Shield className="h-4 w-4 mr-2" />}
                Xác nhận
              </Button>

              <div className="flex items-center justify-between">
                <button
                  onClick={handleRequestOtp}
                  disabled={otpSending}
                  className="text-sm text-orange-500 hover:text-orange-600 font-medium disabled:opacity-50"
                >
                  {otpSending ? 'Đang gửi...' : 'Gửi lại mã'}
                </button>
                <button
                  onClick={() => { setShowOtp(false); setOtpCode(''); setPendingWithdrawalId(null); }}
                  className="text-sm text-gray-500 hover:text-gray-700"
                >
                  Huỷ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
