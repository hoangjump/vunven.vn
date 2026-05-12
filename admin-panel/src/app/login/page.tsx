'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authService } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { CloudflareTurnstile } from '@/components/auth';
import { Loader2, Mail, Lock, Sparkles, ArrowRight, CheckCircle2, Wheat, Sprout } from 'lucide-react';
import Image from 'next/image';

export default function LoginPage() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await authService.login({ email, password, turnstileToken: turnstileToken || undefined });
      
      if (response.success && response.data) {
        const { accessToken, user } = response.data;
        
        // Only admin and super_admin can access admin panel
        const adminRoles = ['super_admin'];
        if (!adminRoles.includes(user.role)) {
          setError('Bạn không có quyền truy cập Admin Panel. Vui lòng sử dụng Staff Portal (nhanvien.vunven.vn).');
          setLoading(false);
          return;
        }
        
        // Update zustand store (which persists to localStorage)
        setAuth(accessToken, user);
        
        // Redirect to dashboard
        router.push('/dashboard');
      } else {
        setError('Đăng nhập thất bại');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Email hoặc mật khẩu không đúng');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Decorative */}
      <div className="hidden lg:flex lg:w-1/2 bg-[linear-gradient(135deg,#5a3823_0%,#8c6239_42%,#f47b20_100%)] relative overflow-hidden">
        {/* Animated Background Elements */}
        <div className="absolute inset-0">
          <div className="absolute top-20 left-20 w-72 h-72 bg-[#fff9ea]/15 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-[#d9a441]/25 rounded-full blur-3xl animate-pulse delay-1000" />
          <div className="absolute top-1/2 left-1/3 w-64 h-64 bg-[#2f8f61]/15 rounded-full blur-3xl animate-pulse delay-500" />
        </div>
        
        {/* Grid Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)',
            backgroundSize: '50px 50px'
          }} />
        </div>

        {/* Content */}
        <div className="relative z-10 flex flex-col justify-center px-12 xl:px-20">
          <div className="mb-8">
            <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full text-white text-sm font-medium mb-6">
              <Wheat className="w-4 h-4" />
              Vun Vén Admin Panel
            </div>
            <h1 className="text-4xl xl:text-5xl font-bold text-white leading-tight mb-4">
              Quản lý nền tảng<br />
              <span className="text-[#f4d58b]">Hạt gạo & vận hành đối tác</span>
            </h1>
            <p className="text-white/80 text-lg max-w-md">
              Trung tâm điều khiển hệ sinh thái Vun Vén — quản lý người dùng, đơn hàng, đối tác, hũ mục tiêu và hạt gạo thưởng.
            </p>
          </div>

          {/* Feature List */}
          <div className="space-y-4">
            {[
              'Quản lý người dùng và hạt gạo',
              'Theo dõi đơn hàng realtime',
              'Vận hành đối tác và chiến dịch',
              'Cấu hình hệ thống linh hoạt'
            ].map((feature, index) => (
              <div key={index} className="flex items-center gap-3 text-white/90">
                <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <span>{feature}</span>
              </div>
            ))}
          </div>

          {/* Stats */}
          <div className="mt-12 flex gap-8">
            <div>
              <div className="text-3xl font-bold text-white">100K+</div>
              <div className="text-white/60 text-sm">Người dùng</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-white">5B+</div>
              <div className="text-white/60 text-sm">Hạt gạo đã ghi nhận</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-white">500+</div>
              <div className="text-white/60 text-sm">Đối tác</div>
            </div>
          </div>
        </div>

        {/* Floating Cards */}
        <div className="absolute right-10 top-20 bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20 transform rotate-6 hover:rotate-0 transition-transform duration-500">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-white font-semibold text-sm">Đơn hàng mới</div>
              <div className="text-white/60 text-xs">+125,000 hạt gạo</div>
            </div>
          </div>
        </div>

        <div className="absolute right-20 bottom-32 bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20 transform -rotate-3 hover:rotate-0 transition-transform duration-500">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#8ea35f] rounded-full flex items-center justify-center">
              <Sprout className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-white font-semibold text-sm">User mới đăng ký</div>
              <div className="text-white/60 text-xs">vừa xong</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center bg-[linear-gradient(180deg,#faf9f6_0%,#fffdf8_55%,#ffffff_100%)] p-6">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden text-center mb-8">
            <Image src="/logo-vunven.svg" alt="Vun Vén" width={180} height={50} className="mx-auto mb-4" />
            <p className="text-gray-500">Admin Panel</p>
          </div>

          {/* Form Card */}
          <div className="bg-white rounded-3xl shadow-2xl shadow-[#5a3823]/10 p-8 border border-[#ddd4c6]">
            <div className="text-center mb-8">
              <div className="hidden lg:block mb-4">
                <Image src="/logo-vunven.svg" alt="Vun Vén" width={160} height={45} className="mx-auto" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Chào mừng trở lại</h2>
              <p className="text-gray-500 mt-2">Đăng nhập để tiếp tục quản lý</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              {error && (
                <div className="bg-red-50 border border-red-100 text-red-600 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
                  <div className="w-5 h-5 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-xs">!</span>
                  </div>
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email
                </label>
                <div className={`relative transition-all duration-300 ${focused === 'email' ? 'transform scale-[1.02]' : ''}`}>
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                    <Mail className="w-5 h-5" />
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onFocus={() => setFocused('email')}
                    onBlur={() => setFocused(null)}
                    className="w-full pl-12 pr-4 py-3.5 bg-[#faf9f6] border-2 border-[#ddd4c6] rounded-xl focus:ring-0 focus:border-[#f47b20] focus:bg-white transition-all duration-300"
                    placeholder="vanhoang.forwork@gmail.com"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Mật khẩu
                </label>
                <div className={`relative transition-all duration-300 ${focused === 'password' ? 'transform scale-[1.02]' : ''}`}>
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                    <Lock className="w-5 h-5" />
                  </div>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onFocus={() => setFocused('password')}
                    onBlur={() => setFocused(null)}
                    className="w-full pl-12 pr-4 py-3.5 bg-[#faf9f6] border-2 border-[#ddd4c6] rounded-xl focus:ring-0 focus:border-[#f47b20] focus:bg-white transition-all duration-300"
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>

              {/* Cloudflare Turnstile */}
              <div className="flex justify-center py-2">
                <CloudflareTurnstile
                  onVerify={(token) => setTurnstileToken(token)}
                  onExpire={() => setTurnstileToken(null)}
                  onError={() => setTurnstileToken(null)}
                  theme="light"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !turnstileToken}
                className="w-full bg-[linear-gradient(135deg,#ad4b2d_0%,#f47b20_58%,#d9a441_100%)] text-white py-4 rounded-xl font-semibold hover:shadow-lg hover:shadow-[#ad4b2d]/25 hover:-translate-y-0.5 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-none flex items-center justify-center gap-2 group"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Đang xác thực...
                  </>
                ) : (
                  <>
                    Đăng nhập
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-8 pt-6 border-t border-gray-100 text-center">
              <p className="text-sm text-gray-400">
                🔒 Khu vực bảo mật cao • Chỉ dành cho Admin
              </p>
            </div>
          </div>

          {/* Footer */}
          <p className="text-center text-sm text-gray-400 mt-6">
            © 2026 VunVen.vn • admin.vunven.vn
          </p>
        </div>
      </div>
    </div>
  );
}
