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
import { FadeInView } from '@/components/ui/fade-in-view';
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
          <Badge className="bg-surface-soft text-vv-success border border-hairline">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Hoàn thành
          </Badge>
        );
      case 'processing':
        return (
          <Badge className="bg-surface-soft text-ink border border-hairline">
            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
            Đang xử lý
          </Badge>
        );
      case 'pending':
        return (
          <Badge className="bg-surface-soft text-vv-warning border border-hairline">
            <Clock className="h-3 w-3 mr-1" />
            Chờ duyệt
          </Badge>
        );
      default:
        return (
          <Badge className="bg-surface-soft text-vv-error border border-hairline">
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
    <div className="min-h-screen bg-canvas text-ink">
      {/* ─── Hero Band ─── */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="down">
            <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1.5 text-body-sm text-vv-textMuted">
              <Link href="/dashboard" className="hover:text-ink">Tổng quan</Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-medium text-ink">Đổi hạt gạo</span>
            </nav>
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <h1 className="text-display-xl text-ink">Đổi hạt gạo</h1>
                <p className="mt-2 text-body-md text-vv-textMuted">Đổi hạt gạo thành tiền thật. Tỷ giá hiện tại: 1 hạt gạo = {withdrawRate.toLocaleString()}đ</p>
              </div>
              <Button asChild variant="pill" size="pill">
                <Link href="/profile">
                  <Settings className="mr-2 h-4 w-4" />
                  Quản lý tài khoản
                </Link>
              </Button>
            </div>
          </FadeInView>
        </div>
      </section>

      {/* ─── 3-col Benefit Grid ─── */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <div className="grid grid-cols-1 overflow-hidden rounded-md border border-hairline bg-canvas shadow-card sm:grid-cols-3">
            {[
              ['Số dư khả dụng', balance.toLocaleString('vi-VN'), 'hạt gạo', 'text-vv-orange'],
              ['Quy đổi VND', (balance * withdrawRate).toLocaleString('vi-VN'), 'đ', 'text-vv-success'],
              ['Tối thiểu rút', minWithdraw.toLocaleString('vi-VN'), 'hạt gạo', 'text-ink'],
            ].map(([label, value, unit, color]) => (
              <div key={label} className="border-b border-hairline-soft p-4 last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0">
                <p className="text-caption text-vv-textMuted uppercase tracking-wide">{label}</p>
                <p className={`mt-1 text-display-sm ${color}`}>{value}</p>
                <p className="mt-0.5 text-body-sm text-vv-textMuted">{unit}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Main Content ─── */}
      <div className="mx-auto max-w-[1280px] px-4 py-section">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* Left Column */}
          <div className="space-y-5">

            {/* Withdrawal Limits Info */}
            {withdrawLimits && (
              <FadeIn direction="up" delay={0.15}>
                <div className="flex items-center gap-3 rounded-md border border-hairline bg-surface-soft p-3 text-body-sm">
                  <Info className="h-4 w-4 text-ink flex-shrink-0" />
                  <div className="flex-1">
                    <span className="text-ink">
                      Hạn mức rút: <strong>{(withdrawLimits.dailyUsed || 0).toLocaleString('vi-VN')}</strong>/{(withdrawLimits.dailyLimit || 0).toLocaleString('vi-VN')} hạt gạo/ngày
                      {withdrawLimits.monthlyLimit > 0 && (
                        <> • <strong>{(withdrawLimits.monthlyUsed || 0).toLocaleString('vi-VN')}</strong>/{(withdrawLimits.monthlyLimit || 0).toLocaleString('vi-VN')} hạt gạo/tháng</>
                      )}
                    </span>
                  </div>
                  <Shield className="h-4 w-4 text-vv-textMuted flex-shrink-0" />
                </div>
              </FadeIn>
            )}

            {/* Amount Input Card */}
            <FadeIn direction="up" delay={0.2}>
              <Card className="rounded-md border-hairline shadow-card">
                <CardHeader className="border-b border-hairline-soft">
                  <CardTitle className="flex items-center gap-2 text-title-md text-ink">
                    <Coins className="h-5 w-5 text-vv-orange" />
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
                        className="h-14 rounded-sm border-hairline bg-canvas text-center text-display-sm font-bold focus:border-ink"
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-vv-textMuted text-body-sm">hạt gạo</span>
                    </div>
                  </div>

                  {numAmount >= minWithdraw && (
                    <div className="rounded-md border border-hairline bg-surface-soft p-4 text-center">
                      <p className="text-body-sm text-vv-textMuted mb-1">Bạn sẽ nhận về</p>
                      <p className="text-display-md text-vv-success">
                        {(numAmount * withdrawRate).toLocaleString('vi-VN')}đ
                      </p>
                    </div>
                  )}

                  {balance < minWithdraw && (
                    <div className="flex items-center gap-3 rounded-md border border-hairline bg-surface-soft p-4">
                      <AlertTriangle className="h-5 w-5 text-vv-warning flex-shrink-0" />
                      <p className="text-body-sm text-ink">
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
                        variant={numAmount === quickAmount ? 'primary' : 'outline'}
                        size="sm"
                        onClick={() => setAmount(quickAmount.toString())}
                      >
                        {formatXu(quickAmount)}
                      </Button>
                    ))}
                    {balance >= minWithdraw && (
                      <Button
                        type="button"
                        variant={numAmount === balance ? 'primary' : 'outline'}
                        size="sm"
                        onClick={() => setAmount(balance.toString())}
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
              <Card className="rounded-md border-hairline shadow-card">
                <CardHeader className="border-b border-hairline-soft">
                  <CardTitle className="flex items-center gap-2 text-title-md text-ink">
                    <CreditCard className="h-5 w-5 text-vv-orange" />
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
                        className={`relative flex items-center gap-3 rounded-md border p-4 text-left transition-all ${
                          method === m.value
                            ? 'border-vv-orange bg-surface-soft'
                            : 'border-hairline bg-canvas hover:border-hairline'
                        }`}
                      >
                        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-hairline bg-canvas ${
                          method === m.value ? 'text-vv-orange' : 'text-vv-textMuted'
                        }`}>
                          {m.icon}
                        </div>
                        <span className={`text-title-md ${method === m.value ? 'text-vv-orange' : 'text-ink'}`}>
                          {m.shortLabel}
                        </span>
                        {method === m.value && (
                          <div className="absolute top-3 right-3">
                            <CheckCircle2 className="h-5 w-5 text-vv-orange" />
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
              <Card className="rounded-md border-hairline shadow-card">
                  <CardHeader className="border-b border-hairline-soft flex flex-row items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-title-md text-ink">
                      <Building2 className="h-5 w-5 text-vv-orange" />
                      Chọn tài khoản
                    </CardTitle>
                    <Link href="/profile" className="text-body-sm text-vv-orange hover:text-vv-orangeHover font-medium flex items-center gap-1">
                      <Settings className="h-4 w-4" />
                      Quản lý
                    </Link>
                  </CardHeader>
                  <CardContent className="pt-6">
                    {loadingBankAccounts ? (
                      <div className="flex justify-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin text-vv-orange" />
                      </div>
                    ) : bankAccounts.length === 0 ? (
                      <div className="text-center py-8">
                        <div className="h-16 w-16 bg-surface-strong rounded-full flex items-center justify-center mx-auto mb-4">
                          <CreditCard className="h-8 w-8 text-vv-textMuted" />
                        </div>
                        <p className="text-ink font-medium">Chưa có tài khoản ngân hàng</p>
                        <Link href="/profile">
                          <Button variant="primary" size="sm" className="mt-4">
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
                            className={`w-full rounded-md border p-4 text-left transition-all ${
                              selectedBankAccountId === account.bankAccountId
                                ? 'border-vv-orange bg-surface-soft'
                                : 'border-hairline bg-canvas hover:border-hairline'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                {account.bankLogo ? (
                                  <img src={account.bankLogo} alt={account.bankShortName} className="w-12 h-12 object-contain rounded-sm bg-canvas p-1 border border-hairline" />
                                ) : (
                                  <div className="w-12 h-12 bg-surface-strong rounded-sm flex items-center justify-center">
                                    <Building2 className="h-6 w-6 text-vv-textMuted" />
                                  </div>
                                )}
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-title-md text-ink">{account.bankShortName}</span>
                                    {account.isDefault && (
                                      <span className="px-2 py-0.5 bg-surface-soft text-vv-orange text-caption font-medium rounded-full">
                                        Mặc định
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-body-sm text-vv-textMuted font-mono">{account.accountNumber}</p>
                                </div>
                              </div>
                              {selectedBankAccountId === account.bankAccountId && (
                                <CheckCircle2 className="h-6 w-6 text-vv-orange" />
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
                          className={`w-full rounded-md border border-dashed p-4 text-left transition-all ${
                            useManualInput
                              ? 'border-vv-orange bg-surface-soft'
                              : 'border-hairline bg-canvas hover:border-border-strong'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-canvas rounded-sm flex items-center justify-center border border-hairline">
                              <Plus className="h-6 w-6 text-vv-textMuted" />
                            </div>
                            <span className="text-body-md text-vv-textMuted">Nhập thông tin khác</span>
                          </div>
                        </button>
                      </div>
                    )}

                    {useManualInput && (
                      <div className="mt-6 pt-6 border-t border-hairline-soft space-y-4">
                        {withdrawalMethods[0].fields.map((field) => (
                          <div key={field.name}>
                            <label className="block text-caption text-vv-textMuted mb-2">
                              {field.label} <span className="text-vv-error">*</span>
                            </label>
                            <Input
                              type="text"
                              className="h-12 rounded-sm border-hairline focus:border-ink"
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
                <Card className="rounded-md border-hairline shadow-card">
                  <CardHeader className="border-b border-hairline-soft">
                    <CardTitle className="flex items-center gap-2 text-title-md text-ink">
                      <Smartphone className="h-5 w-5 text-vv-orange" />
                      Thông tin MoMo
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-6 space-y-4">
                    {selectedMethod.fields.map((field) => (
                      <div key={field.name}>
                        <label className="block text-caption text-vv-textMuted mb-2">
                          {field.label} <span className="text-vv-error">*</span>
                        </label>
                        {field.type === 'select' && field.options ? (
                          <select
                            aria-label={field.label}
                            className="h-12 w-full rounded-sm border border-hairline bg-canvas px-3 focus:border-ink text-body-md text-ink"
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
                            className="h-12 rounded-sm border-hairline focus:border-ink"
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
                variant="primary"
                size="md"
                onClick={handleSubmit}
                disabled={!canWithdraw || mutation.isPending}
                className="w-full"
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
              <Card className="sticky top-4 rounded-md border-hairline shadow-card">
                <CardHeader className="border-b border-hairline-soft">
                  <CardTitle className="flex items-center gap-2 text-title-md text-ink">
                    <History className="h-5 w-5 text-vv-orange" />
                    Lịch sử rút hạt gạo
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                  {loadingHistory ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="h-8 w-8 animate-spin text-vv-orange" />
                    </div>
                  ) : Array.isArray(withdrawals) && withdrawals.length > 0 ? (
                    <div className="max-h-[560px] space-y-2 overflow-y-auto">
                      {withdrawals.slice(0, 10).map((w) => {
                        const xuAmount = Number(w.amount) / withdrawRate;
                        const vndAmount = Number(w.amount);
                        return (
                        <div
                          key={w.withdrawalId}
                          className="rounded-md border border-hairline bg-canvas p-3 transition hover:border-border-strong"
                        >
                          <div className="flex justify-between items-start">
                            <div className="flex items-center gap-3">
                              <div className="flex h-8 w-8 items-center justify-center rounded-sm border border-hairline bg-surface-soft">
                                <Building2 className={`h-5 w-5 ${
                                  w.status === 'completed' ? 'text-vv-success' :
                                  w.status === 'pending' ? 'text-vv-warning' :
                                  w.status === 'processing' ? 'text-ink' : 'text-vv-error'
                                }`} />
                              </div>
                              <div>
                                <p className="text-title-md text-ink">{formatXu(xuAmount)}</p>
                                <p className="text-body-sm text-vv-textMuted">
                                  {new Date(w.requestedAt).toLocaleDateString('vi-VN', {
                                    day: '2-digit',
                                    month: '2-digit',
                                    year: 'numeric',
                                  })}
                                </p>
                              </div>
                            </div>
                          </div>
                          <div className="mt-3 flex items-center justify-between border-t border-hairline-soft pt-3">
                            {getStatusBadge(w.status)}
                            <span className="text-title-md text-vv-success">
                              {vndAmount.toLocaleString('vi-VN')}đ
                            </span>
                          </div>
                        </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="py-10 text-center">
                      <CreditCard className="mx-auto mb-4 h-8 w-8 text-vv-textMuted" />
                      <p className="text-title-md text-ink">Chưa có lịch sử rút hạt gạo</p>
                      <p className="mt-1 text-body-sm text-vv-textMuted">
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
        <div className="fixed inset-0 bg-scrim z-50 flex items-center justify-center p-4">
          <div className="bg-canvas rounded-md border border-hairline shadow-card w-full max-w-sm p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="h-12 w-12 bg-surface-soft rounded-full flex items-center justify-center">
                <Shield className="h-6 w-6 text-vv-orange" />
              </div>
              <div>
                <h3 className="text-title-md text-ink">Xác thực OTP</h3>
                <p className="text-body-sm text-vv-textMuted">Nhập mã OTP đã gửi qua Telegram</p>
              </div>
            </div>

            <div className="space-y-4">
              <Input
                type="text"
                value={otpCode}
                onChange={e => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Nhập mã 6 số"
                className="text-center text-display-sm tracking-[0.5em] font-bold h-14 border-hairline rounded-sm"
                maxLength={6}
                autoFocus
              />

              <Button
                variant="primary"
                size="md"
                onClick={handleVerifyOtp}
                disabled={otpVerifying || otpCode.length < 6}
                className="w-full"
              >
                {otpVerifying ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Shield className="h-4 w-4 mr-2" />}
                Xác nhận
              </Button>

              <div className="flex items-center justify-between">
                <button
                  onClick={handleRequestOtp}
                  disabled={otpSending}
                  className="text-body-sm text-vv-orange hover:text-vv-orangeHover font-medium disabled:opacity-50"
                >
                  {otpSending ? 'Đang gửi...' : 'Gửi lại mã'}
                </button>
                <button
                  onClick={() => { setShowOtp(false); setOtpCode(''); setPendingWithdrawalId(null); }}
                  className="text-body-sm text-vv-textMuted hover:text-ink"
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

