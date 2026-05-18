import Link from 'next/link';
import { Wrench, Link2, BarChart3, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FadeInView } from '@/components/ui/fade-in-view';

const benefits = [
  {
    icon: Link2,
    title: 'Tạo link affiliate',
    description: 'Chuyển đổi link Shopee thành link affiliate có tracking tự động.',
  },
  {
    icon: Globe,
    title: 'Landing pages',
    description: 'Tạo trang đích chuyên nghiệp với giao diện tùy chỉnh và SEO tối ưu.',
  },
  {
    icon: BarChart3,
    title: 'Theo dõi hiệu suất',
    description: 'Thống kê lượt xem, click và chuyển đổi realtime.',
  },
];

export default function PartnerToolIndex() {
  return (
    <div className="min-h-screen bg-canvas">
      {/* Hero band */}
      <section className="py-16 tablet:py-24">
        <div className="mx-auto max-w-[1280px] px-4 text-center">
          <FadeInView>
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-surface-soft mb-6">
              <Wrench className="w-7 h-7 text-ink" />
            </div>
            <h1 className="text-display-xl text-ink mb-4">
              Vun Vén Partner Tool
            </h1>
            <p className="text-body-md text-vv-textMuted max-w-lg mx-auto mb-8">
              Công cụ dành cho đối tác VunVen. Tạo link affiliate, landing page và theo dõi hiệu suất.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link href="/partner">
                <Button variant="pill" size="md">
                  Tìm hiểu về Partner
                </Button>
              </Link>
              <Link href="/login?redirect=/partner/dashboard">
                <Button variant="secondary" size="md">
                  Đăng nhập
                </Button>
              </Link>
            </div>
          </FadeInView>
        </div>
      </section>

      {/* Benefits grid */}
      <section className="py-16 border-t border-hairline">
        <div className="mx-auto max-w-[1280px] px-4">
          <FadeInView>
            <h2 className="text-display-md text-ink text-center mb-10">
              Công cụ affiliate mạnh mẽ
            </h2>
          </FadeInView>
          <div className="grid grid-cols-1 tablet:grid-cols-3 gap-4">
            {benefits.map((benefit, i) => (
              <FadeInView key={benefit.title} delay={i * 0.1}>
                <div className="rounded-md border border-hairline bg-canvas p-6 text-center">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-surface-soft mb-4">
                    <benefit.icon className="w-5 h-5 text-ink" />
                  </div>
                  <h3 className="text-title-md text-ink mb-2">{benefit.title}</h3>
                  <p className="text-body-sm text-vv-textMuted">{benefit.description}</p>
                </div>
              </FadeInView>
            ))}
          </div>
        </div>
      </section>

      {/* CTA band */}
      <section className="py-16 border-t border-hairline">
        <div className="mx-auto max-w-[1280px] px-4 text-center">
          <FadeInView>
            <p className="text-body-md text-vv-textMuted mb-6">
              Vui lòng truy cập đúng link từ đối tác để sử dụng công cụ.
            </p>
            <Link href="/partner">
              <Button variant="pill" size="md">
                Trở thành đối tác
              </Button>
            </Link>
          </FadeInView>
        </div>
      </section>
    </div>
  );
}
