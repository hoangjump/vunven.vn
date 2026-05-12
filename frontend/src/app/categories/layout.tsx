import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Danh Mục Hoàn Tiền - Thời Trang, Điện Tử, Mỹ Phẩm | Vun Vén',
  description: 'Khám phá danh mục hạt gạo thưởng theo ngành hàng: Thời trang, Điện tử, Mỹ phẩm, Gia dụng, Thực phẩm... Mua sắm đúng danh mục, nhận hạt gạo thưởng cao nhất!',
  keywords: [
    'danh mục hạt gạo thưởng shopee',
    'hạt gạo thưởng theo ngành hàng',
    'cashback thời trang',
    'hạt gạo thưởng điện tử',
    'hạt gạo thưởng mỹ phẩm',
    'mức hạt gạo thưởng shopee',
    'Vun Vén categories',
  ],
  openGraph: {
    title: 'Danh Mục Hoàn Tiền - Mua Sắm Đúng Danh Mục | Vun Vén',
    description: 'Khám phá hạt gạo thưởng theo ngành hàng. Nhận cashback cao nhất từ Shopee, Lazada.',
    url: 'https://vunven.vn/categories',
    siteName: 'Vun Vén',
    locale: 'vi_VN',
    type: 'website',
    images: [
      {
        url: 'https://vunven.vn/og-image.svg?v=20260503',
        width: 1200,
        height: 630,
        alt: 'Vun Vén - Hạt gạo thưởng mua sắm online',
      },
    ],
  },
  alternates: {
    canonical: 'https://vunven.vn/categories',
  },
};

export default function CategoriesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
