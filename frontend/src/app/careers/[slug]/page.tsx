import { Metadata } from 'next';
import CareerDetailClient from './CareerDetailClient';
import { getApiBaseUrl } from '@/lib/utils';

const API_URL = getApiBaseUrl();
const BASE_URL = 'https://vunven.vn';

interface CareerData {
  careerId: number;
  title: string;
  slug: string;
  department: string;
  location: string;
  employmentType: string;
  salaryRange?: string;
  description: string;
  requirements?: string;
  benefits?: string;
  isFeatured: boolean;
  createdAt: string;
}

async function getCareer(slug: string): Promise<CareerData | null> {
  try {
    const res = await fetch(`${API_URL}/cms/careers/${slug}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json.data || json;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const career = await getCareer(params.slug);

  if (!career) {
    return {
      title: 'Vị trí không tồn tại | Tuyển Dụng Vun Vén',
    };
  }

  const title = `${career.title} - Tuyển Dụng | Vun Vén`;
  const description = `Vun Vén tuyển ${career.title} (${career.employmentType}) tại ${career.location}. ${career.salaryRange ? `Mức lương: ${career.salaryRange}.` : ''} Ứng tuyển ngay!`;
  const url = `${BASE_URL}/careers/${career.slug}`;

  return {
    title,
    description,
    keywords: [
      `tuyển ${career.title.toLowerCase()}`,
      `${career.department?.toLowerCase()} Vun Vén`,
      'tuyển dụng startup',
      'việc làm fintech',
      career.location?.toLowerCase(),
      career.employmentType?.toLowerCase(),
    ].filter(Boolean),
    openGraph: {
      title,
      description,
      url,
      siteName: 'Vun Vén',
      images: [
        {
          url: `${BASE_URL}/og-image.svg?v=20260503`,
          width: 1200,
          height: 630,
          alt: `Tuyển dụng ${career.title} - Vun Vén`,
        },
      ],
      locale: 'vi_VN',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [`${BASE_URL}/og-image.svg?v=20260503`],
    },
    alternates: {
      canonical: url,
    },
  };
}

// JobPosting JSON-LD
function generateJsonLd(career: CareerData) {
  const stripHtml = (html: string) => html?.replace(/<[^>]*>/g, '') || '';

  return {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: career.title,
    description: stripHtml(career.description),
    datePosted: career.createdAt,
    employmentType: career.employmentType?.toUpperCase().replace('-', '_') || 'FULL_TIME',
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: career.location || 'Việt Nam',
        addressCountry: 'VN',
      },
    },
    hiringOrganization: {
      '@type': 'Organization',
      name: 'Vun Vén',
      sameAs: BASE_URL,
      logo: `${BASE_URL}/vunven.svg`,
    },
    ...(career.salaryRange && {
      baseSalary: {
        '@type': 'MonetaryAmount',
        currency: 'VND',
        value: {
          '@type': 'QuantitativeValue',
          value: career.salaryRange,
          unitText: 'MONTH',
        },
      },
    }),
  };
}

// BreadcrumbList JSON-LD
function generateBreadcrumbJsonLd(career: CareerData) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Trang chủ',
        item: BASE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Tuyển dụng',
        item: `${BASE_URL}/careers`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: career.title,
        item: `${BASE_URL}/careers/${career.slug}`,
      },
    ],
  };
}

export default async function CareerDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const career = await getCareer(params.slug);

  return (
    <>
      {career && (
        <>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(generateJsonLd(career)) }}
          />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(generateBreadcrumbJsonLd(career)) }}
          />
        </>
      )}
      <CareerDetailClient />
    </>
  );
}
