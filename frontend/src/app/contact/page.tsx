'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Mail, 
  Phone, 
  MapPin, 
  Clock, 
  MessageCircle, 
  CheckCircle,
  Send,
  Loader2,
  ExternalLink
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import toast from 'react-hot-toast';
import { cmsService } from '@/lib/api';
import { BrandWordmark, MarketingPageHero } from '@/components/marketing-page-hero';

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
      // API returns flat object: { contact_email, contact_address, ... }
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
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-20">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-md mx-auto px-4"
        >
          <div className="w-24 h-24 bg-gradient-to-br from-green-400 to-green-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
            <CheckCircle className="w-12 h-12 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Đã gửi thành công! 🎉
          </h1>
          <p className="text-gray-600 mb-8 leading-relaxed">
            Cảm ơn bạn đã liên hệ với <BrandWordmark className="mx-1" />. 
            Đội ngũ hỗ trợ sẽ phản hồi qua email trong vòng <span className="font-semibold">24 giờ</span> làm việc.
          </p>
          <Button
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
            className="bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 text-white px-8 py-3 rounded-xl"
          >
            Gửi yêu cầu khác
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <MarketingPageHero
        iconName="message"
        title="Liên hệ với"
        accent={<BrandWordmark />}
        description="Gửi yêu cầu hỗ trợ, phản hồi hoặc đề xuất hợp tác. Đội ngũ sẽ phản hồi qua email trong giờ làm việc."
      >
        <div className="space-y-3">
          <a href={`mailto:${settings.contact_email || 'support@vunven.vn'}`} className="block rounded-xl bg-gray-50 px-3 py-2 text-sm font-semibold text-orange-600">
            {settings.contact_email || 'support@vunven.vn'}
          </a>
          <div className="rounded-xl bg-gray-50 px-3 py-2 text-sm text-gray-600">
            {settings.working_hours || 'Thứ 2 - Thứ 6: 8:00 - 18:00'}
          </div>
        </div>
      </MarketingPageHero>

      <div className="container mx-auto px-4 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {/* Contact Info Cards */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className="lg:col-span-1 space-y-4">
            {/* Email Card */}
            <Card className="border border-gray-100 shadow-sm transition-all duration-300 group">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-orange-50 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Mail className="w-7 h-7 text-red-500" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">Email</h3>
                    <a href={`mailto:${settings.contact_email || 'support@vunven.vn'}`} className="text-red-500 hover:text-red-600 font-medium block transition-colors">
                      {settings.contact_email || 'support@vunven.vn'}
                    </a>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Address Card */}
            <Card className="border border-gray-100 shadow-sm transition-all duration-300 group">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-orange-50 rounded-xl flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-7 h-7 text-orange-500" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">Địa chỉ</h3>
                    <p className="text-gray-600 leading-relaxed">{settings.contact_address || '123 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh'}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Working Hours */}
            <Card className="border border-gray-100 shadow-sm transition-all duration-300 group">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-orange-50 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Clock className="w-6 h-6 text-orange-500" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">Giờ làm việc</h3>
                    <p className="text-gray-600 whitespace-pre-line leading-relaxed">{settings.working_hours || 'Thứ 2 - Thứ 6: 8:00 - 18:00\nThứ 7: 8:00 - 12:00'}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Contact Form */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }} className="lg:col-span-2">
            <Card className="border border-gray-100 shadow-sm">
              <CardContent className="p-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Gửi tin nhắn cho chúng tôi</h2>
                <p className="text-gray-500 mb-6">Chúng tôi sẽ phản hồi trong vòng 24 giờ làm việc.</p>

                {/* Category Selection */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-3">Bạn cần hỗ trợ về vấn đề gì?</label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {contactCategories.map((cat) => (
                      <button
                        key={cat.value}
                        type="button"
                        onClick={() => setFormData({ ...formData, category: cat.value })}
                        className={formData.category === cat.value
                          ? 'p-3 rounded-xl text-sm font-medium transition-all bg-orange-500 text-white shadow-sm'
                          : 'p-3 rounded-xl text-sm font-medium transition-all bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200'
                        }
                      >
                        <span className="mr-1">{cat.icon}</span> {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Họ và tên <span className="text-red-500">*</span></label>
                      <Input type="text" required value={formData.fullName} onChange={(e) => setFormData({ ...formData, fullName: e.target.value })} className="h-12 rounded-xl border-gray-200" placeholder="Nguyễn Văn A" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Email <span className="text-red-500">*</span></label>
                      <Input type="email" required value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="h-12 rounded-xl border-gray-200" placeholder="email@example.com" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Số điện thoại</label>
                      <Input type="tel" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="h-12 rounded-xl border-gray-200" placeholder="0912 345 678" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Tiêu đề <span className="text-red-500">*</span></label>
                      <Input type="text" required value={formData.subject} onChange={(e) => setFormData({ ...formData, subject: e.target.value })} className="h-12 rounded-xl border-gray-200" placeholder="Tiêu đề tin nhắn của bạn" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Nội dung <span className="text-red-500">*</span></label>
                    <textarea required rows={5} value={formData.message} onChange={(e) => setFormData({ ...formData, message: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-red-300 focus:ring focus:ring-red-200 focus:ring-opacity-50 resize-none transition-colors" placeholder="Mô tả chi tiết vấn đề hoặc câu hỏi của bạn..." />
                  </div>

                  <div className="flex items-center justify-between pt-4">
                    <p className="text-sm text-gray-500"><span className="text-red-500">*</span> Thông tin bắt buộc</p>
                    <Button type="submit" disabled={isSubmitting} className="bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 text-white px-8 py-3 h-12 rounded-xl font-semibold">
                      {isSubmitting ? (<><Loader2 className="mr-2 h-5 w-5 animate-spin" />Đang gửi...</>) : (<><Send className="mr-2 h-5 w-5" />Gửi tin nhắn</>)}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* FAQ Quick Links */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mt-16 max-w-2xl mx-auto">
          <Card className="border-0 shadow-lg bg-gradient-to-r from-gray-50 to-white">
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">❓</span>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-3">Câu hỏi thường gặp</h2>
              <p className="text-gray-600 mb-6">Có thể câu trả lời bạn cần đã có trong mục FAQ của chúng tôi.</p>
              <Button asChild variant="outline" className="rounded-xl border-2 border-gray-200 hover:border-red-300 hover:bg-red-50 px-6">
                <a href="/faq" className="inline-flex items-center">Xem FAQ<ExternalLink className="ml-2 h-4 w-4" /></a>
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
