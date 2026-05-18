'use client';

import { useState } from 'react';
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
  CheckCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import Link from 'next/link';
import { FadeInView } from '@/components/ui/fade-in-view';
import { BrandWordmark } from '@/components/marketing-page-hero';

const guides = [
  {
    id: 'register',
    icon: UserPlus,
    title: 'Đăng ký tài khoản',
    description: (
      <>
        Hướng dẫn tạo tài khoản <BrandWordmark className="mx-1" /> trong 30 giây
      </>
    ),
    steps: [
      'Truy cập trang đăng ký hoặc click "Đăng ký" trên thanh menu',
      'Nhập email và mật khẩu mong muốn',
      'Xác nhận email qua link được gửi đến hộp thư',
      'Hoàn tất thông tin cá nhân và bắt đầu sử dụng',
    ],
  },
  {
    id: 'shopping',
    icon: ShoppingBag,
    title: 'Mua sắm nhận hạt gạo thưởng',
    description: (
      <>
        Cách mua sắm qua <BrandWordmark className="mx-1" /> để được nhận hạt gạo
      </>
    ),
    steps: [
      <>Đăng nhập tài khoản <BrandWordmark className="mx-1" /></>,
      'Tìm cửa hàng bạn muốn mua sắm (qua thanh tìm kiếm hoặc danh mục)',
      'Click nút "Mua sắm" để được chuyển đến website cửa hàng',
      'Hoàn tất đơn hàng và thanh toán như bình thường',
      'Đơn hàng sẽ được ghi nhận trong vòng 1-24 giờ',
    ],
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
      'Nếu có vấn đề, liên hệ hỗ trợ kèm mã đơn hàng',
    ],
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
      'Tiền sẽ được chuyển trong 1-3 ngày làm việc',
    ],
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
      'Lưu cài đặt để áp dụng',
    ],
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
      'Bật xác thực 2 bước để bảo vệ tài khoản',
    ],
  },
];

export default function GuidePage() {
  const [activeGuide, setActiveGuide] = useState(guides[0].id);
  const currentGuide = guides.find((g) => g.id === activeGuide) || guides[0];

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Hero Section */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <div className="mx-auto max-w-3xl text-center">
              <p className="mb-3 text-uppercase-tag uppercase tracking-[0.32px] text-vv-textMuted">
                Cẩm nang
              </p>
              <h1 className="text-display-xl text-ink">Hướng dẫn sử dụng</h1>
              <p className="mx-auto mt-4 max-w-2xl text-body-md text-vv-textMuted">
                Chọn đúng chủ đề, xem từng bước thao tác và các lưu ý để tránh mất ghi nhận hạt
                gạo thưởng.
              </p>
              <div className="mt-6">
                <Button asChild variant="pill" size="pill">
                  <Link href="/register">Đăng ký ngay — Miễn phí</Link>
                </Button>
              </div>
            </div>
          </FadeInView>
        </div>
      </section>

      {/* Guide Content */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <div className="grid gap-8 lg:grid-cols-3">
            {/* Sidebar - Guide List */}
            <FadeInView direction="right" className="lg:col-span-1">
              <Card className="sticky top-24 border border-hairline shadow-flat">
                <CardContent className="p-4">
                  <h2 className="mb-2 px-3 py-2 text-title-md text-ink">Danh mục hướng dẫn</h2>
                  <nav className="space-y-1">
                    {guides.map((guide) => (
                      <button
                        key={guide.id}
                        onClick={() => setActiveGuide(guide.id)}
                        className={`flex w-full items-center gap-3 rounded-sm px-3 py-3 text-left transition-all ${
                          activeGuide === guide.id
                            ? 'bg-vv-orange text-on-primary'
                            : 'text-ink hover:bg-surface-soft'
                        }`}
                      >
                        <guide.icon className="h-5 w-5 shrink-0" />
                        <span className="text-body-sm font-medium">{guide.title}</span>
                        <ChevronRight
                          className={`ml-auto h-4 w-4 ${
                            activeGuide === guide.id ? 'opacity-100' : 'opacity-0'
                          }`}
                        />
                      </button>
                    ))}
                  </nav>
                </CardContent>
              </Card>
            </FadeInView>

            {/* Main Content */}
            <div className="lg:col-span-2">
              <FadeInView direction="up" key={activeGuide}>
                <Card className="border border-hairline shadow-flat">
                  <CardContent className="p-8">
                    <div className="mb-8 flex items-start gap-4">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-surface-soft text-vv-orange">
                        <currentGuide.icon className="h-7 w-7" />
                      </div>
                      <div>
                        <h2 className="mb-2 text-display-sm text-ink">{currentGuide.title}</h2>
                        <p className="text-body-md text-vv-textMuted">
                          {currentGuide.description}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {currentGuide.steps.map((step, index) => (
                        <div
                          key={index}
                          className="flex items-start gap-4 rounded-sm bg-surface-soft p-4"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-vv-orange text-body-sm font-bold text-on-primary">
                            {index + 1}
                          </div>
                          <p className="pt-1 text-body-md text-ink">{step}</p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-8 rounded-sm border border-hairline bg-surface-soft p-6">
                      <div className="flex items-start gap-3">
                        <CheckCircle className="h-6 w-6 shrink-0 text-vv-sprout" />
                        <div>
                          <h3 className="mb-1 text-title-md text-ink">Mẹo hữu ích</h3>
                          <p className="text-body-sm text-vv-textMuted">
                            {currentGuide.id === 'shopping'
                              ? 'Luôn đảm bảo bạn đã đăng nhập trước khi click vào nút "Mua sắm" để đơn hàng được ghi nhận chính xác.'
                              : currentGuide.id === 'withdraw'
                                ? 'Kiểm tra kỹ thông tin tài khoản nhận tiền trước khi xác nhận đổi thưởng để tránh sai sót.'
                                : 'Theo dõi thường xuyên trang chủ và mục thông báo để không bỏ lỡ các ưu đãi hấp dẫn!'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Video Tutorial Card */}
                <Card className="mt-6 border border-hairline shadow-card">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <div className="flex h-14 w-14 items-center justify-center rounded-sm bg-surface-soft">
                        <Play className="h-7 w-7 text-vv-orange" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-title-md text-ink">Video hướng dẫn</h3>
                        <p className="text-body-sm text-vv-textMuted">
                          Xem video để hiểu rõ hơn cách sử dụng
                        </p>
                      </div>
                      <Button variant="outline" size="sm">
                        Xem video
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </FadeInView>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section>
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <Card className="mx-auto max-w-3xl border border-hairline bg-vv-orange text-on-primary shadow-card">
              <CardContent className="p-10 text-center">
                <BookOpen className="mx-auto mb-4 h-12 w-12 opacity-90" />
                <h2 className="mb-3 text-display-sm text-on-primary">Cần hỗ trợ thêm?</h2>
                <p className="mb-6 text-body-md text-on-primary/90">
                  Đội ngũ hỗ trợ của chúng tôi luôn sẵn sàng giúp đỡ bạn
                </p>
                <div className="flex flex-col justify-center gap-4 sm:flex-row">
                  <Button asChild variant="secondary" size="md">
                    <Link href="/support">Liên hệ hỗ trợ</Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="md"
                    className="border-white bg-transparent text-on-primary hover:bg-white/10"
                  >
                    <Link href="/faq">Xem FAQ</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </FadeInView>
        </div>
      </section>
    </div>
  );
}
