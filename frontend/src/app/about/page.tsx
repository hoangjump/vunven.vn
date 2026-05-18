import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Heart,
  Users,
  Target,
  Award,
  TrendingUp,
  Shield,
  Zap,
  Globe,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FadeInView } from '@/components/ui/fade-in-view';

export const metadata: Metadata = {
  title: 'Về Chúng Tôi - Vun Vén | Nền Tảng Hoàn Tiền Mua Sắm Online #1 Việt Nam',
  description:
    'Vun Vén (vunven.vn) là nền tảng hạt gạo thưởng mua sắm online hàng đầu Việt Nam. Hỗ trợ Shopee, Lazada, TikTok Shop và 1000+ cửa hàng. Hạt gạo thưởng nhanh, đổi thưởng dễ dàng về ngân hàng.',
  keywords: [
    'về chúng tôi Vun Vén',
    'giới thiệu vunven',
    'nền tảng hạt gạo thưởng việt nam',
    'app cashback uy tín',
    'hạt gạo thưởng mua sắm online',
    'vunven.vn là gì',
    'cashback việt nam',
  ],
  openGraph: {
    title: 'Về Chúng Tôi - Vun Vén',
    description:
      'Nền tảng hạt gạo thưởng mua sắm online hàng đầu Việt Nam. Hỗ trợ Shopee, Lazada, TikTok Shop.',
    url: 'https://vunven.vn/about',
    siteName: 'Vun Vén',
    locale: 'vi_VN',
    type: 'website',
    images: [
      {
        url: 'https://vunven.vn/og-image.svg?v=20260503',
        width: 1200,
        height: 630,
        alt: 'Vun Vén - Hạt gạo thưởng mua sắm online',
      },
    ],
  },
  alternates: {
    canonical: 'https://vunven.vn/about',
  },
};

const stats = [
  { value: '500K+', label: 'Người dùng', icon: Users },
  { value: '1.000+', label: 'Đối tác', icon: Globe },
  { value: '50 tỷ+', label: 'Hạt gạo thưởng', icon: TrendingUp },
  { value: '99,9%', label: 'Hài lòng', icon: Heart },
];

const values = [
  {
    icon: Heart,
    title: 'Khách hàng là trọng tâm',
    description: 'Mọi quyết định đều hướng đến lợi ích tốt nhất cho người dùng.',
  },
  {
    icon: Shield,
    title: 'Minh bạch & Tin cậy',
    description: 'Cam kết rõ ràng về mức hạt gạo thưởng và thời gian xử lý.',
  },
  {
    icon: Zap,
    title: 'Đổi mới liên tục',
    description: 'Không ngừng cải tiến để mang đến trải nghiệm tốt hơn.',
  },
  {
    icon: Target,
    title: 'Chất lượng dịch vụ',
    description: 'Hỗ trợ nhanh chóng và giải quyết vấn đề hiệu quả.',
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Hero */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <div className="mx-auto max-w-3xl text-center">
              <p className="mb-3 text-uppercase-tag uppercase tracking-[0.32px] text-vv-textMuted">
                Về Vun Vén
              </p>
              <h1 className="text-display-xl text-ink">
                Tiết kiệm thông minh hơn từ mỗi đơn mua sắm online.
              </h1>
              <p className="mx-auto mt-4 max-w-2xl text-body-md text-vv-textMuted">
                Vun Vén là nền tảng hạt gạo thưởng mua sắm giúp người Việt nhận lại
                một phần giá trị từ những gì họ chi tiêu hàng ngày.
              </p>
              <div className="mt-6">
                <Button asChild variant="pill" size="pill">
                  <Link href="/register">Bắt đầu ngay — Miễn phí</Link>
                </Button>
              </div>
            </div>
          </FadeInView>

          <FadeInView direction="up" delay={0.15}>
            <div className="mx-auto mt-12 grid max-w-4xl grid-cols-2 gap-8 tablet:grid-cols-4">
              {stats.map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.label} className="flex flex-col items-center text-center">
                    <Icon className="h-6 w-6 text-ink" aria-hidden />
                    <p className="mt-3 text-display-md text-ink tabular-nums">{s.value}</p>
                    <p className="text-body-sm text-vv-textMuted">{s.label}</p>
                  </div>
                );
              })}
            </div>
          </FadeInView>
        </div>
      </section>

      {/* Mission */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <div className="mx-auto max-w-3xl text-center">
              <Target className="mx-auto mb-4 h-8 w-8 text-ink" aria-hidden />
              <h2 className="text-display-md text-ink">Sứ mệnh của chúng tôi</h2>
              <p className="mx-auto mt-4 text-body-md text-body">
                Giúp mỗi người Việt Nam tiết kiệm thông minh hơn khi mua sắm online.
                Chúng tôi tin rằng mọi người đều xứng đáng được nhận lại giá trị từ
                những gì họ chi tiêu.
              </p>
            </div>
          </FadeInView>
        </div>
      </section>

      {/* Values */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <div className="mx-auto mb-10 max-w-2xl text-center">
              <h2 className="text-display-md text-ink">Giá trị cốt lõi</h2>
              <p className="mt-2 text-body-sm text-vv-textMuted">
                Những nguyên tắc định hướng mọi hoạt động của Vun Vén.
              </p>
            </div>
          </FadeInView>

          <div className="grid grid-cols-1 gap-8 tablet:grid-cols-2 desktop:grid-cols-4 desktop:gap-12">
            {values.map((v, i) => {
              const Icon = v.icon;
              return (
                <FadeInView key={v.title} direction="up" delay={i * 0.1}>
                  <div className="flex flex-col gap-3">
                    <Icon className="h-6 w-6 text-ink" aria-hidden />
                    <h3 className="text-title-md text-ink">{v.title}</h3>
                    <p className="text-body-md text-body">{v.description}</p>
                  </div>
                </FadeInView>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section>
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 text-center">
              <Award className="h-8 w-8 text-ink" aria-hidden />
              <h2 className="text-display-md text-ink">Đồng hành cùng Vun Vén</h2>
              <p className="text-body-md text-vv-textMuted">
                Khám phá cơ hội nghề nghiệp hoặc trở thành đối tác của chúng tôi.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Button asChild variant="pill" size="pill">
                  <Link href="/careers">Cơ hội nghề nghiệp</Link>
                </Button>
                <Button asChild variant="secondary" size="sm">
                  <Link href="/partnership">Trở thành đối tác</Link>
                </Button>
              </div>
            </div>
          </FadeInView>
        </div>
      </section>
    </div>
  );
}
