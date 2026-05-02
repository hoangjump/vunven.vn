import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getApiBaseUrl } from '@/lib/utils';
import { PartnerLandingPage } from '../PartnerLandingPage';

// ── Types ────────────────────────────────────────────────────────────────

interface FloatingIcon {
  type: 'zalo' | 'messenger' | 'phone' | 'email' | 'custom';
  url: string;
  label?: string;
  icon?: string;
}

interface ThemeConfig {
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  fontFamily?: string;
  headerBg?: string;
  headerText?: string;
  buttonBg?: string;
  buttonText?: string;
  borderRadius?: string;
}

interface ContentSection {
  type: 'hero' | 'products' | 'features' | 'cta' | 'text' | 'gallery' | 'testimonials' | 'faq';
  title?: string;
  subtitle?: string;
  description?: string;
  imageUrl?: string;
  buttonText?: string;
  buttonUrl?: string;
  items?: ContentItem[];
}

interface ContentItem {
  title?: string;
  description?: string;
  imageUrl?: string;
  price?: string;
  originalPrice?: string;
  url?: string;
  icon?: string;
  question?: string;
  answer?: string;
}

interface FacebookConfig {
  title?: string;
  description?: string;
  buttonText?: string;
  redirectUrl: string;
  backgroundImageUrl?: string;
  autoRedirectSeconds?: number;
}

interface PageData {
  partner: {
    nickname: string;
    displayName: string;
    description?: string;
    tier: 'free' | 'pro' | 'ultra';
    fanpageUrl?: string;
    shopeeAffiliateId?: string;
  };
  page: {
    pageId: number;
    slug: string;
    title: string;
    mode: 'beacon' | 'facebook' | 'youtube';
    sections: ContentSection[];
    facebook?: FacebookConfig | null;
    subIds?: { subId1?: string; subId2?: string; subId3?: string; subId4?: string; subId5?: string };
    scriptUrl?: string;
    viewCount: number;
    clickCount: number;
  };
  settings: {
    logoUrl?: string;
    faviconUrl?: string;
    themeConfig?: ThemeConfig;
    seoTitle?: string;
    seoDescription?: string;
    ogImage?: string;
    floatingIcons?: FloatingIcon[];
  };
}

// ── Data Fetching ────────────────────────────────────────────────────────

const API_URL = getApiBaseUrl();

async function getPageData(slug: string): Promise<PageData | null> {
  try {
    const res = await fetch(`${API_URL}/public/tool/${slug}`, {
      next: { revalidate: 10 },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json.data || json;
  } catch {
    return null;
  }
}

// ── Dynamic Metadata ─────────────────────────────────────────────────────

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPageData(slug);
  if (!data) return { title: 'Not Found' };

  const { page, partner, settings } = data;
  const fbTitle = page.mode === 'facebook' ? page.facebook?.title : undefined;
  const fbDesc = page.mode === 'facebook' ? page.facebook?.description : undefined;

  const title = fbTitle || settings?.seoTitle || page?.title || partner?.displayName;
  const description =
    fbDesc || settings?.seoDescription || `${page?.title || partner?.displayName} - Powered by VunVen`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      ...(settings?.ogImage && { images: [{ url: settings.ogImage }] }),
      ...(settings?.logoUrl && !settings?.ogImage && { images: [{ url: settings.logoUrl }] }),
    },
  };
}

// ── Page Component ───────────────────────────────────────────────────────

export default async function PartnerSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getPageData(slug);
  if (!data) notFound();

  const { page, partner, settings } = data;

  return (
    <PartnerLandingPage
      partner={{
        id: 0,
        nickname: partner.nickname,
        displayName: partner.displayName,
        logoUrl: settings?.logoUrl,
        tier: partner.tier,
        themeConfig: settings?.themeConfig || {},
        floatingIcons: settings?.floatingIcons || [],
        seoTitle: settings?.seoTitle,
        seoDescription: settings?.seoDescription,
        shopeeAffiliateId: partner.shopeeAffiliateId,
      }}
      mode={page.mode || 'beacon'}
      sections={page.sections || []}
      facebookConfig={page.facebook || null}
      subIds={page.subIds}
      scriptUrl={page.scriptUrl}
      slug={slug}
    />
  );
}
