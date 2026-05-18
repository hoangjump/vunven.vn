'use client';

import { useState, useRef, useCallback } from 'react';
import { Camera, Upload, Loader2, Check, X } from 'lucide-react';
import { useMediaUpload, validateImageFile } from '@/lib/media';
import { AvatarImage } from '@/components/ui/OptimizedImage';
import { cn } from '@/lib/utils';

interface AvatarUploadProps {
  currentAvatar?: string | null;
  userName: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  onUploadSuccess?: (url: string) => void;
  onUploadError?: (error: Error) => void;
  className?: string;
}

const sizeConfig = {
  sm: { container: 'h-16 w-16', icon: 'h-4 w-4' },
  md: { container: 'h-20 w-20', icon: 'h-5 w-5' },
  lg: { container: 'h-24 w-24', icon: 'h-6 w-6' },
  xl: { container: 'h-32 w-32', icon: 'h-7 w-7' },
};

/**
 * Avatar Upload Component
 * Allows users to upload and update their profile avatar
 */
export function AvatarUpload({
  currentAvatar,
  userName,
  size = 'lg',
  onUploadSuccess,
  onUploadError,
  className,
}: AvatarUploadProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const config = sizeConfig[size];

  const { isUploading, progress, uploadAvatar } = useMediaUpload({
    onSuccess: (media) => {
      setUploadSuccess(true);
      onUploadSuccess?.(media.url);
      setTimeout(() => setUploadSuccess(false), 2000);
    },
    onError: (error) => {
      setPreview(null);
      onUploadError?.(error);
    },
  });

  const handleFileSelect = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      // Validate
      const validation = validateImageFile(file, {
        maxSize: 5 * 1024 * 1024, // 5MB for avatars
      });

      if (!validation.valid) {
        onUploadError?.(new Error(validation.error));
        return;
      }

      // Create preview
      const reader = new FileReader();
      reader.onload = () => setPreview(reader.result as string);
      reader.readAsDataURL(file);

      // Upload
      await uploadAvatar(file);
    },
    [uploadAvatar, onUploadError]
  );

  const handleClick = () => {
    if (!isUploading) {
      fileInputRef.current?.click();
    }
  };

  const displayAvatar = preview || currentAvatar;

  return (
    <div className={cn('relative inline-block', className)}>
      {/* Avatar Display */}
      <div
        className={cn(
          'relative rounded-full overflow-hidden cursor-pointer group',
          'ring-2 ring-canvas shadow-card',
          config.container
        )}
        onClick={handleClick}
      >
        {displayAvatar ? (
          <img
            src={displayAvatar}
            alt={userName}
            className="w-full h-full object-cover"
          />
        ) : (
          <AvatarImage name={userName} size={size === 'xl' ? 'xl' : 'lg'} />
        )}

        {/* Overlay on hover */}
        <div
          className={cn(
            'absolute inset-0 bg-scrim flex items-center justify-center',
            'opacity-0 group-hover:opacity-100 transition-opacity',
            isUploading && 'opacity-100'
          )}
        >
          {isUploading ? (
            <div className="flex flex-col items-center">
              <Loader2 className={cn('animate-spin text-white', config.icon)} />
              {progress && (
                <span className="text-white text-xs mt-1">
                  {progress.percentage}%
                </span>
              )}
            </div>
          ) : uploadSuccess ? (
            <Check className={cn('text-vv-success', config.icon)} />
          ) : (
            <Camera className={cn('text-white', config.icon)} />
          )}
        </div>
      </div>

      {/* Camera badge */}
      <button
        type="button"
        onClick={handleClick}
        disabled={isUploading}
        className={cn(
          'absolute -bottom-1 -right-1 p-1.5 rounded-full',
          'bg-vv-orange text-white shadow-card',
          'hover:bg-vv-orangeHover transition-colors',
          'disabled:opacity-50 disabled:cursor-not-allowed'
        )}
      >
        {isUploading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Camera className="h-4 w-4" />
        )}
      </button>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        className="hidden"
        onChange={handleFileSelect}
        disabled={isUploading}
      />
    </div>
  );
}

/**
 * Compact avatar upload for forms
 */
interface AvatarUploadFieldProps {
  value?: string | null;
  onChange: (url: string) => void;
  name: string;
  error?: string;
  label?: string;
}

export function AvatarUploadField({
  value,
  onChange,
  name,
  error,
  label = 'Ảnh đại diện',
}: AvatarUploadFieldProps) {
  const [localError, setLocalError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-center gap-3">
      <label className="text-caption text-vv-textMuted">{label}</label>
      
      <AvatarUpload
        currentAvatar={value}
        userName={name}
        size="lg"
        onUploadSuccess={onChange}
        onUploadError={(err) => setLocalError(err.message)}
      />

      {(error || localError) && (
        <p className="text-caption-sm text-vv-error flex items-center gap-1">
          <X className="h-4 w-4" />
          {error || localError}
        </p>
      )}

      <p className="text-caption-sm text-vv-textMuted">
        Nhấn vào ảnh để thay đổi. Tối đa 5MB.
      </p>
    </div>
  );
}
