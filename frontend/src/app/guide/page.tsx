'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  BookOpen,
  Play,
  ChevronRight,
  UserPlus,
  ShoppingBag,
  CreditCard,
  Wallet,
  Bell,
  Settings,
  Search,
  CheckCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import Link from 'next/link';
import { BrandWordmark, MarketingPageHero } from '@/components/marketing-page-hero';

const guides = [
  {
    id: 'register',
    icon: UserPlus,
    title: 'Đăng ký tài khoản',
    description: <>Hướng dẫn tạo tài khoản <BrandWordmark className="mx-1" /> trong 30 giây</>,
    steps: [
      'Truy cập trang đăng ký hoặc click "Đăng ký" trên thanh menu',
      'Nhập email và mật khẩu mong muốn',
      'Xác nhận email qua link được gửi đến hộp thư',
      'Hoàn tất thông tin cá nhân và bắt đầu sử dụng'
    ]
  },
  {
    id: 'shopping',
    icon: ShoppingBag,
    title: 'Mua sắm nhận hạt gạo thưởng',
    description: <>Cách mua sắm qua <BrandWordmark className="mx-1" /> để được nhận hạt gạo</>,
    steps: [
      <>Đăng nhập tài khoản <BrandWordmark className="mx-1" /></>,
      'Tìm cửa hàng bạn muốn mua sắm (qua thanh tìm kiếm hoặc danh mục)',
      'Click nút "Mua sắm" để được chuyển đến website cửa hàng',
      'Hoàn tất đơn hàng và thanh toán như bình thường',
      'Đơn hàng sẽ được ghi nhận trong vòng 1-24 giờ'
    ]
  },
  {
    id: 'tracking',
    icon: Search,
    title: 'Theo dõi hạt gạo thưởng',
    description: 'Cách kiểm tra trạng thái hạt gạo thưởng của đơn hàng',
    steps: [
      'Đăng nhập và vào mục "Giao dịch" trong tài khoản',
      'Xem danh sách các đơn hàng đã ghi nhận',
      'Trạng thái "Chờ xác nhận" - đơn hàng đang được xử lý',
      'Trạng thái "Đã duyệt" - hạt gạo thưởng đã được cộng vào số dư',
      'Nếu có vấn đề, liên hệ hỗ trợ kèm mã đơn hàng'
    ]
  },
  {
    id: 'withdraw',
    icon: CreditCard,
    title: 'Đổi thưởng về tài khoản',
    description: 'Hướng dẫn rút hạt gạo thưởng về ngân hàng/ví điện tử',
    steps: [
      'Kiểm tra số dư khả dụng trong tài khoản',
      'Vào mục "Đổi thưởng" và chọn phương thức (Ngân hàng/Ví điện tử)',
      'Nhập số tiền muốn rút (tối thiểu 50,000đ)',
      'Xác nhận thông tin tài khoản nhận tiền',
      'Tiền sẽ được chuyển trong 1-3 ngày làm việc'
    ]
  },
  {
    id: 'notification',
    icon: Bell,
    title: 'Cài đặt thông báo',
    description: 'Cách bật thông báo để không bỏ lỡ ưu đãi',
    steps: [
      'Vào Cài đặt > Thông báo trong tài khoản',
      'Bật thông báo qua Email, Push notification theo nhu cầu',
      'Chọn loại thông báo muốn nhận (ưu đãi, trạng thái đơn, tin tức)',
      'Lưu cài đặt để áp dụng'
    ]
  },
  {
    id: 'settings',
    icon: Settings,
    title: 'Quản lý tài khoản',
    description: 'Cập nhật thông tin cá nhân và bảo mật',
    steps: [
      'Vào mục "Hồ sơ" để cập nhật thông tin cá nhân',
      'Thêm số điện thoại để nhận thông báo và bảo mật',
      'Liên kết tài khoản ngân hàng để đổi thưởng nhanh hơn',
      'Bật xác thực 2 bước để bảo vệ tài khoản'
    ]
  }
];

