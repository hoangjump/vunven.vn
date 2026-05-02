'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Link2, Copy, CheckCircle, Loader2, Key } from 'lucide-react';
import api, { ApiResponse } from '@/lib/api';

interface AccountLinkingSectionProps {
  onToast: (message: string, type: 'success' | 'error') => void;
}

interface MergeCodeResponse {
  code: string;
  expiresIn: number;
}

export function AccountLinkingSection({ onToast }: AccountLinkingSectionProps) {
  const [mergeCode, setMergeCode] = useState<string | null>(null);
  const [expiresIn, setExpiresIn] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleGenerateCode = async () => {
    setIsLoading(true);
    try {
      const response = await api.get<ApiResponse<MergeCodeResponse>>('/auth/merge-code');
      const result = response.data.data!;
      setMergeCode(result.code);
      setExpiresIn(result.expiresIn);
      onToast('Mã liên kết đã được tạo!', 'success');
    } catch (err: any) {
      onToast(err.response?.data?.message || 'Không thể tạo mã liên kết', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyCode = () => {
    if (mergeCode) {
      navigator.clipboard.writeText(mergeCode);
      setCopied(true);
      onToast('Đã sao chép mã!', 'success');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg flex items-center gap-2">
          <Link2 className="h-5 w-5 text-purple-500" />
          Liên kết tài khoản
        </CardTitle>
        <Badge variant="secondary" className="bg-purple-100 text-purple-600">
          <Key className="h-3 w-3 mr-1" />
          Bảo mật
        </Badge>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Nếu bạn có tài khoản Facebook mới và muốn liên kết với tài khoản này,
            hãy tạo mã liên kết và nhập vào tài khoản Facebook.
          </p>

          {mergeCode ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg border border-purple-200">
                <div>
                  <p className="text-xs text-purple-600 mb-1">Mã liên kết của bạn:</p>
                  <p className="text-2xl font-mono font-bold tracking-widest text-purple-700">
                    {mergeCode}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopyCode}
                  className="border-purple-200 hover:bg-purple-100"
                >
                  {copied ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <p className="text-xs text-gray-500">
                ⏱️ Mã này có hiệu lực trong {Math.floor((expiresIn || 600) / 60)} phút.
                Sau khi hết hạn, bạn có thể tạo mã mới.
              </p>
              <Button
                variant="outline"
                onClick={handleGenerateCode}
                disabled={isLoading}
                className="w-full"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Key className="h-4 w-4 mr-2" />
                )}
                Tạo mã mới
              </Button>
            </div>
          ) : (
            <div className="text-center py-4">
              <Link2 className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-600 mb-4">
                Tạo mã liên kết để gộp tài khoản Facebook vào tài khoản này
              </p>
              <Button
                onClick={handleGenerateCode}
                disabled={isLoading}
                className="bg-purple-500 hover:bg-purple-600 text-white"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Key className="h-4 w-4 mr-2" />
                )}
                Lấy mã liên kết
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
