import { Metadata } from 'next';
import VoucherPageClient from './VoucherPageClient';

export const metadata: Metadata = {
  title: 'Voucher — Điểm danh, Nhiệm vụ & Bảng xếp hạng | Vun Vén',
  description: 'Điểm danh nhận hạt gạo, hoàn thành nhiệm vụ kiếm thưởng và xem bảng xếp hạng tại Vun Vén.',
};

export default function VoucherPage() {
  return <VoucherPageClient />;
}
