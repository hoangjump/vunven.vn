'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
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
    <div className="rounded-md border border-hairline bg-canvas shadow-card p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-title-md text-ink flex items-center gap-2">
          <Link2 className="h-5 w-5 text-vv-orange" />
          Liên kết tài khoản
        </h3>
        <span className="text-caption text-vv-textMuted bg-surface-soft px-2 py-1 rounded-xs flex items-center gap-1">
          <Key className="h-3 w-3" />Bảo mật
        </span>
      </div>
      <div className="space-y-4">
        <p className="text-body-sm text-vv-textMuted">
          Nếu bạn có tài khoản Facebook mới và muốn liên kết với tài khoản này,
          hãy tạo mã liên kết và nhập vào tài khoản Facebook.
        </p>

        {mergeCode ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between p-4 bg-surface-soft rounded-sm border border-hairline">
              <div>
                <p className="text-caption text-vv-textMuted mb-1">Mã liên kết của bạn:</p>
                <p className="text-2xl font-mono font-bold tracking-widest text-ink">
                  {mergeCode}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={handleCopyCode} className="border-hairline hover:bg-surface-soft">
                {copied ? <CheckCircle className="h-4 w-4 text-vv-success" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
            <p className="text-caption-sm text-vv-textMuted">
              ⏱️ Mã này có hiệu lực trong {Math.floor((expiresIn || 600) / 60)} phút.
            </p>
            <Button variant="outline" onClick={handleGenerateCode} disabled={isLoading} className="w-full border-hairline text-ink hover:bg-surface-soft">
              {isLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Key className="h-4 w-4 mr-2" />}
              Tạo mã mới
            </Button>
          </div>
        ) : (
          <div className="text-center py-4">
            <Link2 className="h-12 w-12 text-vv-textMuted mx-auto mb-3" />
            <p className="text-body-sm text-vv-textMuted mb-4">
              Tạo mã liên kết để gộp tài khoản Facebook vào tài khoản này
            </p>
            <Button onClick={handleGenerateCode} disabled={isLoading} className="bg-vv-orange text-white hover:bg-vv-orangeHover">
              {isLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Key className="h-4 w-4 mr-2" />}
              Lấy mã liên kết
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
