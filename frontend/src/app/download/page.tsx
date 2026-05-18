'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Smartphone,
  Apple,
  PlayCircle,
  Bell,
  Zap,
  Shield,
  Star,
  CheckCircle2,
  QrCode,
} from 'lucide-react';
import { FadeInView } from '@/components/ui/fade-in-view';

const features = [
  {
    icon: Bell,
    title: 'Thông báo đơn hàng',
    description: 'Nhận thông báo ngay khi có đơn hàng mới và hạt gạo thưởng được xác nhận',
  },
  {
    icon: Zap,
    title: 'Truy cập nhanh',
    description: 'Mở app và mua sắm chỉ trong vài giây, không cần mở trình duyệt',
  },
  {
    icon: Shield,
    title: 'Bảo mật cao',
    description: 'Đăng nhập bằng Face ID / Touch ID, bảo vệ tài khoản an toàn',
  },
  {
    icon: Star,
    title: 'Ưu đãi độc quyền',
    description: 'Nhận các deal và voucher chỉ dành riêng cho người dùng app',
  },
];

const appSteps = [
  {
    step: 1,
    title: 'Tải app',
    description: 'Chọn iOS hoặc Android và tải app về máy',
  },
  {
    step: 2,
    title: 'Đăng nhập',
    description: 'Sử dụng tài khoản Vun Vén hiện có hoặc đăng ký mới',
  },
  {
    step: 3,
    title: 'Mua sắm',
    description: 'Tìm merchant, click và mua hàng để nhận hạt gạo thưởng',
  },
];

