'use client';

import { useState, useEffect } from 'react';
import {
  Mail,
  MapPin,
  Clock,
  CheckCircle,
  Send,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FadeInView } from '@/components/ui/fade-in-view';
import toast from 'react-hot-toast';
import { cmsService } from '@/lib/api';

interface ContactSettings {
  contact_email?: string;
  support_email?: string;
  contact_phone?: string;
  contact_address?: string;
  working_hours?: string;
  facebook_url?: string;
  zalo_url?: string;
}

const contactCategories = [
  { value: 'general', label: 'Thông tin chung', icon: '📋' },
  { value: 'cashback', label: 'Vấn đề hạt gạo thưởng', icon: '💰' },
  { value: 'withdrawal', label: 'Đổi thưởng', icon: '🏦' },
  { value: 'technical', label: 'Hỗ trợ kỹ thuật', icon: '🔧' },
  { value: 'partnership', label: 'Hợp tác kinh doanh', icon: '🤝' },
  { value: 'feedback', label: 'Góp ý & Phản hồi', icon: '💬' },
];

export default function ContactPage() {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    category: 'general',
    subject: '',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [settings, setSettings] = useState<ContactSettings>({});

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const response = await cmsService.getSettings();
      const data = response.data || response;
      setSettings({
        contact_email: data.contact_email,
        support_email: data.support_email || data.contact_email,
        contact_phone: data.contact_phone || data.contact_hotline,
        contact_address: data.contact_address,
        working_hours: data.working_hours,
        facebook_url: data.social_facebook,
        zalo_url: data.social_zalo,
      });
    } catch {
      // Use default settings
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      await cmsService.submitContact(formData);
      setIsSubmitted(true);
      toast.success('Cảm ơn bạn đã liên hệ! Chúng tôi sẽ phản hồi trong 24 giờ.');
    } catch {
      toast.error('Có lỗi xảy ra. Vui lòng thử lại sau.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center py-section">
        <FadeInView direction="up">
          <div className="mx-auto max-w-md text-center px-4">
            <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-vv-orange shadow-card">
              <CheckCircle className="h-12 w-12 text-on-primary" />
            </div>
            <h1 className="text-display-md text-ink mb-4">Đã gửi thành công! 🎉</h1>
            <p className="text-body-md text-vv-textMuted mb-8 leading-relaxed">
              Cảm ơn bạn đã liên hệ với Vun Vén. Đội ngũ hỗ trợ sẽ phản hồi qua email
              trong vòng <span className="font-semibold text-ink">24 giờ</span> làm việc.
            </p>
            <Button
              variant="pill"
              onClick={() => {
                setIsSubmitted(false);
                setFormData({
                  fullName: '',
                  email: '',
                  phone: '',
                  category: 'general',
                  subject: '',
                  message: '',
                });
              }}
            >
              Gửi yêu cầu khác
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
                Hỗ trợ
              </p>
              <h1 className="text-display-xl text-ink">Liên hệ với Vun Vén</h1>
              <p className="mx-auto mt-4 max-w-2xl text-body-md text-vv-textMuted">
                Gửi yêu cầu hỗ trợ, phản hồi hoặc đề xuất hợp tác. Đội ngũ sẽ phản hồi
                qua email trong giờ làm việc.
              </p>
            </div>
          </FadeInView>
        </div>
      </section>

      {/* Content */}
      <section>
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[320px_1fr]">
            {/* Contact Info */}
            <FadeInView direction="up" delay={0.1}>
              <div className="space-y-4">
                <div className="rounded-md border border-hairline bg-canvas p-6 shadow-card">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm bg-surface-soft">
                      <Mail className="h-6 w-6 text-vv-orange" />
                    </div>
                    <div>
                      <h3 className="text-title-md text-ink mb-1">Email</h3>
                      <a
                        href={`mailto:${settings.contact_email || 'support@vunven.vn'}`}
                        className="text-body-sm text-vv-orange hover:underline"
                      >
                        {settings.contact_email || 'support@vunven.vn'}
                      </a>
                    </div>
                  </div>
                </div>

                <div className="rounded-md border border-hairline bg-canvas p-6 shadow-card">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm bg-surface-soft">
                      <MapPin className="h-6 w-6 text-vv-orange" />
                    </div>
                    <div>
                      <h3 className="text-title-md text-ink mb-1">Địa chỉ</h3>
                      <p className="text-body-sm text-vv-textMuted leading-relaxed">
                        {settings.contact_address || '123 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-md border border-hairline bg-canvas p-6 shadow-card">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm bg-surface-soft">
                      <Clock className="h-6 w-6 text-vv-orange" />
                    </div>
                    <div>
                      <h3 className="text-title-md text-ink mb-1">Giờ làm việc</h3>
                      <p className="text-body-sm text-vv-textMuted whitespace-pre-line leading-relaxed">
                        {settings.working_hours || 'Thứ 2 - Thứ 6: 8:00 - 18:00\nThứ 7: 8:00 - 12:00'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </FadeInView>

            {/* Contact Form */}
            <FadeInView direction="up" delay={0.2}>
              <div className="rounded-md border border-hairline bg-canvas p-8 shadow-card">
                <h2 className="text-display-sm text-ink mb-2">Gửi tin nhắn cho chúng tôi</h2>
                <p className="text-body-sm text-vv-textMuted mb-6">
                  Chúng tôi sẽ phản hồi trong vòng 24 giờ làm việc.
                </p>

                {/* Category Selection */}
                <div className="mb-6">
                  <label className="block text-body-sm text-ink mb-3">
                    Bạn cần hỗ trợ về vấn đề gì?
                  </label>
                  <div className="grid grid-cols-2 gap-2 tablet:grid-cols-3">
                    {contactCategories.map((cat) => (
                      <button
                        key={cat.value}
                        type="button"
                        onClick={() => setFormData({ ...formData, category: cat.value })}
                        className={
                          formData.category === cat.value
                            ? 'rounded-sm p-3 text-body-sm bg-vv-orange text-on-primary shadow-card transition-colors'
                            : 'rounded-sm p-3 text-body-sm bg-surface-soft text-ink border border-hairline hover:bg-surface-strong transition-colors'
                        }
                      >
                        <span className="mr-1">{cat.icon}</span> {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 gap-5 tablet:grid-cols-2">
                    <div>
                      <label className="block text-body-sm text-ink mb-2">
                        Họ và tên <span className="text-vv-orange">*</span>
                      </label>
                      <Input
                        type="text"
                        required
                        value={formData.fullName}
                        onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                        className="h-12 rounded-sm border-hairline"
                        placeholder="Nguyễn Văn A"
                      />
                    </div>
                    <div>
                      <label className="block text-body-sm text-ink mb-2">
                        Email <span className="text-vv-orange">*</span>
                      </label>
                      <Input
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="h-12 rounded-sm border-hairline"
                        placeholder="email@example.com"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 tablet:grid-cols-2">
                    <div>
                      <label className="block text-body-sm text-ink mb-2">Số điện thoại</label>
                      <Input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="h-12 rounded-sm border-hairline"
                        placeholder="0912 345 678"
                      />
                    </div>
                    <div>
                      <label className="block text-body-sm text-ink mb-2">
                        Tiêu đề <span className="text-vv-orange">*</span>
                      </label>
                      <Input
                        type="text"
                        required
                        value={formData.subject}
                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                        className="h-12 rounded-sm border-hairline"
                        placeholder="Tiêu đề tin nhắn của bạn"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-body-sm text-ink mb-2">
                      Nội dung <span className="text-vv-orange">*</span>
                    </label>
                    <textarea
                      required
                      rows={5}
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      className="w-full rounded-sm border border-hairline bg-canvas px-4 py-3 text-ink transition-colors focus:border-ink focus:outline-none focus:ring-0 resize-none"
                      placeholder="Mô tả chi tiết vấn đề hoặc câu hỏi của bạn..."
                    />
                  </div>

                  <div className="flex items-center justify-between pt-4">
                    <p className="text-body-sm text-vv-textMuted">
                      <span className="text-vv-orange">*</span> Thông tin bắt buộc
                    </p>
                    <Button type="submit" disabled={isSubmitting} variant="pill">
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                          Đang gửi...
                        </>
                      ) : (
                        <>
                          <Send className="mr-2 h-5 w-5" />
                          Gửi tin nhắn
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </div>
            </FadeInView>
          </div>

          {/* FAQ Quick Link */}
          <FadeInView direction="up" delay={0.3}>
            <div className="mx-auto mt-section max-w-2xl text-center">
              <div className="rounded-md border border-hairline bg-surface-soft p-8 shadow-card">
                <span className="mb-4 block text-3xl">❓</span>
                <h2 className="text-display-sm text-ink mb-3">Câu hỏi thường gặp</h2>
                <p className="text-body-md text-vv-textMuted mb-6">
                  Có thể câu trả lời bạn cần đã có trong mục FAQ của chúng tôi.
                </p>
                <Button asChild variant="outline" className="rounded-full">
                  <a href="/faq" className="inline-flex items-center">
                    Xem FAQ <ExternalLink className="ml-2 h-4 w-4" />
                  </a>
                </Button>
              </div>
            </div>
          </FadeInView>
        </div>
      </section>
    </div>
  );
}
