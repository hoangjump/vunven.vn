'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/lib/store';
import { FadeInView } from '@/components/ui/fade-in-view';
import { Button } from '@/components/ui/button';
import {
  Rocket,
  Zap,
  Crown,
  Check,
  ArrowRight,
  Globe,
  Code2,
  Palette,
  Image,
  Star,
  Shield,
  BarChart3,
  Link2,
} from 'lucide-react';

const tiers = [
  {
    name: 'Free',
    price: 0,
    priceLabel: 'Miễn phí',
    description: 'Bắt đầu với các công cụ cơ bản',
    cta: 'Bắt đầu miễn phí',
    highlight: false,
    icon: Rocket,
    features: [
      '5 lượt tìm kiếm/ngày (Extension)',
      '1 keyword, tối đa 50 SP',
      '1 Landing page (co-brand)',
      '500 API requests/tháng',
      'Tạo link affiliate Shopee',
    ],
    limitations: [
      'Hiển thị "Powered by VunVen"',
      'Không Bulk Crawl, Export, Analytics',
    ],
  },
  {
    name: 'Pro',
    price: 199000,
    priceLabel: '199.000đ/tháng',
    description: 'Dành cho affiliate chuyên nghiệp',
    cta: 'Nâng cấp Pro',
    highlight: true,
    icon: Zap,
    features: [
      '100 lượt tìm kiếm/ngày (Extension)',
      '20 keywords, 1.000 SP/keyword',
      'Bulk Crawler + Export CSV + Phân tích',
      '5 Landing pages (full branding)',
      'SEO, OG image, Floating icons',
      '100.000 API requests/tháng',
      'Hỗ trợ ưu tiên',
    ],
    limitations: [],
  },
  {
    name: 'Ultra',
    price: 499000,
    priceLabel: '499.000đ/tháng',
    description: 'Giải pháp toàn diện cho doanh nghiệp',
    cta: 'Nâng cấp Ultra',
    highlight: false,
    icon: Crown,
    features: [
      'Unlimited tìm kiếm + keywords + SP',
      'Tất cả tính năng Pro',
      'Unlimited Landing pages (white-label)',
      'Unlimited API requests',
      '5 thiết bị Extension',
      'Batch convert link',
      'Dedicated support',
    ],
    limitations: [],
  },
];

const features = [
  {
    icon: Globe,
    title: 'Landing Pages',
    description: 'Tạo trang đích chuyên nghiệp với link affiliate tự động chuyển đổi. Tùy chỉnh giao diện, SEO và theo dõi hiệu suất.',
  },
  {
    icon: Code2,
    title: 'API Convert Link',
    description: 'API chuyển đổi link affiliate cho Shopee, Lazada, TikTok Shop. Tích hợp vào website, bot, ứng dụng của bạn.',
  },
  {
    icon: Image,
    title: 'Creative Feed',
    description: 'Tự động tạo banner, hình ảnh quảng cáo từ sản phẩm. Tối ưu cho Facebook, Zalo, Telegram.',
  },
  {
    icon: Palette,
    title: 'Custom Branding',
    description: 'Tùy chỉnh logo, màu sắc, font chữ cho trang đích. Xây dựng thương hiệu affiliate riêng.',
  },
];

