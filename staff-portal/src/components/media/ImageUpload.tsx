'use client';

import { useState, useRef, useCallback } from 'react';
import { Upload, X, Image as ImageIcon, Loader2, CheckCircle } from 'lucide-react';
import { getApiBaseUrl } from '@/lib/utils';

interface MediaVariants {
  thumbnail?: { url: string; width: number; height: number };
  small?: { url: string; width: number; height: number };
  medium?: { url: string; width: number; height: number };
  large?: { url: string; width: number; height: number };
}

interface UploadedMedia {
  mediaId: number;
  url: string;
  variants: MediaVariants;
}

interface ImageUploadProps {
  value?: string;
  onChange: (url: string, mediaId?: number) => void;
  onMediaUpload?: (media: UploadedMedia) => void;
  type?: 'blog' | 'banner' | 'general';
  aspectRatio?: '16/9' | '4/3' | '1/1';
  maxSize?: number;
  label?: string;
  hint?: string;
  error?: string;
  className?: string;
}

function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(' ');
}

/**
 * Image Upload Component for Staff Portal
 */
export function ImageUpload({
  value,
  onChange,
  onMediaUpload,
  type = 'blog',
  aspectRatio = '16/9',
  maxSize = 10,
  label = 'Hình ảnh',
  hint,
  error,
  className,
}: ImageUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const aspectClasses = {
    '16/9': 'aspect-video',
    '4/3': 'aspect-[4/3]',
    '1/1': 'aspect-square',
  };

  const handleUpload = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('image/')) {
        setUploadError('Chỉ chấp nhận file ảnh');
        return;
      }

      if (file.size > maxSize * 1024 * 1024) {
        setUploadError(`File quá lớn. Tối đa ${maxSize}MB`);
        return;
      }

      setIsUploading(true);
      setUploadError(null);

      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('type', type);

        const token = localStorage.getItem('staff_token');
        const apiUrl = getApiBaseUrl();
        const response = await fetch(
          `${apiUrl}/media/${type === 'blog' ? 'blog' : 'upload'}`,
          {
            method: 'POST',
            body: formData,
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error('Upload failed');
        }

        const result = await response.json();
        const media = result.data as UploadedMedia;

        onChange(media.url, media.mediaId);
        onMediaUpload?.(media);

        setUploadSuccess(true);
        setTimeout(() => setUploadSuccess(false), 2000);
      } catch (err) {
        setUploadError('Không thể upload ảnh. Vui lòng thử lại.');
      } finally {
        setIsUploading(false);
      }
    },
    [type, maxSize, onChange, onMediaUpload]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleUpload(file);
    },
    [handleUpload]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleUpload(file);
  };

  const handleRemove = () => {
    onChange('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className={cn('space-y-2', className)}>
      {label && (
        <label className="block text-sm font-medium text-gray-700">{label}</label>
      )}

      <div
        className={cn(
          'relative border-2 border-dashed rounded-lg overflow-hidden',
          'transition-colors cursor-pointer',
          isDragging
            ? 'border-emerald-500 bg-emerald-50'
            : value
            ? 'border-gray-200'
            : 'border-gray-300 hover:border-gray-400',
          error && 'border-red-300'
        )}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => !value && fileInputRef.current?.click()}
      >
        <div className={aspectClasses[aspectRatio]}>
          {value ? (
            <div className="relative w-full h-full">
              <img src={value} alt="Preview" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/50 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="p-2 bg-white rounded-full shadow-lg hover:bg-gray-100"
                >
                  <Upload className="h-5 w-5 text-gray-700" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemove();
                  }}
                  className="p-2 bg-white rounded-full shadow-lg hover:bg-red-50"
                >
                  <X className="h-5 w-5 text-red-500" />
                </button>
              </div>
              {uploadSuccess && (
                <div className="absolute top-2 right-2 bg-green-500 text-white px-2 py-1 rounded-full text-xs flex items-center gap-1">
                  <CheckCircle className="h-3 w-3" />
                  Đã lưu CDN
                </div>
              )}
            </div>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6">
              {isUploading ? (
                <>
                  <Loader2 className="h-10 w-10 text-emerald-500 animate-spin" />
                  <p className="mt-2 text-sm text-gray-500">Đang upload lên CDN...</p>
                </>
              ) : (
                <>
                  <div className="p-3 bg-gray-100 rounded-full mb-3">
                    <ImageIcon className="h-8 w-8 text-gray-400" />
                  </div>
                  <p className="text-sm font-medium text-gray-700">Kéo thả ảnh vào đây</p>
                  <p className="text-xs text-gray-500 mt-1">hoặc click để chọn file</p>
                  <p className="text-xs text-gray-400 mt-2">
                    PNG, JPG, WebP (tối đa {maxSize}MB)
                  </p>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        className="hidden"
        onChange={handleFileSelect}
        disabled={isUploading}
      />

      {hint && !error && !uploadError && (
        <p className="text-xs text-gray-500">{hint}</p>
      )}

      {(error || uploadError) && (
        <p className="text-xs text-red-500 flex items-center gap-1">
          <X className="h-3 w-3" />
          {error || uploadError}
        </p>
      )}
    </div>
  );
}
