'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { getApiBaseUrl } from '@/lib/utils';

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

interface PartnerData {
  id: number;
  nickname: string;
  displayName: string;
  logoUrl?: string;
  tier: 'free' | 'pro' | 'ultra';
  themeConfig: ThemeConfig;
  floatingIcons: FloatingIcon[];
  seoTitle?: string;
  seoDescription?: string;
  shopeeAffiliateId?: string;
}

interface SubIds {
  subId1?: string;
  subId2?: string;
  subId3?: string;
  subId4?: string;
  subId5?: string;
}

interface PartnerLandingPageProps {
  partner: PartnerData;
  mode?: 'beacon' | 'facebook' | 'youtube';
  sections: ContentSection[];
  subIds?: SubIds;
  scriptUrl?: string;
  slug: string;
  facebookConfig?: FacebookConfig | null;
}

const API_URL = getApiBaseUrl();

// ── Floating Icons ───────────────────────────────────────────────────────

const FLOATING_ICON_MAP: Record<string, { emoji: string; bg: string }> = {
  zalo: { emoji: '💬', bg: 'bg-blue-500' },
  messenger: { emoji: '💬', bg: 'bg-blue-600' },
  phone: { emoji: '📞', bg: 'bg-vv-sprout' },
  telegram: { emoji: '✈️', bg: 'bg-sky-500' },
  email: { emoji: '✉️', bg: 'bg-red-500' },
  custom: { emoji: '🔗', bg: 'bg-surface-strong' },
};

function FloatingIcons({ icons }: { icons: FloatingIcon[] }) {
  if (!icons || icons.length === 0) return null;
  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3">
      {icons.map((icon, i) => {
        const config = FLOATING_ICON_MAP[icon.type] || FLOATING_ICON_MAP.custom;
        return (
          <a
            key={i}
            href={icon.url?.startsWith('http') ? icon.url : '#'}
            target="_blank"
            rel="noopener noreferrer"
            title={icon.label || icon.type}
            className={`${config.bg} w-14 h-14 rounded-full flex items-center justify-center text-white text-2xl shadow-card hover:scale-110 transition-transform`}
          >
            {icon.icon || config.emoji}
          </a>
        );
      })}
    </div>
  );
}

// ── Section Renderers ────────────────────────────────────────────────────

function HeroSection({ section, theme }: { section: ContentSection; theme: ThemeConfig }) {
  return (
    <section
      className="relative py-20 px-4 sm:px-6 lg:px-8 text-center"
      style={{
        background: theme.primaryColor
          ? `linear-gradient(135deg, ${theme.primaryColor}, ${theme.secondaryColor || theme.primaryColor})`
          : 'linear-gradient(135deg, #f97316, #ea580c)',
        color: theme.headerText || '#ffffff',
      }}
    >
      {section.imageUrl && (
        <div className="absolute inset-0 opacity-20">
          <Image src={section.imageUrl} alt="" fill className="object-cover" />
        </div>
      )}
      <div className="relative max-w-4xl mx-auto">
        {section.title && (
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 leading-tight">
            {section.title}
          </h1>
        )}
        {section.subtitle && (
          <p className="text-lg sm:text-xl md:text-2xl opacity-90 mb-8 max-w-2xl mx-auto">
            {section.subtitle}
          </p>
        )}
        {section.description && (
          <p className="text-base sm:text-lg opacity-80 mb-8 max-w-xl mx-auto">
            {section.description}
          </p>
        )}
        {section.buttonText && section.buttonUrl && (
          <a
            href={section.buttonUrl}
            className="inline-block px-8 py-4 text-lg font-semibold rounded-sm shadow-card hover:shadow-card transition-all hover:-translate-y-0.5"
            style={{
              backgroundColor: theme.buttonBg || '#ffffff',
              color: theme.buttonText || theme.primaryColor || '#f97316',
              borderRadius: theme.borderRadius || '0.5rem',
            }}
          >
            {section.buttonText}
          </a>
        )}
      </div>
    </section>
  );
}

