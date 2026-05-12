import { redirect } from 'next/navigation';

export default function LazadaAdminCompatibilityPage() {
  redirect('/dashboard/settings?tab=accesstrade');
}
