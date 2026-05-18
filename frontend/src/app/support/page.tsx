'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { 
  Search, 
  HelpCircle, 
  MessageCircle, 
  Mail, 
  ArrowRight, 
  Sparkles,
  CreditCard,
  User,
  Package,
  Loader2,
  Send,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { cmsService } from '@/lib/api';

interface FaqItem {
  faqId: number;
  question: string;
  answer: string;
}

const supportCategories = [
  {
    title: 'Hạt gạo thưởng',
    description: 'Câu hỏi về tỷ lệ, thời gian nhận hạt gạo thưởng',
    icon: Sparkles,
    color: 'text-green-600 bg-green-50',
    link: '/faq?category=cashback',
  },
  {
    title: 'Đổi thưởng',
    description: 'Hướng dẫn đổi thưởng về tài khoản ngân hàng',
    icon: CreditCard,
    color: 'text-vv-orange bg-orange-50',
    link: '/faq?category=withdrawal',
  },
  {
    title: 'Tài khoản',
    description: 'Quản lý thông tin cá nhân và bảo mật',
    icon: User,
    color: 'text-blue-600 bg-blue-50',
    link: '/faq?category=account',
  },
  {
    title: 'Đơn hàng',
    description: 'Theo dõi và xác nhận đơn hàng',
    icon: Package,
    color: 'text-purple-600 bg-purple-50',
    link: '/faq?category=orders',
  },
];

