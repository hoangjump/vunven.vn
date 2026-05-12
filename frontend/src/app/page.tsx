import { Metadata } from 'next';
import HomePageClient from './HomePageClient';

// FAQ data for JSON-LD
const homeFaqs = [
  {
    question: 'Vun Vén là gì?',
    answer: 'Vun Vén là trợ lý mua sắm giúp bạn tích hạt gạo thưởng khi đi qua link Vun Vén tại Shopee, Lazada, TikTok Shop và các cửa hàng đối tác.',
  },
  {
    question: 'Vun Vén hoạt động như thế nào?',
    answer: 'Bạn dán link sản phẩm, mở link Vun Vén tạo ra, mua sắm như bình thường và theo dõi hạt gạo được ghi nhận khi đơn đủ điều kiện.',
  },
  {
    question: 'Vun Vén có miễn phí không?',
    answer: 'Có! Vun Vén hoàn toàn miễn phí. Bạn không mất bất kỳ chi phí nào. Giá sản phẩm khi mua qua Vun Vén vẫn giống hệt khi mua trực tiếp trên Shopee, Lazada, TikTok Shop.',
  },
  {
    question: 'Hạt gạo thưởng từ Vun Vén đổi được gì?',
    answer: 'Khi đủ điều kiện, bạn có thể đổi hạt gạo thành phần thưởng theo chính sách đang hiển thị trong tài khoản.',
  },
  {
    question: 'Hạt gạo được tính theo mức nào?',
    answer: 'Mức hạt gạo phụ thuộc vào từng cửa hàng, ngành hàng và điều kiện xác nhận từ đối tác tại thời điểm mua sắm.',
  },
];

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: homeFaqs.map((faq) => ({
    '@type': 'Question',
    name: faq.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: faq.answer,
    },
  })),
};

export const metadata: Metadata = {
  title: 'Vun Vén (vunven.vn) - Tích Hạt Gạo Khi Mua Sắm Online',
  description: 'Vun Vén giúp bạn tích hạt gạo thưởng khi mua sắm tại Shopee, Lazada, TikTok Shop và các cửa hàng đối tác. Dán link, mua sắm, theo dõi hạt gạo.',
  keywords: [
    'Vun Vén',
    'vunven',
    'vunven.vn',
    'vun ven',
    'Vun Vén hạt gạo thưởng',
    'hạt gạo thưởng mua sắm',
    'hạt gạo thưởng shopee',
    'hạt gạo thưởng lazada',
    'hạt gạo thưởng tiktok shop',
    'app hạt gạo thưởng',
    'nền tảng hạt gạo thưởng',
  ],
  openGraph: {
    title: 'Vun Vén - Tích hạt gạo khi mua sắm online',
    description: 'Dán link sản phẩm, mua sắm qua Vun Vén và theo dõi hạt gạo thưởng từ các cửa hàng đối tác.',
    url: 'https://vunven.vn',
    siteName: 'Vun Vén',
    locale: 'vi_VN',
    type: 'website',
    images: [
      {
        url: 'https://vunven.vn/og-image.svg?v=20260503',
        width: 1200,
        height: 630,
        alt: 'Vun Vén - Hạt gạo thưởng mua sắm online',
        type: 'image/svg+xml',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Vun Vén - Tích hạt gạo khi mua sắm online',
    description: 'Dán link, mua sắm và theo dõi hạt gạo thưởng từ các cửa hàng đối tác.',
    images: ['https://vunven.vn/og-image.svg?v=20260503'],
  },
  alternates: {
    canonical: 'https://vunven.vn',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'SoftwareApplication',
            name: 'Vun Vén',
            url: 'https://vunven.vn',
            applicationCategory: 'ShoppingApplication',
            operatingSystem: 'Web, iOS',
            description: 'Vun Vén - Trợ lý mua sắm giúp tích hạt gạo thưởng tại Shopee, Lazada, TikTok Shop và các cửa hàng đối tác.',
            offers: {
              '@type': 'Offer',
              price: '0',
              priceCurrency: 'VND',
              description: 'Miễn phí hoàn toàn',
            },
            aggregateRating: {
              '@type': 'AggregateRating',
              ratingValue: '4.8',
              ratingCount: '1250',
              bestRating: '5',
              worstRating: '1',
            },
          }),
        }}
      />
      <HomePageClient />
    </>
  );
}
