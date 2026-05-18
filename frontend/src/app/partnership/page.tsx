'use client';

import { useState } from 'react';
import {
  Building2,
  Users,
  TrendingUp,
  Percent,
  Globe,
  CheckCircle,
  Send,
  ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FadeInView } from '@/components/ui/fade-in-view';
import { cmsService } from '@/lib/api';

const benefits = [
  {
    icon: Users,
    title: 'Tiếp cận hàng triệu người dùng',
    description: 'Kết nối với cộng đồng người dùng mua sắm thông minh của Vun Vén.',
  },
  {
    icon: TrendingUp,
    title: 'Tăng doanh số bán hàng',
    description: 'Chuyển đổi cao hơn nhờ ưu đãi hạt gạo hấp dẫn.',
  },
  {
    icon: Percent,
    title: 'Chi phí hợp lý',
    description: 'Chỉ trả phí khi có đơn hàng thành công — Performance-based.',
  },
  {
    icon: Globe,
    title: 'Quảng bá đa kênh',
    description: 'Hiển thị trên website, app và các kênh marketing của Vun Vén.',
  },
];

const steps = [
  { step: '01', title: 'Đăng ký', description: 'Điền form đăng ký hợp tác' },
  { step: '02', title: 'Xét duyệt', description: 'Đội ngũ sẽ liên hệ trong 24h' },
  { step: '03', title: 'Tích hợp', description: 'Thiết lập tracking & ưu đãi' },
  { step: '04', title: 'Hoạt động', description: 'Bắt đầu nhận đơn hàng' },
];

