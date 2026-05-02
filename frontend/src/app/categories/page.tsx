'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import api from '@/lib/api';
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
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Danh mục cửa hàng
        </h1>
        <p className="text-gray-600">
          Tìm kiếm cửa hàng theo danh mục yêu thích của bạn
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="card p-6 animate-pulse text-center">
              <div className="w-16 h-16 bg-gray-200 rounded-full mx-auto mb-4" />
              <div className="h-4 bg-gray-200 rounded w-3/4 mx-auto" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {categories.map((category) => {
            const IconComponent = categoryIcons[category.slug] || Squares2X2Icon;

            return (
              <Link
                key={category.categoryId}
                href={`/merchants?category=${category.slug}`}
                className="card p-6 text-center hover:shadow-lg transition-shadow group"
              >
                <div className="w-16 h-16 bg-primary-50 rounded-full mx-auto mb-4 flex items-center justify-center group-hover:bg-primary-100 transition-colors">
                  <IconComponent className="w-8 h-8 text-primary-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-1">
                  {category.categoryName}
                </h3>
                {category.merchantCount !== undefined && (
                  <p className="text-sm text-gray-500">
                    {category.merchantCount} cửa hàng
                  </p>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
