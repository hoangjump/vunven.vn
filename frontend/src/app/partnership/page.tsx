'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Users2,
  Building2,
  Users,
  TrendingUp,
  Percent,
  Globe,
  CheckCircle,
  Send,
  ArrowRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { cmsService } from '@/lib/api';
import { BrandWordmark, MarketingPageHero } from '@/components/marketing-page-hero';

const benefits = [
  {
    icon: Users,
    title: 'Tiếp cận hàng triệu người dùng',
    description: <>Kết nối với cộng đồng người dùng mua sắm thông minh của <BrandWordmark className="mx-1" /></>
  },
  {
    icon: TrendingUp,
    title: 'Tăng doanh số bán hàng',
    description: 'Chuyển đổi cao hơn nhờ ưu đãi hạt gạo hấp dẫn'
  },
  {
    icon: Percent,
    title: 'Chi phí hợp lý',
    description: 'Chỉ trả phí khi có đơn hàng thành công - Performance-based'
  },
  {
    icon: Globe,
    title: 'Quảng bá đa kênh',
    description: <>Hiển thị trên website, app và các kênh marketing của <BrandWordmark className="mx-1" /></>
  }
];

const steps = [
  {
    step: '01',
    title: 'Đăng ký',
    description: 'Điền form đăng ký hợp tác'
  },
  {
    step: '02',
    title: 'Xét duyệt',
    description: 'Đội ngũ sẽ liên hệ trong 24h'
  },
  {
    step: '03',
    title: 'Tích hợp',
    description: 'Thiết lập tracking & ưu đãi'
  },
  {
    step: '04',
    title: 'Hoạt động',
    description: 'Bắt đầu nhận đơn hàng'
  }
];

export default function PartnershipPage() {
  const [formData, setFormData] = useState({
    companyName: '',
    website: '',
    contactName: '',
    email: '',
    phone: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');
    
    try {
      const res = await cmsService.submitPartnership({
        companyName: formData.companyName,
        contactName: formData.contactName,
        email: formData.email,
        phone: formData.phone || undefined,
        website: formData.website || undefined,
        partnershipType: 'merchant',
        description: formData.message
      });
      
      if (res.success) {
        setSubmitted(true);
      } else {
        setError(res.message || 'Có lỗi xảy ra, vui lòng thử lại');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Có lỗi xảy ra, vui lòng thử lại');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center p-8">
          <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-3">Đăng ký thành công!</h2>
          <p className="text-gray-600 mb-6">Chúng tôi sẽ liên hệ với bạn trong vòng 24 giờ.</p>
          <Button asChild className="bg-gradient-to-r from-red-500 to-orange-500 rounded-xl">
            <a href="/">Về trang chủ</a>
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <MarketingPageHero
        iconName="users"
        title="Hợp tác với"
        accent={<BrandWordmark />}
        description="Mở rộng kênh bán hàng bằng mô hình performance-based: có đơn hàng thành công mới phát sinh chi phí."
      >
        <div className="space-y-3">
          {steps.map((step) => (
            <div key={step.step} className="flex items-center gap-3 rounded-xl bg-gray-50 px-3 py-2">
              <span className="font-mono text-sm font-black text-orange-600">{step.step}</span>
              <span className="text-sm font-semibold text-gray-800">{step.title}</span>
            </div>
          ))}
        </div>
      </MarketingPageHero>

      {/* Benefits Section */}
      <section className="py-12">
        <div className="container mx-auto px-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <h2 className="text-2xl font-bold text-center mb-10">
              <span className="text-gray-900">Lợi ích khi </span>
              <span className="text-orange-500">hợp tác</span>
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {benefits.map((benefit, index) => (
                <Card key={index} className="border border-gray-100 shadow-sm transition-all hover:border-orange-100 group">
                  <CardContent className="p-6 text-center">
                    <div className="w-14 h-14 bg-orange-50 text-orange-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                      <benefit.icon className="w-7 h-7" />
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

      {/* Process Steps */}
      <section className="py-12 bg-white">
        <div className="container mx-auto px-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <h2 className="text-2xl font-bold text-center mb-10">
              <span className="text-gray-900">Quy trình </span>
              <span className="text-orange-500">hợp tác</span>
            </h2>
            <div className="grid md:grid-cols-4 gap-6 max-w-4xl mx-auto">
              {steps.map((step, index) => (
                <div key={index} className="text-center relative">
                  <div className="w-14 h-14 bg-orange-500 rounded-full flex items-center justify-center mx-auto mb-4 text-white font-bold text-lg shadow-sm">
                    {step.step}
                  </div>
                  {index < steps.length - 1 && (
                    <ArrowRight className="hidden md:block absolute top-8 -right-3 w-6 h-6 text-orange-300" />
                  )}
                  <h3 className="font-semibold text-gray-900 mb-1">{step.title}</h3>
                  <p className="text-sm text-gray-600">{step.description}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Registration Form */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
              <Card className="border border-gray-100 shadow-sm">
                <CardContent className="p-8">
                  <div className="text-center mb-8">
                    <Building2 className="w-12 h-12 text-orange-500 mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-gray-900">Đăng ký hợp tác</h2>
                    <p className="text-gray-600 mt-2">
                      Điền thông tin để bắt đầu hợp tác cùng <BrandWordmark className="mx-1" />
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="grid md:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Tên công ty *</label>
                        <Input
                          name="companyName"
                          value={formData.companyName}
                          onChange={handleChange}
                          placeholder="Công ty ABC"
                          required
                          className="rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Website</label>
                        <Input
                          name="website"
                          value={formData.website}
                          onChange={handleChange}
                          placeholder="https://example.com"
                          className="rounded-xl"
                        />
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Người liên hệ *</label>
                        <Input
                          name="contactName"
                          value={formData.contactName}
                          onChange={handleChange}
                          placeholder="Nguyễn Văn A"
                          required
                          className="rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Số điện thoại *</label>
                        <Input
                          name="phone"
                          value={formData.phone}
                          onChange={handleChange}
                          placeholder="0901 234 567"
                          required
                          className="rounded-xl"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
                      <Input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="email@company.com"
                        required
                        className="rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Ghi chú thêm</label>
                      <textarea
                        name="message"
                        value={formData.message}
                        onChange={handleChange}
                        placeholder="Mô tả về công ty và mong muốn hợp tác..."
                        rows={4}
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all resize-none"
                      />
                    </div>

                    {error && (
                      <div className="p-4 bg-red-50 text-red-600 rounded-xl text-sm">
                        {error}
                      </div>
                    )}

                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full h-12 bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 rounded-xl text-base font-medium"
                    >
                      {isSubmitting ? (
                        <span className="flex items-center gap-2">
                          <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Đang gửi...
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          <Send className="w-5 h-5" />
                          Gửi đăng ký
                        </span>
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}