export default function SupportPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [featuredFaqs, setFeaturedFaqs] = useState<FaqItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [settings, setSettings] = useState<{ contact_email?: string; social_facebook?: string; social_telegram?: string }>({});

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // Load FAQs
      const faqResponse = await cmsService.getFaqs({ featured: true });
      const faqData = faqResponse.data || faqResponse;
      if (Array.isArray(faqData)) {
        setFeaturedFaqs(faqData.slice(0, 5));
      }
      
      // Load settings
      const settingsResponse = await cmsService.getSettings();
      const settingsData = settingsResponse.data || settingsResponse;
      setSettings(settingsData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `/faq?search=${encodeURIComponent(searchQuery)}`;
    }
  };

  return (
    <div className="min-h-screen bg-canvas">
      {/* Hero Section */}
      <section className="border-b border-hairline bg-canvas py-10">
        <div className="container mx-auto max-w-5xl px-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="mb-6 flex items-start gap-4">
              <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-md bg-orange-50 text-vv-orange">
                <MessageCircle className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-ink md:text-3xl">
                  Trung tâm hỗ trợ Vun Vén
                </h1>
                <p className="mt-1 max-w-2xl text-sm text-vv-textMuted">
                  Tìm câu trả lời nhanh, tạo yêu cầu hỗ trợ hoặc liên hệ trực tiếp với đội ngũ Vun Vén.
                </p>
              </div>
            </div>

            {/* Search Box */}
            <form onSubmit={handleSearch} className="max-w-2xl">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-vv-textMuted" />
                <Input
                  type="text"
                  placeholder="Tìm kiếm câu hỏi, hướng dẫn..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-12 rounded-md border-hairline bg-surface-soft pl-12 text-base shadow-none focus:bg-canvas"
                />
                <Button 
                  type="submit"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-sm bg-vv-orange hover:bg-vv-orangeHover"
                >
                  Tìm kiếm
                </Button>
              </div>
            </form>
          </motion.div>
        </div>
      </section>

      <div className="container mx-auto max-w-6xl px-4 py-8">
        {/* Support Categories */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mb-16">
          <h2 className="mb-4 text-xl font-bold text-ink">Chọn chủ đề cần hỗ trợ</h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
            {supportCategories.map((cat, index) => (
              <Link key={index} href={cat.link}>
                <Card className="h-full cursor-pointer rounded-md border-hairline shadow-card transition-colors hover:border-vv-orange">
                  <CardContent className="p-5">
                    <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-sm ${cat.color}`}>
                      <cat.icon className="h-5 w-5" />
                    </div>
                    <h3 className="mb-1 font-semibold text-ink">{cat.title}</h3>
                    <p className="text-sm text-vv-textMuted">{cat.description}</p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </motion.div>

        {/* Featured FAQs */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mb-16">
          <h2 className="mb-4 text-xl font-bold text-ink">Câu hỏi thường gặp</h2>
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-vv-orange" />
            </div>
          ) : (
            <div className="max-w-3xl space-y-3">
              {featuredFaqs.map((faq) => (
                <Card key={faq.faqId} className="rounded-md border-hairline shadow-card transition-colors hover:border-vv-orange">
                  <CardContent className="p-5">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-sm bg-orange-50">
                        <HelpCircle className="w-5 h-5 text-vv-orange" />
                      </div>
                      <div>
                        <h3 className="font-medium text-ink mb-1">{faq.question}</h3>
                        <p className="text-sm text-vv-textMuted line-clamp-2">{faq.answer}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              <div className="pt-4">
                <Button asChild variant="outline" className="rounded-md">
                  <Link href="/faq">Xem tất cả FAQ <ArrowRight className="ml-2 h-4 w-4" /></Link>
                </Button>
              </div>
            </div>
          )}
        </motion.div>

        {/* Support Tickets CTA */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="mb-16">
          <div className="max-w-3xl">
            <Card className="overflow-hidden rounded-md border-orange-100 bg-orange-50 text-ink shadow-card">
              <CardContent className="flex flex-col gap-5 p-6 md:flex-row md:items-center">
                <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-md bg-canvas text-vv-orange shadow-card">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <div className="flex-1 text-center md:text-left">
                  <h3 className="mb-1 text-lg font-bold">Cần hỗ trợ riêng?</h3>
                  <p className="text-sm text-vv-textMuted">Tạo yêu cầu để đội ngũ Vun Vén kiểm tra và phản hồi theo hồ sơ tài khoản của bạn.</p>
                </div>
                <Link
                  href="/support/tickets"
                  className="inline-flex flex-shrink-0 items-center gap-2 rounded-md bg-vv-orange px-5 py-3 font-semibold text-white transition-colors hover:bg-vv-orangeHover"
                >
                  <MessageCircle className="w-5 h-5" />
                  Tạo yêu cầu
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </CardContent>
            </Card>
          </div>
        </motion.div>

        {/* Contact Options */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <h2 className="mb-4 text-xl font-bold text-ink">Liên hệ trực tiếp</h2>
          <div className="grid max-w-4xl grid-cols-1 gap-3 md:grid-cols-3">
            {/* Facebook */}
            <Card className="rounded-md border-hairline shadow-card transition-colors hover:border-blue-200">
              <CardContent className="p-5">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-sm bg-blue-50">
                  <svg className="w-8 h-8 text-blue-600" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                </div>
                <h3 className="font-semibold text-ink mb-2">Chat Facebook</h3>
                <p className="text-sm text-vv-textMuted mb-4">Phản hồi nhanh qua Messenger</p>
                <Button asChild className="w-full rounded-md bg-blue-500 hover:bg-blue-600">
                  <a href="https://m.me/vunven.vn" target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="w-4 h-4 mr-2" />
                    Nhắn tin ngay
                  </a>
                </Button>
              </CardContent>
            </Card>

            {/* Telegram */}
            <Card className="rounded-md border-hairline shadow-card transition-colors hover:border-sky-200">
              <CardContent className="p-5">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-sm bg-sky-50">
                  <Send className="w-8 h-8 text-sky-500" />
                </div>
                <h3 className="font-semibold text-ink mb-2">Nhóm Telegram</h3>
                <p className="text-sm text-vv-textMuted mb-4">Tham gia cộng đồng VunVen</p>
                <Button asChild variant="outline" className="w-full rounded-md border-sky-200 text-sky-600 hover:bg-sky-50">
                  <a href="https://t.me/vunven_group" target="_blank" rel="noopener noreferrer">
                    <Send className="w-4 h-4 mr-2" />
                    Tham gia nhóm
                  </a>
                </Button>
              </CardContent>
            </Card>

            {/* Email */}
            <Card className="rounded-md border-hairline shadow-card transition-colors hover:border-vv-orange">
              <CardContent className="p-5">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-sm bg-orange-50">
                  <Mail className="w-8 h-8 text-red-500" />
                </div>
                <h3 className="font-semibold text-ink mb-2">Email</h3>
                <p className="text-sm text-vv-textMuted mb-4">{settings.contact_email || 'support@vunven.vn'}</p>
                <Button asChild variant="outline" className="w-full rounded-md border-red-200 text-red-600 hover:bg-red-50">
                  <a href={`mailto:${settings.contact_email || 'support@vunven.vn'}`}>
                    <Mail className="w-4 h-4 mr-2" />
                    Gửi email
                  </a>
                </Button>
              </CardContent>
            </Card>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
