'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { GoogleLoginButton, CloudflareTurnstile } from '@/components/auth';
import { Loader2, Eye, EyeOff, X, Check } from 'lucide-react';

/**
 * AuthModal — Airbnb-style popup dialog for login/register.
 *
 * Triggered from Header buttons. Slides up with backdrop fade.
 * Contains both login and register forms, toggled via tabs.
 */

type AuthMode = 'login' | 'register';

export function AuthModal() {
  const router = useRouter();
  const {
    login, register, loginWithGoogle, isLoading, isAuthenticated,
    authModalOpen, authModalMode, closeAuthModal,
  } = useAuthStore();

  const [mode, setMode] = useState<AuthMode>(authModalMode || 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState('');
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  // Sync mode with store
  useEffect(() => {
    if (authModalMode) setMode(authModalMode);
  }, [authModalMode]);

  // Close on auth success
  useEffect(() => {
    if (isAuthenticated && authModalOpen) {
      closeAuthModal();
      router.refresh();
    }
  }, [isAuthenticated, authModalOpen, closeAuthModal, router]);

  // Reset form on mode change
  useEffect(() => {
    setError(null);
    setPasswordError('');
  }, [mode]);

  // Escape key
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') closeAuthModal(); };
    if (authModalOpen) {
      document.addEventListener('keydown', handleEsc);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = '';
    };
  }, [authModalOpen, closeAuthModal]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await login(email, password, turnstileToken || undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) { setPasswordError('Mật khẩu không khớp'); return; }
    try {
      await register({
        email, password, fullName,
        referralCode: referralCode || undefined,
        turnstileToken: turnstileToken || undefined,
      });
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string | string[] } } };
      const msg = axiosErr?.response?.data?.message;
      if (Array.isArray(msg)) { setError(msg.join('. ')); }
      else if (typeof msg === 'string') { setError(msg); }
      else { setError(err instanceof Error ? err.message : 'Đăng ký thất bại'); }
    }
  };

  const handleGoogle = async (idToken: string) => {
    setError(null);
    setIsGoogleLoading(true);
    try {
      await loginWithGoogle(idToken, mode === 'register' ? referralCode || undefined : undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập Google thất bại');
    } finally { setIsGoogleLoading(false); }
  };

  const handlePasswordChange = (val: string) => {
    setPassword(val);
    if (confirmPassword && val !== confirmPassword) setPasswordError('Mật khẩu không khớp');
    else setPasswordError('');
  };

  const handleConfirmChange = (val: string) => {
    setConfirmPassword(val);
    if (val !== password) setPasswordError('Mật khẩu không khớp');
    else setPasswordError('');
  };

  if (!authModalOpen) return null;

  return (
    <AnimatePresence>
      {authModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center">
          {/* Backdrop — blur + darker */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={closeAuthModal}
          />

          {/* Modal — 3D perspective slide-up */}
          <motion.div
            initial={{ opacity: 0, y: 60, rotateX: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, rotateX: 4, scale: 0.97 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            style={{ perspective: '1200px', transformStyle: 'preserve-3d' }}
            className="relative w-full max-w-[568px] max-h-[90vh] overflow-y-auto mx-4 bg-canvas rounded-md border border-hairline shadow-card"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-hairline bg-canvas px-6 py-4">
              <button
                onClick={closeAuthModal}
                className="flex h-8 w-8 items-center justify-center rounded-full text-ink hover:bg-surface-soft transition-colors"
                aria-label="Đóng"
              >
                <X className="h-4 w-4" />
              </button>
              <h2 className="text-title-md text-ink">Đăng nhập hoặc đăng ký</h2>
              <div className="w-8" />
            </div>

            {/* Body */}
            <div className="px-6 py-8 space-y-5">
              <h3 className="text-display-sm text-ink">
                {mode === 'login' ? 'Chào mừng bạn đến với Vun Vén' : 'Tạo tài khoản Vun Vén'}
              </h3>

              {/* Error */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-3 text-body-sm text-vv-error bg-surface-soft border border-hairline rounded-sm"
                >
                  {error}
                </motion.div>
              )}

              {/* Form */}
              <form onSubmit={mode === 'login' ? handleLogin : handleRegister} className="space-y-3">
                <div className="rounded-md border border-hairline overflow-hidden">
                  {/* Register: Full name */}
                  {mode === 'register' && (
                    <div className="relative">
                      <input
                        type="text"
                        placeholder=" "
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        required
                        disabled={isLoading}
                        className="peer h-14 w-full bg-canvas px-3 pt-5 pb-1 text-body-md text-ink placeholder-transparent focus:outline-none focus:ring-2 focus:ring-ink focus:ring-inset disabled:bg-surface-soft transition-colors"
                      />
                      <label className="absolute left-3 top-1 text-caption-sm text-vv-textMuted peer-placeholder-shown:top-4 peer-placeholder-shown:text-body-md peer-focus:top-1 peer-focus:text-caption-sm transition-all pointer-events-none">
                        Họ tên
                      </label>
                    </div>
                  )}

                  {/* Email */}
                  <div className={`relative ${mode === 'register' ? 'border-t border-hairline' : ''}`}>
                    <input
                      type="email"
                      placeholder=" "
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      disabled={isLoading}
                      className="peer h-14 w-full bg-canvas px-3 pt-5 pb-1 text-body-md text-ink placeholder-transparent focus:outline-none focus:ring-2 focus:ring-ink focus:ring-inset disabled:bg-surface-soft transition-colors"
                    />
                    <label className="absolute left-3 top-1 text-caption-sm text-vv-textMuted peer-placeholder-shown:top-4 peer-placeholder-shown:text-body-md peer-focus:top-1 peer-focus:text-caption-sm transition-all pointer-events-none">
                      Email
                    </label>
                  </div>

                  {/* Password */}
                  <div className="relative border-t border-hairline">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder=" "
                      value={password}
                      onChange={(e) => mode === 'register' ? handlePasswordChange(e.target.value) : setPassword(e.target.value)}
                      required
                      disabled={isLoading}
                      minLength={mode === 'register' ? 8 : undefined}
                      className="peer h-14 w-full bg-canvas px-3 pt-5 pb-1 pr-11 text-body-md text-ink placeholder-transparent focus:outline-none focus:ring-2 focus:ring-ink focus:ring-inset disabled:bg-surface-soft transition-colors"
                    />
                    <label className="absolute left-3 top-1 text-caption-sm text-vv-textMuted peer-placeholder-shown:top-4 peer-placeholder-shown:text-body-md peer-focus:top-1 peer-focus:text-caption-sm transition-all pointer-events-none">
                      Mật khẩu
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-vv-textMuted hover:text-ink transition-colors"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>

                  {/* Register: Confirm password */}
                  {mode === 'register' && (
                    <div className="relative border-t border-hairline">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        placeholder=" "
                        value={confirmPassword}
                        onChange={(e) => handleConfirmChange(e.target.value)}
                        required
                        disabled={isLoading}
                        className="peer h-14 w-full bg-canvas px-3 pt-5 pb-1 text-body-md text-ink placeholder-transparent focus:outline-none focus:ring-2 focus:ring-ink focus:ring-inset disabled:bg-surface-soft transition-colors"
                      />
                      <label className="absolute left-3 top-1 text-caption-sm text-vv-textMuted peer-placeholder-shown:top-4 peer-placeholder-shown:text-body-md peer-focus:top-1 peer-focus:text-caption-sm transition-all pointer-events-none">
                        Xác nhận mật khẩu
                      </label>
                    </div>
                  )}
                </div>

                {passwordError && <p className="text-caption-sm text-vv-error">{passwordError}</p>}

                {/* Register: Referral code */}
                {mode === 'register' && (
                  <div className="relative rounded-md border border-hairline overflow-hidden">
                    <input
                      type="text"
                      placeholder=" "
                      value={referralCode}
                      onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                      disabled={isLoading}
                      className="peer h-14 w-full bg-canvas px-3 pt-5 pb-1 pr-11 text-body-md text-ink uppercase tracking-wider font-medium placeholder-transparent focus:outline-none focus:ring-2 focus:ring-ink focus:ring-inset disabled:bg-surface-soft transition-colors"
                    />
                    <label className="absolute left-3 top-1 text-caption-sm text-vv-textMuted peer-placeholder-shown:top-4 peer-placeholder-shown:text-body-md peer-focus:top-1 peer-focus:text-caption-sm transition-all pointer-events-none">
                      Mã giới thiệu (tùy chọn)
                    </label>
                    {referralCode && <Check className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-vv-success" />}
                  </div>
                )}

                {/* Login: Forgot password */}
                {mode === 'login' && (
                  <Link
                    href="/forgot-password"
                    onClick={closeAuthModal}
                    className="block text-body-sm text-ink underline underline-offset-2 hover:text-vv-orange transition-colors"
                  >
                    Quên mật khẩu?
                  </Link>
                )}

                {/* Turnstile */}
                <div className="flex justify-center">
                  <CloudflareTurnstile
                    onVerify={(token) => setTurnstileToken(token)}
                    onExpire={() => setTurnstileToken(null)}
                    onError={() => setError('Xác thực CAPTCHA thất bại')}
                    theme="light"
                  />
                </div>

                {/* Submit */}
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={isLoading || !turnstileToken || (mode === 'register' && !!passwordError)}
                  className="w-full"
                >
                  {isLoading ? (<><Loader2 className="mr-2 h-5 w-5 animate-spin" />{mode === 'login' ? 'Đang đăng nhập...' : 'Đang đăng ký...'}</>) : 'Tiếp tục'}
                </Button>
              </form>

              {/* Divider */}
              <div className="relative">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-hairline" /></div>
                <div className="relative flex justify-center text-caption text-vv-textMuted"><span className="bg-canvas px-3">hoặc</span></div>
              </div>

              {/* Google */}
              <GoogleLoginButton
                onSuccess={handleGoogle}
                onError={() => setError('Đăng nhập Google thất bại')}
                text="Tiếp tục với Google"
                disabled={isLoading || isGoogleLoading}
              />

              {/* Toggle mode */}
              <p className="text-center text-body-sm text-vv-textMuted pt-2">
                {mode === 'login' ? (
                  <>Chưa có tài khoản?{' '}<button type="button" onClick={() => setMode('register')} className="text-ink font-semibold underline underline-offset-2 hover:text-vv-orange transition-colors">Đăng ký</button></>
                ) : (
                  <>Đã có tài khoản?{' '}<button type="button" onClick={() => setMode('login')} className="text-ink font-semibold underline underline-offset-2 hover:text-vv-orange transition-colors">Đăng nhập</button></>
                )}
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
