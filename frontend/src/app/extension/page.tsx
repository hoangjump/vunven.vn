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
  Users,
  Globe,
  Download,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import FadeIn from '@/components/animata/effects/fade-in';
import { StaggerContainer, StaggerItem } from '@/components/animata/effects/stagger';

// ─── Data ──────────────────────────────────────────

const features = [
  {
    icon: Bell,
    title: 'Tự động nhắc hạt gạo thưởng',
    description: 'Phát hiện trang có hạt gạo thưởng & nhắc bạn kích hoạt ngay lập tức',
    color: 'text-red-500',
    bg: 'bg-red-50',
  },
  {
    icon: Tag,
    title: 'Hiển thị % hạt gạo thưởng',
    description: 'Xem mức hạt gạo thưởng ngay trên mỗi sản phẩm khi duyệt web',
    color: 'text-orange-500',
    bg: 'bg-orange-50',
  },
  {
    icon: MousePointerClick,
    title: 'Kích hoạt 1 click',
    description: 'Chỉ 1 click để bật nhận hạt gạo — không cần mở trang VunVen',
    color: 'text-amber-500',
    bg: 'bg-amber-50',
  },
  {
    icon: Sparkles,
    title: 'Tìm mã giảm giá',
    description: 'Tự động tìm & áp dụng mã giảm giá tốt nhất khi thanh toán',
    color: 'text-emerald-500',
    bg: 'bg-emerald-50',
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
    icon: Users,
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
    answer: 'Có, extension hoàn toàn miễn phí, không có quảng cáo và không giới hạn tính năng.',
  },
  {
    question: 'Extension có hoạt động trên Firefox / Safari không?',
    answer: 'Hiện tại hỗ trợ Chrome và các trình duyệt Chromium (Edge, Brave, Opera, Arc). Firefox & Safari sẽ sớm được hỗ trợ.',
  },
  {
    question: 'Tôi đã có tài khoản Vun Vén, có cần đăng ký lại không?',
    answer: 'Không cần. Chỉ cần đăng nhập bằng tài khoản Vun Vén hiện có trong extension là xong.',
  },
  {
    question: 'Extension có làm chậm trình duyệt không?',
    answer: 'Không. Extension được tối ưu và chỉ chạy khi bạn truy cập các trang mua sắm được hỗ trợ.',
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
    <div className="min-h-screen bg-white">
      {/* ═══════════════════════════════════════════════
          HERO SECTION
       ═══════════════════════════════════════════════ */}
      <section className="relative overflow-hidden">
        {/* Subtle background gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-red-50 via-orange-50/60 to-white" />
        {/* Decorative circles */}
        <div className="absolute top-20 -right-32 w-96 h-96 bg-orange-100/40 rounded-full blur-3xl" />
        <div className="absolute -bottom-20 -left-20 w-72 h-72 bg-red-100/30 rounded-full blur-3xl" />

        <div className="relative container mx-auto px-4 pt-12 pb-16 md:pt-20 md:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* ── Left: Content ── */}
            <FadeIn direction="right" duration={0.5}>
              <div className="text-center lg:text-left">
                {/* Badge */}
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-orange-200 shadow-sm mb-6">
                  <Chrome className="h-4 w-4 text-orange-500" />
                  <span className="text-sm font-medium text-gray-700">Chrome Extension</span>
                  <Badge className="bg-green-100 text-green-700 text-[10px] px-1.5 py-0 border-0">
                    Miễn phí
                  </Badge>
                </div>

                {/* Heading */}
                <h1 className="text-4xl md:text-5xl lg:text-[56px] font-extrabold text-gray-900 leading-tight mb-5">
                  Hạt gạo thưởng{' '}
                  <span className="bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent">
                    tự động
                  </span>{' '}
                  khi mua sắm
                </h1>

                <p className="text-lg text-gray-500 leading-relaxed mb-8 max-w-lg mx-auto lg:mx-0">
                  Cài extension Vun Vén — tự động phát hiện, nhắc nhở và kích hoạt nhận hạt gạo. 
                  Không bỏ lỡ bất kỳ đồng nào.
                </p>

                {/* CTA */}
                <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start mb-8">
                  <Button
                    size="lg"
                    className="bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 text-white h-14 px-8 rounded-2xl font-semibold shadow-lg shadow-red-200/50 transition-all"
                    onClick={handleInstallExtension}
                  >
                    <Chrome className="h-5 w-5 mr-2" />
                    Thêm vào Chrome — Miễn phí
                    <ExternalLink className="h-4 w-4 ml-2 opacity-60" />
                  </Button>
                </div>

                {/* Trust signals */}
                <div className="flex items-center gap-6 text-sm text-gray-400 justify-center lg:justify-start">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                    Miễn phí 100%
                  </span>
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-green-500" />
                    An toàn
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Star className="h-4 w-4 text-amber-400" />
                    4.9 sao
                  </span>
                </div>

                {/* Stats row */}
                <div className="flex gap-10 mt-10 justify-center lg:justify-start">
                  {[
                    { value: '50K+', label: 'Người dùng' },
                    { value: '4.9', label: 'Đánh giá' },
                    { value: '500+', label: 'Website' },
                  ].map((stat) => (
                    <div key={stat.label} className="text-center lg:text-left">
                      <div className="text-2xl md:text-3xl font-extrabold text-gray-900">{stat.value}</div>
                      <div className="text-xs text-gray-400 mt-0.5">{stat.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </FadeIn>

            {/* ── Right: Browser Mockup ── */}
            <FadeIn direction="left" duration={0.5} delay={0.2}>
              <div className="flex justify-center lg:justify-end">
                <div className="relative w-full max-w-[420px]">
                  {/* Browser frame */}
                  <div className="bg-white rounded-2xl shadow-2xl shadow-gray-200/60 border border-gray-100 overflow-hidden">
                    {/* Title bar */}
                    <div className="flex items-center gap-3 px-4 py-3 bg-gray-50/80 border-b border-gray-100">
                      <div className="flex gap-1.5">
                        <div className="w-3 h-3 rounded-full bg-red-400" />
                        <div className="w-3 h-3 rounded-full bg-amber-400" />
                        <div className="w-3 h-3 rounded-full bg-green-400" />
                      </div>
                      <div className="flex-1 flex items-center bg-white rounded-lg px-3 py-1.5 text-sm text-gray-400 border border-gray-100">
                        <Shield className="h-3.5 w-3.5 text-green-500 mr-2 flex-shrink-0" />
                        <span className="truncate">shopee.vn/product/...</span>
                      </div>
                      <div className="w-8 h-8 bg-gradient-to-br from-red-500 to-orange-500 rounded-lg flex items-center justify-center flex-shrink-0">
                        <span className="text-white font-bold text-[10px]">HT</span>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-5 space-y-4">
                      {/* Extension popup card */}
                      <div className="rounded-xl border border-orange-100 bg-gradient-to-b from-orange-50/50 to-white p-4">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-orange-500 rounded-xl flex items-center justify-center shadow-sm">
                            <span className="text-white font-bold text-sm">HT</span>
                          </div>
                          <div>
                            <h4 className="font-bold text-gray-900 text-sm">Vun Vén</h4>
                            <div className="flex items-center gap-1.5">
                              <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                              <span className="text-xs text-green-600">Đang hoạt động</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between bg-white rounded-lg px-3.5 py-2.5 border border-gray-100 mb-3">
                          <span className="text-sm text-gray-600">Hạt gạo thưởng tại Shopee</span>
                          <span className="font-bold text-red-500 text-sm">Đến 5%</span>
                        </div>

                        <button className="w-full py-2.5 rounded-xl bg-gradient-to-r from-red-500 to-orange-500 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm">
                          <Zap className="h-4 w-4" fill="white" />
                          Kích hoạt nhận hạt gạo
                        </button>
                      </div>

                      {/* Mock product */}
                      <div className="rounded-xl border border-gray-100 p-3">
                        <div className="flex gap-3">
                          <div className="w-16 h-16 bg-gray-100 rounded-lg flex-shrink-0" />
                          <div className="flex-1 min-w-0 space-y-2">
                            <div className="h-3.5 bg-gray-100 rounded-full w-full" />
                            <div className="h-3.5 bg-gray-100 rounded-full w-2/3" />
                            <div className="flex items-center gap-2 pt-0.5">
                              <span className="text-red-500 font-bold text-sm">₫299.000</span>
                              <span className="text-[10px] bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded font-medium">
                                +5% hạt gạo thưởng
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Glow behind */}
                  <div className="absolute -inset-4 bg-gradient-to-br from-red-200/20 to-orange-200/20 rounded-3xl blur-2xl -z-10" />
                </div>
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════
          FEATURES SECTION
       ═══════════════════════════════════════════════ */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <FadeIn direction="up" duration={0.4}>
            <div className="text-center mb-14">
              <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-3">
                Tính năng nổi bật
              </h2>
              <p className="text-gray-400 max-w-md mx-auto">
                Không bỏ lỡ bất kỳ cơ hội nhận hạt gạo nào khi mua sắm online
              </p>
            </div>
          </FadeIn>

          <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map((feature, index) => (
              <StaggerItem key={index}>
                <div className="group relative bg-white border border-gray-100 rounded-2xl p-6 hover:border-orange-200 hover:shadow-lg hover:shadow-orange-50 transition-all duration-300 h-full">
                  <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl ${feature.bg} mb-4`}>
                    <feature.icon className={`h-6 w-6 ${feature.color}`} />
                  </div>
                  <h3 className="font-bold text-gray-900 mb-2">{feature.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{feature.description}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════
          HOW IT WORKS
       ═══════════════════════════════════════════════ */}
      <section className="py-16 md:py-24 bg-gray-50/60">
        <div className="container mx-auto px-4">
          <FadeIn direction="up" duration={0.4}>
            <div className="text-center mb-14">
              <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-3">
                Cách sử dụng
              </h2>
              <p className="text-gray-400 max-w-md mx-auto">
                Chỉ 3 bước đơn giản — mất chưa đến 1 phút
              </p>
            </div>
          </FadeIn>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {steps.map((item, index) => (
              <FadeIn key={item.step} direction="up" delay={index * 0.15}>
                <div className="relative text-center group">
                  {/* Step number */}
                  <div className="relative inline-flex mb-5">
                    <div className="w-16 h-16 rounded-2xl bg-white border border-gray-100 shadow-sm flex items-center justify-center group-hover:border-orange-200 group-hover:shadow-md transition-all duration-300">
                      <item.icon className="h-7 w-7 text-orange-500" />
                    </div>
                    <span className="absolute -top-2 -right-2 w-7 h-7 rounded-lg bg-gradient-to-br from-red-500 to-orange-500 text-white text-xs font-bold flex items-center justify-center shadow-sm">
                      {item.step}
                    </span>
                  </div>

                  <h4 className="font-bold text-gray-900 mb-2">{item.title}</h4>
                  <p className="text-sm text-gray-500 leading-relaxed max-w-xs mx-auto">{item.description}</p>

                  {/* Arrow connector (desktop) */}
                  {index < steps.length - 1 && (
                    <div className="hidden md:block absolute top-8 -right-4 translate-x-1/2">
                      <ArrowRight className="h-5 w-5 text-gray-300" />
                    </div>
                  )}
                </div>
              </FadeIn>
            ))}
          </div>

          {/* CTA under steps */}
          <FadeIn direction="up" delay={0.5}>
            <div className="text-center mt-12">
              <Button
                size="lg"
                className="bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 text-white h-13 px-8 rounded-2xl font-semibold shadow-lg shadow-red-200/40"
                onClick={handleInstallExtension}
              >
                <Chrome className="h-5 w-5 mr-2" />
                Cài đặt ngay — Miễn phí
              </Button>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════
          SUPPORTED SITES
       ═══════════════════════════════════════════════ */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <FadeIn direction="up" duration={0.4}>
            <div className="text-center mb-10">
              <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-3">
                Hỗ trợ 500+ website
              </h2>
              <p className="text-gray-400 max-w-md mx-auto">
                Từ mua sắm, du lịch đến điện tử — tất cả đều có hạt gạo thưởng
              </p>
            </div>
          </FadeIn>

          <div className="flex flex-wrap justify-center gap-2.5 max-w-3xl mx-auto">
            {supportedSites.map((site) => (
              <motion.div
                key={site.name}
                whileHover={{ scale: 1.05, y: -2 }}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium border transition-colors cursor-default ${
                  site.hot
                    ? 'bg-orange-50 border-orange-200 text-orange-700'
                    : 'bg-white border-gray-100 text-gray-600 hover:border-orange-100 hover:bg-orange-50/50'
                }`}
              >
                {site.hot && <Zap className="h-3 w-3 text-orange-500" />}
                <Globe className="h-3 w-3 opacity-40" />
                {site.name}
              </motion.div>
            ))}
            <div className="inline-flex items-center px-4 py-2.5 rounded-xl text-sm font-bold bg-gradient-to-r from-red-500 to-orange-500 text-white">
              +500 khác
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════
          SECURITY SECTION
       ═══════════════════════════════════════════════ */}
      <section className="py-16 md:py-20 bg-gray-50/60">
        <div className="container mx-auto px-4">
          <FadeIn direction="up" duration={0.4}>
            <div className="max-w-3xl mx-auto">
              <div className="flex flex-col md:flex-row items-center gap-8 md:gap-12">
                {/* Icon */}
                <div className="flex-shrink-0">
                  <div className="w-20 h-20 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center">
                    <ShieldCheck className="h-10 w-10 text-emerald-500" />
                  </div>
                </div>

                {/* Content */}
                <div className="text-center md:text-left flex-1">
                  <h3 className="text-2xl font-extrabold text-gray-900 mb-4">
                    Bảo mật & Riêng tư
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {securityPoints.map((point) => (
                      <div key={point} className="flex items-center gap-2.5 text-sm text-gray-600">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                        {point}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════
          FAQ SECTION
       ═══════════════════════════════════════════════ */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <FadeIn direction="up" duration={0.4}>
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-3">
                Câu hỏi thường gặp
              </h2>
            </div>
          </FadeIn>

          <div className="max-w-2xl mx-auto space-y-3">
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index;

              return (
                <FadeIn key={index} direction="up" delay={index * 0.08}>
                  <div
                    className={`rounded-2xl border transition-all duration-200 ${
                      isOpen
                        ? 'border-orange-200 bg-orange-50/30 shadow-sm'
                        : 'border-gray-100 bg-white hover:border-gray-200'
                    }`}
                  >
                    <button
                      onClick={() => setOpenFaq(isOpen ? null : index)}
                      className="w-full flex items-center justify-between px-5 py-4 text-left"
                    >
                      <span className="font-semibold text-gray-900 text-sm pr-4">{faq.question}</span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-orange-500 flex-shrink-0" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-gray-400 flex-shrink-0" />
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
                          <div className="px-5 pb-4 text-sm text-gray-500 leading-relaxed">
                            {faq.answer}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </FadeIn>
              );
            })}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════
          BOTTOM CTA
       ═══════════════════════════════════════════════ */}
      <section className="pb-16 md:pb-24">
        <div className="container mx-auto px-4">
          <FadeIn direction="up" duration={0.4}>
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-red-500 via-orange-500 to-amber-500 px-8 py-14 md:py-16 text-center">
              {/* Decorative dots */}
              <div className="absolute top-0 left-0 w-full h-full opacity-10">
                <div className="absolute top-4 left-8 w-2 h-2 bg-white rounded-full" />
                <div className="absolute top-12 right-12 w-3 h-3 bg-white rounded-full" />
                <div className="absolute bottom-8 left-1/4 w-2 h-2 bg-white rounded-full" />
                <div className="absolute bottom-4 right-1/3 w-1.5 h-1.5 bg-white rounded-full" />
              </div>

              <div className="relative z-10">
                <h2 className="text-3xl md:text-4xl font-extrabold text-white mb-3">
                  Bắt đầu hạt gạo thưởng ngay hôm nay
                </h2>
                <p className="text-white/80 mb-8 max-w-md mx-auto">
                  Cài đặt extension Vun Vén và không bao giờ bỏ lỡ cơ hội nhận hạt gạo thưởng
                </p>
                <Button
                  size="lg"
                  className="bg-white text-orange-600 hover:bg-gray-50 h-14 px-10 rounded-2xl font-bold shadow-lg"
                  onClick={handleInstallExtension}
                >
                  <Chrome className="h-5 w-5 mr-2" />
                  Cài đặt miễn phí
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>
    </div>
  );
}
