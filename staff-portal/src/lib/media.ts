'use client';

import { useState, useCallback } from 'react';
import { getApiBaseUrl } from '@/lib/utils';

export interface MediaVariants {
  thumbnail?: { url: string; width: number; height: number; size: number };
  small?: { url: string; width: number; height: number; size: number };
  medium?: { url: string; width: number; height: number; size: number };
  large?: { url: string; width: number; height: number; size: number };
  webp?: { url: string; width: number; height: number; size: number };
  avif?: { url: string; width: number; height: number; size: number };
}

export interface UploadedMedia {
  mediaId: number;
  url: string;
  variants: MediaVariants;
}

export interface UseMediaUploadOptions {
  onSuccess?: (media: UploadedMedia) => void;
  onError?: (error: Error) => void;
}

/**
 * Hook for uploading media files in Staff Portal
 */
export function useMediaUpload(options: UseMediaUploadOptions = {}) {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const getToken = () => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('staff_token');
    }
    return null;
  };

  const uploadBlogImage = useCallback(
    async (
      file: File,
      opts?: { postId?: number; alt?: string; caption?: string }
    ): Promise<UploadedMedia | null> => {
      setIsUploading(true);
      setError(null);

      try {
        const formData = new FormData();
        formData.append('file', file);
        if (opts?.postId) formData.append('postId', opts.postId.toString());
        if (opts?.alt) formData.append('alt', opts.alt);
        if (opts?.caption) formData.append('caption', opts.caption);

        const apiUrl = getApiBaseUrl();
        const response = await fetch(`${apiUrl}/media/blog`, {
          method: 'POST',
          body: formData,
          headers: {
            Authorization: `Bearer ${getToken()}`,
          },
        });

        if (!response.ok) {
          const err = await response.json();
          throw new Error(err.message || 'Upload failed');
        }

        const result = await response.json();
        const media = result.data as UploadedMedia;

        options.onSuccess?.(media);
        return media;
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Upload failed');
        setError(error);
        options.onError?.(error);
        return null;
      } finally {
        setIsUploading(false);
      }
    },
    [options]
  );

  const uploadGeneral = useCallback(
    async (
      file: File,
      type: 'avatar' | 'blog' | 'merchant' | 'banner' | 'general' = 'general'
    ): Promise<UploadedMedia | null> => {
      setIsUploading(true);
      setError(null);

      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('type', type);

        const apiUrl = getApiBaseUrl();
        const response = await fetch(`${apiUrl}/media/upload`, {
          method: 'POST',
          body: formData,
          headers: {
            Authorization: `Bearer ${getToken()}`,
          },
        });

        if (!response.ok) {
          throw new Error('Upload failed');
        }

        const result = await response.json();
        const media = result.data as UploadedMedia;

        options.onSuccess?.(media);
        return media;
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Upload failed');
        setError(error);
        options.onError?.(error);
        return null;
      } finally {
        setIsUploading(false);
      }
    },
    [options]
  );

  return {
    isUploading,
    error,
    uploadBlogImage,
    uploadGeneral,
  };
}

/**
 * Validate file before upload
 */
export function validateImageFile(
  file: File,
  options: { maxSize?: number; allowedTypes?: string[] } = {}
): { valid: boolean; error?: string } {
  const {
    maxSize = 10 * 1024 * 1024,
    allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  } = options;

  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: `Loại file không hợp lệ. Cho phép: ${allowedTypes.map((t) => t.split('/')[1]).join(', ')}`,
    };
  }

  if (file.size > maxSize) {
    return {
      valid: false,
      error: `File quá lớn. Tối đa ${maxSize / 1024 / 1024}MB`,
    };
  }

  return { valid: true };
}
