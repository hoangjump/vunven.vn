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
import FadeIn from '@/components/animata/effects/fade-in';
import { StaggerContainer, StaggerItem } from '@/components/animata/effects/stagger';
import { 
  Loader2, 
  Eye, 
  EyeOff, 
  Check, 
  Mail, 
  Lock, 
  User, 
  Gift, 
  Sparkles,
  ShoppingBag,
  Wallet,
  ArrowRight,
  Shield,
} from 'lucide-react';

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { register, loginWithGoogle, isLoading, isAuthenticated, accessToken, refreshToken, user } = useAuthStore();

  const refCode = searchParams.get('ref') || '';
  const isPartnerExt = searchParams.get('ext') === 'partner';
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    fullName: '',
    referralCode: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  const [partnerSent, setPartnerSent] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      // Partner extension: send token via postMessage instead of redirect
      if (isPartnerExt && accessToken && !partnerSent) {
        window.postMessage({
          type: 'TVP_SET_TOKEN',
          data: {
            accessToken,
            refreshToken,
            user: user ? { userId: user.userId, email: user.email, fullName: user.fullName } : null,
          },
        }, '*');
        setPartnerSent(true);
        return;
      }
      if (!isPartnerExt) router.push('/dashboard');
    }
  }, [isAuthenticated, router, isPartnerExt, accessToken, refreshToken, user, partnerSent]);

  useEffect(() => {
    if (refCode) {
      setFormData(prev => ({ ...prev, referralCode: refCode }));
    }
  }, [refCode]);

  useEffect(() => {
    setError(null);
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    
    if (name === 'confirmPassword' || name === 'password') {
      if (name === 'confirmPassword' && value !== formData.password) {
        setPasswordError('Mật khẩu không khớp');
      } else if (name === 'password' && formData.confirmPassword && value !== formData.confirmPassword) {
        setPasswordError('Mật khẩu không khớp');
      } else {
        setPasswordError('');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    if (formData.password !== formData.confirmPassword) {
      setPasswordError('Mật khẩu không khớp');
      return;
    }

    try {
      await register({
        email: formData.email,
        password: formData.password,
        fullName: formData.fullName,
        referralCode: formData.referralCode || undefined,
        turnstileToken: turnstileToken || undefined,
      });
      router.push('/dashboard');
    } catch (err: any) {
      // Extract specific validation message from backend
      const backendMsg = err?.response?.data?.message;
      if (Array.isArray(backendMsg)) {
        // Map English validation messages to Vietnamese
        const msgMap: Record<string, string> = {
          'Password must be at least 8 characters': 'Mật khẩu phải có ít nhất 8 ký tự',
          'Password must contain uppercase, lowercase, and number/special character': 'Mật khẩu phải chứa chữ HOA, chữ thường và số/ký tự đặc biệt',
          'Invalid email format': 'Email không đúng định dạng',
        };
        const translated = backendMsg.map((m: string) => msgMap[m] || m);
        setError(translated.join('. '));
      } else if (typeof backendMsg === 'string') {
        setError(backendMsg);
      } else {
        setError(err instanceof Error ? err.message : 'Đăng ký thất bại');
      }
    }
  };

  const handleGoogleRegister = async (idToken: string) => {
    setError(null);
    setIsGoogleLoading(true);
    try {
      await loginWithGoogle(idToken, formData.referralCode || undefined);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng ký với Google thất bại');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  if (isAuthenticated && isPartnerExt && partnerSent) {
    return (
      <div className="min-h-[100dvh] bg-gradient-to-br from-orange-50 via-white to-amber-50 flex items-center justify-center">
        <div className="max-w-md w-full mx-4 p-8 bg-white rounded-2xl border shadow-lg text-center">
          <div className="text-5xl mb-4">✅</div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Đăng ký thành công!</h2>
          <p className="text-gray-500 mb-6">
            Quay lại tab <strong>Shopee Affiliate</strong> để sử dụng Vun Vén Partner.<br />
            Extension sẽ tự động nhận đăng nhập.
          </p>
          <p className="text-sm text-gray-400">Bạn có thể đóng tab này.</p>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return null;
  }

  const benefits = [
    { icon: <ShoppingBag className="h-5 w-5" />, title: 'Hạt gạo thưởng đến 30%', desc: 'Mỗi đơn hàng từ Shopee, Lazada, Tiki...' },
    { icon: <Wallet className="h-5 w-5" />, title: 'Đổi thưởng nhanh chóng', desc: 'Chuyển về ngân hàng trong 24h' },
    { icon: <Gift className="h-5 w-5" />, title: 'Thưởng giới thiệu', desc: 'Nhận 50.000đ mỗi lần mời bạn' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50 overflow-hidden">
      <div className="container mx-auto px-4 py-8 lg:py-12">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center max-w-6xl mx-auto">
          
          {/* Left - Benefits */}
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
                Bắt đầu nhận <span className="text-orange-500">hạt gạo thưởng</span> ngay hôm nay
              </h1>
            </FadeIn>
            
            <FadeIn direction="left" delay={0.2}>
              <p className="text-lg text-gray-600 mb-8">
                Đăng ký miễn phí và nhận cashback cho mỗi đơn hàng mua sắm online
              </p>
            </FadeIn>

            <StaggerContainer className="space-y-6" staggerDelay={0.15}>
              {benefits.map((benefit, index) => (
                <StaggerItem key={index}>
                  <motion.div 
                    className="flex items-start gap-4 p-4 bg-white rounded-xl border-2 border-gray-100 hover:border-orange-200 transition-all duration-300"
                    whileHover={{ x: 10, scale: 1.02 }}
                  >
                    <motion.div 
                      className="h-12 w-12 bg-orange-100 rounded-xl flex items-center justify-center text-orange-500 flex-shrink-0"
                      whileHover={{ rotate: 10 }}
                    >
                      {benefit.icon}
                    </motion.div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{benefit.title}</h3>
                      <p className="text-sm text-gray-500">{benefit.desc}</p>
                    </div>
                  </motion.div>
                </StaggerItem>
              ))}
            </StaggerContainer>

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
                  <span>100% miễn phí</span>
                </motion.div>
              </div>
            </FadeIn>
          </div>

          {/* Right - Form */}
          <FadeIn direction="right" delay={0.2}>
            <div>
              {/* Mobile logo */}
              <div className="lg:hidden text-center mb-6">
                <Link href="/" className="inline-flex items-center gap-2">
                  <img src="/vunven.svg" alt="Vun Vén" className="h-10 w-auto" />
                </Link>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
              >
                <Card className="border-2 border-gray-200 shadow-xl overflow-hidden">
                  <CardContent className="pt-8 pb-6 px-6 sm:px-8">
                    <motion.div 
                      className="text-center mb-6"
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.4 }}
                    >
                      <h2 className="text-2xl font-bold text-gray-900">Tạo tài khoản</h2>
                      <p className="text-gray-500 mt-1">Đăng ký miễn phí, chỉ mất 30 giây</p>
                    </motion.div>

                    {/* Referral Code Banner */}
                    {refCode && (
                      <motion.div 
                        className="mb-6 p-3 bg-green-50 border-2 border-green-200 rounded-xl flex items-center gap-3"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.5, type: "spring" }}
                      >
                        <motion.div 
                          className="h-10 w-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0"
                          animate={{ scale: [1, 1.1, 1] }}
                          transition={{ duration: 2, repeat: Infinity }}
                        >
                          <Gift className="h-5 w-5 text-green-600" />
                        </motion.div>
                        <div>
                          <p className="text-sm font-medium text-green-800">Bạn được mời bởi người dùng</p>
                          <p className="text-xs text-green-600">Nhận thưởng khi hoàn tất giao dịch đầu tiên!</p>
                        </div>
                      </motion.div>
                    )}

                    {error && (
                      <motion.div 
                        className="mb-4 p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                      >
                        {error}
                      </motion.div>
                    )}

                    {/* Google Register - Top */}
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.45 }}
                      className="mb-3"
                    >
                      <GoogleLoginButton
                        onSuccess={handleGoogleRegister}
                        onError={() => setError('Đăng ký với Google thất bại')}
                        text="Đăng ký với Google"
                        disabled={isLoading || isGoogleLoading}
                      />
                    </motion.div>

                    {/* Divider */}
                    <div className="relative my-5">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-gray-200"></div>
                      </div>
                      <div className="relative flex justify-center text-sm">
                        <span className="px-2 bg-white text-gray-400">hoặc đăng ký bằng email</span>
                      </div>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                      {/* Full Name */}
                      <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.5 }}
                      >
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                          Họ và tên
                        </label>
                        <div className="relative group">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-orange-500 transition-colors" />
                          <Input
                            name="fullName"
                            type="text"
                            placeholder="Nguyễn Văn A"
                            value={formData.fullName}
                            onChange={handleChange}
                            required
                            disabled={isLoading}
                            className="pl-10 h-12 border-2 border-gray-200 focus:border-orange-400 transition-all"
                          />
                        </div>
                      </motion.div>

                      {/* Email */}
                      <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.55 }}
                      >
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                          Email
                        </label>
                        <div className="relative group">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-orange-500 transition-colors" />
                          <Input
                            name="email"
                            type="email"
                            placeholder="email@example.com"
                            value={formData.email}
                            onChange={handleChange}
                            required
                            disabled={isLoading}
                            className="pl-10 h-12 border-2 border-gray-200 focus:border-orange-400 transition-all"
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
                            name="password"
                            type={showPassword ? 'text' : 'password'}
                            placeholder="••••••••"
                            value={formData.password}
                            onChange={handleChange}
                            required
                            disabled={isLoading}
                            minLength={8}
                            className="pl-10 pr-10 h-12 border-2 border-gray-200 focus:border-orange-400 transition-all"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                          >
                            {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                          </button>
                        </div>
                        <p className="text-xs text-gray-400 mt-1">Tối thiểu 8 ký tự, gồm chữ HOA, chữ thường và số</p>
                      </motion.div>

                      {/* Confirm Password */}
                      <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.65 }}
                      >
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                          Xác nhận mật khẩu
                        </label>
                        <div className="relative group">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-orange-500 transition-colors" />
                          <Input
                            name="confirmPassword"
                            type={showPassword ? 'text' : 'password'}
                            placeholder="••••••••"
                            value={formData.confirmPassword}
                            onChange={handleChange}
                            required
                            disabled={isLoading}
                            className="pl-10 h-12 border-2 border-gray-200 focus:border-orange-400 transition-all"
                          />
                        </div>
                        {passwordError && (
                          <motion.p 
                            className="text-sm text-red-500 mt-1"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                          >
                            {passwordError}
                          </motion.p>
                        )}
                      </motion.div>

                      {/* Referral Code */}
                      <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.7 }}
                      >
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                          Mã giới thiệu {!refCode && <span className="text-gray-400 font-normal">(tùy chọn)</span>}
                        </label>
                        <div className="relative group">
                          <Gift className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-orange-500 transition-colors" />
                          <Input
                            name="referralCode"
                            type="text"
                            placeholder="ABC123"
                            value={formData.referralCode}
                            onChange={handleChange}
                            disabled={isLoading}
                            className={`pl-10 h-12 border-2 uppercase tracking-wider font-medium transition-all ${
                              refCode 
                                ? 'border-green-300 bg-green-50 text-green-700' 
                                : 'border-gray-200 focus:border-orange-400'
                            }`}
                          />
                          {refCode && (
                            <motion.div
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              transition={{ type: "spring", stiffness: 500 }}
                            >
                              <Check className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-green-500" />
                            </motion.div>
                          )}
                        </div>
                      </motion.div>

                      {/* Cloudflare Turnstile CAPTCHA */}
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.75 }}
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
                            disabled={isLoading || !!passwordError || !turnstileToken}
                            className="w-full h-12 text-base font-semibold bg-orange-500 hover:bg-orange-600 border-2 border-orange-600 mt-2 transition-all"
                          >
                            {isLoading ? (
                              <>
                                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                Đang đăng ký...
                              </>
                            ) : (
                              <>
                                Đăng ký ngay
                                <ArrowRight className="ml-2 h-5 w-5" />
                              </>
                            )}
                          </Button>
                        </motion.div>
                      </motion.div>
                    </form>

                    {/* Login link */}
                    <motion.div 
                      className="mt-6 text-center"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.9 }}
                    >
                      <p className="text-gray-600">
                        Đã có tài khoản?{' '}
                        <Link href="/login" className="text-orange-600 hover:text-orange-700 font-semibold transition-colors">
                          Đăng nhập
                        </Link>
                      </p>
                    </motion.div>

                    {/* Terms */}
                    <motion.p 
                      className="mt-4 text-xs text-center text-gray-400"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 1 }}
                    >
                      Bằng việc đăng ký, bạn đồng ý với{' '}
                      <Link href="/terms" className="underline hover:text-gray-600 transition-colors">Điều khoản dịch vụ</Link>
                      {' '}và{' '}
                      <Link href="/privacy" className="underline hover:text-gray-600 transition-colors">Chính sách bảo mật</Link>
                    </motion.p>
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </FadeIn>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 via-white to-amber-50">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <Loader2 className="h-8 w-8 text-orange-500" />
        </motion.div>
      </div>
    }>
      <RegisterForm />
    </Suspense>
  );
}
