'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { staffAuthApi, api } from '@/lib/api';
import { LogIn, Eye, EyeOff, AlertCircle, Mail, Lock, Users, FileEdit, MessageSquare, BarChart3, CheckCircle2, Sparkles, ArrowRight } from 'lucide-react';
import Image from 'next/image';
import { CloudflareTurnstile } from '@/components/auth';

export default function LoginPage() {
  const router = useRouter();
  const { login, isAuthenticated } = useAuthStore();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [focused, setFocused] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Login
      const response = await staffAuthApi.login(email, password, turnstileToken || undefined);
      
      if (response.success) {
        const { user, accessToken, refreshToken } = response.data;
        
        // Check if user is staff
        const staffRoles = ['staff', 'super_admin'];
        if (!staffRoles.includes(user.role)) {
          setError('Bạn không có quyền truy cập Staff Portal');
          setLoading(false);
          return;
        }
        
        // Get permissions
        let permissions: any[] = [];
        try {
          const permResponse = await api.get('/admin/staff/me', {
            headers: { Authorization: `Bearer ${accessToken}` }
          });
          if (permResponse.data.success) {
            permissions = permResponse.data.data.permissions || [];
          }
        } catch (err) {
          console.log('Could not fetch permissions, will retry on dashboard');
        }
        
        login(user, accessToken, refreshToken, permissions);
        router.push('/dashboard');
      } else {
        setError(response.message || 'Đăng nhập thất bại');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Email hoặc mật khẩu không đúng');
    } finally {
      setLoading(false);
    }
  };

  const features = [
    { icon: FileEdit, title: 'Quản lý nội dung', desc: 'Viết blog, tin tức' },
    { icon: MessageSquare, title: 'Social Media', desc: 'Chat zones, bài đăng' },
    { icon: BarChart3, title: 'Báo cáo', desc: 'Thống kê chi tiết' },
    { icon: Users, title: 'Hỗ trợ KH', desc: 'Giải đáp thắc mắc' },
  ];

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center bg-gradient-to-b from-white to-emerald-50/50 p-6 order-2 lg:order-1">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden text-center mb-8">
            <Image src="/logo-vunven.svg" alt="Vun Vén" width={180} height={50} className="mx-auto mb-4" />
            <p className="text-gray-500">Staff Portal</p>
          </div>

          {/* Form Card */}
          <div className="bg-white rounded-3xl shadow-2xl shadow-emerald-100/50 p-8 border border-emerald-100/50">
            <div className="text-center mb-8">
              <div className="hidden lg:block mb-4">
                <Image src="/logo-vunven.svg" alt="Vun Vén" width={160} height={45} className="mx-auto" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Xin chào!</h2>
              <p className="text-gray-500 mt-2">Đăng nhập vào Staff Portal</p>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl flex items-center gap-3 text-red-700">
                <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <AlertCircle className="h-4 w-4" />
                </div>
                <span className="text-sm">{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email công ty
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
                    className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border-2 border-gray-100 rounded-xl focus:ring-0 focus:border-emerald-500 focus:bg-white transition-all duration-300"
                    placeholder="ten.nhanvien@vunven.vn"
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
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onFocus={() => setFocused('password')}
                    onBlur={() => setFocused(null)}
                    className="w-full pl-12 pr-12 py-3.5 bg-gray-50 border-2 border-gray-100 rounded-xl focus:ring-0 focus:border-emerald-500 focus:bg-white transition-all duration-300"
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-emerald-600 transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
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
                className="w-full py-4 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-white rounded-xl font-semibold hover:shadow-lg hover:shadow-emerald-500/30 hover:-translate-y-0.5 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-none flex items-center justify-center gap-2 group"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <LogIn className="h-5 w-5" />
                    Đăng nhập
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-8 pt-6 border-t border-gray-100 text-center">
              <p className="text-sm text-gray-400">
                👨‍💼 Dành riêng cho nhân viên VunVen.vn
              </p>
            </div>
          </div>

          {/* Footer */}
          <p className="text-center text-sm text-gray-400 mt-6">
            © 2026 VunVen.vn • nhanvien.vunven.vn
          </p>
        </div>
      </div>

      {/* Right Panel - Decorative */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 relative overflow-hidden order-1 lg:order-2">
        {/* Animated Background Elements */}
        <div className="absolute inset-0">
          <div className="absolute top-20 right-20 w-72 h-72 bg-white/10 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-20 left-20 w-96 h-96 bg-cyan-400/20 rounded-full blur-3xl animate-pulse delay-1000" />
          <div className="absolute top-1/2 right-1/3 w-64 h-64 bg-teal-400/20 rounded-full blur-3xl animate-pulse delay-500" />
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
              <Sparkles className="w-4 h-4" />
              Staff Portal
            </div>
            <h1 className="text-4xl xl:text-5xl font-bold text-white leading-tight mb-4">
              Cổng làm việc<br />
              <span className="text-cyan-200">cho nhân viên</span>
            </h1>
            <p className="text-white/80 text-lg max-w-md">
              Nơi bạn có thể quản lý nội dung, hỗ trợ khách hàng và đóng góp cho sự phát triển của VunVen.vn
            </p>
          </div>

          {/* Feature Grid */}
          <div className="grid grid-cols-2 gap-4 max-w-md">
            {features.map((feature, index) => (
              <div 
                key={index} 
                className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/20 hover:bg-white/20 transition-colors"
              >
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center mb-3">
                  <feature.icon className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-white font-semibold text-sm">{feature.title}</h3>
                <p className="text-white/60 text-xs mt-1">{feature.desc}</p>
              </div>
            ))}
          </div>

          {/* Team Info */}
          <div className="mt-12 flex items-center gap-4">
            <div className="flex -space-x-3">
              {[1, 2, 3, 4].map((i) => (
                <div 
                  key={i} 
                  className="w-10 h-10 rounded-full bg-gradient-to-br from-white/30 to-white/10 border-2 border-white/30 flex items-center justify-center"
                >
                  <span className="text-white text-xs font-bold">{String.fromCharCode(64 + i)}</span>
                </div>
              ))}
            </div>
            <div>
              <div className="text-white font-semibold">Team Vun Vén</div>
              <div className="text-white/60 text-sm">Cùng nhau tạo nên điều tuyệt vời</div>
            </div>
          </div>
        </div>

        {/* Floating Cards */}
        <div className="absolute right-10 top-24 bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20 transform -rotate-6 hover:rotate-0 transition-transform duration-500">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
              <FileEdit className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-white font-semibold text-sm">Bài viết mới</div>
              <div className="text-white/60 text-xs">Đã xuất bản</div>
            </div>
          </div>
        </div>

        <div className="absolute right-20 bottom-40 bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20 transform rotate-3 hover:rotate-0 transition-transform duration-500">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-400/30 rounded-full flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-white font-semibold text-sm">Task hoàn thành</div>
              <div className="text-white/60 text-xs">+50 hạt gạo</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
