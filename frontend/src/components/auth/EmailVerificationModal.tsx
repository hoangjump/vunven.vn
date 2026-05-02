'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail, AlertCircle, ArrowRight, Link2, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import api, { ApiResponse } from '@/lib/api';

interface EmailVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEmailUpdated: (newEmail: string) => void;
  onMergeSuccess: () => void;
  currentEmail: string;
  accessToken: string;
}

interface CheckEmailResponse {
  exists: boolean;
  userId?: number;
  hasPassword?: boolean;
  hasGoogle?: boolean;
  hasFacebook?: boolean;
}

type Step = 'enter-email' | 'email-exists' | 'merge-code' | 'success';

export function EmailVerificationModal({
  isOpen,
  onClose,
  onEmailUpdated,
  onMergeSuccess,
  currentEmail,
  accessToken,
}: EmailVerificationModalProps) {
  const [step, setStep] = useState<Step>('enter-email');
  const [email, setEmail] = useState('');
  const [mergeCode, setMergeCode] = useState('');
  const [targetUserId, setTargetUserId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [existingAccountInfo, setExistingAccountInfo] = useState<CheckEmailResponse | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStep('enter-email');
      setEmail('');
      setMergeCode('');
      setError(null);
      setTargetUserId(null);
    }
  }, [isOpen]);

  const handleCheckEmail = async () => {
    if (!email || !email.includes('@')) {
      setError('Vui lòng nhập email hợp lệ');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await api.post<ApiResponse<CheckEmailResponse>>(
        '/auth/check-email',
        { email }
      );

      const result = response.data.data!;

      if (result.exists) {
        setExistingAccountInfo(result);
        setTargetUserId(result.userId || null);
        setStep('email-exists');
      } else {
        // Email doesn't exist, update it
        await handleUpdateEmail();
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể kiểm tra email');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateEmail = async () => {
    setIsLoading(true);
    setError(null);

    try {
      await api.post<ApiResponse<any>>(
        '/auth/update-fb-email',
        { email },
        {
          headers: { Authorization: `Bearer ${accessToken}` }
        }
      );

      onEmailUpdated(email);
      setStep('success');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể cập nhật email');
    } finally {
      setIsLoading(false);
    }
  };

  const handleMerge = async () => {
    if (!mergeCode || mergeCode.length !== 6) {
      setError('Vui lòng nhập mã 6 ký tự');
      return;
    }

    if (!targetUserId) {
      setError('Không tìm thấy tài khoản đích. Vui lòng thử lại.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await api.post<ApiResponse<any>>(
        '/auth/merge-accounts',
        { 
          code: mergeCode.toUpperCase(),
          targetUserId 
        },
        {
          headers: { Authorization: `Bearer ${accessToken}` }
        }
      );

      onMergeSuccess();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Mã không hợp lệ hoặc đã hết hạn');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEnterDifferentEmail = () => {
    setStep('enter-email');
    setEmail('');
    setError(null);
  };

  const handleStartMerge = () => {
    setStep('merge-code');
    setError(null);
    // Note: User needs to login to old account to get targetUserId
    // This is handled in the UI instructions
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="relative w-full max-w-md bg-white rounded-2xl shadow-xl p-6"
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Step: Enter Email */}
          {step === 'enter-email' && (
            <div className="space-y-4">
              <div className="text-center">
                <div className="mx-auto w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center mb-4">
                  <Mail className="h-6 w-6 text-orange-500" />
                </div>
                <h2 className="text-xl font-bold text-gray-900">Cập nhật Email</h2>
                <p className="text-gray-500 mt-1 text-sm">
                  Tài khoản Facebook của bạn chưa có email. Vui lòng nhập email để liên kết.
                </p>
              </div>

              {error && (
                <div className="flex items-center gap-2 p-3 text-sm text-red-700 bg-red-50 rounded-lg">
                  <AlertCircle className="h-4 w-4 flex-shrink-0" />
                  {error}
                </div>
              )}

              <div>
                <Input
                  type="email"
                  placeholder="email@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12"
                  disabled={isLoading}
                />
              </div>

              <Button
                onClick={handleCheckEmail}
                disabled={isLoading || !email}
                className="w-full h-12 bg-orange-500 hover:bg-orange-600"
              >
                {isLoading ? 'Đang kiểm tra...' : 'Tiếp tục'}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>

              <p className="text-xs text-gray-400 text-center">
                Email hiện tại: {currentEmail}
              </p>
            </div>
          )}

          {/* Step: Email Exists */}
          {step === 'email-exists' && (
            <div className="space-y-4">
              <div className="text-center">
                <div className="mx-auto w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center mb-4">
                  <AlertCircle className="h-6 w-6 text-yellow-600" />
                </div>
                <h2 className="text-xl font-bold text-gray-900">Email đã tồn tại</h2>
                <p className="text-gray-500 mt-1 text-sm">
                  Email <strong>{email}</strong> đã được sử dụng cho tài khoản khác.
                </p>
              </div>

              {existingAccountInfo && (
                <div className="p-3 bg-gray-50 rounded-lg text-sm">
                  <p className="font-medium text-gray-700">Tài khoản này được liên kết với:</p>
                  <ul className="mt-1 text-gray-500 space-y-1">
                    {existingAccountInfo.hasPassword && <li>• Mật khẩu</li>}
                    {existingAccountInfo.hasGoogle && <li>• Google</li>}
                    {existingAccountInfo.hasFacebook && <li>• Facebook (khác)</li>}
                  </ul>
                </div>
              )}

              {error && (
                <div className="flex items-center gap-2 p-3 text-sm text-red-700 bg-red-50 rounded-lg">
                  <AlertCircle className="h-4 w-4 flex-shrink-0" />
                  {error}
                </div>
              )}

              <div className="space-y-3">
                <Button
                  onClick={handleEnterDifferentEmail}
                  variant="outline"
                  className="w-full h-12"
                >
                  <Mail className="mr-2 h-4 w-4" />
                  Nhập email khác
                </Button>

                <Button
                  onClick={handleStartMerge}
                  className="w-full h-12 bg-orange-500 hover:bg-orange-600"
                >
                  <Link2 className="mr-2 h-4 w-4" />
                  Liên kết tài khoản
                </Button>
              </div>
            </div>
          )}

          {/* Step: Enter Merge Code */}
          {step === 'merge-code' && (
            <div className="space-y-4">
              <div className="text-center">
                <div className="mx-auto w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                  <Link2 className="h-6 w-6 text-blue-500" />
                </div>
                <h2 className="text-xl font-bold text-gray-900">Liên kết tài khoản</h2>
              </div>

              <div className="p-4 bg-blue-50 rounded-lg text-sm space-y-2">
                <p className="font-medium text-blue-800">Để liên kết, vui lòng:</p>
                <ol className="text-blue-700 space-y-1 list-decimal list-inside">
                  <li>Mở tab mới và đăng nhập tài khoản cũ ({email})</li>
                  <li>Vào <strong>Cài đặt → Bảo mật → Lấy mã liên kết</strong></li>
                  <li>Nhập mã 6 ký tự vào đây</li>
                </ol>
              </div>

              {error && (
                <div className="flex items-center gap-2 p-3 text-sm text-red-700 bg-red-50 rounded-lg">
                  <AlertCircle className="h-4 w-4 flex-shrink-0" />
                  {error}
                </div>
              )}

              <div>
                <Input
                  type="text"
                  placeholder="VD: ABC123"
                  value={mergeCode}
                  onChange={(e) => setMergeCode(e.target.value.toUpperCase())}
                  className="h-12 text-center text-xl tracking-widest font-mono"
                  maxLength={6}
                  disabled={isLoading}
                />
              </div>

              <div className="flex gap-3">
                <Button
                  onClick={handleEnterDifferentEmail}
                  variant="outline"
                  className="flex-1 h-12"
                >
                  Quay lại
                </Button>
                <Button
                  onClick={handleMerge}
                  disabled={isLoading || mergeCode.length !== 6}
                  className="flex-1 h-12 bg-orange-500 hover:bg-orange-600"
                >
                  {isLoading ? 'Đang xử lý...' : 'Liên kết'}
                </Button>
              </div>
            </div>
          )}

          {/* Step: Success */}
          {step === 'success' && (
            <div className="space-y-4 text-center">
              <div className="mx-auto w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-green-500" />
              </div>
              <h2 className="text-xl font-bold text-gray-900">Cập nhật thành công!</h2>
              <p className="text-gray-500">
                Email của bạn đã được cập nhật thành <strong>{email}</strong>
              </p>
              <Button
                onClick={onClose}
                className="w-full h-12 bg-orange-500 hover:bg-orange-600"
              >
                Tiếp tục
              </Button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
