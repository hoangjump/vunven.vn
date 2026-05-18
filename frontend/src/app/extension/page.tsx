'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Chrome,
  Zap,
  Bell,
  Shield,
  ShieldCheck,
  Star,
  CheckCircle2,
  MousePointerClick,
  Tag,
  Sparkles,
  ArrowRight,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Globe,
  Download,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { FadeInView } from '@/components/ui/fade-in-view';

// ─── Data ──────────────────────────────────────────

const features = [
  {
    icon: Bell,
    title: 'Tự động nhắc hạt gạo thưởng',
    description: 'Phát hiện trang có hạt gạo thưởng & nhắc bạn kích hoạt ngay lập tức',
  },
  {
    icon: Tag,
    title: 'Hiển thị % hạt gạo thưởng',
    description: 'Xem mức hạt gạo thưởng ngay trên mỗi sản phẩm khi duyệt web',
  },
  {
    icon: MousePointerClick,
    title: 'Kích hoạt 1 click',
    description: 'Chỉ 1 click để bật nhận hạt gạo — không cần mở trang VunVen',
  },
  {
    icon: Sparkles,
    title: 'Tìm mã giảm giá',
    description: 'Tự động tìm & áp dụng mã giảm giá tốt nhất khi thanh toán',
  },
];

const steps = [
  {
    step: '01',
    title: 'Cài đặt Extension',
    description: 'Thêm extension vào Chrome chỉ với 1 click — miễn phí hoàn toàn',
    icon: Download,
  },
  {
    step: '02',
    title: 'Đăng nhập VunVen',
    description: 'Đăng nhập bằng tài khoản Vun Vén hoặc đăng ký mới ngay trong extension',
    icon: Chrome,
  },
  {
    step: '03',
    title: 'Mua sắm & Nhận tiền',
    description: 'Extension tự động kích hoạt nhận hạt gạo — bạn chỉ cần mua sắm như bình thường',
    icon: Zap,
  },
];

const supportedSites = [
  { name: 'Shopee', hot: true },
  { name: 'Lazada', hot: true },
  { name: 'Tiki', hot: true },
  { name: 'Sendo', hot: false },
  { name: 'Agoda', hot: false },
  { name: 'Booking.com', hot: false },
  { name: 'Klook', hot: false },
  { name: 'Traveloka', hot: false },
  { name: 'FPT Shop', hot: false },
  { name: 'CellphoneS', hot: false },
  { name: 'Điện máy xanh', hot: false },
  { name: 'The Gioi Di Dong', hot: false },
];

const faqs = [
  {
    question: 'Extension có miễn phí không?',
    answer:
      'Có, extension hoàn toàn miễn phí, không có quảng cáo và không giới hạn tính năng.',
  },
  {
    question: 'Extension có hoạt động trên Firefox / Safari không?',
    answer:
      'Hiện tại hỗ trợ Chrome và các trình duyệt Chromium (Edge, Brave, Opera, Arc). Firefox & Safari sẽ sớm được hỗ trợ.',
  },
  {
    question: 'Tôi đã có tài khoản Vun Vén, có cần đăng ký lại không?',
    answer:
      'Không cần. Chỉ cần đăng nhập bằng tài khoản Vun Vén hiện có trong extension là xong.',
  },
  {
    question: 'Extension có làm chậm trình duyệt không?',
    answer:
      'Không. Extension được tối ưu và chỉ chạy khi bạn truy cập các trang mua sắm được hỗ trợ.',
  },
];

const securityPoints = [
  'Không thu thập dữ liệu cá nhân',
  'Không theo dõi lịch sử duyệt web',
  'Mã nguồn kiểm duyệt bởi Chrome Web Store',
  'Mã hoá SSL cho mọi kết nối',
];

// ─── Component ─────────────────────────────────────

