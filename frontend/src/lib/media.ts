'use client';

import { useState, useCallback } from 'react';
import api from './api';
import { getApiBaseUrl } from './utils';

const API_URL = getApiBaseUrl();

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

export interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

export interface UseMediaUploadOptions {
  onSuccess?: (media: UploadedMedia) => void;
  onError?: (error: Error) => void;
  onProgress?: (progress: UploadProgress) => void;
}

/**
 * Hook for uploading media files
 */
export function useMediaUpload(options: UseMediaUploadOptions = {}) {
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [error, setError] = useState<Error | null>(null);

  const uploadAvatar = useCallback(
    async (file: File): Promise<UploadedMedia | null> => {
      setIsUploading(true);
      setError(null);
      setProgress({ loaded: 0, total: file.size, percentage: 0 });

      try {
        const formData = new FormData();
        formData.append('file', file);

        const response = await fetch(`${API_URL}/media/avatar`, {
          method: 'POST',
          body: formData,
          headers: {
            Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
          },
        });

        if (!response.ok) {
          throw new Error('Upload failed');
        }

        const result = await response.json();
        const media = result.data as UploadedMedia;

        setProgress({ loaded: file.size, total: file.size, percentage: 100 });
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

  const uploadBlogImage = useCallback(
    async (
      file: File,
      opts?: { postId?: number; alt?: string; caption?: string }
    ): Promise<UploadedMedia | null> => {
      setIsUploading(true);
      setError(null);
      setProgress({ loaded: 0, total: file.size, percentage: 0 });

      try {
        const formData = new FormData();
        formData.append('file', file);
        if (opts?.postId) formData.append('postId', opts.postId.toString());
        if (opts?.alt) formData.append('alt', opts.alt);
        if (opts?.caption) formData.append('caption', opts.caption);

        const response = await fetch(`${API_URL}/media/blog`, {
          method: 'POST',
          body: formData,
          headers: {
            Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
          },
        });

        if (!response.ok) {
          throw new Error('Upload failed');
        }

        const result = await response.json();
        const media = result.data as UploadedMedia;

        setProgress({ loaded: file.size, total: file.size, percentage: 100 });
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
      setProgress({ loaded: 0, total: file.size, percentage: 0 });

      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('type', type);

        const response = await fetch(`${API_URL}/media/upload`, {
          method: 'POST',
          body: formData,
          headers: {
            Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
          },
        });

        if (!response.ok) {
          throw new Error('Upload failed');
        }

        const result = await response.json();
        const media = result.data as UploadedMedia;

        setProgress({ loaded: file.size, total: file.size, percentage: 100 });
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

  const reset = useCallback(() => {
    setIsUploading(false);
    setProgress(null);
    setError(null);
  }, []);

  return {
    isUploading,
    progress,
    error,
    uploadAvatar,
    uploadBlogImage,
    uploadGeneral,
    reset,
  };
}

/**
 * Validate file before upload
 */
export function validateImageFile(
  file: File,
  options: {
    maxSize?: number; // in bytes
    allowedTypes?: string[];
  } = {}
): { valid: boolean; error?: string } {
  const {
    maxSize = 10 * 1024 * 1024, // 10MB default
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

/**
 * Get CDN URL for media
 */
export function getCdnUrl(path: string): string {
  const cdnBase = process.env.NEXT_PUBLIC_CDN_URL || 'https://cdn.vunven.vn';
  
  // If already a full URL, return as is
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }

  // Remove leading slash if present
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  
  return `${cdnBase}/${cleanPath}`;
}

/**
 * Get optimal image URL based on width
 */
export function getOptimalImageUrl(
  media: { url: string; variants?: MediaVariants },
  targetWidth: number
): string {
  if (!media.variants) return media.url;

  if (targetWidth <= 150 && media.variants.thumbnail) {
    return media.variants.thumbnail.url;
  }
  if (targetWidth <= 400 && media.variants.small) {
    return media.variants.small.url;
  }
  if (targetWidth <= 800 && media.variants.medium) {
    return media.variants.medium.url;
  }
  if (targetWidth <= 1200 && media.variants.large) {
    return media.variants.large.url;
  }

  return media.url;
}

/**
 * Upload file to Catbox.moe via backend proxy (bypass CORS)
 * Returns the direct URL of the uploaded file
 */
export async function uploadToCatbox(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);

  const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;

  const response = await fetch(`${API_URL}/media/catbox`, {
    method: 'POST',
    body: formData,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.message || `Upload failed: ${response.status}`);
  }

  const result = await response.json();

  if (!result.success || !result.data?.url) {
    throw new Error('Upload thất bại');
  }

  return result.data.url;
}
