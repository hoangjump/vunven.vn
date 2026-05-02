import type { ReactNode } from 'react';
import {
  BookOpen,
  Briefcase,
  HelpCircle,
  Lightbulb,
  MessageCircle,
  Newspaper,
  Store,
  Target,
  Users2,
} from 'lucide-react';

type MarketingHeroIcon =
  | 'book'
  | 'briefcase'
  | 'help'
  | 'lightbulb'
  | 'message'
  | 'newspaper'
  | 'store'
  | 'target'
  | 'users';

const icons = {
  book: BookOpen,
  briefcase: Briefcase,
  help: HelpCircle,
  lightbulb: Lightbulb,
  message: MessageCircle,
  newspaper: Newspaper,
  store: Store,
  target: Target,
  users: Users2,
};

interface MarketingHeroStat {
  label: string;
  value: string | number;
}

interface MarketingPageHeroProps {
  iconName: MarketingHeroIcon;
  title: string;
  accent?: ReactNode;
  description: ReactNode;
  stats?: MarketingHeroStat[];
  children?: ReactNode;
}

export function BrandWordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-baseline ${className}`}>
      <img
        src="/vunven.svg"
        alt="Vun Vén"
        className="h-[0.9em] w-auto translate-y-[0.08em]"
      />
    </span>
  );
}

export function MarketingPageHero({
  iconName,
  title,
  accent,
  description,
  stats = [],
  children,
}: MarketingPageHeroProps) {
  const Icon = icons[iconName];

  return (
    <section className="border-b border-gray-100 bg-white">
      <div className="container mx-auto px-4 py-8 md:py-10">
        <div className="grid gap-6 rounded-3xl border border-orange-100 bg-[linear-gradient(135deg,#fffaf5_0%,#ffffff_58%,#fff7ed_100%)] p-5 shadow-sm md:p-7 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-center">
          <div>
            <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-orange-100 bg-white text-orange-600 shadow-sm">
              <Icon className="h-5 w-5" />
            </div>
            <h1 className="max-w-3xl text-3xl font-black tracking-tight text-gray-950 md:text-4xl">
              {title}
              {accent ? <span className="ml-2 inline-flex align-baseline text-orange-600">{accent}</span> : null}
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-gray-600 md:text-lg">
              {description}
            </p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white/80 p-4 shadow-sm">
            {children ? (
              children
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {stats.map((stat) => (
                  <div key={stat.label} className="rounded-2xl bg-gray-50 p-4">
                    <div className="text-2xl font-black text-gray-950">{stat.value}</div>
                    <div className="mt-1 text-xs font-medium uppercase tracking-wide text-gray-500">{stat.label}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
