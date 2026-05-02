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
import FadeIn from '@/components/animata/effects/fade-in';
import { StaggerContainer, StaggerItem } from '@/components/animata/effects/stagger';
import Image from 'next/image';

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
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <FadeIn direction="down" duration={0.5}>
        <div className="bg-gradient-to-br from-orange-500 via-orange-400 to-amber-400 text-white">
          <div className="container mx-auto px-4 py-16">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              {/* Content */}
              <div className="text-center lg:text-left">
                <Badge className="bg-white/20 text-white border-white/30 mb-4">
                  <Smartphone className="h-3 w-3 mr-1" />
                  Ứng dụng di động
                </Badge>
                <h1 className="text-4xl md:text-5xl font-bold mb-4">
                  Tải app Vun Vén
                </h1>
                <p className="text-xl text-white/90 mb-8">
                  Mua sắm và nhận hạt gạo thưởng mọi lúc mọi nơi. 
                  Trải nghiệm tốt hơn với ứng dụng di động.
                </p>

                {/* Download Buttons */}
                <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                  <Button
                    size="lg"
                    className="bg-black hover:bg-gray-800 text-white h-16 px-8 rounded-xl"
                    onClick={() => window.open('https://apps.apple.com/app/vunven', '_blank')}
                  >
                    <Apple className="h-8 w-8 mr-3" />
                    <div className="text-left">
                      <div className="text-xs opacity-80">Tải về từ</div>
                      <div className="text-lg font-semibold">App Store</div>
                    </div>
                  </Button>

                  <Button
                    size="lg"
                    className="bg-black hover:bg-gray-800 text-white h-16 px-8 rounded-xl"
                    onClick={() => window.open('https://play.google.com/store/apps/details?id=com.vunven', '_blank')}
                  >
                    <PlayCircle className="h-8 w-8 mr-3" />
                    <div className="text-left">
                      <div className="text-xs opacity-80">Tải về từ</div>
                      <div className="text-lg font-semibold">Google Play</div>
                    </div>
                  </Button>
                </div>

                {/* Stats */}
                <div className="flex gap-8 mt-8 justify-center lg:justify-start">
                  <div>
                    <div className="text-3xl font-bold">100K+</div>
                    <div className="text-sm text-white/80">Lượt tải</div>
                  </div>
                  <div>
                    <div className="text-3xl font-bold">4.8</div>
                    <div className="text-sm text-white/80">Đánh giá</div>
                  </div>
                  <div>
                    <div className="text-3xl font-bold">500+</div>
                    <div className="text-sm text-white/80">Merchants</div>
                  </div>
                </div>
              </div>

              {/* Phone Mockup */}
              <div className="flex justify-center">
                <div className="relative">
                  <div className="w-72 h-[580px] bg-gray-900 rounded-[3rem] p-3 shadow-2xl">
                    <div className="w-full h-full bg-white rounded-[2.5rem] overflow-hidden relative">
                      {/* Notch */}
                      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-7 bg-gray-900 rounded-b-2xl z-10" />
                      
                      {/* Screen Content */}
                      <div className="h-full bg-gradient-to-b from-orange-50 to-white pt-10">
                        <div className="p-4">
                          <div className="text-center mb-6">
                            <div className="w-16 h-16 bg-orange-500 rounded-2xl mx-auto mb-3 flex items-center justify-center">
                              <span className="text-2xl font-bold text-white">HT</span>
                            </div>
                            <h3 className="font-bold text-gray-900">Vun Vén</h3>
                            <p className="text-xs text-gray-500">Hạt gạo thưởng mua sắm</p>
                          </div>
                          
                          {/* Mock Cards */}
                          <div className="space-y-3">
                            <div className="bg-white rounded-xl p-3 shadow-sm border">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-orange-100 rounded-lg" />
                                <div className="flex-1">
                                  <div className="h-3 bg-gray-200 rounded w-24 mb-1" />
                                  <div className="h-2 bg-gray-100 rounded w-16" />
                                </div>
                                <div className="text-orange-500 font-bold text-sm">+5%</div>
                              </div>
                            </div>
                            <div className="bg-white rounded-xl p-3 shadow-sm border">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-blue-100 rounded-lg" />
                                <div className="flex-1">
                                  <div className="h-3 bg-gray-200 rounded w-20 mb-1" />
                                  <div className="h-2 bg-gray-100 rounded w-14" />
                                </div>
                                <div className="text-orange-500 font-bold text-sm">+8%</div>
                              </div>
                            </div>
                            <div className="bg-white rounded-xl p-3 shadow-sm border">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-green-100 rounded-lg" />
                                <div className="flex-1">
                                  <div className="h-3 bg-gray-200 rounded w-28 mb-1" />
                                  <div className="h-2 bg-gray-100 rounded w-12" />
                                </div>
                                <div className="text-orange-500 font-bold text-sm">+3%</div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Decorative elements */}
                  <div className="absolute -top-4 -right-4 w-20 h-20 bg-white/20 rounded-full blur-xl" />
                  <div className="absolute -bottom-4 -left-4 w-32 h-32 bg-white/10 rounded-full blur-xl" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </FadeIn>

      <div className="container mx-auto px-4 py-16">
        {/* Features */}
        <FadeIn direction="up" delay={0.2}>
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Tại sao nên dùng app?
            </h2>
            <p className="text-gray-500 max-w-2xl mx-auto">
              Trải nghiệm mua sắm hạt gạo thưởng tốt hơn với những tính năng độc quyền trên ứng dụng
            </p>
          </div>
        </FadeIn>

        <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          {features.map((feature, index) => (
            <StaggerItem key={index}>
              <Card className="border-2 border-gray-100 hover:border-orange-200 transition h-full">
                <CardContent className="pt-6">
                  <div className="h-12 w-12 bg-orange-100 rounded-xl flex items-center justify-center mb-4">
                    <feature.icon className="h-6 w-6 text-orange-500" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">{feature.title}</h3>
                  <p className="text-sm text-gray-500">{feature.description}</p>
                </CardContent>
              </Card>
            </StaggerItem>
          ))}
        </StaggerContainer>

        {/* How to use */}
        <FadeIn direction="up" delay={0.3}>
          <Card className="border-2 border-gray-200 bg-gradient-to-r from-orange-50 to-amber-50">
            <CardContent className="pt-8 pb-8">
              <h3 className="text-2xl font-bold text-center text-gray-900 mb-8">
                Bắt đầu trong 3 bước
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {appSteps.map((item) => (
                  <div key={item.step} className="text-center">
                    <div className="w-16 h-16 bg-orange-500 text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                      {item.step}
                    </div>
                    <h4 className="font-semibold text-gray-900 mb-2">{item.title}</h4>
                    <p className="text-sm text-gray-500">{item.description}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </FadeIn>

        {/* QR Code Section */}
        <FadeIn direction="up" delay={0.4}>
          <div className="mt-16 text-center">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">
              Quét mã QR để tải app
            </h3>
            <p className="text-gray-500 mb-8">
              Dùng camera điện thoại để quét mã và tải app ngay
            </p>
            <div className="flex justify-center gap-8">
              <div className="text-center">
                <div className="w-40 h-40 bg-white border-2 border-gray-200 rounded-2xl flex items-center justify-center mb-3">
                  <QrCode className="h-24 w-24 text-gray-400" />
                </div>
                <p className="text-sm font-medium text-gray-600">iOS App Store</p>
              </div>
              <div className="text-center">
                <div className="w-40 h-40 bg-white border-2 border-gray-200 rounded-2xl flex items-center justify-center mb-3">
                  <QrCode className="h-24 w-24 text-gray-400" />
                </div>
                <p className="text-sm font-medium text-gray-600">Google Play</p>
              </div>
            </div>
          </div>
        </FadeIn>

        {/* Requirements */}
        <FadeIn direction="up" delay={0.5}>
          <div className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card className="border-2 border-gray-200">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-4">
                  <Apple className="h-8 w-8 text-gray-900" />
                  <h3 className="text-lg font-semibold">Yêu cầu iOS</h3>
                </div>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                    iOS 14.0 trở lên
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                    iPhone 6s trở lên
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                    Khoảng 50MB dung lượng
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card className="border-2 border-gray-200">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-4">
                  <PlayCircle className="h-8 w-8 text-green-600" />
                  <h3 className="text-lg font-semibold">Yêu cầu Android</h3>
                </div>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                    Android 8.0 trở lên
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                    2GB RAM trở lên
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                    Khoảng 30MB dung lượng
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </FadeIn>
      </div>
    </div>
  );
}
