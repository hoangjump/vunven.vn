'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { platformCouponService, getErrorMessage } from '@/lib/api';
import {
  ArrowLeft, Ticket, Gift, Clock, Copy, Tag,
  Loader2, Search, Star, X, CheckCircle2, Info,
  QrCode, BarChart2, ChevronRight,
} from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';

interface Coupon {
  id: number;
  code: string;
  title: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minSpend: number;
  maxDiscount: number;
  totalQuantity: number;
  usedCount: number;
  expiresAt: string;
  merchantName: string | null;
  platform: string;
  isFeatured: boolean;
}

interface MyCoupon {
  id: number;
  coupon: Coupon;
  status: string;
  claimedAt: string;
  usedAt: string | null;
  expiresAt: string;
}

type Tab = 'available' | 'my-coupons';

export default function PlatformCouponsPage() {
  const { isAuthenticated } = useAuthStore();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('available');
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [myCoupons, setMyCoupons] = useState<MyCoupon[]>([]);
  const [featured, setFeatured] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [claiming, setClaiming] = useState<string | null>(null);
  const [myFilter, setMyFilter] = useState<string>('saved');
  const [selectedCoupon, setSelectedCoupon] = useState<MyCoupon | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const normalizeList = <T,>(response: unknown): T[] => {
    const payload = response as { data?: unknown; items?: unknown } | unknown[];
    if (Array.isArray(payload)) return payload as T[];
    if (payload && typeof payload === 'object') {
      const nested = (payload as { data?: unknown; items?: unknown }).data;
      if (Array.isArray(nested)) return nested as T[];
      if (nested && typeof nested === 'object' && Array.isArray((nested as { items?: unknown }).items)) {
        return (nested as { items: T[] }).items;
      }
      if (Array.isArray((payload as { items?: unknown }).items)) return (payload as { items: T[] }).items;
    }
    return [];
  };

  const fetchCoupons = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const [listRes, featuredRes] = await Promise.all([
        platformCouponService.getPublicList({ search: search.trim() || undefined }),
        platformCouponService.getFeatured(),
      ]);
      setCoupons(normalizeList<Coupon>(listRes));
      setFeatured(normalizeList<Coupon>(featuredRes));
    } catch (error) {
      const message = getErrorMessage(error, 'Không thể tải danh sách mã giảm giá');
      setCoupons([]);
      setFeatured([]);
      setLoadError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [search]);

  const fetchMyCoupons = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const res = await platformCouponService.getMyCoupons(myFilter);
      setMyCoupons(normalizeList<MyCoupon>(res));
    } catch (error) {
      const message = getErrorMessage(error, 'Không thể tải mã của bạn');
      setMyCoupons([]);
      setLoadError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [myFilter]);

  useEffect(() => {
    if (!isAuthenticated) { router.push('/login'); return; }
    if (tab === 'available') fetchCoupons();
    else fetchMyCoupons();
  }, [isAuthenticated, tab, fetchCoupons, fetchMyCoupons, router]);

  const handleClaim = async (code: string) => {
    try {
      setClaiming(code);
      await platformCouponService.claim(code);
      toast.success('Đã nhận mã giảm giá!');
      fetchCoupons();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Không thể nhận mã'));
    } finally {
      setClaiming(null);
    }
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success('Đã sao chép mã');
  };

  const formatDiscount = (coupon: Coupon) => {
    if (coupon.discountType === 'percentage') return `-${coupon.discountValue}%`;
    return `-${coupon.discountValue.toLocaleString('vi-VN')}đ`;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const isExpired = (dateStr: string) => new Date(dateStr) < new Date();

  return (
    <div className="min-h-screen vv-cookpad-page">
      <div className="container mx-auto max-w-6xl px-4 py-6">
        <div className="rounded-[2rem] border border-vv-border bg-white p-5 shadow-sm shadow-[rgba(45,33,24,0.06)] md:p-6">
          <div className="flex items-start gap-3">
            <Link href="/" className="mt-1 rounded-full bg-vv-cream p-2 text-vv-orange hover:bg-[#f7e6c4]">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-vv-cream px-3 py-1 text-xs font-bold text-vv-soil">
                <Ticket className="h-3.5 w-3.5" />
                Ví mã tiết kiệm
              </p>
              <h1 className="text-3xl font-black tracking-tight text-gray-950 md:text-4xl">Mã giảm giá Vun Vén</h1>
              <p className="mt-2 max-w-2xl text-sm text-gray-600">Lưu mã trước, dùng khi mua sắm để giảm tiền và còn có cơ hội nhận thêm hạt gạo.</p>
            </div>
          </div>
        </div>

      <div className="mt-6">
        {loadError && (
          <div className="mb-4 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            <p className="font-semibold">Không tải được mã giảm giá.</p>
            <p className="mt-1">{loadError}</p>
            <button
              onClick={() => tab === 'available' ? fetchCoupons() : fetchMyCoupons()}
              className="mt-2 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-red-600 shadow-sm"
            >
              Thử tải lại
            </button>
          </div>
        )}

        {/* Tabs */}
        <div className="mb-5 grid grid-cols-2 gap-1 rounded-2xl border border-vv-border bg-vv-cream p-1">
          <button
            onClick={() => setTab('available')}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              tab === 'available' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Gift className="w-4 h-4 inline mr-1" /> Mã khả dụng
          </button>
          <button
            onClick={() => setTab('my-coupons')}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              tab === 'my-coupons' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Ticket className="w-4 h-4 inline mr-1" /> Mã của tôi
          </button>
        </div>

        {tab === 'available' && (
          <>
            {/* Search */}
            <div className="relative mb-5">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Tìm mã giảm giá..."
                className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
              />
            </div>

            {/* Featured */}
            {featured.length > 0 && (
              <div className="mb-8">
                <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <Star className="w-4 h-4 text-yellow-500" /> Nổi bật
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {featured.map(coupon => (
                    <CouponCard
                      key={coupon.id}
                      coupon={coupon}
                      onClaim={handleClaim}
                      onCopy={copyCode}
                      claiming={claiming}
                      formatDiscount={formatDiscount}
                      formatDate={formatDate}
                      featured
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {tab === 'my-coupons' && (
            <div className="mb-5 flex gap-2">
            {['saved', 'used', 'expired'].map(f => (
              <button
                key={f}
                onClick={() => setMyFilter(f)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  myFilter === f ? 'bg-vv-orange text-white' : 'bg-white border border-vv-border text-vv-brown hover:bg-vv-cream'
                }`}
              >
                {f === 'saved' ? 'Đang dùng' : f === 'used' ? 'Đã dùng' : 'Hết hạn'}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
          </div>
        ) : tab === 'available' ? (
          coupons.length === 0 ? (
            <div className="rounded-[2rem] border border-orange-100 bg-white/85 px-6 py-16 text-center text-gray-500 shadow-sm">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-orange-50">
                <Gift className="h-8 w-8 text-orange-400" />
              </div>
              <p className="text-lg font-bold text-gray-900">Chưa có mã giảm giá nào</p>
              <p className="mx-auto mt-2 max-w-sm text-sm text-gray-500">Khi có mã mới từ Vun Vén hoặc đối tác, bạn sẽ thấy ngay tại đây.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {coupons.map(coupon => (
                <CouponCard
                  key={coupon.id}
                  coupon={coupon}
                  onClaim={handleClaim}
                  onCopy={copyCode}
                  claiming={claiming}
                  formatDiscount={formatDiscount}
                  formatDate={formatDate}
                />
              ))}
            </div>
          )
        ) : (
          myCoupons.length === 0 ? (
            <div className="rounded-[2rem] border border-orange-100 bg-white/85 px-6 py-16 text-center text-gray-500 shadow-sm">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-orange-50">
                <Ticket className="h-8 w-8 text-orange-400" />
              </div>
              <p className="text-lg font-bold text-gray-900">Không có mã nào</p>
              <p className="mx-auto mt-2 max-w-sm text-sm text-gray-500">Nhấn “Nhận mã” ở tab mã khả dụng để lưu vào ví mã của bạn.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {myCoupons.map(mc => (
                <button
                  key={mc.id}
                  onClick={() => mc.status === 'saved' && setSelectedCoupon(mc)}
                  className={`text-left bg-white rounded-2xl border overflow-hidden transition-all ${
                    mc.status === 'saved'
                      ? 'hover:shadow-md hover:border-orange-200 cursor-pointer active:scale-[0.98]'
                      : 'opacity-60 cursor-default'
                  }`}
                >
                  {/* Top stripe */}
                  <div className={`h-1.5 w-full ${mc.status === 'saved' ? 'bg-gradient-to-r from-orange-400 to-orange-500' : 'bg-gray-200'}`} />

                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-gray-900 text-base leading-tight">{mc.coupon.title}</p>
                        {mc.coupon.description && (
                          <p className="text-xs text-gray-500 mt-1 line-clamp-2">{mc.coupon.description}</p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-xl font-extrabold text-orange-500">{formatDiscount(mc.coupon)}</span>
                      </div>
                    </div>

                    {/* Divider dashed */}
                    <div className="my-3 border-t border-dashed border-gray-200 relative">
                      <div className="absolute -left-4 top-1/2 -translate-y-1/2 w-4 h-4 bg-gray-50 rounded-full border border-gray-200" />
                      <div className="absolute -right-4 top-1/2 -translate-y-1/2 w-4 h-4 bg-gray-50 rounded-full border border-gray-200" />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-sm text-gray-800 bg-gray-100 px-2.5 py-1 rounded-lg tracking-widest">
                          {mc.coupon.code}
                        </span>
                      </div>
                      {mc.status === 'saved' ? (
                        <div className="flex items-center gap-1 text-orange-500 text-xs font-medium">
                          <QrCode className="w-3.5 h-3.5" />
                          <span>Xem mã</span>
                          <ChevronRight className="w-3 h-3" />
                        </div>
                      ) : mc.status === 'used' ? (
                        <span className="flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full font-medium">
                          <CheckCircle2 className="w-3 h-3" /> Đã dùng
                        </span>
                      ) : (
                        <span className="text-xs text-red-500 bg-red-50 px-2 py-1 rounded-full font-medium">Hết hạn</span>
                      )}
                    </div>

                    {mc.status === 'saved' && mc.coupon.expiresAt && (
                      <p className="text-xs text-gray-400 mt-2 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> HSD: {formatDate(mc.coupon.expiresAt)}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )
        )}
      </div>
      </div>

      {/* Coupon Detail Modal */}
      {selectedCoupon && (
        <CouponDetailModal
          mc={selectedCoupon}
          onClose={() => setSelectedCoupon(null)}
          onCopy={copyCode}
          formatDiscount={formatDiscount}
          formatDate={formatDate}
        />
      )}
    </div>
  );
}

function CouponDetailModal({
  mc, onClose, onCopy, formatDiscount, formatDate,
}: {
  mc: MyCoupon;
  onClose: () => void;
  onCopy: (code: string) => void;
  formatDiscount: (c: Coupon) => string;
  formatDate: (d: string) => string;
}) {
  const [viewMode, setViewMode] = useState<'barcode' | 'qr'>('barcode');
  const code = mc.coupon.code;
  const barcodeUrl = `https://bwipjs-api.metafloor.com/?bcid=code128&text=${encodeURIComponent(code)}&scale=3&height=12&includetext&textxalign=center`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(code)}&margin=10`;

  const handleCopy = () => {
    onCopy(code);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      {/* Sheet */}
      <div
        className="relative bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        {/* Handle bar (mobile) */}
        <div className="flex justify-center pt-3 pb-1 sm:hidden">
          <div className="w-10 h-1 bg-gray-200 rounded-full" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4">
          <div>
            <h3 className="font-bold text-gray-900 text-lg">{mc.coupon.title}</h3>
            <p className="text-orange-500 font-extrabold text-2xl">{formatDiscount(mc.coupon)}</p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
          >
            <X className="w-4 h-4 text-gray-600" />
          </button>
        </div>

        {/* Toggle barcode / QR */}
        <div className="flex gap-1 mx-5 mb-4 bg-gray-100 rounded-xl p-1">
          <button
            onClick={() => setViewMode('barcode')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-colors ${
              viewMode === 'barcode' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
            }`}
          >
            <BarChart2 className="w-4 h-4" /> Barcode
          </button>
          <button
            onClick={() => setViewMode('qr')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-colors ${
              viewMode === 'qr' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
            }`}
          >
            <QrCode className="w-4 h-4" /> QR Code
          </button>
        </div>

        {/* Code image */}
        <div className="mx-5 bg-white border-2 border-dashed border-gray-200 rounded-2xl flex flex-col items-center justify-center py-6 px-4 min-h-[160px]">
          {viewMode === 'barcode' ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={barcodeUrl}
              alt={`Barcode ${code}`}
              className="max-w-full h-auto max-h-28"
            />
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={qrUrl}
              alt={`QR ${code}`}
              className="w-44 h-44"
            />
          )}
        </div>

        {/* Copy code */}
        <div className="mx-5 mt-4">
          <button
            onClick={handleCopy}
            className="w-full flex items-center justify-between bg-orange-50 border-2 border-orange-200 rounded-2xl px-4 py-3 hover:bg-orange-100 transition-colors group"
          >
            <div className="flex items-center gap-3">
              <Tag className="w-4 h-4 text-orange-500" />
              <span className="font-mono font-bold text-orange-600 text-lg tracking-[0.2em]">{code}</span>
            </div>
            <div className="flex items-center gap-1 text-orange-500 text-sm font-medium">
              <Copy className="w-4 h-4" />
              <span>Sao chép</span>
            </div>
          </button>
        </div>

        {/* Info */}
        <div className="mx-5 mt-4 mb-2">
          {mc.coupon.description && (
            <p className="text-sm text-gray-600 mb-3">{mc.coupon.description}</p>
          )}
          <div className="bg-blue-50 rounded-xl p-3.5 space-y-2">
            <p className="text-xs font-semibold text-blue-700 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5" /> Cách sử dụng
            </p>
            <ol className="text-xs text-blue-600 space-y-1.5 list-decimal list-inside">
              <li>Sao chép mã bên trên hoặc cho thu ngân quét barcode/QR</li>
              <li>Dán mã vào ô &quot;Mã giảm giá&quot; khi thanh toán</li>
              {mc.coupon.minSpend > 0 && (
                <li>Áp dụng cho đơn từ <strong>{mc.coupon.minSpend.toLocaleString('vi-VN')}đ</strong></li>
              )}
              {mc.coupon.maxDiscount > 0 && mc.coupon.discountType === 'percentage' && (
                <li>Giảm tối đa <strong>{mc.coupon.maxDiscount.toLocaleString('vi-VN')}đ</strong></li>
              )}
              {mc.coupon.platform && (
                <li>Chỉ áp dụng trên <strong className="capitalize">{mc.coupon.platform}</strong></li>
              )}
            </ol>
          </div>
        </div>

        {/* Expiry */}
        {mc.coupon.expiresAt && (
          <p className="mx-5 mt-3 mb-5 text-xs text-gray-400 text-center flex items-center justify-center gap-1">
            <Clock className="w-3 h-3" />
            Hết hạn: {formatDate(mc.coupon.expiresAt)}
          </p>
        )}

        {/* Bottom safe area */}
        <div className="h-safe-bottom pb-4" />
      </div>
    </div>
  );
}

function CouponCard({
  coupon, onClaim, onCopy, claiming, formatDiscount, formatDate, featured = false,
}: {
  coupon: Coupon;
  onClaim: (code: string) => void;
  onCopy: (code: string) => void;
  claiming: string | null;
  formatDiscount: (c: Coupon) => string;
  formatDate: (d: string) => string;
  featured?: boolean;
}) {
  return (
    <div className={`rounded-xl border border-gray-200 bg-white p-4 shadow-sm ${featured ? 'border-orange-200 bg-orange-50/30' : ''}`}>
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-semibold text-gray-900">{coupon.title}</p>
            {featured && <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />}
          </div>
          <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{coupon.description}</p>
        </div>
        <span className="text-xl font-bold text-orange-500 ml-3">{formatDiscount(coupon)}</span>
      </div>

      <div className="flex items-center gap-2 mt-2 text-xs text-gray-500">
        {coupon.minSpend > 0 && (
          <span>Đơn tối thiểu: {coupon.minSpend.toLocaleString('vi-VN')}đ</span>
        )}
        {coupon.maxDiscount > 0 && coupon.discountType === 'percentage' && (
          <span>• Giảm tối đa: {coupon.maxDiscount.toLocaleString('vi-VN')}đ</span>
        )}
      </div>

      <div className="flex items-center justify-between mt-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => onCopy(coupon.code)}
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-gray-100 rounded-lg text-sm font-mono font-medium text-gray-700 hover:bg-gray-200 transition-colors"
          >
            <Copy className="w-3 h-3" />
            {coupon.code}
          </button>
          <span className="text-xs text-gray-400">
            <Clock className="w-3 h-3 inline" /> {formatDate(coupon.expiresAt)}
          </span>
        </div>
        <button
          onClick={() => onClaim(coupon.code)}
          disabled={claiming === coupon.code}
          className="px-3 py-1.5 bg-orange-500 text-white text-sm font-medium rounded-lg hover:bg-orange-600 disabled:opacity-50 transition-colors"
        >
          {claiming === coupon.code ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Nhận mã'}
        </button>
      </div>

      {coupon.totalQuantity > 0 && (
        <div className="mt-2">
          <div className="flex justify-between text-xs text-gray-400 mb-1">
            <span>Đã dùng {coupon.usedCount}/{coupon.totalQuantity}</span>
          </div>
          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-orange-500 rounded-full transition-all"
              style={{ width: `${Math.min(100, (coupon.usedCount / coupon.totalQuantity) * 100)}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