function ProductsSection({ section, theme }: { section: ContentSection; theme: ThemeConfig }) {
  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8 bg-surface-soft">
      <div className="max-w-6xl mx-auto">
        {section.title && (
          <h2 className="text-2xl sm:text-3xl font-bold text-center mb-4 text-ink">
            {section.title}
          </h2>
        )}
        {section.subtitle && (
          <p className="text-vv-textMuted text-center mb-10 max-w-2xl mx-auto">
            {section.subtitle}
          </p>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {section.items?.map((item, i) => (
            <a
              key={i}
              href={item.url || '#'}
              target={item.url ? '_blank' : undefined}
              rel={item.url ? 'noopener noreferrer' : undefined}
              className="group bg-canvas rounded-md overflow-hidden shadow-card hover:shadow-card transition-shadow border border-hairline"
            >
              {item.imageUrl && (
                <div className="relative aspect-square bg-surface-soft">
                  <Image
                    src={item.imageUrl}
                    alt={item.title || ''}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  />
                </div>
              )}
              <div className="p-3 sm:p-4">
                {item.title && (
                  <h3 className="font-medium text-sm sm:text-base text-ink line-clamp-2 mb-1">
                    {item.title}
                  </h3>
                )}
                {item.description && (
                  <p className="text-xs sm:text-sm text-vv-textMuted line-clamp-2 mb-2">
                    {item.description}
                  </p>
                )}
                <div className="flex items-center gap-2">
                  {item.price && (
                    <span
                      className="font-bold text-sm sm:text-base"
                      style={{ color: theme.primaryColor || '#f97316' }}
                    >
                      {item.price}
                    </span>
                  )}
                  {item.originalPrice && (
                    <span className="text-xs text-vv-textMuted line-through">
                      {item.originalPrice}
                    </span>
                  )}
                </div>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

function FeaturesSection({ section, theme }: { section: ContentSection; theme: ThemeConfig }) {
  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {section.title && (
          <h2 className="text-2xl sm:text-3xl font-bold text-center mb-4 text-ink">
            {section.title}
          </h2>
        )}
        {section.subtitle && (
          <p className="text-vv-textMuted text-center mb-10 max-w-2xl mx-auto">
            {section.subtitle}
          </p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {section.items?.map((item, i) => (
            <div
              key={i}
              className="text-center p-6 rounded-md border border-hairline hover:border-hairline-soft transition-colors"
            >
              {item.icon && (
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center text-3xl mx-auto mb-4"
                  style={{ backgroundColor: `${theme.primaryColor || '#f97316'}15` }}
                >
                  {item.icon}
                </div>
              )}
              {item.imageUrl && !item.icon && (
                <div className="relative w-16 h-16 mx-auto mb-4">
                  <Image
                    src={item.imageUrl}
                    alt={item.title || ''}
                    fill
                    className="object-contain"
                  />
                </div>
              )}
              {item.title && (
                <h3 className="font-semibold text-lg text-ink mb-2">{item.title}</h3>
              )}
              {item.description && (
                <p className="text-vv-textMuted text-sm leading-relaxed">{item.description}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CtaSection({ section, theme }: { section: ContentSection; theme: ThemeConfig }) {
  return (
    <section
      className="py-16 px-4 sm:px-6 lg:px-8 text-center"
      style={{
        backgroundColor: theme.primaryColor || '#f97316',
        color: theme.headerText || '#ffffff',
      }}
    >
      <div className="max-w-3xl mx-auto">
        {section.title && (
          <h2 className="text-2xl sm:text-3xl font-bold mb-4">{section.title}</h2>
        )}
        {section.description && (
          <p className="text-lg opacity-90 mb-8">{section.description}</p>
        )}
        {section.buttonText && section.buttonUrl && (
          <a
            href={section.buttonUrl}
            className="inline-block px-8 py-4 text-lg font-semibold rounded-sm shadow-card hover:shadow-card transition-all hover:-translate-y-0.5"
            style={{
              backgroundColor: theme.buttonBg || '#ffffff',
              color: theme.buttonText || theme.primaryColor || '#f97316',
              borderRadius: theme.borderRadius || '0.5rem',
            }}
          >
            {section.buttonText}
          </a>
        )}
      </div>
    </section>
  );
}

function TextSection({ section }: { section: ContentSection }) {
  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        {section.title && (
          <h2 className="text-2xl sm:text-3xl font-bold mb-4 text-ink">{section.title}</h2>
        )}
        {section.description && (
          <div className="prose prose-gray max-w-none">
            {section.description.split('\n').map((line: string, i: number) => (
              <span key={i}>{line}{i < section.description!.split('\n').length - 1 && <br />}</span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function GallerySection({ section }: { section: ContentSection }) {
  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8 bg-surface-soft">
      <div className="max-w-6xl mx-auto">
        {section.title && (
          <h2 className="text-2xl sm:text-3xl font-bold text-center mb-10 text-ink">
            {section.title}
          </h2>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {section.items?.map((item, i) =>
            item.imageUrl ? (
              <div key={i} className="relative aspect-square rounded-md overflow-hidden">
                <Image
                  src={item.imageUrl}
                  alt={item.title || ''}
                  fill
                  className="object-cover hover:scale-110 transition-transform duration-300"
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                />
              </div>
            ) : null
          )}
        </div>
      </div>
    </section>
  );
}

function TestimonialsSection({ section, theme }: { section: ContentSection; theme: ThemeConfig }) {
  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        {section.title && (
          <h2 className="text-2xl sm:text-3xl font-bold text-center mb-10 text-ink">
            {section.title}
          </h2>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {section.items?.map((item, i) => (
            <div key={i} className="bg-canvas rounded-md p-6 shadow-card border border-hairline">
              <div
                className="text-3xl mb-3"
                style={{ color: theme.primaryColor || '#f97316' }}
              >
                &ldquo;
              </div>
              {item.description && (
                <p className="text-ink mb-4 italic leading-relaxed">{item.description}</p>
              )}
              <div className="flex items-center gap-3">
                {item.imageUrl && (
                  <div className="relative w-10 h-10 rounded-full overflow-hidden">
                    <Image src={item.imageUrl} alt={item.title || ''} fill className="object-cover" />
                  </div>
                )}
                {item.title && (
                  <span className="font-medium text-ink text-sm">{item.title}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FaqSection({ section, theme }: { section: ContentSection; theme: ThemeConfig }) {
  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8 bg-surface-soft">
      <div className="max-w-3xl mx-auto">
        {section.title && (
          <h2 className="text-2xl sm:text-3xl font-bold text-center mb-10 text-ink">
            {section.title}
          </h2>
        )}
        <div className="space-y-4">
          {section.items?.map((item, i) => (
            <details
              key={i}
              className="group bg-canvas rounded-md border border-hairline overflow-hidden"
            >
              <summary
                className="cursor-pointer px-6 py-4 font-medium text-ink hover:text-vv-textMuted flex items-center justify-between"
                style={{ color: theme.primaryColor || undefined }}
              >
                {item.question || item.title}
                <span className="text-vv-textMuted group-open:rotate-180 transition-transform ml-2">
                  &#9660;
                </span>
              </summary>
              <div className="px-6 pb-4 text-vv-textMuted text-sm leading-relaxed">
                {item.answer || item.description}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Section Router ───────────────────────────────────────────────────────

function RenderSection({
  section,
  theme,
}: {
  section: ContentSection;
  theme: ThemeConfig;
}) {
  switch (section.type) {
    case 'hero':
      return <HeroSection section={section} theme={theme} />;
    case 'products':
      return <ProductsSection section={section} theme={theme} />;
    case 'features':
      return <FeaturesSection section={section} theme={theme} />;
    case 'cta':
      return <CtaSection section={section} theme={theme} />;
    case 'text':
      return <TextSection section={section} />;
    case 'gallery':
      return <GallerySection section={section} />;
    case 'testimonials':
      return <TestimonialsSection section={section} theme={theme} />;
    case 'faq':
      return <FaqSection section={section} theme={theme} />;
    default:
      return null;
  }
}

// ── Facebook Mode — Shopee Link Generator ───────────────────────────────

function FacebookLandingPage({
  partner,
  config,
  subIds,
  platform = 'facebook',
  scriptUrl,
  slug,
}: {
  partner: PartnerData;
  config: FacebookConfig;
  subIds?: SubIds;
  platform?: 'facebook' | 'youtube';
  scriptUrl?: string;
  slug: string;
}) {
  const isFree = partner.tier === 'free';
  const [originalLink, setOriginalLink] = useState('');
  const [productName, setProductName] = useState('');
  const [generatedLink, setGeneratedLink] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<{ original: string; short: string; name?: string }[]>([]);
  const [sheetData, setSheetData] = useState<Record<string, unknown>[]>([]);
  const [sheetLoading, setSheetLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Fetch sheet data for realtime product list (via backend proxy — secret resolved server-side)
  useEffect(() => {
    if (!scriptUrl) return;
    const fetchSheet = async () => {
      setSheetLoading(true);
      try {
        const res = await fetch(`${API_URL}/public/tool/sheet/${slug}/data`);
        const json = await res.json();
        if (json.success || json.data) {
          const d = json.data?.data || json.data || [];
          setSheetData(Array.isArray(d) ? d : []);
        }
      } catch { /* ignore */ }
      setSheetLoading(false);
    };
    fetchSheet();
    const interval = setInterval(fetchSheet, 15000);
    return () => clearInterval(interval);
  }, [scriptUrl, slug]);

  const affiliateId = partner.shopeeAffiliateId;
  const rawRedirectUrl = config.redirectUrl || '';
  const facebookPostUrl = rawRedirectUrl && !rawRedirectUrl.startsWith('http') ? `https://${rawRedirectUrl}` : rawRedirectUrl;

  // Build sub_id: {nickname}-{value2}-{value3}-{value4}-{value5}
  // value1 = nickname (auto), value2-5 = user-configured per page
  const subIdParts = [partner.nickname];
  if (subIds?.subId2) subIdParts.push(subIds.subId2);
  if (subIds?.subId3) subIdParts.push(subIds.subId3);
  if (subIds?.subId4) subIdParts.push(subIds.subId4);
  if (subIds?.subId5) subIdParts.push(subIds.subId5);
  const subId = subIdParts.join('-');

  /**
   * Normalize Shopee URL to clean product format
   * - Extract origin_link from existing affiliate URLs
   * - Parse shopId + itemId from all URL formats
   */
  const normalizeShopeeUrl = (url: string): string => {
    // Already an affiliate link → extract origin_link
    const originMatch = url.match(/origin_link=([^&]+)/);
    if (originMatch) {
      const decoded = decodeURIComponent(originMatch[1]);
      // Recursively normalize the extracted origin link
      return normalizeShopeeUrl(decoded);
    }

    // Short link (s.shopee.vn/xxxxx without origin_link) — pass through
    if (url.match(/s\.shopee\.vn\/[a-zA-Z0-9]+$/)) return url;

    // Format: /product/{shopId}/{itemId}
    const productMatch = url.match(/shopee\.vn\/product\/(\d+)\/(\d+)/);
    if (productMatch) {
      return `https://shopee.vn/product/${productMatch[1]}/${productMatch[2]}`;
    }

    // Format: -i.{shopId}.{itemId} (most common)
    const iMatch = url.match(/[\-.]i\.(\d+)\.(\d+)/);
    if (iMatch) {
      return `https://shopee.vn/product/${iMatch[1]}/${iMatch[2]}`;
    }

    // Shop/other link — strip query params
    return url.split('?')[0];
  };

  const handleGenerate = () => {
    if (!originalLink.trim()) {
      setError('Vui lòng nhập link Shopee');
      return;
    }
    if (!originalLink.includes('shopee')) {
      setError('Link không hợp lệ. Vui lòng nhập link từ Shopee');
      return;
    }
    if (!affiliateId) {
      setError('Partner chưa cấu hình Shopee Affiliate ID');
      return;
    }
    setError('');

    const cleanUrl = normalizeShopeeUrl(originalLink.trim());
    const encodedUrl = encodeURIComponent(cleanUrl);
    const affLink = `https://s.shopee.vn/an_redir?origin_link=${encodedUrl}&affiliate_id=${affiliateId}&sub_id=${encodeURIComponent(subId)}`;

    setGeneratedLink(affLink);
    setHistory((prev) => [{ original: originalLink, short: affLink, name: productName.trim() || undefined }, ...prev.slice(0, 9)]);

    // Auto-submit to Google Sheet via backend proxy (secret resolved server-side)
    if (scriptUrl) {
      try {
        fetch(`${API_URL}/public/tool/sheet/${slug}/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fields: {
              'Link sản phẩm': cleanUrl,
              'Tên': productName.trim() || '',
              'Link affiliate': affLink,
              'Sub ID': subId,
            },
          }),
        }).then(() => {
          // Refresh sheet data after submit
          if (isYoutube) {
            setTimeout(() => {
              fetch(`${API_URL}/public/tool/sheet/${slug}/data`)
                .then(r => r.json())
                .then(json => {
                  if (json.success || json.data) {
                    const d = json.data?.data || json.data || [];
                    setSheetData(Array.isArray(d) ? d : []);
                  }
                }).catch(() => {});
            }, 1500);
          }
        }).catch(() => {});
      } catch { /* ignore */ }
    }

    // YouTube mode: show success toast, clear inputs
    if (isYoutube) {
      setSubmitSuccess(true);
      setTimeout(() => setSubmitSuccess(false), 3000);
      setOriginalLink('');
    }
    setProductName('');
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const FONT_STACK = '-apple-system, BlinkMacSystemFont, "Google Sans", Roboto, "Helvetica Neue", Arial, sans-serif';

  const isYoutube = platform === 'youtube';
  const brandColor = isYoutube ? '#FF0000' : '#1877F2';
  const brandColorDark = isYoutube ? '#CC0000' : '#0d65d9';
  const brandName = isYoutube ? 'YouTube' : 'Facebook';
  const brandIcon = isYoutube
    ? '<path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>'
    : '<path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>';
  const ctaLabel = isYoutube ? 'Xem video trên YouTube' : 'Đăng lên Facebook ngay';
  const ctaSub = isYoutube ? 'Mở video để xem chi tiết sản phẩm' : 'Mở bài viết mẫu để comment link';

  return (
    <div className="min-h-screen bg-surface-soft" style={{ fontFamily: FONT_STACK }}>
      {/* Hero */}
      <div className="text-white" style={{ background: `linear-gradient(to bottom, ${brandColor}, ${brandColorDark})` }}>
        <div className="max-w-xl mx-auto px-4 pt-10 pb-14 text-center">
          {/* Co-brand header for Free tier */}
          {isFree ? (
            <div className="flex items-center justify-center gap-3 mb-5">
              <Image src="/vunven.svg" alt="Vun Vén" width={90} height={28} className="brightness-0 invert" />
              <span className="text-white/40 text-xl">|</span>
              {partner.logoUrl ? (
                <Image src={partner.logoUrl} alt={partner.displayName} width={90} height={28} className="object-contain max-h-8" />
              ) : (
                <span className="font-semibold text-lg">{partner.displayName}</span>
              )}
              <span className="text-white/40 text-xl">|</span>
              <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-sm flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: brandIcon }} />
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-3 mb-5">
              {partner.logoUrl ? (
                <Image src={partner.logoUrl} alt={partner.displayName} width={120} height={36} className="object-contain max-h-10" />
              ) : (
                <span className="font-bold text-xl">{partner.displayName}</span>
              )}
              <span className="text-white/40 text-xl">|</span>
              <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-sm flex items-center justify-center">
                <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: brandIcon }} />
              </div>
            </div>
          )}
          <h1 className="text-2xl sm:text-3xl font-bold">
            Tạo Link Shopee cho {brandName}
          </h1>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-xl mx-auto px-4 -mt-8 pb-10 space-y-4">
        {/* Missing Affiliate ID warning */}
        {!affiliateId && (
          <div className="bg-vv-warning/10 border border-vv-warning/30 rounded-md shadow-card p-5">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-vv-warning flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              <div>
                <p className="font-semibold text-ink text-sm">Chưa cấu hình Shopee Affiliate ID</p>
                <p className="text-xs text-vv-textMuted mt-1">Vào <strong>Cài đặt → Affiliate IDs</strong> để nhập Shopee Affiliate ID trước khi sử dụng công cụ này.</p>
              </div>
            </div>
          </div>
        )}

        {/* Input Card */}
        <div className="bg-canvas rounded-md shadow-card p-5">
          <label className="block text-sm font-semibold text-ink mb-2">Link Shopee gốc</label>
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-vv-textMuted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
              </svg>
              <input
                type="url"
                value={originalLink}
                onChange={(e) => { setOriginalLink(e.target.value); setError(''); }}
                placeholder="https://shopee.vn/product/..."
                className="w-full pl-10 pr-4 py-3 bg-surface-soft border border-hairline rounded-sm text-sm focus:ring-2 focus:ring-ink focus:border-ink focus:bg-canvas transition-all outline-none"
                onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
              />
            </div>
            <button
              onClick={handleGenerate}
              className="px-5 py-3 text-white font-semibold rounded-sm active:scale-[0.97] transition-all flex items-center gap-2 shadow-card"
              style={{ backgroundColor: brandColor }}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
              </svg>
              <span className="hidden sm:inline">Tạo Link</span>
            </button>
          </div>

          {/* Product name input */}
          <div className="mt-3 relative">
            <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-vv-textMuted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a4 4 0 014-4z" />
            </svg>
            <input
              type="text"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="Tên gợi nhớ (VD: Kem chống nắng Anessa)"
              className="w-full pl-10 pr-4 py-3 bg-surface-soft border border-hairline rounded-sm text-sm focus:ring-2 focus:ring-ink focus:border-ink focus:bg-canvas transition-all outline-none"
              onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
            />
          </div>
          <p className="mt-2 text-xs text-vv-textMuted">Hỗ trợ: Link sản phẩm, shop, deal, voucher từ Shopee</p>

          {error && (
            <div className="mt-3 flex items-center gap-2 px-4 py-3 bg-vv-error/10 border border-vv-error/30 rounded-sm text-sm text-vv-error">
              <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10" strokeWidth={2} />
                <path strokeLinecap="round" strokeWidth={2} d="M12 8v4m0 4h.01" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          {/* YouTube mode: success toast */}
          {isYoutube && submitSuccess && (
            <div className="mt-3 flex items-center gap-2 px-4 py-3 bg-vv-sproutSoft border border-vv-sprout/30 rounded-sm text-sm text-vv-sprout">
              <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
              <span>Đã thêm sản phẩm vào danh sách!</span>
            </div>
          )}

          {/* Facebook mode: show generated link + CTA */}
          {!isYoutube && generatedLink && (
            <div className="mt-4 space-y-3">
              <div className="p-4 bg-vv-sproutSoft border border-vv-sprout/30 rounded-sm">
                <p className="text-sm font-semibold text-vv-sprout mb-2 flex items-center gap-1.5">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  Link đã tạo thành công
                </p>
                <div className="flex items-center gap-2">
                  <div className="flex-1 min-w-0 px-3 py-2.5 bg-canvas rounded-sm border border-vv-sprout/30 overflow-hidden">
                    <code className="text-sm text-vv-sprout truncate block select-all">{generatedLink}</code>
                  </div>
                  <button
                    onClick={() => copyToClipboard(generatedLink)}
                    className={`flex-shrink-0 px-4 py-2.5 rounded-sm font-semibold text-sm transition-all flex items-center gap-1.5 ${
                      copied ? 'bg-vv-sprout text-on-primary' : 'bg-vv-sproutSoft text-vv-sprout hover:bg-vv-sproutSoft/80 active:scale-95'
                    }`}
                  >
                    {copied ? 'Đã copy!' : 'Copy'}
                  </button>
                </div>
              </div>

              {facebookPostUrl && (
                <a
                  href={facebookPostUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between w-full px-4 py-3.5 text-white rounded-sm transition-all active:scale-[0.98] shadow-card"
                  style={{ backgroundColor: brandColor }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-white/20 rounded-sm flex items-center justify-center">
                      <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: brandIcon }} />
                    </div>
                    <div className="text-left">
                      <p className="font-semibold text-sm">{ctaLabel}</p>
                      <p className="text-[11px] opacity-70">{ctaSub}</p>
                    </div>
                  </div>
                  <svg className="w-5 h-5 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                </a>
              )}
            </div>
          )}
        </div>

        {/* YouTube mode: Realtime product table with search — ABOVE "Cách sử dụng" */}
        {isYoutube && scriptUrl && (
          <div className="bg-canvas rounded-md shadow-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-ink text-sm flex items-center gap-2">
                <span className="w-2 h-2 bg-vv-sprout rounded-full animate-pulse" />
                Danh sách sản phẩm ({sheetData.length})
              </h3>
              {sheetLoading && <span className="text-[10px] text-vv-textMuted">Đang cập nhật...</span>}
            </div>

            {/* Search bar */}
            <div className="relative mb-3">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-vv-textMuted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm sản phẩm hoặc tên..."
                className="w-full pl-10 pr-4 py-2.5 bg-surface-soft border border-hairline rounded-sm text-sm focus:ring-2 focus:ring-ink focus:border-ink focus:bg-canvas transition-all outline-none"
              />
            </div>

            {/* Table */}
            <div className="overflow-x-auto rounded-sm border border-hairline">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-surface-soft border-b border-hairline">
                    <th className="text-left px-3 py-2.5 font-semibold text-vv-textMuted">Tên</th>
                    <th className="text-left px-3 py-2.5 font-semibold text-vv-textMuted">Link sản phẩm</th>
                    <th className="text-center px-3 py-2.5 font-semibold text-vv-textMuted w-20">Trạng thái</th>
                    <th className="text-left px-3 py-2.5 font-semibold text-vv-textMuted w-28">Link Youtube</th>
                  </tr>
                </thead>
                <tbody>
                  {sheetData.length === 0 && !sheetLoading && (
                    <tr><td colSpan={4} className="text-center py-8 text-vv-textMuted">Chưa có sản phẩm nào</td></tr>
                  )}
                  {sheetData.length === 0 && sheetLoading && (
                    <tr><td colSpan={4} className="text-center py-8 text-vv-textMuted">Đang tải...</td></tr>
                  )}
                  {sheetData.slice().reverse().filter((row) => {
                    if (!searchQuery.trim()) return true;
                    const q = searchQuery.toLowerCase();
                    const name = ((row['Tên'] || '') as string).toLowerCase();
                    const link = ((row['Link sản phẩm'] || '') as string).toLowerCase();
                    return name.includes(q) || link.includes(q);
                  }).map((row, i) => {
                    const linkSp = (row['Link sản phẩm'] || '') as string;
                    const name = (row['Tên'] || '') as string;
                    const status = (row['Trạng Thái'] || row['Trạng thái'] || '') as string;
                    const linkYt = (row['Link Youtube'] || row['Link YouTube'] || row['Link youtube'] || '') as string;
                    const hasYt = !!linkYt.trim();
                    return (
                      <tr key={i} className="border-b border-hairline hover:bg-surface-soft transition-colors">
                        <td className="px-3 py-2.5 text-ink font-medium max-w-[100px] truncate">{name || '—'}</td>
                        <td className="px-3 py-2.5 max-w-[160px]">
                          <a href={linkSp} target="_blank" rel="noopener noreferrer" className="text-vv-textMuted hover:text-legal-link truncate block text-[11px]">{linkSp ? linkSp.replace(/https?:\/\/(www\.)?shopee\.vn\//, '') : '—'}</a>
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          {hasYt ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-vv-sproutSoft text-vv-sprout rounded-full text-[10px] font-semibold">
                              <span className="w-1.5 h-1.5 bg-vv-sprout rounded-full" />
                              Đã gắn
                            </span>
                          ) : status ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-vv-warning/10 text-vv-warning rounded-full text-[10px] font-semibold">
                              {status}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-surface-strong text-vv-textMuted rounded-full text-[10px] font-semibold">
                              <span className="w-1.5 h-1.5 bg-hairline rounded-full" />
                              Chờ gắn
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          {hasYt ? (
                            <a href={linkYt} target="_blank" rel="noopener noreferrer" className="px-2.5 py-1 bg-red-50 text-red-600 rounded-sm text-[11px] font-semibold hover:bg-red-100 transition-colors inline-flex items-center gap-1">
                              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
                              Xem
                            </a>
                          ) : (
                            <span className="text-hairline text-[11px]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* How it works */}
        <div className="bg-canvas rounded-md shadow-card p-5">
          <h3 className="font-bold text-ink mb-3 flex items-center gap-2 text-sm">
            <svg className="w-4 h-4 text-legal-link" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" strokeWidth={2} /><path strokeLinecap="round" strokeWidth={2} d="M12 16v-4m0-4h.01" /></svg>
            Cách sử dụng
          </h3>
          <div className="space-y-3">
            {[
              { text: 'Dán link sản phẩm Shopee vào ô trên', emoji: '📋' },
              { text: 'Nhấn "Tạo Link" để tạo link affiliate', emoji: '✨' },
              { text: `Copy link và dán vào ${brandName}`, emoji: '📤' },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-surface-soft flex items-center justify-center text-sm flex-shrink-0">{item.emoji}</div>
                <p className="text-sm text-vv-textMuted">{item.text}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Facebook mode: History + Sheet data */}
        {!isYoutube && history.length > 0 && (
          <div className="bg-canvas rounded-md shadow-card p-5">
            <h3 className="font-bold text-ink mb-3 text-sm">Lịch sử tạo link</h3>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {history.map((item, i) => (
                <div key={i} className="flex items-center gap-3 p-3 bg-surface-soft rounded-sm hover:bg-surface-strong transition-colors">
                  <div className="flex-1 min-w-0">
                    {item.name && <p className="text-xs font-medium text-ink truncate">{item.name}</p>}
                    <p className="text-[11px] text-vv-textMuted truncate">{item.original}</p>
                    <p className="text-sm font-medium text-legal-link truncate">{item.short}</p>
                  </div>
                  <button onClick={() => copyToClipboard(item.short)} className="px-3 py-1.5 text-xs font-semibold bg-surface-soft text-legal-link rounded-sm hover:bg-surface-strong transition-colors flex-shrink-0">
                    Copy
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        {isFree && (
          <p className="text-center text-xs text-vv-textMuted pt-2">
            Powered by{' '}
            <a href="https://vunven.vn" target="_blank" rel="noopener noreferrer" className="font-medium text-vv-orange hover:text-vv-orangeHover">Vun Vén</a>
          </p>
        )}
      </div>

      <FloatingIcons icons={partner.floatingIcons} />
    </div>
  );
}

// ── Main Component ───────────────────────────────────────────────────────

export function PartnerLandingPage({ partner, mode = 'facebook', sections, facebookConfig, subIds, scriptUrl, slug }: PartnerLandingPageProps) {
  // Track view from client-side (gets real visitor IP)
  useEffect(() => {
    fetch(`${API_URL}/public/tool/view/${slug}`, { method: 'POST' }).catch(() => {});
  }, [slug]);

  const config = facebookConfig || { redirectUrl: '' };

  // Facebook mode
  if (mode === 'facebook') {
    return <FacebookLandingPage partner={partner} config={config} subIds={subIds} platform="facebook" scriptUrl={scriptUrl} slug={slug} />;
  }

  // YouTube mode
  if (mode === 'youtube') {
    return <FacebookLandingPage partner={partner} config={config} subIds={subIds} platform="youtube" scriptUrl={scriptUrl} slug={slug} />;
  }

  // Beacon mode (legacy)
  const theme = partner.themeConfig || {};
  const isFree = partner.tier === 'free';

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        fontFamily: theme.fontFamily || '-apple-system, BlinkMacSystemFont, "Google Sans", Roboto, "Helvetica Neue", Arial, sans-serif',
        ['--partner-primary' as string]: theme.primaryColor || '#f97316',
        ['--partner-secondary' as string]: theme.secondaryColor || '#ea580c',
        ['--partner-accent' as string]: theme.accentColor || '#fbbf24',
      }}
    >
      {/* Header */}
      <header
        className="sticky top-0 z-40 backdrop-blur-md border-b border-white/10"
        style={{
          backgroundColor: theme.headerBg || theme.primaryColor || '#f97316',
          color: theme.headerText || '#ffffff',
        }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {isFree ? (
              <>
                {/* Co-brand: Vun Vén | Partner */}
                <Image
                  src="/vunven.svg"
                  alt="Vun Vén"
                  width={80}
                  height={24}
                  className="brightness-0 invert"
                />
                <span className="opacity-50 text-lg">|</span>
                {partner.logoUrl ? (
                  <Image
                    src={partner.logoUrl}
                    alt={partner.displayName}
                    width={80}
                    height={24}
                    className="object-contain max-h-8"
                  />
                ) : (
                  <span className="font-semibold text-lg">{partner.displayName}</span>
                )}
              </>
            ) : (
              <>
                {/* Pro/Ultra: Partner's own brand */}
                {partner.logoUrl ? (
                  <Image
                    src={partner.logoUrl}
                    alt={partner.displayName}
                    width={120}
                    height={32}
                    className="object-contain max-h-10"
                  />
                ) : (
                  <span className="font-bold text-xl">{partner.displayName}</span>
                )}
              </>
            )}
          </div>
        </div>
      </header>

      {/* Content Sections */}
      <main className="flex-1">
        {sections.length > 0 ? (
          sections.map((section, i) => (
            <RenderSection key={i} section={section} theme={theme} />
          ))
        ) : (
          // Default hero when no content configured
          <section
            className="py-24 px-4 text-center"
            style={{
              background: `linear-gradient(135deg, ${theme.primaryColor || '#f97316'}, ${theme.secondaryColor || '#ea580c'})`,
              color: theme.headerText || '#ffffff',
            }}
          >
            <div className="max-w-3xl mx-auto">
              {partner.logoUrl && (
                <div className="relative w-24 h-24 mx-auto mb-6">
                  <Image
                    src={partner.logoUrl}
                    alt={partner.displayName}
                    fill
                    className="object-contain"
                  />
                </div>
              )}
              <h1 className="text-3xl sm:text-5xl font-bold mb-4">{partner.displayName}</h1>
              <p className="text-lg sm:text-xl opacity-90">
                {partner.seoDescription || 'Chào mừng bạn đến với cửa hàng của chúng tôi'}
              </p>
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="py-6 px-4 text-center text-sm text-vv-textMuted border-t border-hairline">
        {isFree ? (
          <p>
            Powered by{' '}
            <a
              href="https://vunven.vn"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-vv-orange hover:text-vv-orangeHover transition-colors"
            >
              VunVen
            </a>
          </p>
        ) : (
          <p>&copy; {new Date().getFullYear()} {partner.displayName}</p>
        )}
      </footer>

      {/* Floating Contact Icons */}
      <FloatingIcons icons={partner.floatingIcons} />
    </div>
  );
}
