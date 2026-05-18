# Performance Verification — Airbnb-style Redesign

## Build Status
- ✅ `npm run build` passes (production build successful)
- ✅ TypeScript compilation: no errors

## Font Preload
- ✅ Google Sans loaded via `next/font/local` in `src/app/layout.tsx`
- Uses bundled `.woff2` file — no external CDN fetch
- `display: 'swap'` ensures text visible during font load

## Image Lazy Load
- ✅ `PropertyCard` uses `next/image` with `fill` prop
- Default behavior: lazy loading for all images below fold
- `priority` prop available for first-row cards (above fold)
- `sizes` prop matches grid breakpoints for optimal srcset

## Single Shadow Tier
- ✅ Only one `boxShadow` definition: `shadow-card`
- `shadow-card` = `rgba(0,0,0,0.02) 0 0 0 1px, rgba(0,0,0,0.04) 0 2px 6px 0, rgba(0,0,0,0.1) 0 4px 8px 0`
- `shadow-flat` = `none` (used for no-shadow state)
- No progressive elevation (removed multi-tier shadows from legacy)

## LCP Verification
- ⚠️ **Cannot verify in CI** — requires runtime Lighthouse with a real browser
- LCP measurement needs: `npx lighthouse http://localhost:3001 --only-categories=performance`
- Recommendation: run Lighthouse locally before/after migration to confirm LCP ≤ baseline + 5%
- Key factors preserved: font preload, image priority hints, minimal critical CSS (~2KB tokens.css)

## CSS Containment
- `contain: layout paint` applied on PropertyCard and BalanceDisplay for paint isolation
- Sticky header shadow toggle: only class swap, no child re-render
