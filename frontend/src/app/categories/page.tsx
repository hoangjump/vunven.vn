'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import api from '@/lib/api';
import { FadeInView } from '@/components/ui/fade-in-view';
import {
  ShoppingBagIcon,
  ComputerDesktopIcon,
  SparklesIcon,
  HomeIcon,
  TruckIcon,
  TicketIcon,
  BookOpenIcon,
  HeartIcon,
  Squares2X2Icon,
} from '@heroicons/react/24/outline';

interface Category {
  categoryId: number;
  categoryName: string;
  slug: string;
  iconUrl?: string;
  displayOrder: number;
  merchantCount?: number;
}

const categoryIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  'thoi-trang': ShoppingBagIcon,
  'dien-tu': ComputerDesktopIcon,
  'lam-dep': SparklesIcon,
  'nha-cua': HomeIcon,
  'van-chuyen': TruckIcon,
  'giai-tri': TicketIcon,
  'sach-vo': BookOpenIcon,
  'suc-khoe': HeartIcon,
};

export default function CategoriesPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const response = await api.get('/categories');
      return response.data.data;
    },
  });

  const categories: Category[] = data || [];

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <div className="mx-auto max-w-[1280px] px-4 py-section">
        {/* Page heading */}
        <FadeInView direction="up">
          <div className="mb-10">
            <h1 className="text-display-lg text-ink">Danh mục cửa hàng</h1>
            <p className="mt-2 text-body-md text-vv-textMuted">
              Tìm kiếm cửa hàng theo danh mục yêu thích của bạn
            </p>
          </div>
        </FadeInView>

        {/* Category grid — 4-col desktop, 2-col tablet, 1-col mobile */}
        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2 desktop:grid-cols-4">
            {[...Array(8)].map((_, i) => (
              <div
                key={i}
                className="animate-pulse rounded-md border border-hairline bg-canvas p-6 text-center shadow-card"
              >
                <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-surface-soft" />
                <div className="mx-auto h-4 w-3/4 rounded bg-surface-soft" />
              </div>
            ))}
          </div>
        ) : (
          <FadeInView direction="up" delay={0.1}>
            <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2 desktop:grid-cols-4">
              {categories.map((category) => {
                const IconComponent = categoryIcons[category.slug] || Squares2X2Icon;

                return (
                  <Link
                    key={category.categoryId}
                    href={`/merchants?category=${category.slug}`}
                    className="group rounded-md border border-hairline bg-canvas p-6 text-center shadow-card transition-shadow hover:shadow-lg"
                  >
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface-soft transition-colors group-hover:bg-surface-strong">
                      <IconComponent className="h-8 w-8 text-vv-orange" />
                    </div>
                    <h3 className="text-title-md text-ink">
                      {category.categoryName}
                    </h3>
                    {category.merchantCount !== undefined && (
                      <p className="mt-1 text-body-sm text-vv-textMuted">
                        {category.merchantCount} cửa hàng
                      </p>
                    )}
                  </Link>
                );
              })}
            </div>
          </FadeInView>
        )}
      </div>
    </div>
  );
}
