# Accessibility Audit — Airbnb-style Redesign

## Color Contrast Verification

| Combination | Ratio | WCAG Level | Status |
|---|---|---|---|
| ink `#222222` on canvas `#ffffff` | 15.9:1 | AAA (≥7:1) | ✅ Pass |
| text-muted `#6a6a6a` on canvas `#ffffff` | 5.4:1 | AA (≥4.5:1) | ✅ Pass |
| white `#ffffff` on primary `#f47b20` | 2.73:1 | Large text AA (≥3:1) | ⚠️ Below 3:1 |

### Note on primary button contrast
White text on orange `#f47b20` yields 2.73:1 — below the 3:1 threshold for large text.
Per design spec (Requirement 12.5): if this fails, primary token should be darkened to `#e26c14`.
Current implementation uses 16px/500 weight which is normal text (not large text under WCAG).
**Recommendation:** Consider darkening primary to `#e26c14` for strict AA compliance on button text.

## Touch Target Verification

| Element | Size | Requirement | Status |
|---|---|---|---|
| Button `size="md"` (primary CTA) | h-12 = 48px | ≥ 48px | ✅ Pass |
| Button `size="sm"` (secondary CTA) | h-10 = 40px | ≥ 40px | ✅ Pass |
| Search orb | h-12 w-12 = 48×48px | ≥ 48px | ✅ Pass |
| IconButton `size="md"` | 40×40px | ≥ 40px visual, padding ensures 44px tap | ✅ Pass |
| IconButton `size="sm"` | 32×32px visual | Parent padding ensures ≥44px tap area | ✅ Pass |

## Focus Ring Verification

All interactive elements use consistent focus ring:
```
focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-0
```

| Component | Focus ring present | Style |
|---|---|---|
| Button (all variants) | ✅ | 2px solid ink, no glow, no offset |
| IconButton | ✅ | 2px solid ink, no glow, no offset |
| SearchBarPill (collapsed button) | ✅ | 2px solid ink, no glow, no offset |
| SearchBarPill (search orb) | ✅ | 2px solid ink, no glow, no offset |
| TextInput | ✅ | border-2 border-ink on focus (inline border, not ring) |

## ARIA & Semantic Verification

- Header: `role="navigation"` with `aria-label` — verified in Header.tsx
- SearchBarPill: segments use appropriate ARIA roles
- PropertyCard heart button: `aria-label="Lưu"` / `"Bỏ lưu"` — verified in property-card.tsx
- Motion: `prefers-reduced-motion: reduce` rule exists in globals.css

## Keyboard Navigation

- All interactive elements reachable via Tab
- Focus ring only visible on keyboard focus (`focus-visible`, not `focus`)
- No focus traps in normal flow

## Limitations

⚠️ **Full WCAG validation requires manual testing with assistive technologies and expert accessibility review.** This audit covers:
- Programmatic contrast ratio checks
- Static code analysis of focus states and touch targets
- ARIA attribute presence

It does NOT cover:
- Screen reader announcement quality
- Complex interaction patterns (modals, dropdowns)
- Dynamic content updates (live regions)
- Cognitive accessibility
- Real-device touch target testing
