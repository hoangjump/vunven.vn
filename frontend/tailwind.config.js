/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/features/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      // ── Colors (map to CSS vars from tokens.css) ──────────────────────
      colors: {
        // Brand
        'vv-orange':          'var(--vv-primary)',
        'vv-orange-hover':    'var(--vv-primary-active)',
        'on-primary':         'var(--vv-on-primary)',

        // Text
        ink:                  'var(--vv-ink)',
        body:                 'var(--vv-body)',
        'vv-textMuted':       'var(--vv-text-muted)',
        'vv-textMutedSoft':   'var(--vv-text-muted-soft)',

        // Surface
        canvas:               'var(--vv-canvas)',
        'surface-soft':       'var(--vv-surface-soft)',
        'surface-strong':     'var(--vv-surface-strong)',
        'surface-card':       'var(--vv-surface-card)',

        // Hairlines & borders
        hairline:             'var(--vv-hairline)',
        'hairline-soft':      'var(--vv-hairline-soft)',
        'border-strong':      'var(--vv-border-strong)',

        // Semantic
        'vv-error':           'var(--vv-error)',
        'vv-error-hover':     'var(--vv-error-hover)',
        'vv-success':         'var(--vv-success)',
        'vv-warning':         'var(--vv-warning)',
        'vv-legal-link':      'var(--vv-legal-link)',

        // shadcn/ui HSL compat (kept for Radix components)
        background:           'hsl(var(--background))',
        foreground:           'hsl(var(--foreground))',
        card: {
          DEFAULT:            'hsl(var(--card))',
          foreground:         'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT:            'hsl(var(--popover))',
          foreground:         'hsl(var(--popover-foreground))',
        },
        primary: {
          DEFAULT:            'hsl(var(--primary))',
          foreground:         'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT:            'hsl(var(--secondary))',
          foreground:         'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT:            'hsl(var(--muted))',
          foreground:         'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT:            'hsl(var(--accent))',
          foreground:         'hsl(var(--accent-foreground))',
        },
        destructive: {
          DEFAULT:            'hsl(var(--destructive))',
          foreground:         'hsl(var(--destructive-foreground))',
        },
        border:               'hsl(var(--border))',
        input:                'hsl(var(--input))',
        ring:                 'hsl(var(--ring))',
      },

      // ── Font family (Airbnb Cereal VF fallback stack) ─────────────────
      fontFamily: {
        sans: [
          'Airbnb Cereal VF',
          'Circular',
          '-apple-system',
          'system-ui',
          'Roboto',
          '"Helvetica Neue"',
          'sans-serif',
        ],
      },

      // ── Border radius (DESIGN.md rounded tokens) ──────────────────────
      borderRadius: {
        none:   '0px',
        xs:     '4px',
        sm:     '8px',
        md:     '14px',
        lg:     '20px',
        xl:     '32px',
        full:   '9999px',
        // shadcn compat
        DEFAULT: 'var(--radius)',
      },

      // ── Spacing (DESIGN.md spacing tokens) ────────────────────────────
      spacing: {
        xxs:     '2px',
        xs:      '4px',
        sm:      '8px',
        md:      '12px',
        base:    '16px',
        lg:      '24px',
        xl:      '32px',
        xxl:     '48px',
        section: '64px',
      },

      // ── Box shadow (single tier) ───────────────────────────────────────
      boxShadow: {
        card:  'rgba(0,0,0,0.02) 0 0 0 1px, rgba(0,0,0,0.04) 0 2px 6px 0, rgba(0,0,0,0.1) 0 4px 8px 0',
        flat:  'none',
      },

      // ── Typography scale (DESIGN.md typography tokens) ────────────────
      fontSize: {
        'display-xl':    ['28px', { lineHeight: '1.43', letterSpacing: '0',       fontWeight: '700' }],
        'display-lg':    ['22px', { lineHeight: '1.18', letterSpacing: '-0.44px', fontWeight: '500' }],
        'display-md':    ['21px', { lineHeight: '1.43', letterSpacing: '0',       fontWeight: '700' }],
        'display-sm':    ['20px', { lineHeight: '1.20', letterSpacing: '-0.18px', fontWeight: '600' }],
        'title-md':      ['16px', { lineHeight: '1.25', letterSpacing: '0',       fontWeight: '600' }],
        'title-sm':      ['16px', { lineHeight: '1.25', letterSpacing: '0',       fontWeight: '500' }],
        'rating-display':['64px', { lineHeight: '1.1',  letterSpacing: '-1px',    fontWeight: '700' }],
        'body-md':       ['16px', { lineHeight: '1.5',  letterSpacing: '0',       fontWeight: '400' }],
        'body-sm':       ['14px', { lineHeight: '1.43', letterSpacing: '0',       fontWeight: '400' }],
        'caption':       ['14px', { lineHeight: '1.29', letterSpacing: '0',       fontWeight: '500' }],
        'caption-sm':    ['13px', { lineHeight: '1.23', letterSpacing: '0',       fontWeight: '400' }],
        'badge':         ['11px', { lineHeight: '1.18', letterSpacing: '0',       fontWeight: '600' }],
        'micro-label':   ['12px', { lineHeight: '1.33', letterSpacing: '0',       fontWeight: '700' }],
        'uppercase-tag': ['8px',  { lineHeight: '1.25', letterSpacing: '0.32px',  fontWeight: '700' }],
        'button-md':     ['16px', { lineHeight: '1.25', letterSpacing: '0',       fontWeight: '500' }],
        'button-sm':     ['14px', { lineHeight: '1.29', letterSpacing: '0',       fontWeight: '500' }],
        'link':          ['14px', { lineHeight: '1.43', letterSpacing: '0',       fontWeight: '400' }],
        'nav-link':      ['16px', { lineHeight: '1.25', letterSpacing: '0',       fontWeight: '600' }],
      },

      // ── Responsive breakpoints ─────────────────────────────────────────
      screens: {
        tablet:  '744px',
        desktop: '1128px',
        wide:    '1440px',
      },

      // ── Max width ──────────────────────────────────────────────────────
      maxWidth: {
        content:  '1280px',
        listing:  '1080px',
      },

      // ── Keyframes (kept for animata components) ────────────────────────
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to:   { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to:   { height: '0' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up':   'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [],
};
