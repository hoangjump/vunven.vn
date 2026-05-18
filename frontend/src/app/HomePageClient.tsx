'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { SearchBarPill, type SearchBarSegment } from '@/components/ui/search-bar-pill';
import { PropertyCard } from '@/components/ui/property-card';
import { FadeInView } from '@/components/ui/fade-in-view';
import { merchantService } from '@/lib/api';
import { Merchant } from '@/types';
import { useAuthStore } from '@/lib/store';
import { ArrowRight, Sparkles, ShoppingBag, Gift, Users, Tag, Heart, Zap } from 'lucide-react';

/**
 * HomePageClient — Airbnb-style homepage rebuild.
 *
 * Layout:
 *  - Top nav (rendered by LayoutWrapper)
 *  - Hero band: display-xl headline + SearchBarPill (3 segments)
 *  - 4-col PropertyCard grid: top merchants (tablet 2-col, mobile 1-col)
 *  - 6-col category-link grid (desktop 6, tablet 3, mobile 1)
 *  - Editorial band: how-it-works summary + value prop
 *  - Trust band
 *  - CTA band (unauthenticated)
 *  - Footer (rendered by LayoutWrapper)
 *
 * Requirements: 6.1, 6.2, 6.6, 11.3, 11.4, 11.5, 11.6
 */

const MERCHANT_LOGO_TOKEN = 'pk_X-1ZO13GSgeOoUrIuJ6GMQ';

const LOGO_OVERRIDES: Record<string, string> = {
  shopee:  `https://img.logo.dev/shopee.vn?token=${MERCHANT_LOGO_TOKEN}&size=400&format=png`,
  lazada:  `https://img.logo.dev/lazada.vn?token=${MERCHANT_LOGO_TOKEN}&size=400&format=png`,
  tiki:    `https://img.logo.dev/tiki.vn?token=${MERCHANT_LOGO_TOKEN}&size=400&format=png`,
  tiktok:  `https://img.logo.dev/tiktok.com?token=${MERCHANT_LOGO_TOKEN}&size=400&format=png`,
};

function isValidUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function resolveLogoUrl(m: Merchant): string {
  const name = (m.merchantName || m.name || '').toLowerCase();
  for (const [key, url] of Object.entries(LOGO_OVERRIDES)) {
    if (name.includes(key)) return url;
  }
  if (isValidUrl(m.logoUrl)) return `${m.logoUrl}`;
  const site = m.websiteUrl;
  if (site) {
    try {
      const domain = new URL(site).hostname.replace('www.', '');
      return `https://img.logo.dev/${domain}?token=${MERCHANT_LOGO_TOKEN}&size=400&format=png`;
    } catch {
      /* noop */
    }
  }
  return '/icon.svg';
}

const categories: { label: string; href: string; sub?: string; icon: string }[] = [
  { label: 'Thời trang', href: '/categories?slug=thoi-trang', sub: 'Quần áo, giày dép', icon: '👗' },
  { label: 'Mỹ phẩm & Sức khỏe', href: '/categories?slug=my-pham-suc-khoe', sub: 'Skincare, vitamin', icon: '💄' },
  { label: 'Điện tử & Công nghệ', href: '/categories?slug=dien-tu', sub: 'Phụ kiện, gadget', icon: '📱' },
  { label: 'Mẹ & Bé', href: '/categories?slug=me-be', sub: 'Bỉm, sữa, đồ chơi', icon: '🍼' },
  { label: 'Nhà cửa & Đời sống', href: '/categories?slug=nha-cua', sub: 'Đồ gia dụng', icon: '🏠' },
  { label: 'Du lịch & Khách sạn', href: '/categories?slug=du-lich', sub: 'Booking, Agoda', icon: '✈️' },
];

const valueProps = [
  {
    icon: ShoppingBag,
    title: 'Mua tại sàn quen thuộc',
    body: 'Bạn vẫn dùng Shopee, Lazada, TikTok Shop như bình thường. Chúng tôi chỉ ghi nhận hạt gạo qua link.',
    step: '01',
  },
  {
    icon: Sparkles,
    title: 'Không trả thêm phí',
    body: 'Vun Vén nhận hoa hồng từ đối tác và chia lại phần lớn cho bạn dưới dạng hạt gạo thưởng.',
    step: '02',
  },
  {
    icon: Gift,
    title: 'Gom vào hũ mục tiêu',
    body: 'Đặt mục tiêu (cà phê hằng tuần, học phí cho con…) và gom hạt gạo về đó từng đơn hàng.',
    step: '03',
  },
];

