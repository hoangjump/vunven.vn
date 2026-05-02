import { redirect } from 'next/navigation';

export default function AccessTradePage() {
  redirect('/dashboard/settings?tab=accesstrade');
}
