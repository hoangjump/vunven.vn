'use client';

import { useRouter } from 'next/navigation';
import AdminLayout from '@/components/layout/AdminLayout';
import { Button } from '@/components/ui/button';
import { Coins, ArrowRight } from 'lucide-react';

export default function RankConfigMovedPage() {
  const router = useRouter();

  return (
    <AdminLayout>
      <div className="flex min-h-[520px] items-center justify-center">
        <div className="max-w-lg rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <Coins className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Cấu hình Rank đã được chuyển</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Rank cashback hiện nằm trong trang Quản lý hạt gạo để đi cùng tỷ giá quy đổi, thưởng giới thiệu và quà tặng.
          </p>
          <Button className="mt-6" onClick={() => router.push('/dashboard/coins')}>
            Mở Quản lý hạt gạo
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>
    </AdminLayout>
  );
}