export default function HomePageClient() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();

  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [loadingMerchants, setLoadingMerchants] = useState(true);

  const [storeQuery, setStoreQuery] = useState('');
  const [categoryQuery, setCategoryQuery] = useState('');
  const [grainQuery, setGrainQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoadingMerchants(true);
    merchantService
      .getMerchants({ featured: true, limit: 12 })
      .then((res: { merchants?: Merchant[]; data?: Merchant[] } | Merchant[]) => {
        if (cancelled) return;
        const list = Array.isArray(res)
          ? res
          : (res?.merchants ?? res?.data ?? []);
        setMerchants(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (!cancelled) setMerchants([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingMerchants(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const segments: SearchBarSegment[] = useMemo(
    () => [
      {
        key: 'store',
        label: 'CỬA HÀNG',
        placeholder: 'Shopee, Lazada, Tiki...',
        value: storeQuery,
        onChange: setStoreQuery,
      },
      {
        key: 'category',
        label: 'DANH MỤC',
        placeholder: 'Thời trang, mỹ phẩm...',
        value: categoryQuery,
        onChange: setCategoryQuery,
      },
      {
        key: 'grain',
        label: 'HẠT GẠO',
        placeholder: 'Mức tích từ...',
        value: grainQuery,
        onChange: setGrainQuery,
      },
    ],
    [storeQuery, categoryQuery, grainQuery],
  );

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (storeQuery.trim()) params.set('q', storeQuery.trim());
    if (categoryQuery.trim()) params.set('category', categoryQuery.trim());
    if (grainQuery.trim()) params.set('min', grainQuery.trim());
    router.push(`/merchants${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      {/* ─── Hero Band ─── */}
      <section className="relative overflow-hidden border-b border-hairline-soft">
        {/* Gradient accent — warm radial glow (brand moment #1) */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden>
          <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-gradient-radial from-[#f47b20]/10 via-[#f47b20]/3 to-transparent rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-gradient-radial from-[#f47b20]/5 via-transparent to-transparent rounded-full blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-[1280px] px-4 py-16 tablet:py-[64px]">
          <FadeInView direction="up" distance={20}>
            <div className="mx-auto max-w-3xl text-center">
              <p className="mb-3 text-uppercase-tag uppercase tracking-[0.32px] text-vv-textMuted">
                {isAuthenticated && user?.fullName ? `Xin chào, ${user.fullName}` : 'Vun Vén — Trợ lý mua sắm'}
              </p>
              <h1 className="text-display-xl text-ink">
                Tích hạt gạo cho mục tiêu của bạn.
              </h1>
              <p className="mx-auto mt-4 max-w-2xl text-body-md text-vv-textMuted">
                Mua sắm tại Shopee, Lazada, TikTok Shop và 1.000+ cửa hàng đối tác như bình thường.
                Vun Vén ghi nhận hạt gạo thưởng cho từng đơn hợp lệ, không thêm phí.
              </p>
            </div>
          </FadeInView>

          {/* Desktop search bar */}
          <FadeInView direction="up" distance={16} delay={0.15}>
            <div className="mx-auto mt-10 hidden max-w-4xl tablet:block">
              <SearchBarPill segments={segments} onSearch={handleSearch} />
            </div>
          </FadeInView>

          {/* Mobile search bar */}
          <div className="mx-auto mt-8 max-w-md tablet:hidden">
            <SearchBarPill segments={segments} onSearch={handleSearch} collapsed />
          </div>
        </div>
      </section>

      {/* ─── Top Merchants — Auto-scrolling marquee with fade edges ─── */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-[64px]">
          <FadeInView direction="up" distance={16}>
            <div className="mb-8 flex items-end justify-between">
              <div>
                <h2 className="text-display-md text-ink">Cửa hàng nổi bật</h2>
                <p className="mt-1 text-body-sm text-vv-textMuted">
                  Hãy bắt đầu với những đối tác cộng hạt gạo cao nhất tuần này.
                </p>
              </div>
              <Link
                href="/merchants"
                className="hidden items-center gap-1 text-button-sm text-ink underline-offset-4 hover:underline tablet:inline-flex"
              >
                Xem tất cả <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </FadeInView>

          {loadingMerchants ? (
            <div className="flex gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-md bg-surface-soft animate-pulse h-20 w-[300px] shrink-0"
                  aria-hidden
                />
              ))}
            </div>
          ) : merchants.length === 0 ? (
            <p className="text-body-sm text-vv-textMuted">Chưa có cửa hàng nổi bật để hiển thị.</p>
          ) : (
            <div className="marquee-fade overflow-hidden">
              <div className="animate-marquee flex gap-4">
                {/* Duplicate merchants for seamless loop */}
                {[...merchants.slice(0, 12), ...merchants.slice(0, 12)].map((m, i) => {
                  const logoUrl = resolveLogoUrl(m);
                  const rate = typeof m.commissionRate === 'number'
                    ? m.commissionRate
                    : m.cashbackRate || 0;
                  return (
                    <Link
                      key={`${m.merchantId ?? i}-${i}`}
                      href={`/merchants/${m.merchantId}`}
                      className="flex-shrink-0 flex items-center gap-3 rounded-md border border-hairline bg-canvas p-4 w-[280px] hover:shadow-card transition-shadow group"
                    >
                      {/* Logo — full size in container */}
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md overflow-hidden bg-surface-soft">
                        <img
                          src={logoUrl}
                          alt={m.merchantName}
                          className="h-full w-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(m.merchantName.charAt(0))}&background=f7f7f7&color=222222&size=128`;
                          }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-body-sm font-semibold text-ink truncate group-hover:text-vv-orange transition-colors">{m.merchantName}</p>
                        <p className="text-body-sm text-vv-orange font-medium">Đến {rate}% hạt gạo</p>
                      </div>
                      <span className="shrink-0 rounded-full border border-vv-orange px-3 py-1 text-button-sm font-medium text-vv-orange group-hover:bg-vv-orange group-hover:text-on-primary transition-colors">
                        Shop
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-8 flex justify-center tablet:hidden">
            <Button variant="secondary" size="md" asChild>
              <Link href="/merchants">
                Xem tất cả cửa hàng
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ─── Categories — 6-col grid (desktop 6, tablet 3, mobile 1) ─── */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-[64px]">
          <FadeInView direction="up" distance={16}>
            <div className="mb-8">
              <h2 className="text-display-md text-ink">Khám phá theo danh mục</h2>
              <p className="mt-1 text-body-sm text-vv-textMuted">
                Chọn nhóm hàng bạn quan tâm để xem các deal đang tích hạt gạo cao.
              </p>
            </div>
          </FadeInView>

          <div className="grid grid-cols-1 gap-4 tablet:grid-cols-3 desktop:grid-cols-6">
            {categories.map((c, i) => (
              <FadeInView key={c.href} direction="up" distance={12} delay={i * 0.04}>
                <Link
                  href={c.href}
                  className="group flex flex-col rounded-md border border-hairline bg-canvas p-5 transition-all hover:border-[#f47b20] hover:shadow-card hover-lift"
                >
                  <span className="text-3xl mb-3" aria-hidden>{c.icon}</span>
                  <p className="text-title-md text-ink">{c.label}</p>
                  {c.sub && <p className="text-body-sm text-vv-textMuted mt-1">{c.sub}</p>}
                </Link>
              </FadeInView>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Editorial Band — How it works ─── */}
      <section className="relative border-b border-hairline-soft overflow-hidden">
        {/* Subtle surface accent */}
        <div className="absolute inset-0 bg-surface-soft pointer-events-none" aria-hidden />

        <div className="relative mx-auto max-w-[1280px] px-4 py-[64px]">
          <FadeInView direction="up" distance={16}>
            <div className="mb-10 max-w-2xl">
              <h2 className="text-display-md text-ink">Cách Vun Vén hoạt động</h2>
              <p className="mt-1 text-body-sm text-vv-textMuted">
                Ba bước đơn giản để bắt đầu tích hạt gạo cho từng đơn mua sắm.
              </p>
            </div>
          </FadeInView>

          <div className="grid grid-cols-1 gap-8 tablet:grid-cols-3 tablet:gap-10">
            {valueProps.map((v, i) => {
              const Icon = v.icon;
              return (
                <FadeInView key={v.title} direction="up" distance={16} delay={i * 0.1}>
                  <div className="flex flex-col gap-4 rounded-md border border-hairline bg-canvas p-6 transition-shadow hover:shadow-card">
                    {/* Step number accent */}
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f47b20]/10 text-[#f47b20] text-title-md">
                        {v.step}
                      </span>
                      <Icon className="h-5 w-5 text-ink" aria-hidden />
                    </div>
                    <h3 className="text-title-md text-ink">{v.title}</h3>
                    <p className="text-body-md text-body">{v.body}</p>
                  </div>
                </FadeInView>
              );
            })}
          </div>

          <FadeInView direction="up" distance={12} delay={0.3}>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <Button variant="primary" size="md" asChild>
                <Link href="/how-it-works">Tìm hiểu cách tích hạt gạo</Link>
              </Button>
              <Button variant="secondary" size="md" asChild>
                <Link href="/extension">Cài extension Chrome</Link>
              </Button>
            </div>
          </FadeInView>
        </div>
      </section>

      {/* ─── Trust Band ─── */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-[64px]">
          <FadeInView direction="up" distance={16}>
            <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 tablet:grid-cols-3 tablet:gap-12">
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-[#f47b20]/10">
                  <Users className="h-5 w-5 text-[#f47b20]" aria-hidden />
                </div>
                <div>
                  <p className="text-title-md text-ink">+10.000 thành viên</p>
                  <p className="text-body-sm text-vv-textMuted">
                    Cộng đồng người dùng đã quen với việc mua sắm cùng Vun Vén.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-[#f47b20]/10">
                  <Tag className="h-5 w-5 text-[#f47b20]" aria-hidden />
                </div>
                <div>
                  <p className="text-title-md text-ink">1.000+ cửa hàng</p>
                  <p className="text-body-sm text-vv-textMuted">
                    Đối tác trải dài từ sàn lớn đến thương hiệu Việt.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-[#f47b20]/10">
                  <Gift className="h-5 w-5 text-[#f47b20]" aria-hidden />
                </div>
                <div>
                  <p className="text-title-md text-ink">Hạt gạo đổi quà</p>
                  <p className="text-body-sm text-vv-textMuted">
                    Đổi hạt gạo thành phần thưởng theo chính sách hiển thị trong tài khoản.
                  </p>
                </div>
              </div>
            </div>
          </FadeInView>
        </div>
      </section>

      {/* ─── CTA Band (unauthenticated only) ─── */}
      {!isAuthenticated && (
        <section className="relative overflow-hidden border-b border-hairline-soft">
          {/* Brand moment #2 — subtle orange glow */}
          <div className="absolute inset-0 pointer-events-none" aria-hidden>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-gradient-radial from-[#f47b20]/8 via-transparent to-transparent rounded-full blur-3xl" />
          </div>

          <div className="relative mx-auto max-w-[1280px] px-4 py-[64px]">
            <FadeInView direction="up" distance={16}>
              <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 text-center">
                <Zap className="h-8 w-8 text-[#f47b20]" aria-hidden />
                <h2 className="text-display-md text-ink">Sẵn sàng tích hạt gạo đầu tiên?</h2>
                <p className="text-body-md text-vv-textMuted">
                  Đăng ký miễn phí, tích hạt gạo từ ngay đơn hàng tiếp theo.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Button variant="pill" size="md" asChild>
                    <Link href="/register">Đăng ký miễn phí</Link>
                  </Button>
                  <Button variant="tertiary" size="md" asChild>
                    <Link href="/login">Đã có tài khoản? Đăng nhập</Link>
                  </Button>
                </div>
              </div>
            </FadeInView>
          </div>
        </section>
      )}
    </div>
  );
}
