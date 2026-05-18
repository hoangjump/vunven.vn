'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/lib/store';
import { coinsService, CoinBalance, withdrawalService } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { FadeInView } from '@/components/ui/fade-in-view';
import {
  Loader2,
  ArrowRight,
  Building2,
  Smartphone,
  CheckCircle2,
  AlertTriangle,
  Shield,
} from 'lucide-react';
import toast from 'react-hot-toast';

const QUICK_AMOUNTS = [1000, 2000, 5000, 10000, 20000, 50000];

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

async function getBankAccounts(): Promise<BankAccount[]> {
  const { default: api } = await import('@/lib/api');
  const response = await api.get('/bank-accounts');
  return response.data?.data || response.data || [];
}

export default function WithdrawPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, refreshUser } = useAuthStore();

  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<'bank' | 'momo'>('bank');
  const [selectedBankAccountId, setSelectedBankAccountId] = useState<number | null>(null);
  const [momoPhone, setMomoPhone] = useState('');
  const [momoName, setMomoName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login?redirect=/withdraw');
    }
  }, [isAuthenticated, router]);

  const { data: coinBalance } = useQuery<CoinBalance>({
    queryKey: ['coinBalance'],
    queryFn: () => coinsService.getBalance(),
    enabled: isAuthenticated,
    refetchInterval: 15000,
  });

  const { data: bankAccounts = [], isLoading: loadingBanks } = useQuery<BankAccount[]>({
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
    if (bankAccounts.length > 0 && !selectedBankAccountId) {
      const defaultAccount = bankAccounts.find(a => a.isDefault);
      if (defaultAccount) {
        setSelectedBankAccountId(defaultAccount.bankAccountId);
      }
    }
  }, [bankAccounts, selectedBankAccountId]);

  const balance = coinBalance?.coinBalance || 0;
  const minWithdraw = coinBalance?.config?.minWithdrawCoins || 1000;
  const withdrawRate = coinBalance?.config?.withdrawRate || 10;
  const numAmount = Number(amount) || 0;
  const vndAmount = numAmount * withdrawRate;

  const canWithdraw =
    numAmount >= minWithdraw &&
    numAmount <= balance &&
    (method === 'bank' ? !!selectedBankAccountId : (!!momoPhone && !!momoName));

  const mutation = useMutation({
    mutationFn: (data: { coins: number; method: 'bank' | 'momo'; bankAccountId?: number; momoPhone?: string; momoName?: string }) =>
      coinsService.withdraw(data),
    onSuccess: (result) => {
      toast.success(`Rút ${result.coinsDeducted.toLocaleString('vi-VN')} hạt gạo = ${result.vndAmount.toLocaleString('vi-VN')}đ thành công!`);
      queryClient.invalidateQueries({ queryKey: ['coinBalance'] });
      refreshUser();
      setAmount('');
    },
    onError: (err: Error) => {
      setError(err.message || 'Có lỗi xảy ra');
    },
  });

  const handleSubmit = () => {
    if (!canWithdraw) return;
    setError('');
    mutation.mutate({
      coins: numAmount,
      method,
      bankAccountId: method === 'bank' ? (selectedBankAccountId || undefined) : undefined,
      momoPhone: method === 'momo' ? momoPhone : undefined,
      momoName: method === 'momo' ? momoName : undefined,
    });
  };

  if (!isAuthenticated || !user) return null;

  return (
    <div className="min-h-screen bg-canvas py-8">
      <div className="max-w-[480px] mx-auto px-4 space-y-6">
        <FadeInView>
          {/* Header */}
          <div className="text-center">
            <h1 className="text-display-md text-ink">Rút hạt gạo</h1>
            <p className="text-body-sm text-vv-textMuted mt-1">
              Đổi hạt gạo thành tiền thật • 1 hạt gạo = {withdrawRate.toLocaleString()}đ
            </p>
          </div>
        </FadeInView>

        <FadeInView delay={0.1}>
          {/* ReservationCard-style form */}
          <div className="bg-canvas rounded-md shadow-card border border-hairline p-6 space-y-5">
            {/* Price prominent */}
            <div>
              <p className="text-display-md text-ink">
                {numAmount > 0 ? `${vndAmount.toLocaleString('vi-VN')}đ` : '0đ'}
              </p>
              <p className="text-body-sm text-vv-textMuted">
                Số dư: {balance.toLocaleString('vi-VN')} hạt gạo
              </p>
            </div>

            {/* Amount input — stacked field */}
            <TextInput
              label="Số hạt gạo muốn rút"
              type="number"
              value={amount}
              onChange={(e) => { setAmount(e.target.value); setError(''); }}
              placeholder={`Tối thiểu ${minWithdraw.toLocaleString('vi-VN')}`}
              error={error || undefined}
            />

            {/* Quick amounts */}
            <div className="flex flex-wrap gap-2">
              {QUICK_AMOUNTS.filter(a => a >= minWithdraw && a <= balance).map((q) => (
                <button
                  key={q}
                  onClick={() => { setAmount(q.toString()); setError(''); }}
                  className={`h-9 px-3 rounded-sm text-button-sm font-medium transition-colors ${
                    numAmount === q
                      ? 'bg-vv-orange text-on-primary'
                      : 'bg-surface-soft text-ink border border-hairline hover:bg-surface-strong'
                  }`}
                >
                  {q.toLocaleString('vi-VN')}
                </button>
              ))}
              {balance >= minWithdraw && (
                <button
                  onClick={() => { setAmount(balance.toString()); setError(''); }}
                  className={`h-9 px-3 rounded-sm text-button-sm font-medium transition-colors ${
                    numAmount === balance
                      ? 'bg-vv-orange text-on-primary'
                      : 'bg-surface-soft text-ink border border-hairline hover:bg-surface-strong'
                  }`}
                >
                  Tất cả
                </button>
              )}
            </div>

            {balance < minWithdraw && (
              <div className="flex items-center gap-3 rounded-sm border border-hairline bg-surface-soft p-3">
                <AlertTriangle className="h-4 w-4 text-vv-warning flex-shrink-0" />
                <p className="text-body-sm text-ink">
                  Tối thiểu {minWithdraw.toLocaleString('vi-VN')} hạt gạo để rút.
                </p>
              </div>
            )}

            {/* Method selection */}
            <div className="space-y-2">
              <p className="text-caption text-vv-textMuted">Phương thức nhận tiền</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setMethod('bank')}
                  className={`flex items-center gap-2 p-3 rounded-sm border transition-colors ${
                    method === 'bank'
                      ? 'border-vv-orange bg-surface-soft'
                      : 'border-hairline bg-canvas hover:bg-surface-soft'
                  }`}
                >
                  <Building2 className={`h-4 w-4 ${method === 'bank' ? 'text-vv-orange' : 'text-vv-textMuted'}`} />
                  <span className={`text-button-sm ${method === 'bank' ? 'text-ink' : 'text-vv-textMuted'}`}>Ngân hàng</span>
                </button>
                <button
                  onClick={() => setMethod('momo')}
                  className={`flex items-center gap-2 p-3 rounded-sm border transition-colors ${
                    method === 'momo'
                      ? 'border-vv-orange bg-surface-soft'
                      : 'border-hairline bg-canvas hover:bg-surface-soft'
                  }`}
                >
                  <Smartphone className={`h-4 w-4 ${method === 'momo' ? 'text-vv-orange' : 'text-vv-textMuted'}`} />
                  <span className={`text-button-sm ${method === 'momo' ? 'text-ink' : 'text-vv-textMuted'}`}>MoMo</span>
                </button>
              </div>
            </div>

            {/* Bank account selection */}
            {method === 'bank' && (
              <div className="space-y-2">
                {loadingBanks ? (
                  <div className="flex justify-center py-4">
                    <Loader2 className="h-5 w-5 animate-spin text-vv-orange" />
                  </div>
                ) : bankAccounts.length === 0 ? (
                  <div className="text-center py-4">
                    <p className="text-body-sm text-vv-textMuted mb-2">Chưa có tài khoản ngân hàng</p>
                    <Button variant="outline" size="sm" asChild>
                      <Link href="/profile">Thêm tài khoản</Link>
                    </Button>
                  </div>
                ) : (
                  bankAccounts.map((account) => (
                    <button
                      key={account.bankAccountId}
                      onClick={() => setSelectedBankAccountId(account.bankAccountId)}
                      className={`w-full flex items-center gap-3 p-3 rounded-sm border transition-colors text-left ${
                        selectedBankAccountId === account.bankAccountId
                          ? 'border-vv-orange bg-surface-soft'
                          : 'border-hairline bg-canvas hover:bg-surface-soft'
                      }`}
                    >
                      {account.bankLogo ? (
                        <img src={account.bankLogo} alt={account.bankShortName} className="w-8 h-8 object-contain rounded-sm" />
                      ) : (
                        <div className="w-8 h-8 bg-surface-strong rounded-sm flex items-center justify-center">
                          <Building2 className="h-4 w-4 text-vv-textMuted" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-body-sm font-medium text-ink">{account.bankShortName}</p>
                        <p className="text-caption-sm text-vv-textMuted font-mono truncate">{account.accountNumber}</p>
                      </div>
                      {selectedBankAccountId === account.bankAccountId && (
                        <CheckCircle2 className="h-4 w-4 text-vv-orange flex-shrink-0" />
                      )}
                    </button>
                  ))
                )}
              </div>
            )}

            {/* MoMo fields */}
            {method === 'momo' && (
              <div className="space-y-3">
                <TextInput
                  label="Số điện thoại MoMo"
                  value={momoPhone}
                  onChange={(e) => setMomoPhone(e.target.value)}
                  placeholder="VD: 0912345678"
                />
                <TextInput
                  label="Tên tài khoản"
                  value={momoName}
                  onChange={(e) => setMomoName(e.target.value)}
                  placeholder="VD: NGUYEN VAN A"
                />
              </div>
            )}

            {/* Fee breakdown (hairline border-t) */}
            <div className="border-t border-hairline pt-4 space-y-2">
              <div className="flex justify-between text-body-sm">
                <span className="text-vv-textMuted">Số hạt gạo rút</span>
                <span className="text-ink">{numAmount > 0 ? numAmount.toLocaleString('vi-VN') : '—'}</span>
              </div>
              <div className="flex justify-between text-body-sm">
                <span className="text-vv-textMuted">Tỷ giá</span>
                <span className="text-ink">1 hạt gạo = {withdrawRate}đ</span>
              </div>
              <div className="flex justify-between text-body-sm">
                <span className="text-vv-textMuted">Phí rút</span>
                <span className="text-vv-success">Miễn phí</span>
              </div>
              <div className="flex justify-between text-body-sm font-medium">
                <span className="text-ink">Nhận về</span>
                <span className="text-ink">{numAmount > 0 ? `${vndAmount.toLocaleString('vi-VN')}đ` : '—'}</span>
              </div>
            </div>

            {/* Primary full-width CTA */}
            <Button
              variant="primary"
              size="md"
              className="w-full"
              onClick={handleSubmit}
              disabled={!canWithdraw || mutation.isPending}
            >
              {mutation.isPending ? (
                <><Loader2 className="h-5 w-5 animate-spin" />Đang xử lý...</>
              ) : (
                <><ArrowRight className="h-5 w-5" />Rút hạt gạo</>
              )}
            </Button>
          </div>
        </FadeInView>

        {/* Limits info */}
        {withdrawLimits && (
          <FadeInView delay={0.2}>
            <div className="flex items-center gap-3 rounded-sm border border-hairline bg-surface-soft p-3 text-body-sm">
              <Shield className="h-4 w-4 text-ink flex-shrink-0" />
              <span className="text-vv-textMuted">
                Hạn mức: {(withdrawLimits.dailyUsed || 0).toLocaleString('vi-VN')}/{(withdrawLimits.dailyLimit || 0).toLocaleString('vi-VN')} hạt gạo/ngày
              </span>
            </div>
          </FadeInView>
        )}

        {/* Link to full page */}
        <FadeInView delay={0.3}>
          <p className="text-center text-caption-sm text-vv-textMuted">
            Cần xem lịch sử rút?{' '}
            <Link href="/doi-thuong" className="text-ink underline hover:no-underline">
              Trang đổi thưởng đầy đủ
            </Link>
          </p>
        </FadeInView>
      </div>
    </div>
  );
}
