'use client';

import { cn } from '@/lib/utils';

interface FlipCardProps extends React.HTMLAttributes<HTMLDivElement> {
  image: string;
  title: string;
  description: string;
  subtitle?: string;
  rotate?: 'x' | 'y';
}

export default function FlipCard({
  image,
  title,
  description,
  subtitle,
  rotate = 'y',
  className,
  ...props
}: FlipCardProps) {
  const rotationClass = {
    x: ['group-hover:[transform:rotateX(180deg)]', '[transform:rotateX(180deg)]'],
    y: ['group-hover:[transform:rotateY(180deg)]', '[transform:rotateY(180deg)]'],
  };
  const self = rotationClass[rotate];

  return (
    <div className={cn('group h-72 w-56 [perspective:1000px]', className)} {...props}>
      <div
        className={cn(
          'relative h-full rounded-md transition-all duration-500 [transform-style:preserve-3d]',
          self[0]
        )}
      >
        {/* Front */}
        <div className="absolute h-full w-full [backface-visibility:hidden]">
          <img
            src={image}
            alt="image"
            className="h-full w-full rounded-md object-cover shadow-card"
          />
          <div className="absolute bottom-4 left-4 text-xl font-bold text-white">{title}</div>
        </div>

        {/* Back */}
        <div
          className={cn(
            'absolute h-full w-full rounded-md bg-scrim p-4 text-on-primary [backface-visibility:hidden]',
            self[1]
          )}
        >
          <div className="flex min-h-full flex-col gap-2">
            <h3 className="text-xl font-bold text-on-primary">{subtitle}</h3>
            <p className="mt-1 border-t border-hairline py-4 text-base font-medium leading-normal text-on-primary/90">
              {description}{' '}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