export default function DownloadAppPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Hero Section */}
      <section className="border-b border-hairline-soft bg-vv-orange text-on-primary">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
            {/* Content */}
            <FadeInView direction="right">
              <div className="text-center lg:text-left">
                <Badge className="mb-4 border-on-primary/30 bg-on-primary/20 text-on-primary">
                  <Smartphone className="mr-1 h-3 w-3" />
                  Ứng dụng di động
                </Badge>
                <h1 className="mb-4 text-display-xl text-on-primary">Tải app Vun Vén</h1>
                <p className="mb-8 text-body-md text-on-primary/90">
                  Mua sắm và nhận hạt gạo thưởng mọi lúc mọi nơi. Trải nghiệm tốt hơn với ứng
                  dụng di động.
                </p>

                {/* Download Buttons */}
                <div className="flex flex-col justify-center gap-4 sm:flex-row lg:justify-start">
                  <Button
                    size="md"
                    className="h-16 rounded-sm bg-ink px-8 text-on-primary hover:bg-ink/90"
                    onClick={() =>
                      window.open('https://apps.apple.com/app/vunven', '_blank')
                    }
                  >
                    <Apple className="mr-3 h-8 w-8" />
                    <div className="text-left">
                      <div className="text-xs opacity-80">Tải về từ</div>
                      <div className="text-body-md font-semibold">App Store</div>
                    </div>
                  </Button>

                  <Button
                    size="md"
                    className="h-16 rounded-sm bg-ink px-8 text-on-primary hover:bg-ink/90"
                    onClick={() =>
                      window.open(
                        'https://play.google.com/store/apps/details?id=com.vunven',
                        '_blank',
                      )
                    }
                  >
                    <PlayCircle className="mr-3 h-8 w-8" />
                    <div className="text-left">
                      <div className="text-xs opacity-80">Tải về từ</div>
                      <div className="text-body-md font-semibold">Google Play</div>
                    </div>
                  </Button>
                </div>

                {/* Stats */}
                <div className="mt-8 flex justify-center gap-8 lg:justify-start">
                  <div>
                    <div className="text-display-md text-on-primary">100K+</div>
                    <div className="text-body-sm text-on-primary/80">Lượt tải</div>
                  </div>
                  <div>
                    <div className="text-display-md text-on-primary">4.8</div>
                    <div className="text-body-sm text-on-primary/80">Đánh giá</div>
                  </div>
                  <div>
                    <div className="text-display-md text-on-primary">500+</div>
                    <div className="text-body-sm text-on-primary/80">Merchants</div>
                  </div>
                </div>
              </div>
            </FadeInView>

            {/* Phone Mockup */}
            <FadeInView direction="left" delay={0.2}>
              <div className="flex justify-center">
                <div className="relative">
                  <div className="h-[580px] w-72 rounded-[3rem] bg-ink p-3 shadow-card">
                    <div className="relative h-full w-full overflow-hidden rounded-[2.5rem] bg-canvas">
                      {/* Notch */}
                      <div className="absolute left-1/2 top-0 z-10 h-7 w-32 -translate-x-1/2 rounded-b-md bg-ink" />

                      {/* Screen Content */}
                      <div className="h-full bg-surface-soft pt-10">
                        <div className="p-4">
                          <div className="mb-6 text-center">
                            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-md bg-vv-orange">
                              <span className="text-2xl font-bold text-on-primary">HT</span>
                            </div>
                            <h3 className="text-title-md text-ink">Vun Vén</h3>
                            <p className="text-body-sm text-vv-textMuted">
                              Hạt gạo thưởng mua sắm
                            </p>
                          </div>

                          {/* Mock Cards */}
                          <div className="space-y-3">
                            {['+5%', '+8%', '+3%'].map((pct, i) => (
                              <div
                                key={i}
                                className="flex items-center gap-3 rounded-md border border-hairline bg-canvas p-3 shadow-flat"
                              >
                                <div className="h-10 w-10 rounded-sm bg-surface-soft" />
                                <div className="min-w-0 flex-1">
                                  <div className="mb-1 h-3 w-24 rounded-full bg-surface-strong" />
                                  <div className="h-2 w-16 rounded-full bg-surface-soft" />
                                </div>
                                <div className="text-title-md text-vv-orange">{pct}</div>
                              </div>
                            ))}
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

      {/* Features */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up">
            <div className="mb-12 text-center">
              <h2 className="mb-4 text-display-md text-ink">Tại sao nên dùng app?</h2>
              <p className="mx-auto max-w-2xl text-body-md text-vv-textMuted">
                Trải nghiệm mua sắm hạt gạo thưởng tốt hơn với những tính năng độc quyền trên ứng
                dụng
              </p>
            </div>
          </FadeInView>

          <div className="mb-16 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {features.map((feature, index) => (
              <FadeInView key={index} direction="up" delay={index * 0.1}>
                <Card className="h-full border border-hairline transition hover:shadow-card">
                  <CardContent className="pt-6">
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-sm bg-surface-soft">
                      <feature.icon className="h-6 w-6 text-vv-orange" />
                    </div>
                    <h3 className="mb-2 text-title-md text-ink">{feature.title}</h3>
                    <p className="text-body-sm text-vv-textMuted">{feature.description}</p>
                  </CardContent>
                </Card>
              </FadeInView>
            ))}
          </div>

          {/* How to use */}
          <FadeInView direction="up" delay={0.2}>
            <Card className="border border-hairline bg-surface-soft shadow-flat">
              <CardContent className="pb-8 pt-8">
                <h3 className="mb-8 text-center text-display-sm text-ink">Bắt đầu trong 3 bước</h3>
                <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
                  {appSteps.map((item) => (
                    <div key={item.step} className="text-center">
                      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-vv-orange text-display-sm font-bold text-on-primary">
                        {item.step}
                      </div>
                      <h4 className="mb-2 text-title-md text-ink">{item.title}</h4>
                      <p className="text-body-sm text-vv-textMuted">{item.description}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </FadeInView>

          {/* QR Code Section */}
          <FadeInView direction="up" delay={0.3}>
            <div className="mt-16 text-center">
              <h3 className="mb-4 text-display-sm text-ink">Quét mã QR để tải app</h3>
              <p className="mb-8 text-body-md text-vv-textMuted">
                Dùng camera điện thoại để quét mã và tải app ngay
              </p>
              <div className="flex justify-center gap-8">
                <div className="text-center">
                  <div className="mb-3 flex h-40 w-40 items-center justify-center rounded-md border border-hairline bg-canvas">
                    <QrCode className="h-24 w-24 text-vv-textMuted" />
                  </div>
                  <p className="text-body-sm text-vv-textMuted">iOS App Store</p>
                </div>
                <div className="text-center">
                  <div className="mb-3 flex h-40 w-40 items-center justify-center rounded-md border border-hairline bg-canvas">
                    <QrCode className="h-24 w-24 text-vv-textMuted" />
                  </div>
                  <p className="text-body-sm text-vv-textMuted">Google Play</p>
                </div>
              </div>
            </div>
          </FadeInView>

          {/* Requirements */}
          <FadeInView direction="up" delay={0.4}>
            <div className="mt-16 grid grid-cols-1 gap-8 md:grid-cols-2">
              <Card className="border border-hairline shadow-flat">
                <CardContent className="pt-6">
                  <div className="mb-4 flex items-center gap-3">
                    <Apple className="h-8 w-8 text-ink" />
                    <h3 className="text-title-md text-ink">Yêu cầu iOS</h3>
                  </div>
                  <ul className="space-y-2 text-body-sm text-vv-textMuted">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-vv-sprout" />
                      iOS 14.0 trở lên
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-vv-sprout" />
                      iPhone 6s trở lên
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-vv-sprout" />
                      Khoảng 50MB dung lượng
                    </li>
                  </ul>
                </CardContent>
              </Card>

              <Card className="border border-hairline shadow-flat">
                <CardContent className="pt-6">
                  <div className="mb-4 flex items-center gap-3">
                    <PlayCircle className="h-8 w-8 text-vv-sprout" />
                    <h3 className="text-title-md text-ink">Yêu cầu Android</h3>
                  </div>
                  <ul className="space-y-2 text-body-sm text-vv-textMuted">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-vv-sprout" />
                      Android 8.0 trở lên
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-vv-sprout" />
                      2GB RAM trở lên
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-vv-sprout" />
                      Khoảng 30MB dung lượng
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </FadeInView>
        </div>
      </section>
    </div>
  );
}
