'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { GoogleLoginButton, CloudflareTurnstile } from '@/components/auth';
import Counter, { Formatter } from '@/components/animata/text/counter';
import FadeIn from '@/components/animata/effects/fade-in';
import { StaggerContainer, StaggerItem } from '@/components/animata/effects/stagger';
import { 
  Loader2, 
  Eye, 
  EyeOff, 
  Mail, 
  Lock, 
  Sparkles,
  TrendingUp,
  Users,
  Banknote,
  ArrowRight,
  Shield,
  Check,
} from 'lucide-react';

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, loginWithGoogle, isLoading, isAuthenticated, accessToken, refreshToken, user } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [partnerSent, setPartnerSent] = useState(false);

  // Get callback URL from query params (support both 'callback' and 'redirect')
  const callbackUrl = searchParams.get('callback') || searchParams.get('redirect');
  const isPartnerExt = searchParams.get('ext') === 'partner';

  useEffect(() => {
    if (isAuthenticated) {
      // If login came from Vun Vén Partner extension → send token via postMessage
      if (isPartnerExt && accessToken && !partnerSent) {
        window.postMessage({
          type: 'TVP_SET_TOKEN',
          data: {
            accessToken,
            refreshToken,
            user: user ? {
              userId: user.userId,
              email: user.email,
              fullName: user.fullName,
            } : null,
          },
        }, '*');
        setPartnerSent(true);
        // Don't redirect — show success message, user goes back to extension
        return;
      }

      const redirectUrl = callbackUrl ? decodeURIComponent(callbackUrl) : '/dashboard';
      if (redirectUrl.startsWith('http')) {
        window.location.href = redirectUrl;
      } else {
        router.push(redirectUrl);
      }
    }
  }, [isAuthenticated, router, callbackUrl, isPartnerExt, accessToken, refreshToken, user, partnerSent]);

  useEffect(() => {
    setError(null);
  }, []);

  const getRedirectUrl = () => callbackUrl ? decodeURIComponent(callbackUrl) : '/dashboard';
  const navigateToRedirect = (url: string) => {
    if (url.startsWith('http')) {
      window.location.href = url;
    } else {
      router.push(url);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await login(email, password, turnstileToken || undefined);
      navigateToRedirect(getRedirectUrl());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại');
    }
  };

  const handleGoogleLogin = async (idToken: string) => {
    setError(null);
    setIsGoogleLoading(true);
    try {
      await loginWithGoogle(idToken);
      navigateToRedirect(getRedirectUrl());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập Google thất bại');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  // Partner extension: show success after sending token
  if (isAuthenticated && isPartnerExt && partnerSent) {
    return (
      <div className="min-h-[100dvh] bg-gradient-to-br from-orange-50 via-white to-amber-50 flex items-center justify-center">
        <Card className="max-w-md w-full mx-4 border border-gray-200 shadow-lg">
          <CardContent className="pt-8 pb-6 px-8 text-center">
            <div className="text-5xl mb-4">✅</div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Đăng nhập thành công!</h2>
            <p className="text-gray-500 mb-6">
              Quay lại tab <strong>Shopee Affiliate</strong> để sử dụng Vun Vén Partner.<br />
              Extension sẽ tự động nhận đăng nhập.
            </p>
            <p className="text-sm text-gray-400">Bạn có thể đóng tab này.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isAuthenticated) {
    return null;
  }

  const stats = [
    { icon: <Users className="h-5 w-5" />, value: 50000, label: 'Người dùng', suffix: '+' },
    { icon: <Banknote className="h-5 w-5" />, value: 2000000000, label: 'Hạt gạo thưởng đã trả', isCurrency: true },
    { icon: <TrendingUp className="h-5 w-5" />, value: 30, label: 'Hạt gạo thưởng tối đa', suffix: '%' },
  ];

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-orange-50 via-white to-amber-50 flex flex-col">
      <div className="container mx-auto px-4 py-4 sm:py-8 lg:py-12 flex-1 flex items-center">
        <div className="grid lg:grid-cols-2 gap-4 sm:gap-8 lg:gap-16 items-center max-w-6xl mx-auto w-full">
          
          {/* Left - Welcome Back */}
          <div className="hidden lg:block">
            <FadeIn direction="left" delay={0}>
              <div className="mb-8">
                <Link href="/" className="inline-flex items-center gap-2">
                  <motion.img
                    src="/vunven.svg"
                    alt="Vun Vén"
                    className="h-12 w-auto"
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                  />
                </Link>
              </div>
            </FadeIn>
            
            <FadeIn direction="left" delay={0.1}>
              <h1 className="text-4xl font-bold text-gray-900 mb-4">
                Chào mừng <span className="text-orange-500">trở lại!</span>
              </h1>
            </FadeIn>
            
            <FadeIn direction="left" delay={0.2}>
              <p className="text-lg text-gray-600 mb-8">
                Đăng nhập để tiếp tục nhận hạt gạo thưởng từ mỗi đơn hàng mua sắm online của bạn
              </p>
            </FadeIn>

            {/* Stats with Counter Animation */}
            <StaggerContainer className="grid grid-cols-3 gap-4 mb-8" staggerDelay={0.15}>
              {stats.map((stat, index) => (
                <StaggerItem key={index}>
                  <motion.div 
                    className="p-4 bg-white rounded-xl border-2 border-gray-100 text-center hover:border-orange-200 hover:shadow-lg transition-all duration-300"
                    whileHover={{ y: -5, scale: 1.02 }}
                  >
                    <div className="h-10 w-10 bg-orange-100 rounded-lg flex items-center justify-center text-orange-500 mx-auto mb-2">
                      {stat.icon}
                    </div>
                    <div className="text-xl font-bold text-gray-900">
                      {stat.isCurrency ? (
                        <Counter targetValue={stat.value} format={Formatter.currencyShort} delay={500 + index * 200} />
                      ) : (
                        <>
                          <Counter targetValue={stat.value} format={Formatter.number} delay={500 + index * 200} />
                          {stat.suffix}
                        </>
                      )}
                    </div>
                    <div className="text-xs text-gray-500">{stat.label}</div>
                  </motion.div>
                </StaggerItem>
              ))}
            </StaggerContainer>

            {/* Testimonial */}
            <FadeIn direction="up" delay={0.5}>
              <motion.div 
                className="p-5 bg-white rounded-xl border-2 border-gray-100"
                whileHover={{ scale: 1.01 }}
              >
                <p className="text-gray-600 italic mb-3">
                  "Mình đã nhận được hơn 2 triệu tiền hoàn từ Vun Vén sau 3 tháng sử dụng. Rất tiện lợi và đổi thưởng nhanh!"
                </p>
                <div className="flex items-center gap-3">
                  <motion.div 
                    className="h-10 w-10 bg-orange-100 rounded-full flex items-center justify-center text-orange-600 font-bold"
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ duration: 2, repeat: Infinity, repeatDelay: 2 }}
                  >
                    TH
                  </motion.div>
                  <div>
                    <div className="font-medium text-gray-900">Thảo Hương</div>
                    <div className="text-sm text-gray-500">Người dùng từ 03/2024</div>
                  </div>
                </div>
              </motion.div>
            </FadeIn>

            {/* Trust badges */}
            <FadeIn direction="up" delay={0.6}>
              <div className="mt-8 flex items-center gap-4 text-sm text-gray-500">
                <motion.div 
                  className="flex items-center gap-1"
                  whileHover={{ scale: 1.05 }}
                >
                  <Shield className="h-4 w-4 text-green-500" />
                  <span>Bảo mật SSL</span>
                </motion.div>
                <motion.div 
                  className="flex items-center gap-1"
                  whileHover={{ scale: 1.05 }}
                >
                  <Check className="h-4 w-4 text-green-500" />
                  <span>Đối tác chính thức</span>
                </motion.div>
              </div>
            </FadeIn>
          </div>

          {/* Right - Form */}
          <FadeIn direction="up" delay={0.2}>
            <div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
              >
                <Card className="border border-gray-200 shadow-lg overflow-hidden">
                  <CardContent className="pt-5 pb-4 px-4 sm:pt-8 sm:pb-6 sm:px-8">
                    <motion.div 
                      className="text-center mb-4 sm:mb-6"
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.4 }}
                    >
                      <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Đăng nhập</h2>
                      <p className="text-sm sm:text-base text-gray-500 mt-1">Nhập email và mật khẩu của bạn</p>
                    </motion.div>

                    {error && (
                      <motion.div 
                        className="mb-4 p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                      >
                        {error}
                      </motion.div>
                    )}

                    {/* Google Login - Top */}
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.45 }}
                      className="mb-3"
                    >
                      <GoogleLoginButton
                        onSuccess={handleGoogleLogin}
                        onError={() => setError('Đăng nhập Google thất bại')}
                        text="Đăng nhập với Google"
                        disabled={isLoading || isGoogleLoading}
                      />
                    </motion.div>

                    {/* Divider */}
                    <div className="relative my-3 sm:my-5">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-gray-200"></div>
                      </div>
                      <div className="relative flex justify-center text-sm">
                        <span className="px-2 bg-white text-gray-400">hoặc đăng nhập bằng email</span>
                      </div>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
                      {/* Email */}
                      <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.5 }}
                      >
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                          Email
                        </label>
                        <div className="relative group">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-orange-500 transition-colors" />
                          <Input
                            type="email"
                            placeholder="email@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            disabled={isLoading}
                            className="pl-10 h-10 sm:h-12 border-2 border-gray-200 focus:border-orange-400 transition-all duration-300"
                          />
                        </div>
                      </motion.div>
                      
                      {/* Password */}
                      <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.6 }}
                      >
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                          Mật khẩu
                        </label>
                        <div className="relative group">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-orange-500 transition-colors" />
                          <Input
                            type={showPassword ? 'text' : 'password'}
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            disabled={isLoading}
                            className="pl-10 pr-10 h-10 sm:h-12 border-2 border-gray-200 focus:border-orange-400 transition-all duration-300"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                          >
                            {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                          </button>
                        </div>
                      </motion.div>

                      {/* Forgot Password */}
                      <motion.div 
                        className="flex justify-end"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.7 }}
                      >
                        <Link 
                          href="/forgot-password" 
                          className="text-sm text-orange-600 hover:text-orange-700 font-medium transition-colors"
                        >
                          Quên mật khẩu?
                        </Link>
                      </motion.div>

                      {/* Cloudflare Turnstile CAPTCHA */}
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.75 }}
                        className="flex justify-center"
                      >
                        <CloudflareTurnstile
                          onVerify={(token) => setTurnstileToken(token)}
                          onExpire={() => setTurnstileToken(null)}
                          onError={() => setError('Xác thực CAPTCHA thất bại, vui lòng thử lại')}
                          theme="light"
                        />
                      </motion.div>

                      {/* Submit */}
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.8 }}
                      >
                        <motion.div
                          whileHover={{ scale: 1.01 }}
                          whileTap={{ scale: 0.99 }}
                        >
                          <Button 
                            type="submit" 
                            disabled={isLoading || !turnstileToken}
                            className="w-full h-10 sm:h-12 text-sm sm:text-base font-semibold bg-orange-500 hover:bg-orange-600 border-2 border-orange-600 transition-all duration-300"
                          >
                            {isLoading ? (
                              <>
                                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                Đang đăng nhập...
                              </>
                            ) : (
                              <>
                                Đăng nhập
                                <ArrowRight className="ml-2 h-5 w-5" />
                              </>
                            )}
                          </Button>
                        </motion.div>
                      </motion.div>
                    </form>

                    {/* Register link */}
                    <motion.div 
                      className="text-center mt-4 sm:mt-6"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 1 }}
                    >
                      <p className="text-sm sm:text-base text-gray-600 mb-2 sm:mb-3">
                        Chưa có tài khoản?
                      </p>
                      <Link href="/register">
                        <motion.div
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                        >
                          <Button 
                            type="button" 
                            variant="outline"
                            className="w-full h-10 sm:h-12 text-sm sm:text-base font-semibold border-2 border-gray-300 hover:border-orange-400 hover:bg-orange-50 transition-all duration-300"
                          >
                            Đăng ký tài khoản mới
                          </Button>
                        </motion.div>
                      </Link>
                    </motion.div>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Mobile stats */}
              <div className="lg:hidden mt-4 grid grid-cols-3 gap-2">
                {stats.map((stat, index) => (
                  <motion.div 
                    key={index} 
                    className="p-2.5 bg-white rounded-xl border border-gray-100 text-center"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1.1 + index * 0.1 }}
                  >
                    <div className="text-base font-bold text-gray-900">
                      {stat.isCurrency ? (
                        <Counter targetValue={stat.value} format={Formatter.currencyShort} delay={1500} />
                      ) : (
                        <>
                          <Counter targetValue={stat.value} format={Formatter.number} delay={1500} />
                          {stat.suffix}
                        </>
                      )}
                    </div>
                    <div className="text-xs text-gray-500">{stat.label}</div>
                  </motion.div>
                ))}
              </div>
            </div>
          </FadeIn>
        </div>
      </div>

    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
      </div>
    }>
      <LoginPageContent />
    </Suspense>
  );
}
