'use client';

import { motion } from 'framer-motion';
import {
  Lightbulb,
  MousePointerClick,
  ShoppingCart,
  Wallet,
  ArrowRight,
  CheckCircle,
  HelpCircle,
  Zap,
  Shield,
  Clock,
  Percent
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import Link from 'next/link';
import { BrandWordmark, MarketingPageHero } from '@/components/marketing-page-hero';

const steps = [
  {
    step: 1,
    icon: MousePointerClick,
    title: <>Truy cập qua <BrandWordmark className="mx-1" /></>,
    description: <>Tìm cửa hàng bạn muốn mua sắm trên <BrandWordmark className="mx-1" /> và click vào nút "Mua sắm". Bạn sẽ được chuyển đến website của cửa hàng.</>,
    color: 'from-blue-500 to-cyan-500'
  },
  {
    step: 2,
    icon: ShoppingCart,
    title: 'Mua sắm như bình thường',
    description: 'Mua sắm và thanh toán trực tiếp trên website cửa hàng. Không cần nhập mã hay làm gì thêm!',
    color: 'from-purple-500 to-pink-500'
  },
  {
    step: 3,
    icon: CheckCircle,
    title: 'Đơn hàng được ghi nhận',
    description: <>Đơn hàng của bạn được tự động ghi nhận trong hệ thống <BrandWordmark className="mx-1" />. Theo dõi trạng thái trong tài khoản.</>,
    color: 'from-green-500 to-emerald-500'
  },
  {
    step: 4,
    icon: Wallet,
    title: 'Nhận hạt gạo',
    description: 'Sau khi đơn hàng hoàn tất và được xác nhận, tiền hoàn sẽ được cộng vào tài khoản của bạn.',
    color: 'from-red-500 to-orange-500'
  }
];

const benefits = [
  {
    icon: Percent,
    title: 'Hạt gạo thưởng cao nhất',
    description: 'Mức hạt gạo thưởng cạnh tranh, lên đến 30% giá trị đơn hàng'
  },
  {
    icon: Shield,
    title: 'An toàn & Uy tín',
    description: 'Mua sắm trực tiếp trên website chính hãng của cửa hàng'
  },
  {
    icon: Clock,
    title: 'Xử lý nhanh chóng',
    description: 'Hạt gạo thưởng được xử lý trong 7-30 ngày sau khi đơn hàng hoàn tất'
  },
  {
    icon: Zap,
    title: 'Miễn phí hoàn toàn',
    description: 'Không mất phí đăng ký hay sử dụng dịch vụ'
  }
];

const faqs = [
  {
    q: 'Tại sao tôi được nhận hạt gạo?',
    a: <>Khi bạn mua sắm qua <BrandWordmark className="mx-1" />, cửa hàng trả cho chúng tôi một khoản hoa hồng. Chúng tôi chia sẻ phần lớn khoản này cho bạn dưới dạng hạt gạo thưởng.</>
  },
  {
    q: 'Hạt gạo thưởng có ảnh hưởng đến giá sản phẩm không?',
    a: 'Không! Giá sản phẩm không thay đổi. Bạn vẫn mua với giá gốc và còn được nhận thêm tiền hoàn.'
  },
  {
    q: 'Mất bao lâu để nhận được nhận hạt gạo?',
    a: 'Thời gian xử lý từ 7-30 ngày tùy thuộc vào chính sách của từng cửa hàng.'
  },
  {
    q: 'Tôi có thể rút hạt gạo thưởng như thế nào?',
    a: 'Khi số dư đạt mức tối thiểu, bạn có thể rút về tài khoản ngân hàng hoặc ví điện tử.'
  }
];

export default function HowItWorksPageClient() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <MarketingPageHero
        iconName="lightbulb"
        title="Hạt gạo thưởng online"
        accent="hoạt động như thế nào?"
        description={<>Luồng hạt gạo thưởng gồm 4 bước: vào shop qua <BrandWordmark className="mx-1" />, mua hàng, chờ ghi nhận, sau đó đổi thưởng khi đủ điều kiện.</>}
      >
        <div className="space-y-3">
          {steps.map((step) => (
            <div key={step.step} className="flex items-center gap-3 rounded-xl bg-gray-50 px-3 py-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-500 text-xs font-black text-white">{step.step}</span>
              <span className="text-sm font-semibold text-gray-800">{step.title}</span>
            </div>
          ))}
          <Button asChild className="mt-2 w-full rounded-xl bg-orange-500 hover:bg-orange-600">
            <Link href="/register">Bắt đầu ngay - Miễn phí</Link>
          </Button>
        </div>
      </MarketingPageHero>

      {/* Steps Section */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-5xl mx-auto">
            {steps.map((step, index) => (
              <motion.div 
                key={step.step}
                initial={{ opacity: 0, x: index % 2 === 0 ? -20 : 20 }} 
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`flex items-center gap-8 mb-12 ${index % 2 === 1 ? 'md:flex-row-reverse' : ''}`}
              >
                <div className="flex-1">
                  <Card className="border border-gray-100 shadow-sm transition-all">
                    <CardContent className="p-8">
                      <div className="flex items-start gap-4">
                        <div className="w-14 h-14 bg-orange-50 text-orange-600 rounded-2xl flex items-center justify-center shrink-0">
                          <step.icon className="w-7 h-7" />
                        </div>
                        <div>
                          <div className="text-sm text-gray-400 font-medium mb-1">Bước {step.step}</div>
                          <h3 className="text-xl font-bold text-gray-900 mb-2">{step.title}</h3>
                          <p className="text-gray-600">{step.description}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
                {index < steps.length - 1 && (
                  <div className="hidden md:flex w-12 h-12 bg-gray-100 rounded-full items-center justify-center shrink-0">
                    <ArrowRight className="w-6 h-6 text-gray-400" />
                  </div>
                )}
                {index === steps.length - 1 && (
                  <div className="hidden md:block w-12 shrink-0" />
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            <h2 className="text-3xl font-bold text-center mb-4">
              <span className="text-gray-900">Tại sao chọn </span>
              <BrandWordmark className="mx-1" />
              <span className="text-gray-900">?</span>
            </h2>
            <p className="text-gray-600 text-center mb-10 max-w-xl mx-auto">
              Những lợi ích khi mua sắm qua nền tảng của chúng tôi
            </p>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl mx-auto">
              {benefits.map((benefit, index) => (
                <Card key={index} className="border-0 shadow-lg hover:shadow-xl transition-all group text-center">
                  <CardContent className="p-6">
                    <div className="w-14 h-14 bg-gradient-to-br from-red-500 to-orange-500 rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                      <benefit.icon className="w-7 h-7 text-white" />
                    </div>
                    <h3 className="font-semibold text-gray-900 mb-2">{benefit.title}</h3>
                    <p className="text-sm text-gray-600">{benefit.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
            <h2 className="text-3xl font-bold text-center mb-10">
              <span className="text-gray-900">Câu hỏi </span>
              <span className="text-orange-500">thường gặp</span>
            </h2>
            <div className="max-w-3xl mx-auto space-y-4">
              {faqs.map((faq, index) => (
                <Card key={index} className="border-0 shadow-md">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <HelpCircle className="w-6 h-6 text-orange-500 shrink-0 mt-0.5" />
                      <div>
                        <h3 className="font-semibold text-gray-900 mb-2">{faq.q}</h3>
                        <p className="text-gray-600">{faq.a}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="text-center mt-8">
              <Button asChild variant="outline" className="rounded-xl">
                <Link href="/faq">Xem thêm câu hỏi <ArrowRight className="w-4 h-4 ml-2" /></Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
            <Card className="border-0 shadow-xl bg-gradient-to-r from-red-500 to-orange-500 text-white max-w-3xl mx-auto overflow-hidden">
              <CardContent className="p-10 text-center relative">
                <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -mr-20 -mt-20" />
                <div className="relative z-10">
                  <Wallet className="w-12 h-12 mx-auto mb-4 opacity-90" />
                  <h2 className="text-2xl font-bold mb-3">Sẵn sàng nhận hạt gạo thưởng?</h2>
                  <p className="mb-6 opacity-90">Đăng ký miễn phí ngay hôm nay và bắt đầu tiết kiệm!</p>
                  <div className="flex flex-col sm:flex-row gap-4 justify-center">
                    <Button asChild variant="secondary" className="rounded-xl px-8">
                      <Link href="/register">Đăng ký miễn phí</Link>
                    </Button>
                    <Button asChild variant="outline" className="rounded-xl px-8 bg-transparent border-white text-white hover:bg-white/10">
                      <Link href="/merchants">Khám phá cửa hàng</Link>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
