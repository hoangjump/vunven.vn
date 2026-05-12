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
    <span className={`inline-flex h-[1.18em] w-[3.05em] items-center overflow-hidden align-middle ${className}`}>
      <img
        src="/vunven.svg"
        alt="Vun Vén"
        className="block h-[3.05em] max-w-none translate-x-[-0.25em] translate-y-[0.02em]"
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
    <section className="border-b border-[#ddd4c6] bg-[#faf9f6]">
      <div className="container mx-auto px-4 py-8 md:py-10">
        <div className="grid gap-6 rounded-3xl border border-[#ddd4c6] bg-[linear-gradient(135deg,#fff9ea_0%,#fffdf8_56%,#fff7ed_100%)] p-5 shadow-sm shadow-[#5a3823]/5 md:p-7 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-center">
          <div>
            <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#dec393] bg-white text-[#f47b20] shadow-sm shadow-[#5a3823]/5">
              <Icon className="h-5 w-5" />
            </div>
            <h1 className="max-w-3xl text-3xl font-black tracking-tight text-[#2b2118] md:text-4xl">
              {title}
              {accent ? <span className="ml-3 inline-flex align-middle text-[#ad4b2d]">{accent}</span> : null}
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-[#6b6258] md:text-lg">
              {description}
            </p>
          </div>

          <div className="rounded-2xl border border-[#ddd4c6] bg-white/85 p-4 shadow-sm shadow-[#5a3823]/5">
            {children ? (
              children
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {stats.map((stat) => (
                  <div key={stat.label} className="rounded-2xl bg-[#faf9f6] p-4">
                    <div className="text-2xl font-black text-[#2b2118]">{stat.value}</div>
                    <div className="mt-1 text-xs font-bold uppercase tracking-wide text-[#6b6258]">{stat.label}</div>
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
