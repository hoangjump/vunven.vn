import { headers } from 'next/headers';

export type LegalLocale = 'vi' | 'en';

type SearchParams = {
  lang?: string | string[];
};

export function getLegalLocale(searchParams?: SearchParams): LegalLocale {
  const rawLang = Array.isArray(searchParams?.lang) ? searchParams?.lang[0] : searchParams?.lang;
  const lang = rawLang?.toLowerCase();

  if (lang === 'vi' || lang === 'en') return lang;

  const requestHeaders = headers();
  const country =
    requestHeaders.get('cf-ipcountry') ||
    requestHeaders.get('x-vercel-ip-country') ||
    requestHeaders.get('x-country-code') ||
    requestHeaders.get('cloudfront-viewer-country') ||
    '';

  return country.toUpperCase() === 'VN' ? 'vi' : 'en';
}

export function getLegalLocaleSwitcher(pathname: string, locale: LegalLocale) {
  return [
    { locale: 'vi' as const, label: 'Tiếng Việt', shortLabel: 'VI', href: `${pathname}?lang=vi`, active: locale === 'vi' },
    { locale: 'en' as const, label: 'English', shortLabel: 'EN', href: `${pathname}?lang=en`, active: locale === 'en' },
  ];
}
