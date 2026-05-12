import type { Metadata } from 'next';
import {
  Heart,
  Users,
  Target,
  Award,
  TrendingUp,
  Shield,
  Zap,
  Globe,
  Calendar
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FadeIn } from '@/components/fade-in';
import { BrandWordmark, MarketingPageHero } from '@/components/marketing-page-hero';

export const metadata: Metadata = {
  title: 'Về Chúng Tôi - Vun Vén | Nền Tảng Hoàn Tiền Mua Sắm Online #1 Việt Nam',
  description: 'Vun Vén (vunven.vn) là nền tảng hạt gạo thưởng mua sắm online hàng đầu Việt Nam. Hỗ trợ Shopee, Lazada, TikTok Shop và 1000+ cửa hàng. Hạt gạo thưởng nhanh, đổi thưởng dễ dàng về ngân hàng.',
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
    description: 'Nền tảng hạt gạo thưởng mua sắm online hàng đầu Việt Nam. Hỗ trợ Shopee, Lazada, TikTok Shop.',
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
  { value: '1000+', label: 'Đối tác', icon: Globe },
  { value: '50 tỷ+', label: 'Hạt gạo thưởng', icon: TrendingUp },
  { value: '99.9%', label: 'Hài lòng', icon: Heart }
];

const values = [
  {
    icon: Heart,
    title: 'Khách hàng là trọng tâm',
    description: 'Mọi quyết định đều hướng đến lợi ích tốt nhất cho người dùng'
  },
  {
    icon: Shield,
    title: 'Minh bạch & Tin cậy',
    description: 'Cam kết rõ ràng về mức hạt gạo thưởng và thời gian xử lý'
  },
  {
    icon: Zap,
    title: 'Đổi mới liên tục',
    description: 'Không ngừng cải tiến để mang đến trải nghiệm tốt hơn'
  },
  {
    icon: Target,
    title: 'Chất lượng dịch vụ',
    description: 'Hỗ trợ nhanh chóng và giải quyết vấn đề hiệu quả'
  }
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <MarketingPageHero
        iconName="target"
        title="Về"
        accent={<BrandWordmark />}
        description="Nền tảng hạt gạo thưởng mua sắm giúp người dùng tiết kiệm rõ ràng hơn sau mỗi đơn hàng online."
        stats={stats.map(({ value, label }) => ({ value, label }))}
      />

      {/* Mission Section */}
      <section className="py-12 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <FadeIn delay={0.2}>
              <Card className="border border-orange-100 shadow-sm bg-white overflow-hidden">
                <CardContent className="p-10 text-center relative">
                  <div className="relative z-10">
                    <Target className="w-10 h-10 mx-auto mb-4 text-orange-600" />
                    <h2 className="text-3xl font-bold mb-4 text-gray-950">Sứ mệnh của chúng tôi</h2>
                    <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                      "Giúp mỗi người Việt Nam tiết kiệm thông minh hơn khi mua sắm online. 
                      Chúng tôi tin rằng mọi người đều xứng đáng được nhận lại giá trị từ những gì họ chi tiêu."
                    </p>
                  </div>
                </CardContent>
              </Card>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <FadeIn delay={0.2}>
            <h2 className="text-3xl font-bold text-center mb-4">
              <span className="text-gray-900">Giá trị </span>
              <span className="text-orange-500">cốt lõi</span>
            </h2>
            <p className="text-gray-600 text-center mb-10 max-w-xl mx-auto">
              Những nguyên tắc định hướng mọi hoạt động của <BrandWordmark className="mx-1" />
            </p>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {values.map((value, index) => (
                <Card key={index} className="border-0 shadow-lg hover:shadow-xl transition-all group">
                  <CardContent className="p-6 text-center">
                    <div className="w-14 h-14 bg-gradient-to-br from-red-500 to-orange-500 rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                      <value.icon className="w-7 h-7 text-white" />
                    </div>
                    <h3 className="font-semibold text-gray-900 mb-2">{value.title}</h3>
                    <p className="text-sm text-gray-600">{value.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </FadeIn>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <FadeIn delay={0.5}>
            <Card className="border-0 shadow-xl bg-gradient-to-r from-red-500 to-orange-500 text-white max-w-3xl mx-auto">
              <CardContent className="p-10 text-center">
                <Award className="w-12 h-12 mx-auto mb-4 opacity-90" />
                <h2 className="text-2xl font-bold mb-3">
                  Trở thành một phần của <BrandWordmark className="ml-1 brightness-0 invert" />
                </h2>
                <p className="mb-6 opacity-90">Khám phá cơ hội nghề nghiệp hoặc trở thành đối tác của chúng tôi</p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Button asChild variant="secondary" className="rounded-xl px-6">
                    <a href="/careers">Cơ hội nghề nghiệp</a>
                  </Button>
                  <Button asChild variant="outline" className="rounded-xl px-6 bg-transparent border-white text-white hover:bg-white/10">
                    <a href="/partnership">Trở thành đối tác</a>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </FadeIn>
        </div>
      </section>
    </div>
  );
}
