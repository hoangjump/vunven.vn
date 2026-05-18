'use client';

import {
  MousePointerClick,
  ShoppingCart,
  Wallet,
  ArrowRight,
  CheckCircle,
  HelpCircle,
  Zap,
  Shield,
  Clock,
  Percent,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import Link from 'next/link';
import { FadeInView } from '@/components/ui/fade-in-view';
import { BrandWordmark } from '@/components/marketing-page-hero';

const steps = [
  {
    step: 1,
    icon: MousePointerClick,
    title: <>Truy cập qua <BrandWordmark className="mx-1" /></>,
    description: (
      <>
        Tìm cửa hàng bạn muốn mua sắm trên <BrandWordmark className="mx-1" /> và click vào nút
        &quot;Mua sắm&quot;. Bạn sẽ được chuyển đến website của cửa hàng.
      </>
    ),
  },
  {
    step: 2,
    icon: ShoppingCart,
    title: 'Mua sắm như bình thường',
    description:
      'Mua sắm và thanh toán trực tiếp trên website cửa hàng. Không cần nhập mã hay làm gì thêm!',
  },
  {
    step: 3,
    icon: CheckCircle,
    title: 'Đơn hàng được ghi nhận',
    description: (
      <>
        Đơn hàng của bạn được tự động ghi nhận trong hệ thống <BrandWordmark className="mx-1" />.
        Theo dõi trạng thái trong tài khoản.
      </>
    ),
  },
  {
    step: 4,
    icon: Wallet,
    title: 'Nhận hạt gạo',
    description:
      'Sau khi đơn hàng hoàn tất và được xác nhận, tiền hoàn sẽ được cộng vào tài khoản của bạn.',
  },
];

const benefits = [
  {
    icon: Percent,
    title: 'Hạt gạo thưởng cao nhất',
    description: 'Mức hạt gạo thưởng cạnh tranh, lên đến 30% giá trị đơn hàng',
  },
  {
    icon: Shield,
    title: 'An toàn & Uy tín',
    description: 'Mua sắm trực tiếp trên website chính hãng của cửa hàng',
  },
  {
    icon: Clock,
    title: 'Xử lý nhanh chóng',
    description: 'Hạt gạo thưởng được xử lý trong 7-30 ngày sau khi đơn hàng hoàn tất',
  },
  {
    icon: Zap,
    title: 'Miễn phí hoàn toàn',
    description: 'Không mất phí đăng ký hay sử dụng dịch vụ',
  },
];

const faqs = [
  {
    q: 'Tại sao tôi được nhận hạt gạo?',
    a: (
      <>
        Khi bạn mua sắm qua <BrandWordmark className="mx-1" />, cửa hàng trả cho chúng tôi một
        khoản hoa hồng. Chúng tôi chia sẻ phần lớn khoản này cho bạn dưới dạng hạt gạo thưởng.
      </>
    ),
  },
  {
    q: 'Hạt gạo thưởng có ảnh hưởng đến giá sản phẩm không?',
    a: 'Không! Giá sản phẩm không thay đổi. Bạn vẫn mua với giá gốc và còn được nhận thêm tiền hoàn.',
  },
  {
    q: 'Mất bao lâu để nhận được nhận hạt gạo?',
    a: 'Thời gian xử lý từ 7-30 ngày tùy thuộc vào chính sách của từng cửa hàng.',
  },
  {
    q: 'Tôi có thể rút hạt gạo thưởng như thế nào?',
    a: 'Khi số dư đạt mức tối thiểu, bạn có thể rút về tài khoản ngân hàng hoặc ví điện tử.',
  },
];

export default function HowItWorksPageClient() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Hero Section */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <div className="mx-auto max-w-3xl text-center">
              <p className="mb-3 text-uppercase-tag uppercase tracking-[0.32px] text-vv-textMuted">
                Hướng dẫn
              </p>
              <h1 className="text-display-xl text-ink">
                Hạt gạo thưởng online hoạt động như thế nào?
              </h1>
              <p className="mx-auto mt-4 max-w-2xl text-body-md text-vv-textMuted">
                Luồng hạt gạo thưởng gồm 4 bước: vào shop qua{' '}
                <BrandWordmark className="mx-1" />, mua hàng, chờ ghi nhận, sau đó đổi thưởng khi
                đủ điều kiện.
              </p>
              <div className="mt-6">
                <Button asChild variant="pill" size="pill">
                  <Link href="/register">Bắt đầu ngay — Miễn phí</Link>
                </Button>
              </div>
            </div>
          </FadeInView>
        </div>
      </section>

      {/* Steps Section */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <div className="mx-auto max-w-5xl space-y-6">
            {steps.map((step, index) => (
              <FadeInView key={step.step} direction="up" delay={index * 0.1}>
                <Card className="border border-hairline shadow-card">
                  <CardContent className="p-8">
                    <div className="flex items-start gap-4">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-surface-soft text-vv-orange">
                        <step.icon className="h-7 w-7" />
                      </div>
                      <div>
                        <div className="mb-1 text-body-sm font-medium text-vv-textMuted">
                          Bước {step.step}
                        </div>
                        <h3 className="text-display-sm text-ink mb-2">{step.title}</h3>
                        <p className="text-body-md text-vv-textMuted">{step.description}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </FadeInView>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <h2 className="text-display-md text-ink text-center mb-4">
              <span>Tại sao chọn </span>
              <BrandWordmark className="mx-1" />
              <span>?</span>
            </h2>
            <p className="text-body-md text-vv-textMuted text-center mb-10 max-w-xl mx-auto">
              Những lợi ích khi mua sắm qua nền tảng của chúng tôi
            </p>
          </FadeInView>

          <div className="grid grid-cols-1 gap-6 tablet:grid-cols-2 desktop:grid-cols-4 max-w-5xl mx-auto">
            {benefits.map((benefit, index) => (
              <FadeInView key={index} direction="up" delay={index * 0.1}>
                <Card className="border border-hairline shadow-card text-center h-full">
                  <CardContent className="p-6">
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-md bg-vv-orange">
                      <benefit.icon className="h-7 w-7 text-on-primary" />
                    </div>
                    <h3 className="text-title-md text-ink mb-2">{benefit.title}</h3>
                    <p className="text-body-sm text-vv-textMuted">{benefit.description}</p>
                  </CardContent>
                </Card>
              </FadeInView>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <h2 className="text-display-md text-ink text-center mb-10">
              <span>Câu hỏi </span>
              <span className="text-vv-orange">thường gặp</span>
            </h2>
          </FadeInView>

          <div className="mx-auto max-w-3xl space-y-4">
            {faqs.map((faq, index) => (
              <FadeInView key={index} direction="up" delay={index * 0.08}>
                <Card className="border border-hairline shadow-flat">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <HelpCircle className="h-6 w-6 shrink-0 text-vv-orange mt-0.5" />
                      <div>
                        <h3 className="text-title-md text-ink mb-2">{faq.q}</h3>
                        <p className="text-body-md text-vv-textMuted">{faq.a}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </FadeInView>
            ))}
          </div>

          <FadeInView direction="up" delay={0.3}>
            <div className="text-center mt-8">
              <Button asChild variant="outline" size="sm">
                <Link href="/faq">
                  Xem thêm câu hỏi <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </FadeInView>
        </div>
      </section>

      {/* CTA Section */}
      <section>
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <Card className="mx-auto max-w-3xl overflow-hidden border border-hairline bg-vv-orange text-on-primary shadow-card">
              <CardContent className="relative p-10 text-center">
                <div className="absolute -mr-20 -mt-20 right-0 top-0 h-40 w-40 rounded-full bg-white/10" />
                <div className="relative z-10">
                  <Wallet className="mx-auto mb-4 h-12 w-12 opacity-90" />
                  <h2 className="text-display-md text-on-primary mb-3">
                    Sẵn sàng nhận hạt gạo thưởng?
                  </h2>
                  <p className="mb-6 text-body-md text-on-primary/80">
                    Đăng ký miễn phí ngay hôm nay và bắt đầu tiết kiệm!
                  </p>
                  <div className="flex flex-col gap-4 justify-center sm:flex-row">
                    <Button asChild variant="secondary" size="md">
                      <Link href="/register">Đăng ký miễn phí</Link>
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      size="md"
                      className="border-white bg-transparent text-on-primary hover:bg-white/10"
                    >
                      <Link href="/merchants">Khám phá cửa hàng</Link>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </FadeInView>
        </div>
      </section>
    </div>
  );
}
