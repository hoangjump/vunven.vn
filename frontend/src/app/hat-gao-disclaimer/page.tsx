import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Miễn trừ hạt gạo thưởng/Affiliate - Vun Vén',
  description:
    'Thông tin ngắn gọn về vai trò affiliate của Vun Vén, điều kiện ghi nhận hạt gạo thưởng, giá và ưu đãi tham khảo.',
  alternates: {
    canonical: 'https://vunven.vn/hat-gao-disclaimer',
  },
};

const sections = [
  {
    title: 'Vun Vén không phải người bán',
    body: 'Vun Vén là nền tảng hạt gạo thưởng và affiliate. Chúng tôi không bán hàng, giao hàng, bảo hành, đổi trả hoặc xử lý chất lượng sản phẩm. Khi bạn bấm mua, giao dịch sẽ diễn ra trên Shopee, Lazada hoặc website/app của đối tác.',
  },
  {
    title: 'Chính sách mua hàng thuộc về đối tác',
    body: 'Giá bán, tồn kho, vận chuyển, hủy đơn, đổi trả, bảo hành và chăm sóc sau bán hàng sẽ theo chính sách của nơi bạn hoàn tất đơn.',
  },
  {
    title: 'Hạt gạo thưởng phụ thuộc vào xác nhận của đối tác',
    body: 'Hạt gạo thưởng cần lượt ghi nhận hợp lệ và dữ liệu duyệt từ đối tác. Một số đơn có thể không được ghi nhận hoặc bị từ chối nếu đơn bị hủy, hoàn, trả, dùng mã ngoài điều kiện hoặc đối tác không xác nhận.',
  },
  {
    title: 'Giá và ưu đãi có thể thay đổi',
    body: 'Giá, ưu đãi, voucher và lịch sử giá trên Vun Vén chỉ là thông tin tham khảo tại thời điểm hiển thị. Trước khi thanh toán, bạn nên kiểm tra lại giá cuối cùng trên trang của đối tác.',
  },
];

export default function HatGaoDisclaimerPage() {
  return (
    <main className="min-h-screen bg-white">
      <section className="border-b border-gray-100 bg-white py-10 md:py-14">
        <div className="container mx-auto max-w-4xl px-4">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-orange-600">
            Hạt gạo thưởng / Affiliate
          </p>
          <h1 className="text-4xl font-bold tracking-tight text-gray-950 md:text-5xl">
            Miễn trừ về hạt gạo thưởng và Affiliate
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-8 text-gray-600">
            Tóm tắt vai trò của Vun Vén khi bạn xem ưu đãi, bấm sang đối tác và chờ ghi nhận hạt gạo thưởng.
          </p>
        </div>
      </section>

      <section className="container mx-auto max-w-4xl px-4 py-10 md:py-14">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 md:p-10">
          <div className="divide-y divide-gray-100">
            {sections.map((section) => (
              <section key={section.title} className="py-5 first:pt-0 last:pb-0">
                <h2 className="text-lg font-semibold text-gray-950">{section.title}</h2>
                <p className="mt-2 leading-7 text-gray-600">{section.body}</p>
              </section>
            ))}
          </div>

          <div className="mt-8 rounded-xl border border-orange-100 bg-orange-50 p-5 text-sm leading-7 text-orange-950">
            Trước khi thanh toán, hãy kiểm tra lại giá cuối cùng, phí vận chuyển, điều kiện voucher, đổi trả và bảo hành trực tiếp trên website/app của đối tác.
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/terms" className="rounded-lg bg-orange-500 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-600">
              Điều khoản sử dụng
            </Link>
            <Link href="/privacy" className="rounded-lg border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50">
              Chính sách bảo mật
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
