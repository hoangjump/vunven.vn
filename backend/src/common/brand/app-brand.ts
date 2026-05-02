export const APP_BRAND_HEADER = 'x-app-brand';
export const DEFAULT_APP_BRAND = 'vunven';

export type AppBrandId = 'vunven';

const KNOWN_BRANDS: ReadonlySet<string> = new Set(['vunven']);

export function normalizeAppBrand(value: unknown): AppBrandId {
  const raw = Array.isArray(value) ? value[0] : value;
  const normalized = String(raw || '')
    .trim()
    .toLowerCase();

  if (KNOWN_BRANDS.has(normalized)) {
    return normalized as AppBrandId;
  }

  return DEFAULT_APP_BRAND;
}

export function appBrandDisplayName(brand: string): string {
  normalizeAppBrand(brand);
  return 'Vun Vén';
}

export function appBrandShortCode(brand: string): string {
  normalizeAppBrand(brand);
  return 'VV';
}

export function appBrandPointUnit(brand: string): string {
  normalizeAppBrand(brand);
  return 'hạt gạo';
}
