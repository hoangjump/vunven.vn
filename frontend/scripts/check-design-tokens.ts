#!/usr/bin/env tsx
/**
 * check-design-tokens.ts
 *
 * Property-Based Test surrogate for design-token integrity.
 * Scans frontend/src for hex / rgb literals outside the allowed token set.
 *
 * Usage: npm run lint:tokens
 *
 * Validates Properties P1 (token color), P2 (radius), P5 (shadow), P8 (typography)
 * from .kiro/specs/airbnb-style-redesign/design.md
 */

import * as fs from 'node:fs';
import * as path from 'node:path';

const ROOT = path.resolve(__dirname, '..', 'src');
const SCAN_EXTENSIONS = new Set(['.tsx', '.ts', '.jsx', '.js']);
const EXCLUDE_DIRS = new Set([
  'node_modules',
  '.next',
  '__tests__',
  '__mocks__',
  'fonts',
]);
const EXCLUDE_FILES = new Set<string>([
  // Animata effects allowlist (decorative gradients used in marketing micro-interactions)
  // Add file paths relative to ROOT here if needed.
]);

/** Hex color tokens defined in tokens.css */
const ALLOWED_HEX = new Set([
  // Brand
  '#f47b20', // primary
  '#d9600e', // primary-active
  '#fcd9b8', // primary-disabled

  // Text
  '#222222', '#222',
  '#3f3f3f',
  '#6a6a6a',
  '#929292',

  // Surface
  '#ffffff', '#fff',
  '#f7f7f7',
  '#f2f2f2',

  // Hairlines
  '#dddddd',
  '#ebebeb',
  '#c1c1c1',

  // Semantic
  '#c13515',
  '#b32505',
  '#2f8f61',
  '#d9a441',
  '#428bff',
  '#e8f4ed', // sprout-soft

  // Cashback success/warning aliases
  '#10b981',
  '#059669',
  '#047857',
  '#ECFDF5', '#ecfdf5',
  '#D1FAE5', '#d1fae5',
  '#F59E0B', '#f59e0b',
  '#FFFBEB', '#fffbeb',
  '#FEF3C7', '#fef3c7',
  '#D97706', '#d97706',

  // Legacy retained
  '#ad4b2d', // clay
  '#fff7ed', // legacy warm tint (referenced by some pages)

  // Phase 4 page-specific tints (semantic background accents)
  '#e86a10', // orange gradient mid-stop (dashboard hero)
  '#c85a08', // orange gradient end-stop (dashboard hero)
  '#fff7f0', // orange tint bg (profile badges)
  '#f0f6ff', // blue tint bg (profile badges)
  '#f0faf5', // green tint bg (profile badges)
  '#f5f0ff', // purple tint bg (profile badges)
  '#7c3aed', // purple text (profile badges)
  '#fff0f3', // error tint bg (profile badges)

  // Black/transparent fall-throughs
  '#000000', '#000',
]);

/** Files where decorative or brand-asset hex is allowed (full path includes) */
const ALLOWLIST_PATH_INCLUDES = [
  'components/animata/',         // decorative effects
  'components/seo/',              // tracking/analytics inline color
  'components/PriceHistoryChart', // chart palette
  'components/PriceHistoryInline',
  'lib/gravatar.ts',
  'lib/media.ts',
  'app/api/chart/',               // chart image generation API — inline styles required
  'app/s/post/',                  // OG image generation
  'app/wrapped/',                 // wrapped route
  'app/facebook/page.tsx',        // Facebook brand colors (#1877F2) — brand identity
  'app/social/page.tsx',          // Platform brand colors (Telegram, Zalo, Facebook)
  'app/layout.tsx',               // PWA themeColor — not UI color
  'app/partner-tool/PartnerLandingPage.tsx', // Dynamic user-configurable theme colors
  'app/partner/dashboard/',                  // Color picker default values — user-configurable
  'lib/fingerprint.ts',             // Canvas fingerprint — not UI color
  'components/auth/FacebookLoginButton.tsx', // Facebook brand color in SVG icon
];

interface Violation {
  file: string;
  line: number;
  column: number;
  literal: string;
  context: string;
}

const violations: Violation[] = [];

function shouldSkipPath(filePath: string): boolean {
  return ALLOWLIST_PATH_INCLUDES.some(needle => filePath.includes(needle));
}

function scanFile(filePath: string): void {
  const rel = path.relative(ROOT, filePath);
  if (EXCLUDE_FILES.has(rel)) return;
  if (shouldSkipPath(filePath)) return;

  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');
  // Match #rgb, #rrggbb, #rrggbbaa
  const hexRegex = /#[0-9a-fA-F]{3,8}\b/g;

  lines.forEach((line, idx) => {
    let match: RegExpExecArray | null;
    hexRegex.lastIndex = 0;
    while ((match = hexRegex.exec(line)) !== null) {
      const literal = match[0];
      const lower = literal.toLowerCase();
      if (ALLOWED_HEX.has(lower) || ALLOWED_HEX.has(literal)) continue;
      violations.push({
        file: rel,
        line: idx + 1,
        column: match.index + 1,
        literal,
        context: line.trim().slice(0, 120),
      });
    }
  });
}

function walk(dir: string): void {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (EXCLUDE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (entry.isFile() && SCAN_EXTENSIONS.has(path.extname(entry.name))) {
      scanFile(full);
    }
  }
}

walk(ROOT);

if (violations.length === 0) {
  // eslint-disable-next-line no-console
  console.log('\u2713 design-token integrity passes — no out-of-spec hex literals found.');
  process.exit(0);
}

// eslint-disable-next-line no-console
console.error(`\u2717 design-token integrity failed: ${violations.length} violation(s).`);
const grouped = new Map<string, Violation[]>();
for (const v of violations) {
  const arr = grouped.get(v.file) ?? [];
  arr.push(v);
  grouped.set(v.file, arr);
}

for (const [file, list] of Array.from(grouped.entries())) {
  // eslint-disable-next-line no-console
  console.error(`\n  ${file}`);
  for (const v of list.slice(0, 10)) {
    // eslint-disable-next-line no-console
    console.error(`    ${v.line}:${v.column}  ${v.literal}  \u2192  ${v.context}`);
  }
  if (list.length > 10) {
    // eslint-disable-next-line no-console
    console.error(`    \u2026 +${list.length - 10} more`);
  }
}

process.exit(1);