export default function ExtensionPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const handleInstallExtension = () => {
    window.open('https://chrome.google.com/webstore/detail/vunven', '_blank');
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* ═══ HERO SECTION ═══ */}
      <section className="relative overflow-hidden border-b border-hairline-soft bg-surface-soft">
        <div className="relative mx-auto max-w-[1280px] px-4 py-section">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">
            {/* Left: Content */}
            <FadeInView direction="right">
              <div className="text-center lg:text-left">
                {/* Badge */}
                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-hairline bg-canvas px-4 py-2 shadow-flat">
                  <Chrome className="h-4 w-4 text-vv-orange" />
                  <span className="text-caption text-ink">Chrome Extension</span>
                  <Badge className="border-0 bg-surface-soft px-1.5 py-0 text-[10px] text-vv-orange">
                    Miễn phí
                  </Badge>
                </div>

                {/* Heading */}
                <h1 className="mb-5 text-display-xl text-ink leading-tight">
                  Hạt gạo thưởng{' '}
                  <span className="text-vv-orange">tự động</span> khi mua sắm
                </h1>

                <p className="mx-auto mb-8 max-w-lg text-body-md leading-relaxed text-vv-textMuted lg:mx-0">
                  Cài extension Vun Vén — tự động phát hiện, nhắc nhở và kích hoạt nhận hạt gạo.
                  Không bỏ lỡ bất kỳ đồng nào.
                </p>

                {/* CTA */}
                <div className="mb-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
                  <Button
                    variant="pill"
                    size="md"
                    className="h-14 px-8 rounded-full"
                    onClick={handleInstallExtension}
                  >
                    <Chrome className="mr-2 h-5 w-5" />
                    Thêm vào Chrome — Miễn phí
                    <ExternalLink className="ml-2 h-4 w-4 opacity-60" />
                  </Button>
                </div>

                {/* Trust signals */}
                <div className="flex items-center justify-center gap-6 text-body-sm text-vv-textMuted lg:justify-start">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-vv-sprout" />
                    Miễn phí 100%
                  </span>
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-vv-sprout" />
                    An toàn
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Star className="h-4 w-4 text-vv-orange" />
                    4.9 sao
                  </span>
                </div>

                {/* Stats row */}
                <div className="mt-10 flex justify-center gap-10 lg:justify-start">
                  {[
                    { value: '50K+', label: 'Người dùng' },
                    { value: '4.9', label: 'Đánh giá' },
                    { value: '500+', label: 'Website' },
                  ].map((stat) => (
                    <div key={stat.label} className="text-center lg:text-left">
                      <div className="text-display-md text-ink">{stat.value}</div>
                      <div className="mt-0.5 text-body-sm text-vv-textMuted">{stat.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </FadeInView>

            {/* Right: Browser Mockup */}
            <FadeInView direction="left" delay={0.2}>
              <div className="flex justify-center lg:justify-end">
                <div className="relative w-full max-w-[420px]">
                  <div className="overflow-hidden rounded-md border border-hairline bg-canvas shadow-card">
                    {/* Title bar */}
                    <div className="flex items-center gap-3 border-b border-hairline-soft bg-surface-soft px-4 py-3">
                      <div className="flex gap-1.5">
                        <div className="h-3 w-3 rounded-full bg-surface-strong" />
                        <div className="h-3 w-3 rounded-full bg-surface-strong" />
                        <div className="h-3 w-3 rounded-full bg-surface-strong" />
                      </div>
                      <div className="flex flex-1 items-center rounded-sm border border-hairline bg-canvas px-3 py-1.5 text-body-sm text-vv-textMuted">
                        <Shield className="mr-2 h-3.5 w-3.5 flex-shrink-0 text-vv-sprout" />
                        <span className="truncate">shopee.vn/product/...</span>
                      </div>
                      <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-sm bg-vv-orange">
                        <span className="text-[10px] font-bold text-on-primary">HT</span>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="space-y-4 p-5">
                      <div className="rounded-md border border-hairline-soft bg-surface-soft p-4">
                        <div className="mb-4 flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-vv-orange shadow-flat">
                            <span className="text-sm font-bold text-on-primary">HT</span>
                          </div>
                          <div>
                            <h4 className="text-title-md text-ink">Vun Vén</h4>
                            <div className="flex items-center gap-1.5">
                              <div className="h-1.5 w-1.5 rounded-full bg-vv-sprout" />
                              <span className="text-body-sm text-vv-sprout">Đang hoạt động</span>
                            </div>
                          </div>
                        </div>

                        <div className="mb-3 flex items-center justify-between rounded-sm border border-hairline bg-canvas px-3.5 py-2.5">
                          <span className="text-body-sm text-vv-textMuted">
                            Hạt gạo thưởng tại Shopee
                          </span>
                          <span className="text-title-md text-vv-orange">Đến 5%</span>
                        </div>

                        <button className="flex w-full items-center justify-center gap-2 rounded-sm bg-vv-orange py-2.5 text-body-sm font-semibold text-on-primary shadow-flat">
                          <Zap className="h-4 w-4" fill="white" />
                          Kích hoạt nhận hạt gạo
                        </button>
                      </div>

                      <div className="rounded-md border border-hairline p-3">
                        <div className="flex gap-3">
                          <div className="h-16 w-16 flex-shrink-0 rounded-sm bg-surface-soft" />
                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="h-3.5 w-full rounded-full bg-surface-strong" />
                            <div className="h-3.5 w-2/3 rounded-full bg-surface-strong" />
                            <div className="flex items-center gap-2 pt-0.5">
                              <span className="text-title-md text-vv-orange">₫299.000</span>
                              <span className="rounded bg-surface-soft px-1.5 py-0.5 text-[10px] font-medium text-vv-orange">
                                +5% hạt gạo thưởng
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </FadeInView>
          </div>
        </div>
      </section>

      {/* ═══ FEATURES SECTION ═══ */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <div className="mb-14 text-center">
              <h2 className="mb-3 text-display-md text-ink">Tính năng nổi bật</h2>
              <p className="mx-auto max-w-md text-body-md text-vv-textMuted">
                Không bỏ lỡ bất kỳ cơ hội nhận hạt gạo nào khi mua sắm online
              </p>
            </div>
          </FadeInView>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature, index) => (
              <FadeInView key={index} direction="up" delay={index * 0.1}>
                <div className="group relative h-full rounded-md border border-hairline bg-canvas p-6 transition-all hover:shadow-card">
                  <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-sm bg-surface-soft">
                    <feature.icon className="h-6 w-6 text-vv-orange" />
                  </div>
                  <h3 className="mb-2 text-title-md text-ink">{feature.title}</h3>
                  <p className="text-body-sm leading-relaxed text-vv-textMuted">
                    {feature.description}
                  </p>
                </div>
              </FadeInView>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ HOW IT WORKS ═══ */}
      <section className="border-b border-hairline-soft bg-surface-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <div className="mb-14 text-center">
              <h2 className="mb-3 text-display-md text-ink">Cách sử dụng</h2>
              <p className="mx-auto max-w-md text-body-md text-vv-textMuted">
                Chỉ 3 bước đơn giản — mất chưa đến 1 phút
              </p>
            </div>
          </FadeInView>

          <div className="mx-auto grid max-w-4xl grid-cols-1 gap-8 md:grid-cols-3">
            {steps.map((item, index) => (
              <FadeInView key={item.step} direction="up" delay={index * 0.15}>
                <div className="relative text-center">
                  <div className="relative mb-5 inline-flex">
                    <div className="flex h-16 w-16 items-center justify-center rounded-md border border-hairline bg-canvas shadow-flat transition-all hover:shadow-card">
                      <item.icon className="h-7 w-7 text-vv-orange" />
                    </div>
                    <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-sm bg-vv-orange text-xs font-bold text-on-primary shadow-flat">
                      {item.step}
                    </span>
                  </div>

                  <h4 className="mb-2 text-title-md text-ink">{item.title}</h4>
                  <p className="mx-auto max-w-xs text-body-sm leading-relaxed text-vv-textMuted">
                    {item.description}
                  </p>

                  {index < steps.length - 1 && (
                    <div className="absolute right-0 top-8 hidden translate-x-1/2 md:block">
                      <ArrowRight className="h-5 w-5 text-vv-textMuted" />
                    </div>
                  )}
                </div>
              </FadeInView>
            ))}
          </div>

          <FadeInView direction="up" delay={0.4}>
            <div className="mt-12 text-center">
              <Button variant="pill" size="md" onClick={handleInstallExtension}>
                <Chrome className="mr-2 h-5 w-5" />
                Cài đặt ngay — Miễn phí
              </Button>
            </div>
          </FadeInView>
        </div>
      </section>

      {/* ═══ SUPPORTED SITES ═══ */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <div className="mb-10 text-center">
              <h2 className="mb-3 text-display-md text-ink">Hỗ trợ 500+ website</h2>
              <p className="mx-auto max-w-md text-body-md text-vv-textMuted">
                Từ mua sắm, du lịch đến điện tử — tất cả đều có hạt gạo thưởng
              </p>
            </div>
          </FadeInView>

          <FadeInView direction="up" delay={0.15}>
            <div className="mx-auto flex max-w-3xl flex-wrap justify-center gap-2.5">
              {supportedSites.map((site) => (
                <div
                  key={site.name}
                  className={`inline-flex cursor-default items-center gap-1.5 rounded-full border px-4 py-2.5 text-body-sm font-medium transition-colors ${
                    site.hot
                      ? 'border-hairline bg-surface-soft text-vv-orange'
                      : 'border-hairline bg-canvas text-vv-textMuted hover:bg-surface-soft'
                  }`}
                >
                  {site.hot && <Zap className="h-3 w-3 text-vv-orange" />}
                  <Globe className="h-3 w-3 opacity-40" />
                  {site.name}
                </div>
              ))}
              <div className="inline-flex items-center rounded-full bg-vv-orange px-4 py-2.5 text-body-sm font-bold text-on-primary">
                +500 khác
              </div>
            </div>
          </FadeInView>
        </div>
      </section>

      {/* ═══ SECURITY SECTION ═══ */}
      <section className="border-b border-hairline-soft bg-surface-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <div className="mx-auto max-w-3xl">
              <div className="flex flex-col items-center gap-8 md:flex-row md:gap-12">
                <div className="flex-shrink-0">
                  <div className="flex h-20 w-20 items-center justify-center rounded-md border border-hairline bg-canvas">
                    <ShieldCheck className="h-10 w-10 text-vv-sprout" />
                  </div>
                </div>
                <div className="flex-1 text-center md:text-left">
                  <h3 className="mb-4 text-display-sm text-ink">Bảo mật & Riêng tư</h3>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {securityPoints.map((point) => (
                      <div
                        key={point}
                        className="flex items-center gap-2.5 text-body-sm text-vv-textMuted"
                      >
                        <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-vv-sprout" />
                        {point}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </FadeInView>
        </div>
      </section>

      {/* ═══ FAQ SECTION ═══ */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <div className="mb-12 text-center">
              <h2 className="mb-3 text-display-md text-ink">Câu hỏi thường gặp</h2>
            </div>
          </FadeInView>

          <div className="mx-auto max-w-2xl space-y-3">
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <FadeInView key={index} direction="up" delay={index * 0.08}>
                  <div
                    className={`rounded-md border transition-all duration-200 ${
                      isOpen
                        ? 'border-hairline bg-surface-soft shadow-flat'
                        : 'border-hairline bg-canvas'
                    }`}
                  >
                    <button
                      onClick={() => setOpenFaq(isOpen ? null : index)}
                      className="flex w-full items-center justify-between px-5 py-4 text-left"
                    >
                      <span className="pr-4 text-title-md text-ink">{faq.question}</span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 flex-shrink-0 text-vv-orange" />
                      ) : (
                        <ChevronDown className="h-4 w-4 flex-shrink-0 text-vv-textMuted" />
                      )}
                    </button>
                    <AnimatePresence>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <div className="px-5 pb-4 text-body-sm leading-relaxed text-vv-textMuted">
                            {faq.answer}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </FadeInView>
              );
            })}
          </div>
        </div>
      </section>

      {/* ═══ BOTTOM CTA ═══ */}
      <section>
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <div className="relative overflow-hidden rounded-md bg-vv-orange px-8 py-14 text-center md:py-16">
              <div className="relative z-10">
                <h2 className="mb-3 text-display-md text-on-primary">
                  Bắt đầu hạt gạo thưởng ngay hôm nay
                </h2>
                <p className="mx-auto mb-8 max-w-md text-body-md text-on-primary/80">
                  Cài đặt extension Vun Vén và không bao giờ bỏ lỡ cơ hội nhận hạt gạo thưởng
                </p>
                <Button
                  variant="secondary"
                  size="md"
                  className="h-14 rounded-full px-10 font-bold"
                  onClick={handleInstallExtension}
                >
                  <Chrome className="mr-2 h-5 w-5" />
                  Cài đặt miễn phí
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </div>
          </FadeInView>
        </div>
      </section>
    </div>
  );
}
