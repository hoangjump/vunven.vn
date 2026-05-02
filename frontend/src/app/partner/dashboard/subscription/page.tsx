'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import api from '@/lib/api';
import {
  Rocket,
  Zap,
  Crown,
  Check,
  Loader2,
  CreditCard,
  Calendar,
  ArrowUpRight,
  ToggleLeft,
  ToggleRight,
  Clock,
  Tag,
  CheckCircle2,
  X,
} from 'lucide-react';

interface Subscription {
  tier: string;
  status: string;
  expiresAt?: string;
  autoRenew?: boolean;
  history?: SubscriptionHistory[];
}

interface SubscriptionHistory {
  subscriptionId: number;
  tier: string;
  amount: number;
  status: string;
  createdAt: string;
}

const tierDetails: Record<string, {
  name: string;
  icon: React.ElementType;
  color: string;
  bg: string;
  gradient: string;
  price: number;
  features: string[];
}> = {
  free: {
    name: 'Free',
    icon: Rocket,
    color: 'text-gray-700',
    bg: 'bg-gray-100',
    gradient: 'from-gray-500 to-gray-600',
    price: 0,
    features: [
      '5 lượt tìm kiếm/ngày (Extension)',
      '1 keyword, tối đa 50 SP',
      '1 Landing page (co-brand)',
      '500 API requests/tháng',
      'Tạo link affiliate Shopee',
    ],
  },
  pro: {
    name: 'Pro',
    icon: Zap,
    color: 'text-orange-700',
    bg: 'bg-orange-100',
    gradient: 'from-orange-500 to-red-500',
    price: 199000,
    features: [
      '100 lượt tìm kiếm/ngày (Extension)',
      '20 keywords, 1.000 SP/keyword',
      'Bulk Crawler + Export CSV + Phân tích',
      '5 Landing pages (full branding)',
      'SEO, OG image, Floating icons',
      '100.000 API requests/tháng',
      'Hỗ trợ ưu tiên',
    ],
  },
  ultra: {
    name: 'Ultra',
    icon: Crown,
    color: 'text-purple-700',
    bg: 'bg-purple-100',
    gradient: 'from-purple-500 to-indigo-600',
    price: 499000,
    features: [
      'Unlimited tìm kiếm + keywords + SP',
      'Tất cả tính năng Pro',
      'Unlimited Landing pages (white-label)',
      'Unlimited API requests',
      '5 thiết bị Extension',
      'Batch convert link',
      'Dedicated support',
    ],
  },
};

export default function PartnerSubscriptionPage() {
  return (
    <Suspense>
      <PartnerSubscriptionContent />
    </Suspense>
  );
}

function PartnerSubscriptionContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, isLoading: authLoading } = useAuthStore();

  const [loading, setLoading] = useState(true);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [error, setError] = useState('');
  const [subscribing, setSubscribing] = useState<string | null>(null);
  const [togglingAutoRenew, setTogglingAutoRenew] = useState(false);

  // Voucher state
  const [voucherInput, setVoucherInput] = useState('');
  const [voucherLoading, setVoucherLoading] = useState(false);
  const [voucherError, setVoucherError] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<{
    code: string;
    discountType: string;
    discountValue: number;
    discounts: Record<string, { discount: number; finalPrice: number }>;
    description?: string;
  } | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.push('/login?redirect=/partner/dashboard/subscription');
      return;
    }
    loadSubscription();
    // Auto-apply voucher from URL
    const urlVoucher = searchParams.get('voucher');
    if (urlVoucher) {
      setVoucherInput(urlVoucher);
      applyVoucherCode(urlVoucher);
    }
  }, [isAuthenticated, authLoading]);

  const loadSubscription = async () => {
    setLoading(true);
    try {
      const res = await api.get('/partner/subscription');
      setSubscription(res.data.data || res.data);
    } catch {
      setError('Không thể tải thông tin gói dịch vụ.');
    } finally {
      setLoading(false);
    }
  };

  const applyVoucherCode = async (code?: string) => {
    const codeToApply = (code || voucherInput).trim().toUpperCase();
    if (!codeToApply) return;

    setVoucherLoading(true);
    setVoucherError('');
    setAppliedVoucher(null);

    try {
      // Validate for each upgradeable tier
      const tiers = ['pro', 'ultra'];
      const discounts: Record<string, { discount: number; finalPrice: number }> = {};
      let voucherInfo: { discountType: string; discountValue: number; description?: string } | null = null;

      for (const tier of tiers) {
        try {
          const res = await api.post('/partner/voucher/validate', { code: codeToApply, tier });
          const d = res.data.data || res.data;
          discounts[tier] = { discount: d.discount, finalPrice: d.finalPrice };
          if (!voucherInfo) {
            voucherInfo = { discountType: d.discountType, discountValue: d.discountValue, description: d.description };
          }
        } catch {
          // Voucher not applicable for this tier, skip
        }
      }

      if (Object.keys(discounts).length === 0) {
        setVoucherError('Mã giảm giá không hợp lệ hoặc đã hết hạn');
        return;
      }

      setAppliedVoucher({
        code: codeToApply,
        discountType: voucherInfo!.discountType,
        discountValue: voucherInfo!.discountValue,
        discounts,
        description: voucherInfo!.description,
      });
    } catch (err: any) {
      setVoucherError(err?.response?.data?.message || 'Mã giảm giá không hợp lệ');
    } finally {
      setVoucherLoading(false);
    }
  };

  const removeVoucher = () => {
    setAppliedVoucher(null);
    setVoucherInput('');
    setVoucherError('');
  };

  const handleSubscribe = async (tier: string) => {
    setSubscribing(tier);
    setError('');
    try {
      const payload: Record<string, string> = { tier };
      if (appliedVoucher) {
        payload.voucherCode = appliedVoucher.code;
      }
      const res = await api.post('/partner/subscribe', payload);
      const data = res.data.data || res.data;
      if (data.amount === 0 && !data.orderCode) {
        // Free activation (100% discount)
        await loadSubscription();
        setAppliedVoucher(null);
        return;
      }
      if (data.orderCode) {
        window.location.href = `/payment?orderCode=${data.orderCode}`;
      } else {
        await loadSubscription();
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Đăng ký thất bại. Vui lòng thử lại.');
    } finally {
      setSubscribing(null);
    }
  };

  const toggleAutoRenew = async () => {
    setTogglingAutoRenew(true);
    try {
      await api.put('/partner/subscription', { autoRenew: !subscription?.autoRenew });
      setSubscription((prev) => prev ? { ...prev, autoRenew: !prev.autoRenew } : prev);
    } catch {
      setError('Cập nhật thất bại.');
    } finally {
      setTogglingAutoRenew(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
      </div>
    );
  }

  const currentTier = subscription?.tier || 'free';
  const currentTierDetail = tierDetails[currentTier] || tierDetails.free;
  const TierIcon = currentTierDetail.icon;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Gói dịch vụ</h1>
        <p className="text-gray-500 mt-1">Quản lý gói đăng ký và nâng cấp tài khoản</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* Current tier card */}
      <div className={`bg-gradient-to-r ${currentTierDetail.gradient} rounded-2xl p-6 text-white`}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-white/20 flex items-center justify-center">
              <TierIcon className="w-7 h-7 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold">Gói {currentTierDetail.name}</h2>
              <p className="text-white/80 text-sm mt-0.5">
                {subscription?.status === 'active' ? 'Đang hoạt động' : 'Chưa kích hoạt'}
              </p>
            </div>
          </div>
          <div className="text-right">
            {currentTierDetail.price > 0 ? (
              <p className="text-2xl font-bold">{currentTierDetail.price.toLocaleString('vi-VN')}đ<span className="text-sm font-normal text-white/70">/tháng</span></p>
            ) : (
              <p className="text-2xl font-bold">Miễn phí</p>
            )}
          </div>
        </div>

        {/* Expiry + auto-renew */}
        {currentTier !== 'free' && (
          <div className="mt-4 pt-4 border-t border-white/20 flex flex-col sm:flex-row sm:items-center gap-4">
            {subscription?.expiresAt && (
              <div className="flex items-center gap-2 text-sm text-white/80">
                <Calendar className="w-4 h-4" />
                Hết hạn: {new Date(subscription.expiresAt).toLocaleDateString('vi-VN')}
              </div>
            )}
            <div className="flex items-center gap-2">
              <span className="text-sm text-white/80">Tự động gia hạn:</span>
              <button
                onClick={toggleAutoRenew}
                disabled={togglingAutoRenew}
                className="text-white"
              >
                {togglingAutoRenew ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : subscription?.autoRenew ? (
                  <ToggleRight className="w-6 h-6" />
                ) : (
                  <ToggleLeft className="w-6 h-6 opacity-60" />
                )}
              </button>
            </div>
          </div>
        )}

        {/* Features */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
          {currentTierDetail.features.map((f) => (
            <div key={f} className="flex items-center gap-2 text-sm text-white/90">
              <Check className="w-4 h-4 flex-shrink-0" />
              {f}
            </div>
          ))}
        </div>
      </div>

      {/* Upgrade options */}
      {currentTier !== 'ultra' && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Nâng cấp</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Object.entries(tierDetails)
              .filter(([key]) => {
                if (currentTier === 'free') return key === 'pro' || key === 'ultra';
                if (currentTier === 'pro') return key === 'ultra';
                return false;
              })
              .map(([key, tier]) => {
                const Icon = tier.icon;
                const voucherDiscount = appliedVoucher?.discounts[key];
                const hasDiscount = !!voucherDiscount;
                const displayPrice = hasDiscount ? voucherDiscount.finalPrice : tier.price;

                return (
                  <div key={key} className={`bg-white rounded-xl border p-6 hover:shadow-md transition-all ${hasDiscount ? 'border-green-300 ring-1 ring-green-200' : 'border-gray-200 hover:border-orange-300'}`}>
                    <div className="flex items-center gap-3 mb-3">
                      <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${tier.gradient} flex items-center justify-center`}>
                        <Icon className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">{tier.name}</h3>
                        {hasDiscount ? (
                          <div className="flex items-center gap-2">
                            <p className="text-sm text-gray-400 line-through">{tier.price.toLocaleString('vi-VN')}đ</p>
                            <p className="text-sm font-semibold text-green-600">{displayPrice.toLocaleString('vi-VN')}đ/tháng</p>
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500">{tier.price.toLocaleString('vi-VN')}đ/tháng</p>
                        )}
                      </div>
                    </div>
                    {hasDiscount && (
                      <div className="mb-3 px-2 py-1 bg-green-50 rounded-md text-xs text-green-700 flex items-center gap-1">
                        <Tag className="w-3 h-3" />
                        Giảm {voucherDiscount.discount.toLocaleString('vi-VN')}đ với mã {appliedVoucher!.code}
                      </div>
                    )}
                    <ul className="space-y-2 mb-4">
                      {tier.features.slice(0, 4).map((f) => (
                        <li key={f} className="flex items-center gap-2 text-sm text-gray-600">
                          <Check className="w-4 h-4 text-green-500 flex-shrink-0" />
                          {f}
                        </li>
                      ))}
                      {tier.features.length > 4 && (
                        <li className="text-xs text-gray-400">+{tier.features.length - 4} tính năng khác</li>
                      )}
                    </ul>
                    <button
                      onClick={() => handleSubscribe(key)}
                      disabled={subscribing === key}
                      className={`w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg font-semibold text-sm transition-all disabled:opacity-50 bg-gradient-to-r ${tier.gradient} text-white hover:shadow-lg`}
                    >
                      {subscribing === key ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                      {subscribing === key ? 'Đang xử lý...' : `Nâng cấp ${tier.name}`}
                    </button>
                  </div>
                );
              })}
          </div>

          {/* Voucher code input */}
          <div className="mt-4 bg-white rounded-xl border border-gray-200 p-4">
            {appliedVoucher ? (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                  <span className="text-sm font-medium text-green-700">
                    Mã <span className="font-bold">{appliedVoucher.code}</span> đã áp dụng
                    {appliedVoucher.description && <span className="text-gray-500"> — {appliedVoucher.description}</span>}
                  </span>
                </div>
                <button onClick={removeVoucher} className="text-gray-400 hover:text-red-500 transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div>
                <p className="text-sm text-gray-600 mb-2">Bạn có mã giảm giá?</p>
                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={voucherInput}
                      onChange={(e) => { setVoucherInput(e.target.value.toUpperCase()); setVoucherError(''); }}
                      onKeyDown={(e) => e.key === 'Enter' && applyVoucherCode()}
                      placeholder="Nhập mã giảm giá..."
                      className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent uppercase"
                    />
                  </div>
                  <button
                    onClick={() => applyVoucherCode()}
                    disabled={voucherLoading || !voucherInput.trim()}
                    className="px-4 py-2 bg-orange-500 text-white text-sm font-medium rounded-lg hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5"
                  >
                    {voucherLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Áp dụng'}
                  </button>
                </div>
                {voucherError && (
                  <p className="mt-2 text-xs text-red-500">{voucherError}</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Payment history */}
      {subscription?.history && subscription.history.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <CreditCard className="w-5 h-5 text-orange-600" />
            <h2 className="text-lg font-semibold text-gray-900">Lịch sử thanh toán</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-3 px-2 text-gray-500 font-medium">Ngày</th>
                  <th className="text-left py-3 px-2 text-gray-500 font-medium">Gói</th>
                  <th className="text-right py-3 px-2 text-gray-500 font-medium">Số tiền</th>
                  <th className="text-center py-3 px-2 text-gray-500 font-medium">Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {subscription.history.map((item) => (
                  <tr key={item.subscriptionId} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-3 px-2 text-gray-700">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-gray-400" />
                        {new Date(item.createdAt).toLocaleDateString('vi-VN')}
                      </div>
                    </td>
                    <td className="py-3 px-2">
                      <span className="font-medium text-gray-900">
                        {item.tier.charAt(0).toUpperCase() + item.tier.slice(1)}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right font-medium text-gray-900">
                      {item.amount.toLocaleString('vi-VN')}đ
                    </td>
                    <td className="py-3 px-2 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          item.status === 'paid'
                            ? 'bg-green-100 text-green-700'
                            : item.status === 'pending'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {item.status === 'paid' ? 'Đã thanh toán' : item.status === 'pending' ? 'Chờ thanh toán' : item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
