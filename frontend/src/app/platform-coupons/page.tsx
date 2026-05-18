'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { platformCouponService, getErrorMessage } from '@/lib/api';
import {
  Ticket, Gift, Clock, Copy, Tag,
  Loader2, Search, Star, X, CheckCircle2, Info,
  QrCode, BarChart2, ChevronRight,
} from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FadeInView } from '@/components/ui/fade-in-view';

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
    if (coupon.discountType === 'percentage') return `Giảm ${coupon.discountValue}%`;
    return `-${coupon.discountValue.toLocaleString('vi-VN')}₫`;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <div className="mx-auto max-w-[1280px] px-4 py-8 tablet:py-12">
        {/* Page Header */}
        <FadeInView>
          <div className="mb-8">
            <h1 className="text-display-xl text-ink mb-2">Mã giảm giá Vun Vén</h1>
            <p className="text-body-md text-vv-textMuted max-w-xl">
              Lưu mã trước, dùng khi mua sắm để giảm tiền và nhận thêm hạt gạo.
            </p>
          </div>
        </FadeInView>

        {/* Error state */}
        {loadError && (
          <div className="mb-6 rounded-md border border-hairline bg-surface-soft px-4 py-3">
            <p className="text-body-sm text-vv-error font-medium">Không tải được mã giảm giá.</p>
            <p className="text-body-sm text-vv-textMuted mt-1">{loadError}</p>
            <Button
              variant="outline"
              size="xs"
              className="mt-2 rounded-full"
              onClick={() => tab === 'available' ? fetchCoupons() : fetchMyCoupons()}
            >
              Thử tải lại
            </Button>
          </div>
        )}

        {/* Tabs */}
        <div className="mb-6 flex gap-1 rounded-full border border-hairline bg-surface-soft p-1 max-w-sm">
          <button
            onClick={() => setTab('available')}
            className={`flex-1 py-2.5 px-4 rounded-full text-button-sm transition-colors ${
              tab === 'available' ? 'bg-canvas text-ink shadow-card' : 'text-vv-textMuted hover:text-ink'
            }`}
          >
            <Gift className="w-4 h-4 inline mr-1.5" /> Mã khả dụng
          </button>
          <button
            onClick={() => setTab('my-coupons')}
            className={`flex-1 py-2.5 px-4 rounded-full text-button-sm transition-colors ${
              tab === 'my-coupons' ? 'bg-canvas text-ink shadow-card' : 'text-vv-textMuted hover:text-ink'
            }`}
          >
            <Ticket className="w-4 h-4 inline mr-1.5" /> Mã của tôi
          </button>
        </div>

        {tab === 'available' && (
          <>
            {/* Search */}
            <div className="relative mb-6 max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-vv-textMuted" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Tìm mã giảm giá..."
                className="w-full rounded-full border border-hairline bg-canvas py-3 pl-11 pr-4 text-body-sm text-ink placeholder:text-vv-textMuted focus:border-ink focus:ring-2 focus:ring-ink/10 outline-none transition-colors"
              />
            </div>

            {/* Featured */}
            {featured.length > 0 && (
              <FadeInView className="mb-8">
                <h2 className="text-title-md text-ink mb-4 flex items-center gap-2">
                  <Star className="w-4 h-4 text-[var(--vv-primary)]" /> Nổi bật
                </h2>
                <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2 desktop:grid-cols-4">
                  {featured.map(coupon => (
                    <PlatformCouponCard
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
              </FadeInView>
            )}
          </>
        )}

        {tab === 'my-coupons' && (
          <div className="mb-6 flex gap-2">
            {['saved', 'used', 'expired'].map(f => (
              <button
                key={f}
                className={`px-4 py-2 rounded-full text-button-sm transition-colors ${
                  myFilter === f
                    ? 'bg-[var(--vv-primary)] text-on-primary'
                    : 'bg-canvas border border-hairline text-ink hover:bg-surface-soft'
                }`}
                onClick={() => setMyFilter(f)}
              >
                {f === 'saved' ? 'Đang dùng' : f === 'used' ? 'Đã dùng' : 'Hết hạn'}
              </button>
            ))}
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-vv-textMuted" />
          </div>
        ) : tab === 'available' ? (
          coupons.length === 0 ? (
            <EmptyState
              icon={<Gift className="h-8 w-8 text-vv-textMuted" />}
              title="Chưa có mã giảm giá nào"
              description="Khi có mã mới từ Vun Vén hoặc đối tác, bạn sẽ thấy ngay tại đây."
            />
          ) : (
            <FadeInView>
              <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2 desktop:grid-cols-4">
                {coupons.map(coupon => (
                  <PlatformCouponCard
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
            </FadeInView>
          )
        ) : (
          myCoupons.length === 0 ? (
            <EmptyState
              icon={<Ticket className="h-8 w-8 text-vv-textMuted" />}
              title="Không có mã nào"
              description='Nhấn "Nhận mã" ở tab mã khả dụng để lưu vào ví mã của bạn.'
            />
          ) : (
            <FadeInView>
              <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2 desktop:grid-cols-4">
                {myCoupons.map(mc => (
                  <MyCouponCard
                    key={mc.id}
                    mc={mc}
                    onSelect={() => mc.status === 'saved' && setSelectedCoupon(mc)}
                    formatDiscount={formatDiscount}
                    formatDate={formatDate}
                  />
                ))}
              </div>
            </FadeInView>
          )
        )}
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

/* ─── Sub-components ─── */

function EmptyState({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="rounded-md border border-hairline bg-canvas px-6 py-16 text-center">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface-soft">
        {icon}
      </div>
      <p className="text-title-md text-ink">{title}</p>
      <p className="text-body-sm text-vv-textMuted mt-2 max-w-sm mx-auto">{description}</p>
    </div>
  );
}

function PlatformCouponCard({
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
    <div className={`rounded-md border bg-canvas p-4 transition-shadow hover:shadow-card ${featured ? 'border-[var(--vv-primary)]' : 'border-hairline'}`}>
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-title-md text-ink line-clamp-1">{coupon.title}</p>
            {featured && (
              <Badge variant="hot" size="sm">HOT</Badge>
            )}
          </div>
          <p className="text-body-sm text-vv-textMuted mt-0.5 line-clamp-2">{coupon.description}</p>
        </div>
      </div>

      {/* Discount display */}
      <p className="text-display-sm text-[var(--vv-primary)] mt-2">{formatDiscount(coupon)}</p>

      <div className="flex items-center gap-2 mt-2 text-body-sm text-vv-textMuted">
        {coupon.minSpend > 0 && (
          <span>Đơn từ {coupon.minSpend.toLocaleString('vi-VN')}đ</span>
        )}
        {coupon.maxDiscount > 0 && coupon.discountType === 'percentage' && (
          <span>• Tối đa {coupon.maxDiscount.toLocaleString('vi-VN')}đ</span>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between mt-4 pt-3 border-t border-hairline">
        <button
          onClick={() => onCopy(coupon.code)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface-soft rounded-full text-body-sm font-mono text-ink hover:bg-surface-strong transition-colors"
        >
          <Copy className="w-3 h-3" />
          {coupon.code}
        </button>
        <Button
          size="xs"
          variant="primary"
          className="rounded-full"
          onClick={() => onClaim(coupon.code)}
          disabled={claiming === coupon.code}
        >
          {claiming === coupon.code ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Nhận mã'}
        </Button>
      </div>

      {/* Usage progress */}
      {coupon.totalQuantity > 0 && (
        <div className="mt-3">
          <div className="flex justify-between text-body-sm text-vv-textMuted mb-1">
            <span>Đã dùng {coupon.usedCount}/{coupon.totalQuantity}</span>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" /> {formatDate(coupon.expiresAt)}
            </span>
          </div>
          <div className="h-1.5 bg-surface-soft rounded-full overflow-hidden">
            <div
              className="h-full bg-[var(--vv-primary)] rounded-full transition-all"
              style={{ width: `${Math.min(100, (coupon.usedCount / coupon.totalQuantity) * 100)}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function MyCouponCard({
  mc, onSelect, formatDiscount, formatDate,
}: {
  mc: MyCoupon;
  onSelect: () => void;
  formatDiscount: (c: Coupon) => string;
  formatDate: (d: string) => string;
}) {
  return (
    <button
      onClick={onSelect}
      className={`text-left bg-canvas rounded-md border border-hairline overflow-hidden transition-all w-full ${
        mc.status === 'saved'
          ? 'hover:shadow-card hover:border-[var(--vv-primary)] cursor-pointer'
          : 'opacity-60 cursor-default'
      }`}
    >
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-title-md text-ink line-clamp-1">{mc.coupon.title}</p>
            {mc.coupon.description && (
              <p className="text-body-sm text-vv-textMuted mt-0.5 line-clamp-2">{mc.coupon.description}</p>
            )}
          </div>
        </div>

        {/* Discount */}
        <p className="text-display-sm text-[var(--vv-primary)] mt-2">{formatDiscount(mc.coupon)}</p>

        {/* Divider */}
        <div className="my-3 border-t border-dashed border-hairline" />

        <div className="flex items-center justify-between">
          <span className="font-mono text-body-sm text-ink bg-surface-soft px-2.5 py-1 rounded-full tracking-wider">
            {mc.coupon.code}
          </span>
          {mc.status === 'saved' ? (
            <span className="flex items-center gap-1 text-[var(--vv-primary)] text-body-sm font-medium">
              <QrCode className="w-3.5 h-3.5" />
              Xem mã
              <ChevronRight className="w-3 h-3" />
            </span>
          ) : mc.status === 'used' ? (
            <Badge variant="success" size="sm">Đã dùng</Badge>
          ) : (
            <Badge variant="error" size="sm">Hết hạn</Badge>
          )}
        </div>

        {mc.status === 'saved' && mc.coupon.expiresAt && (
          <p className="text-body-sm text-vv-textMuted mt-3 flex items-center gap-1">
            <Clock className="w-3 h-3" /> HSD: {formatDate(mc.coupon.expiresAt)}
          </p>
        )}
      </div>
    </button>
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-end tablet:items-center justify-center p-0 tablet:p-4"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-scrim backdrop-blur-sm" />

      {/* Sheet */}
      <div
        className="relative bg-canvas w-full tablet:max-w-md rounded-t-lg tablet:rounded-md overflow-hidden shadow-card"
        onClick={e => e.stopPropagation()}
      >
        {/* Handle bar (mobile) */}
        <div className="flex justify-center pt-3 pb-1 tablet:hidden">
          <div className="w-10 h-1 bg-surface-strong rounded-full" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4">
          <div>
            <h3 className="text-title-md text-ink">{mc.coupon.title}</h3>
            <p className="text-display-sm text-[var(--vv-primary)] mt-1">{formatDiscount(mc.coupon)}</p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-surface-soft hover:bg-surface-strong transition-colors"
          >
            <X className="w-4 h-4 text-ink" />
          </button>
        </div>

        {/* Toggle barcode / QR */}
        <div className="flex gap-1 mx-5 mb-4 bg-surface-soft rounded-full p-1">
          <button
            onClick={() => setViewMode('barcode')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-full text-button-sm transition-colors ${
              viewMode === 'barcode' ? 'bg-canvas text-ink shadow-card' : 'text-vv-textMuted'
            }`}
          >
            <BarChart2 className="w-4 h-4" /> Barcode
          </button>
          <button
            onClick={() => setViewMode('qr')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-full text-button-sm transition-colors ${
              viewMode === 'qr' ? 'bg-canvas text-ink shadow-card' : 'text-vv-textMuted'
            }`}
          >
            <QrCode className="w-4 h-4" /> QR Code
          </button>
        </div>

        {/* Code image */}
        <div className="mx-5 bg-canvas border-2 border-dashed border-hairline rounded-md flex flex-col items-center justify-center py-6 px-4 min-h-[160px]">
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
            onClick={() => onCopy(code)}
            className="w-full flex items-center justify-between bg-surface-soft border border-hairline rounded-full px-4 py-3 hover:bg-surface-strong transition-colors"
          >
            <div className="flex items-center gap-3">
              <Tag className="w-4 h-4 text-[var(--vv-primary)]" />
              <span className="font-mono font-semibold text-[var(--vv-primary)] text-body-md tracking-wider">{code}</span>
            </div>
            <div className="flex items-center gap-1 text-[var(--vv-primary)] text-body-sm font-medium">
              <Copy className="w-4 h-4" />
              Sao chép
            </div>
          </button>
        </div>

        {/* Info */}
        <div className="mx-5 mt-4 mb-2">
          {mc.coupon.description && (
            <p className="text-body-sm text-vv-textMuted mb-3">{mc.coupon.description}</p>
          )}
          <div className="bg-surface-soft rounded-md p-4 space-y-2">
            <p className="text-body-sm font-medium text-ink flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5" /> Cách sử dụng
            </p>
            <ol className="text-body-sm text-vv-textMuted space-y-1.5 list-decimal list-inside">
              <li>Sao chép mã bên trên hoặc cho thu ngân quét barcode/QR</li>
              <li>Dán mã vào ô &quot;Mã giảm giá&quot; khi thanh toán</li>
              {mc.coupon.minSpend > 0 && (
                <li>Áp dụng cho đơn từ <strong className="text-ink">{mc.coupon.minSpend.toLocaleString('vi-VN')}đ</strong></li>
              )}
              {mc.coupon.maxDiscount > 0 && mc.coupon.discountType === 'percentage' && (
                <li>Giảm tối đa <strong className="text-ink">{mc.coupon.maxDiscount.toLocaleString('vi-VN')}đ</strong></li>
              )}
              {mc.coupon.platform && (
                <li>Chỉ áp dụng trên <strong className="text-ink capitalize">{mc.coupon.platform}</strong></li>
              )}
            </ol>
          </div>
        </div>

        {/* Expiry */}
        {mc.coupon.expiresAt && (
          <p className="mx-5 mt-3 mb-5 text-body-sm text-vv-textMuted text-center flex items-center justify-center gap-1">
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
