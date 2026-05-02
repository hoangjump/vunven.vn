'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/lib/store';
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
    color: 'from-gray-500 to-gray-600',
    borderColor: 'border-gray-200',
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
    color: 'from-orange-500 to-red-500',
    borderColor: 'border-orange-400',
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
    color: 'from-purple-500 to-indigo-600',
    borderColor: 'border-purple-300',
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
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-orange-50 via-white to-purple-50">
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-5" />
        <div className="relative container mx-auto px-4 py-20 md:py-32">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 bg-orange-100 text-orange-700 px-4 py-2 rounded-full text-sm font-medium mb-6">
              <Star className="w-4 h-4" />
              Chương trình Đối tác VunVen
            </div>
            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight">
              Trở thành{' '}
              <span className="bg-gradient-to-r from-orange-500 to-red-500 bg-clip-text text-transparent">
                Đối tác
              </span>{' '}
              <img src="/vunven.svg" alt="Vun Vén" className="inline-block h-10 md:h-14 align-middle" />
            </h1>
            <p className="text-lg md:text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              Công cụ affiliate mạnh mẽ: Landing pages, API chuyển đổi link, Creative feed tự động.
              Tăng thu nhập affiliate với bộ công cụ chuyên nghiệp.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={handleGetStarted}
                className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-orange-500 to-red-500 text-white px-8 py-4 rounded-xl font-semibold text-lg hover:shadow-lg hover:shadow-orange-200 transition-all duration-300 hover:-translate-y-0.5"
              >
                Bắt đầu ngay
                <ArrowRight className="w-5 h-5" />
              </button>
              <Link
                href="#pricing"
                className="inline-flex items-center justify-center gap-2 bg-white text-gray-700 px-8 py-4 rounded-xl font-semibold text-lg border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all duration-300"
              >
                Xem bảng giá
              </Link>
            </div>
            <div className="flex items-center justify-center gap-6 mt-8 text-sm text-gray-500">
              <div className="flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-green-500" />
                Miễn phí bắt đầu
              </div>
              <div className="flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-blue-500" />
                Thống kê realtime
              </div>
              <div className="flex items-center gap-1.5">
                <Link2 className="w-4 h-4 text-purple-500" />
                API mạnh mẽ
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Công cụ affiliate toàn diện
            </h2>
            <p className="text-gray-600 text-lg max-w-2xl mx-auto">
              Mọi thứ bạn cần để phát triển kênh affiliate, từ landing page đến API chuyển đổi link.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="group p-6 rounded-2xl border border-gray-100 hover:border-orange-200 hover:shadow-lg transition-all duration-300 bg-white"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-100 to-red-100 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <feature.icon className="w-6 h-6 text-orange-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-600 text-sm leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 bg-gradient-to-b from-gray-50 to-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Bảng giá đơn giản, minh bạch
            </h2>
            <p className="text-gray-600 text-lg">
              Chọn gói phù hợp với nhu cầu của bạn. Nâng cấp hoặc hạ cấp bất cứ lúc nào.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {tiers.map((tier) => (
              <div
                key={tier.name}
                className={`relative rounded-2xl p-8 transition-all duration-300 hover:-translate-y-1 ${
                  tier.highlight
                    ? 'bg-white border-2 border-orange-400 shadow-xl shadow-orange-100'
                    : 'bg-white border border-gray-200 hover:shadow-lg'
                }`}
              >
                {tier.highlight && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-orange-500 to-red-500 text-white px-4 py-1 rounded-full text-sm font-medium">
                    Phổ biến nhất
                  </div>
                )}
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${tier.color} flex items-center justify-center mb-4`}>
                  <tier.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900">{tier.name}</h3>
                <p className="text-gray-500 mt-1 text-sm">{tier.description}</p>
                <div className="mt-4 mb-6">
                  {tier.price === 0 ? (
                    <div className="text-3xl font-bold text-gray-900">Miễn phí</div>
                  ) : (
                    <div>
                      <span className="text-3xl font-bold text-gray-900">
                        {tier.price.toLocaleString('vi-VN')}đ
                      </span>
                      <span className="text-gray-500 text-sm">/tháng</span>
                    </div>
                  )}
                </div>
                <button
                  onClick={handleGetStarted}
                  className={`w-full py-3 rounded-xl font-semibold transition-all duration-300 ${
                    tier.highlight
                      ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white hover:shadow-lg hover:shadow-orange-200'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {tier.cta}
                </button>
                <div className="mt-6 space-y-3">
                  {tier.features.map((feature) => (
                    <div key={feature} className="flex items-start gap-2">
                      <Check className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                      <span className="text-sm text-gray-700">{feature}</span>
                    </div>
                  ))}
                  {tier.limitations.map((limitation) => (
                    <div key={limitation} className="flex items-start gap-2 opacity-50">
                      <Check className="w-5 h-5 text-gray-300 flex-shrink-0 mt-0.5" />
                      <span className="text-sm text-gray-400 line-through">{limitation}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-orange-500 to-red-500">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Sẵn sàng tăng thu nhập affiliate?
          </h2>
          <p className="text-orange-100 text-lg mb-8 max-w-xl mx-auto">
            Đăng ký miễn phí và bắt đầu sử dụng ngay. Không cần thẻ tín dụng.
          </p>
          <button
            onClick={handleGetStarted}
            className="inline-flex items-center gap-2 bg-white text-orange-600 px-8 py-4 rounded-xl font-semibold text-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5"
          >
            Đăng ký ngay
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </section>
    </div>
  );
}