export default function PartnershipPage() {
  const [formData, setFormData] = useState({
    companyName: '',
    website: '',
    contactName: '',
    email: '',
    phone: '',
    message: '',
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
        description: formData.message,
      });

      if (res.success) {
        setSubmitted(true);
      } else {
        setError(res.message || 'Có lỗi xảy ra, vui lòng thử lại');
      }
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      setError(apiErr.response?.data?.message || 'Có lỗi xảy ra, vui lòng thử lại');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <FadeInView direction="up">
          <div className="mx-auto max-w-md text-center px-4">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-vv-orange">
              <CheckCircle className="h-10 w-10 text-on-primary" />
            </div>
            <h2 className="text-display-sm text-ink mb-3">Đăng ký thành công!</h2>
            <p className="text-body-md text-vv-textMuted mb-6">
              Chúng tôi sẽ liên hệ với bạn trong vòng 24 giờ.
            </p>
            <Button asChild variant="pill" size="pill">
              <a href="/">Về trang chủ</a>
            </Button>
          </div>
        </FadeInView>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Hero */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <div className="mx-auto max-w-3xl text-center">
              <p className="mb-3 text-uppercase-tag uppercase tracking-[0.32px] text-vv-textMuted">
                Đối tác
              </p>
              <h1 className="text-display-xl text-ink">Hợp tác với Vun Vén</h1>
              <p className="mx-auto mt-4 max-w-2xl text-body-md text-vv-textMuted">
                Mở rộng kênh bán hàng bằng mô hình performance-based: có đơn hàng thành
                công mới phát sinh chi phí.
              </p>
            </div>
          </FadeInView>
        </div>
      </section>

      {/* Benefits */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <h2 className="text-display-md text-ink text-center mb-10">Lợi ích khi hợp tác</h2>
          </FadeInView>
          <div className="grid grid-cols-1 gap-6 tablet:grid-cols-2 desktop:grid-cols-4">
            {benefits.map((benefit, index) => {
              const Icon = benefit.icon;
              return (
                <FadeInView key={benefit.title} direction="up" delay={index * 0.05}>
                  <div className="rounded-md border border-hairline bg-canvas p-6 text-center shadow-card">
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-sm bg-surface-soft text-vv-orange">
                      <Icon className="h-7 w-7" />
                    </div>
                    <h3 className="text-title-md text-ink mb-2">{benefit.title}</h3>
                    <p className="text-body-sm text-vv-textMuted">{benefit.description}</p>
                  </div>
                </FadeInView>
              );
            })}
          </div>
        </div>
      </section>

      {/* Process Steps */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <h2 className="text-display-md text-ink text-center mb-10">Quy trình hợp tác</h2>
          </FadeInView>
          <FadeInView direction="up" delay={0.1}>
            <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 tablet:grid-cols-4">
              {steps.map((step, index) => (
                <div key={step.step} className="relative text-center">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-vv-orange text-on-primary font-bold text-lg shadow-card">
                    {step.step}
                  </div>
                  {index < steps.length - 1 && (
                    <ArrowRight className="absolute -right-3 top-8 hidden h-6 w-6 text-vv-textMuted tablet:block" />
                  )}
                  <h3 className="text-title-md text-ink mb-1">{step.title}</h3>
                  <p className="text-body-sm text-vv-textMuted">{step.description}</p>
                </div>
              ))}
            </div>
          </FadeInView>
        </div>
      </section>

      {/* Registration Form */}
      <section>
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <div className="mx-auto max-w-2xl">
            <FadeInView direction="up">
              <div className="rounded-md border border-hairline bg-canvas p-8 shadow-card">
                <div className="mb-8 text-center">
                  <Building2 className="mx-auto mb-4 h-8 w-8 text-ink" aria-hidden />
                  <h2 className="text-display-md text-ink">Đăng ký hợp tác</h2>
                  <p className="mt-2 text-body-md text-vv-textMuted">
                    Điền thông tin để bắt đầu hợp tác cùng Vun Vén.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 gap-5 tablet:grid-cols-2">
                    <div>
                      <label className="block text-body-sm text-ink mb-2">Tên công ty *</label>
                      <Input
                        name="companyName"
                        value={formData.companyName}
                        onChange={handleChange}
                        placeholder="Công ty ABC"
                        required
                        className="h-12 rounded-sm border-hairline"
                      />
                    </div>
                    <div>
                      <label className="block text-body-sm text-ink mb-2">Website</label>
                      <Input
                        name="website"
                        value={formData.website}
                        onChange={handleChange}
                        placeholder="https://example.com"
                        className="h-12 rounded-sm border-hairline"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 tablet:grid-cols-2">
                    <div>
                      <label className="block text-body-sm text-ink mb-2">Người liên hệ *</label>
                      <Input
                        name="contactName"
                        value={formData.contactName}
                        onChange={handleChange}
                        placeholder="Nguyễn Văn A"
                        required
                        className="h-12 rounded-sm border-hairline"
                      />
                    </div>
                    <div>
                      <label className="block text-body-sm text-ink mb-2">Số điện thoại *</label>
                      <Input
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        placeholder="0901 234 567"
                        required
                        className="h-12 rounded-sm border-hairline"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-body-sm text-ink mb-2">Email *</label>
                    <Input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="email@company.com"
                      required
                      className="h-12 rounded-sm border-hairline"
                    />
                  </div>

                  <div>
                    <label className="block text-body-sm text-ink mb-2">Ghi chú thêm</label>
                    <textarea
                      name="message"
                      value={formData.message}
                      onChange={handleChange}
                      placeholder="Mô tả về công ty và mong muốn hợp tác..."
                      rows={4}
                      className="w-full rounded-sm border border-hairline bg-canvas px-4 py-3 text-ink transition-colors focus:border-ink focus:outline-none focus:ring-0 resize-none"
                    />
                  </div>

                  {error && (
                    <div className="rounded-sm border border-hairline bg-surface-soft p-4 text-body-sm text-vv-orange">
                      {error}
                    </div>
                  )}

                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    variant="pill"
                    className="w-full"
                  >
                    {isSubmitting ? (
                      <span className="flex items-center gap-2">
                        <div className="h-5 w-5 animate-spin rounded-full border-2 border-on-primary/30 border-t-on-primary" />
                        Đang gửi...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <Send className="h-5 w-5" />
                        Gửi đăng ký
                      </span>
                    )}
                  </Button>
                </form>
              </div>
            </FadeInView>
          </div>
        </div>
      </section>
    </div>
  );
}
