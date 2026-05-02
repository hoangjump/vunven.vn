'use client';

import { useState, useMemo } from 'react';
import Image, { ImageProps } from 'next/image';
import { cn } from '@/lib/utils';

interface MediaVariants {
  thumbnail?: { url: string; width: number; height: number };
  small?: { url: string; width: number; height: number };
  medium?: { url: string; width: number; height: number };
  large?: { url: string; width: number; height: number };
  webp?: { url: string; width: number; height: number };
  avif?: { url: string; width: number; height: number };
}

interface OptimizedImageProps extends Omit<ImageProps, 'src'> {
  src: string;
  variants?: MediaVariants;
  fallbackSrc?: string;
  aspectRatio?: 'square' | '16/9' | '4/3' | '3/2' | 'auto';
  showPlaceholder?: boolean;
}

/**
 * OptimizedImage Component
 * Automatically selects the best image variant based on container size
 * Supports WebP/AVIF with automatic fallback
 */
export function OptimizedImage({
  src,
  variants,
  fallbackSrc = '/images/placeholder.jpg',
  aspectRatio = 'auto',
  showPlaceholder = true,
  className,
  alt,
  ...props
}: OptimizedImageProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  // Select optimal source based on width
  const optimizedSrc = useMemo(() => {
    if (error) return fallbackSrc;
    if (!variants) return src;

    const width = typeof props.width === 'number' ? props.width : 800;

    // Select based on target width
    if (width <= 150 && variants.thumbnail) return variants.thumbnail.url;
    if (width <= 400 && variants.small) return variants.small.url;
    if (width <= 800 && variants.medium) return variants.medium.url;
    if (width <= 1200 && variants.large) return variants.large.url;

    return src;
  }, [src, variants, props.width, error, fallbackSrc]);

  // Aspect ratio classes
  const aspectClasses = {
    square: 'aspect-square',
    '16/9': 'aspect-video',
    '4/3': 'aspect-[4/3]',
    '3/2': 'aspect-[3/2]',
    auto: '',
  };

  return (
    <div className={cn('relative overflow-hidden', aspectClasses[aspectRatio])}>
      {/* Blur placeholder */}
      {showPlaceholder && isLoading && (
        <div className="absolute inset-0 bg-gray-200 animate-pulse" />
      )}

      <Image
        src={optimizedSrc}
        alt={alt}
        className={cn(
          'transition-opacity duration-300',
          isLoading ? 'opacity-0' : 'opacity-100',
          className
        )}
        onLoad={() => setIsLoading(false)}
        onError={() => {
          setError(true);
          setIsLoading(false);
        }}
        {...props}
      />
    </div>
  );
}

/**
 * Avatar component with optimized loading
 */
interface AvatarImageProps {
  src?: string | null;
  variants?: MediaVariants;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizeMap = {
  xs: { container: 'h-6 w-6', text: 'text-xs', imgSize: 24 },
  sm: { container: 'h-8 w-8', text: 'text-sm', imgSize: 32 },
  md: { container: 'h-10 w-10', text: 'text-base', imgSize: 40 },
  lg: { container: 'h-12 w-12', text: 'text-lg', imgSize: 48 },
  xl: { container: 'h-16 w-16', text: 'text-xl', imgSize: 64 },
};

export function AvatarImage({
  src,
  variants,
  name,
  size = 'md',
  className,
}: AvatarImageProps) {
  const [error, setError] = useState(false);
  const config = sizeMap[size];

  // Get initials from name
  const initials = useMemo(() => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }, [name]);

  // Select best avatar variant
  const avatarSrc = useMemo(() => {
    if (!src || error) return null;
    if (!variants) return src;

    // For avatars, prefer thumbnail or small
    if (config.imgSize <= 32 && variants.thumbnail) return variants.thumbnail.url;
    if (config.imgSize <= 64 && variants.small) return variants.small.url;
    if (variants.medium) return variants.medium.url;

    return src;
  }, [src, variants, config.imgSize, error]);

  if (!avatarSrc) {
    // Fallback to initials
    return (
      <div
        className={cn(
          'flex items-center justify-center rounded-full bg-gradient-to-br from-orange-400 to-red-500 text-white font-semibold',
          config.container,
          config.text,
          className
        )}
      >
        {initials}
      </div>
    );
  }

  return (
    <div className={cn('relative rounded-full overflow-hidden', config.container, className)}>
      <Image
        src={avatarSrc}
        alt={name}
        width={config.imgSize}
        height={config.imgSize}
        className="object-cover w-full h-full"
        onError={() => setError(true)}
      />
    </div>
  );
}

/**
 * Blog featured image with responsive variants
 */
interface BlogImageProps {
  src: string;
  variants?: MediaVariants;
  alt: string;
  priority?: boolean;
  className?: string;
}

export function BlogImage({
  src,
  variants,
  alt,
  priority = false,
  className,
}: BlogImageProps) {
  const [isLoading, setIsLoading] = useState(true);

  return (
    <div className={cn('relative aspect-[16/9] overflow-hidden rounded-lg', className)}>
      {isLoading && (
        <div className="absolute inset-0 bg-gray-200 animate-pulse" />
      )}

      <picture>
        {/* AVIF for modern browsers (best compression) */}
        {variants?.avif && (
          <source srcSet={variants.avif.url} type="image/avif" />
        )}
        
        {/* WebP fallback (wide support) */}
        {variants?.large && (
          <source
            srcSet={`
              ${variants.thumbnail?.url || src} 300w,
              ${variants.small?.url || src} 600w,
              ${variants.medium?.url || src} 900w,
              ${variants.large?.url || src} 1200w
            `}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 80vw, 1200px"
            type="image/webp"
          />
        )}

        <Image
          src={src}
          alt={alt}
          fill
          priority={priority}
          className={cn(
            'object-cover transition-opacity duration-300',
            isLoading ? 'opacity-0' : 'opacity-100'
          )}
          onLoad={() => setIsLoading(false)}
        />
      </picture>
    </div>
  );
}
