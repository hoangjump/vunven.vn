'use client';

import { useMemo } from 'react';

const TED_GIFS = [
  'https://media.tenor.com/xxdSET927M4AAAAj/ted-puppy.gif',  // dance jiggle 14346025372044684494
  'https://media.tenor.com/VQBahlBHyn8AAAAj/ted-puppy.gif',  // dance 6124995026142874239
  'https://media.tenor.com/YEtGwBT5IScAAAAj/ted-puppy.gif',  // runaway 6938717441693917479
  'https://media.tenor.com/ZqUoQQ4kou8AAAAj/ted-puppy.gif',  // dance jiggle 7396362222901175023
];

interface TedLoaderProps {
  size?: 'sm' | 'md' | 'lg';
  text?: string;
  className?: string;
}

export function TedLoader({ size = 'md', text, className = '' }: TedLoaderProps) {
  // Random GIF on mount
  const randomGif = useMemo(() => {
    return TED_GIFS[Math.floor(Math.random() * TED_GIFS.length)];
  }, []);

  const sizeClasses = {
    sm: 'w-12 h-12',
    md: 'w-20 h-20',
    lg: 'w-32 h-32',
  };

  return (
    <div className={`flex flex-col items-center justify-center gap-2 ${className}`}>
      <div className={`${sizeClasses[size]} relative`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={randomGif}
          alt="Loading..."
          className="w-full h-full object-contain"
        />
      </div>
      {text && (
        <p className="text-sm text-gray-500 animate-pulse">{text}</p>
      )}
    </div>
  );
}

// Full page loader
export function TedPageLoader({ text = 'Đang tải...' }: { text?: string }) {
  return (
    <div className="min-h-[400px] flex items-center justify-center">
      <TedLoader size="lg" text={text} />
    </div>
  );
}

// Inline loader for sections
export function TedSectionLoader({ text }: { text?: string }) {
  return (
    <div className="py-8 flex items-center justify-center">
      <TedLoader size="md" text={text} />
    </div>
  );
}