export default function GuidePage() {
  const [activeGuide, setActiveGuide] = useState(guides[0].id);
  const currentGuide = guides.find(g => g.id === activeGuide) || guides[0];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <MarketingPageHero
        iconName="book"
        title="Hướng dẫn"
        accent="sử dụng"
        description="Chọn đúng chủ đề, xem từng bước thao tác và các lưu ý để tránh mất ghi nhận hạt gạo thưởng."
      >
        <div className="space-y-2">
          {guides.slice(0, 4).map((guide) => (
            <button
              key={guide.id}
              onClick={() => setActiveGuide(guide.id)}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-semibold ${
                activeGuide === guide.id ? 'bg-orange-500 text-white' : 'bg-gray-50 text-gray-700'
              }`}
            >
              {guide.title}
              <ChevronRight className="h-4 w-4" />
            </button>
          ))}
        </div>
      </MarketingPageHero>

      <div className="container mx-auto px-4 pb-20">
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Sidebar - Guide List */}
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className="lg:col-span-1">
              <Card className="border border-gray-100 shadow-sm sticky top-24">
                <CardContent className="p-4">
                  <h2 className="font-semibold text-gray-900 px-3 py-2 mb-2">Danh mục hướng dẫn</h2>
                  <nav className="space-y-1">
                    {guides.map((guide) => (
                      <button
                        key={guide.id}
                        onClick={() => setActiveGuide(guide.id)}
                        className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-left transition-all ${
                          activeGuide === guide.id
                            ? 'bg-orange-500 text-white'
                            : 'hover:bg-gray-100 text-gray-700'
                        }`}
                      >
                        <guide.icon className="w-5 h-5 shrink-0" />
                        <span className="text-sm font-medium">{guide.title}</span>
                        <ChevronRight className={`w-4 h-4 ml-auto ${activeGuide === guide.id ? 'opacity-100' : 'opacity-0'}`} />
                      </button>
                    ))}
                  </nav>
                </CardContent>
              </Card>
            </motion.div>

            {/* Main Content */}
            <motion.div 
              key={activeGuide}
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }}
              className="lg:col-span-2"
            >
              <Card className="border border-gray-100 shadow-sm">
                <CardContent className="p-8">
                  <div className="flex items-start gap-4 mb-8">
                    <div className="w-14 h-14 bg-orange-50 text-orange-600 rounded-2xl flex items-center justify-center shrink-0">
                      <currentGuide.icon className="w-7 h-7" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900 mb-2">{currentGuide.title}</h2>
                      <p className="text-gray-600">{currentGuide.description}</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {currentGuide.steps.map((step, index) => (
                      <div key={index} className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl">
                        <div className="w-8 h-8 bg-gradient-to-br from-red-500 to-orange-500 rounded-full flex items-center justify-center shrink-0 text-white font-bold text-sm">
                          {index + 1}
                        </div>
                        <p className="text-gray-700 pt-1">{step}</p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-8 p-6 bg-green-50 rounded-xl border border-green-200">
                    <div className="flex items-start gap-3">
                      <CheckCircle className="w-6 h-6 text-green-500 shrink-0" />
                      <div>
                        <h3 className="font-semibold text-green-800 mb-1">Mẹo hữu ích</h3>
                        <p className="text-sm text-green-700">
                          {currentGuide.id === 'shopping' 
                            ? 'Luôn đảm bảo bạn đã đăng nhập trước khi click vào nút "Mua sắm" để đơn hàng được ghi nhận chính xác.'
                            : currentGuide.id === 'withdraw'
                            ? 'Kiểm tra kỹ thông tin tài khoản nhận tiền trước khi xác nhận đổi thưởng để tránh sai sót.'
                            : 'Theo dõi thường xuyên trang chủ và mục thông báo để không bỏ lỡ các ưu đãi hấp dẫn!'
                          }
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Video Tutorial Card */}
              <Card className="border-0 shadow-lg mt-6">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-red-100 rounded-xl flex items-center justify-center">
                      <Play className="w-7 h-7 text-red-500" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">Video hướng dẫn</h3>
                      <p className="text-sm text-gray-500">Xem video để hiểu rõ hơn cách sử dụng</p>
                    </div>
                    <Button variant="outline" className="rounded-xl">
                      Xem video
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>

        {/* CTA Section */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mt-16">
          <Card className="border-0 shadow-xl bg-gradient-to-r from-red-500 to-orange-500 text-white max-w-3xl mx-auto">
            <CardContent className="p-10 text-center">
              <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-90" />
              <h2 className="text-2xl font-bold mb-3">Cần hỗ trợ thêm?</h2>
              <p className="mb-6 opacity-90">Đội ngũ hỗ trợ của chúng tôi luôn sẵn sàng giúp đỡ bạn</p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button asChild variant="secondary" className="rounded-xl px-6">
                  <Link href="/support">Liên hệ hỗ trợ</Link>
                </Button>
                <Button asChild variant="outline" className="rounded-xl px-6 bg-transparent border-white text-white hover:bg-white/10">
                  <Link href="/faq">Xem FAQ</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
