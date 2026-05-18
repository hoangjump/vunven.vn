'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Loader2, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 400));
    setIsSubmitted(true);
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      {/* Minimal header — logo only, no product tabs */}
      <header className="border-b border-hairline py-4 px-6">
        <Link href="/">
          <img src="/vunven.svg" alt="Vun Vén" className="h-8 w-auto" />
        </Link>
      </header>

      {/* Centered form card */}
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-[480px] mx-auto space-y-6">
          {/* Back link */}
          <Link
            href="/login"
            className="inline-flex items-center gap-2 text-caption text-vv-textMuted hover:text-ink transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại đăng nhập
          </Link>

          {/* Icon + heading */}
          <div className="text-center space-y-3">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-surface-strong text-ink">
              <Mail className="h-6 w-6" />
            </div>
            <h1 className="text-display-md text-ink">Quên mật khẩu?</h1>
            <p className="text-body-sm text-vv-textMuted">
              Nhập email tài khoản Vun Vén, tụi mình sẽ hướng dẫn bạn khôi phục quyền truy cập.
            </p>
          </div>

          {/* Success state */}
          {isSubmitted ? (
            <div className="p-4 rounded-sm border border-hairline bg-surface-soft text-body-sm text-ink">
              Nếu email này tồn tại trong hệ thống, hướng dẫn đặt lại mật khẩu sẽ được gửi khi tính năng khôi phục được bật.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email field using TextInput primitive */}
              <TextInput
                id="forgot-email"
                type="email"
                label="Email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
                disabled={isLoading}
              />

              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={isLoading}
                className="w-full"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Đang kiểm tra
                  </>
                ) : (
                  'Gửi hướng dẫn khôi phục'
                )}
              </Button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
