import { redirect } from 'next/navigation';

export default function ShopeeAdminCompatibilityPage() {
  redirect('/dashboard/settings?tab=shopee');
}