export default function PartnerPage() {
  const { isAuthenticated } = useAuthStore();
  const router = useRouter();

  const handleGetStarted = () => {
    if (isAuthenticated) {
      router.push('/partner/dashboard');
    } else {
      router.push('/login?redirect=/partner/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-canvas">
      {/* Hero Section */}
      <section className="border-b border-hairline">
        <div className="mx-auto max-w-[1280px] px-4 py-16 tablet:py-24">
          <FadeInView>
            <div className="max-w-3xl mx-auto text-center">
              <div className="inline-flex items-center gap-2 bg-surface-soft text-[var(--vv-primary)] px-4 py-2 rounded-full text-body-sm font-medium mb-6">
                <Star className="w-4 h-4" />
                Chương trình Đối tác VunVen
              </div>
              <h1 className="text-display-xl text-ink mb-4">
                Trở thành{' '}
                <span className="text-[var(--vv-primary)]">Đối tác</span>{' '}
                <img src="/vunven.svg" alt="Vun Vén" className="inline-block h-8 tablet:h-10 align-middle" />
              </h1>
              <p className="text-body-md text-vv-textMuted mb-8 max-w-2xl mx-auto">
                Công cụ affiliate mạnh mẽ: Landing pages, API chuyển đổi link, Creative feed tự động.
                Tăng thu nhập affiliate với bộ công cụ chuyên nghiệp.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button variant="pill" size="md" onClick={handleGetStarted}>
                  Bắt đầu ngay
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
                <Link href="#pricing">
                  <Button variant="secondary" size="md">
                    Xem bảng giá
                  </Button>
                </Link>
              </div>
              <div className="flex items-center justify-center gap-6 mt-8 text-body-sm text-vv-textMuted">
                <div className="flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-[var(--vv-success)]" />
                  Miễn phí bắt đầu
                </div>
                <div className="flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4 text-legal-link" />
                  Thống kê realtime
                </div>
                <div className="flex items-center gap-1.5">
                  <Link2 className="w-4 h-4 text-vv-textMuted" />
                  API mạnh mẽ
                </div>
              </div>
            </div>
          </FadeInView>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 tablet:py-20 border-b border-hairline">
        <div className="mx-auto max-w-[1280px] px-4">
          <FadeInView>
            <div className="text-center mb-12">
              <h2 className="text-display-md text-ink mb-3">
                Công cụ affiliate toàn diện
              </h2>
              <p className="text-body-md text-vv-textMuted max-w-2xl mx-auto">
                Mọi thứ bạn cần để phát triển kênh affiliate, từ landing page đến API chuyển đổi link.
              </p>
            </div>
          </FadeInView>
          <div className="grid grid-cols-1 tablet:grid-cols-2 desktop:grid-cols-4 gap-4">
            {features.map((feature, i) => (
              <FadeInView key={feature.title} delay={i * 0.08}>
                <div className="p-6 rounded-md border border-hairline bg-canvas hover:shadow-card transition-shadow">
                  <div className="w-12 h-12 rounded-full bg-surface-soft flex items-center justify-center mb-4">
                    <feature.icon className="w-5 h-5 text-ink" />
                  </div>
                  <h3 className="text-title-md text-ink mb-2">{feature.title}</h3>
                  <p className="text-body-sm text-vv-textMuted leading-relaxed">{feature.description}</p>
                </div>
              </FadeInView>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-16 tablet:py-20 border-b border-hairline bg-surface-soft">
        <div className="mx-auto max-w-[1280px] px-4">
          <FadeInView>
            <div className="text-center mb-12">
              <h2 className="text-display-md text-ink mb-3">
                Bảng giá đơn giản, minh bạch
              </h2>
              <p className="text-body-md text-vv-textMuted">
                Chọn gói phù hợp với nhu cầu của bạn. Nâng cấp hoặc hạ cấp bất cứ lúc nào.
              </p>
            </div>
          </FadeInView>
          <div className="grid grid-cols-1 tablet:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {tiers.map((tier, i) => (
              <FadeInView key={tier.name} delay={i * 0.1}>
                <div
                  className={`relative rounded-md p-6 tablet:p-8 bg-canvas ${
                    tier.highlight
                      ? 'border-2 border-[var(--vv-primary)] shadow-card'
                      : 'border border-hairline hover:shadow-card transition-shadow'
                  }`}
                >
                  {tier.highlight && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[var(--vv-primary)] text-on-primary px-4 py-1 rounded-full text-badge font-semibold">
                      Phổ biến nhất
                    </div>
                  )}
                  <div className="w-10 h-10 rounded-full bg-surface-soft flex items-center justify-center mb-4">
                    <tier.icon className="w-5 h-5 text-ink" />
                  </div>
                  <h3 className="text-display-sm text-ink">{tier.name}</h3>
                  <p className="text-body-sm text-vv-textMuted mt-1">{tier.description}</p>
                  <div className="mt-4 mb-6">
                    {tier.price === 0 ? (
                      <div className="text-display-md text-ink">Miễn phí</div>
                    ) : (
                      <div>
                        <span className="text-display-md text-ink">
                          {tier.price.toLocaleString('vi-VN')}đ
                        </span>
                        <span className="text-body-sm text-vv-textMuted">/tháng</span>
                      </div>
                    )}
                  </div>
                  <Button
                    variant={tier.highlight ? 'pill' : 'outline'}
                    size="md"
                    className="w-full"
                    onClick={handleGetStarted}
                  >
                    {tier.cta}
                  </Button>
                  <div className="mt-6 space-y-3">
                    {tier.features.map((feature) => (
                      <div key={feature} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[var(--vv-success)] flex-shrink-0 mt-0.5" />
                        <span className="text-body-sm text-ink">{feature}</span>
                      </div>
                    ))}
                    {tier.limitations.map((limitation) => (
                      <div key={limitation} className="flex items-start gap-2 opacity-50">
                        <Check className="w-4 h-4 text-hairline flex-shrink-0 mt-0.5" />
                        <span className="text-body-sm text-vv-textMuted line-through">{limitation}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </FadeInView>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section — single hot moment */}
      <section className="py-16 tablet:py-20 bg-[var(--vv-primary)]">
        <div className="mx-auto max-w-[1280px] px-4 text-center">
          <FadeInView>
            <h2 className="text-display-md text-on-primary mb-3">
              Sẵn sàng tăng thu nhập affiliate?
            </h2>
            <p className="text-body-md text-on-primary/80 mb-8 max-w-xl mx-auto">
              Đăng ký miễn phí và bắt đầu sử dụng ngay. Không cần thẻ tín dụng.
            </p>
            <Button
              variant="secondary"
              size="md"
              onClick={handleGetStarted}
              className="border-on-primary text-ink bg-canvas hover:bg-surface-soft"
            >
              Đăng ký ngay
              <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </FadeInView>
        </div>
      </section>
    </div>
  );
}
