'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Loader2, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';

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
    <div className="min-h-[100dvh] bg-gradient-to-br from-orange-50 via-white to-amber-50 flex items-center justify-center px-4 py-10">
      <Card className="w-full max-w-md border border-gray-200 shadow-lg">
        <CardContent className="px-8 py-8">
          <Link href="/login" className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-orange-600">
            <ArrowLeft className="h-4 w-4" />
            Quay lại đăng nhập
          </Link>

          <div className="mt-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
              <Mail className="h-7 w-7" />
            </div>
            <h1 className="mt-5 text-2xl font-bold text-gray-900">Quên mật khẩu?</h1>
            <p className="mt-2 text-sm text-gray-600">
              Nhập email tài khoản Vun Vén, tụi mình sẽ hướng dẫn bạn khôi phục quyền truy cập.
            </p>
          </div>

          {isSubmitted ? (
            <div className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
              Nếu email này tồn tại trong hệ thống, hướng dẫn đặt lại mật khẩu sẽ được gửi khi tính năng khôi phục được bật.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-medium text-gray-700">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    required
                    className="h-12 rounded-xl border-gray-200 pl-10 focus:border-orange-400 focus:ring-orange-400"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="h-12 w-full rounded-xl bg-orange-500 font-semibold text-white hover:bg-orange-600"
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
        </CardContent>
      </Card>
    </div>
  );
}
