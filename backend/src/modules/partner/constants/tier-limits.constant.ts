/**
 * Unified Partner Tier System
 * Single source of truth for ALL features: Landing Page + API + Extension
 */
export const PARTNER_TIERS = {
  free: {
    name: 'Free',
    price: 0,
    // Landing Page
    maxPages: 1,
    maxIcons: 1,
    branding: 'co-brand' as const,
    seo: false,
    fbLanding: false,
    // API
    maxApiReqs: 500,
    rateLimitPerSecond: 5,
    export: false,
    // Extension
    dailySearches: 5,
    maxKeywords: 1,
    maxSPPerKW: 50,
    bulkCrawl: false,
    extExport: false,
    analytics: false,
  },
  pro: {
    name: 'Pro',
    price: 199000,
    // Landing Page
    maxPages: 5,
    maxIcons: 5,
    branding: 'full' as const,
    seo: true,
    fbLanding: true,
    // API
    maxApiReqs: 100000,
    rateLimitPerSecond: 50,
    export: false,
    // Extension
    dailySearches: 100,
    maxKeywords: 20,
    maxSPPerKW: 1000,
    bulkCrawl: true,
    extExport: true,
    analytics: true,
  },
  ultra: {
    name: 'Ultra',
    price: 499000,
    // Landing Page
    maxPages: -1,
    maxIcons: -1,
    branding: 'full' as const,
    seo: true,
    fbLanding: true,
    // API
    maxApiReqs: -1,
    rateLimitPerSecond: 100,
    export: true,
    // Extension
    dailySearches: -1,
    maxKeywords: -1,
    maxSPPerKW: -1,
    bulkCrawl: true,
    extExport: true,
    analytics: true,
  },
} as const;

export type PartnerTier = keyof typeof PARTNER_TIERS;
export type BrandingType = 'co-brand' | 'full';
export type TierConfig = (typeof PARTNER_TIERS)[PartnerTier];
