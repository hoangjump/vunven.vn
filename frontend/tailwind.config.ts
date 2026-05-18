import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: {
        '2xl': '1400px',
      },
    },
    extend: {
      // ===== Airbnb-style breakpoints (additive) =====
      screens: {
        tablet: '744px',
        desktop: '1128px',
        wide: '1440px',
      },

      // ===== Colors — Airbnb-style tokens via CSS vars =====
      colors: {
        // shadcn defaults (kept for backward compat)
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },

        // Airbnb-style top-level tokens (CSS-var bound)
        ink: 'var(--vv-ink)',
        body: 'var(--vv-body)',
        canvas: 'var(--vv-canvas)',
        hairline: 'var(--vv-hairline)',
        'hairline-soft': 'var(--vv-hairline-soft)',
        'border-strong': 'var(--vv-border-strong)',
        'surface-soft': 'var(--vv-surface-soft)',
        'surface-strong': 'var(--vv-surface-strong)',
        'on-primary': 'var(--vv-on-primary)',
        scrim: 'var(--vv-scrim)',
        'legal-link': 'var(--vv-legal-link)',

        // VunVen namespace (legacy + new)
        vv: {
          // Legacy aliases (kept for backward compat)
          cream: 'var(--vv-cream)',
          rice: 'var(--vv-rice)',
          paper: 'var(--vv-paper)',
          soil: 'var(--vv-soil)',
          brown: 'var(--vv-brown)',
          muted: 'var(--vv-muted)',
          orange: 'var(--vv-orange)',
          orangeHover: 'var(--vv-orange-hover)',
          sprout: 'var(--vv-sprout)',
          sproutSoft: 'var(--vv-sprout-soft)',
          border: 'var(--vv-border)',
          shadow: 'var(--vv-shadow)',
          shadowSoft: 'var(--vv-shadow-soft)',
          shadowWarm: 'var(--vv-shadow-warm)',
          // New Airbnb-style tokens (also accessible via vv namespace)
          ink: 'var(--vv-ink)',
          body: 'var(--vv-body)',
          canvas: 'var(--vv-canvas)',
          hairline: 'var(--vv-hairline)',
          hairlineSoft: 'var(--vv-hairline-soft)',
          borderStrong: 'var(--vv-border-strong)',
          surfaceSoft: 'var(--vv-surface-soft)',
          surfaceStrong: 'var(--vv-surface-strong)',
          onPrimary: 'var(--vv-on-primary)',
          error: 'var(--vv-error)',
          errorHover: 'var(--vv-error-hover)',
          success: 'var(--vv-success)',
          warning: 'var(--vv-warning)',
          legalLink: 'var(--vv-legal-link)',
          textMuted: 'var(--vv-text-muted)',
          textMutedSoft: 'var(--vv-text-muted-soft)',
        },

        // Cashback semantic (kept)
        success: {
          DEFAULT: 'var(--vv-success)',
          50: '#ECFDF5',
          100: '#D1FAE5',
          500: 'var(--vv-success)',
          600: '#059669',
          700: '#047857',
        },
        warning: {
          DEFAULT: 'var(--vv-warning)',
          50: '#FFFBEB',
          100: '#FEF3C7',
          500: 'var(--vv-warning)',
          600: '#D97706',
        },
      },

      // ===== Typography — Airbnb scale =====
      fontSize: {
        // Format: [size, { lineHeight, letterSpacing, fontWeight }]
        'display-xl': ['28px', { lineHeight: '1.43', letterSpacing: '0', fontWeight: '700' }],
        'display-lg': ['22px', { lineHeight: '1.18', letterSpacing: '-0.44px', fontWeight: '500' }],
        'display-md': ['21px', { lineHeight: '1.43', letterSpacing: '0', fontWeight: '700' }],
        'display-sm': ['20px', { lineHeight: '1.20', letterSpacing: '-0.18px', fontWeight: '600' }],
        'rating-display': ['64px', { lineHeight: '1.1', letterSpacing: '-1px', fontWeight: '700' }],
        'title-md': ['16px', { lineHeight: '1.25', letterSpacing: '0', fontWeight: '600' }],
        'title-sm': ['16px', { lineHeight: '1.25', letterSpacing: '0', fontWeight: '500' }],
        'body-md': ['16px', { lineHeight: '1.5', letterSpacing: '0', fontWeight: '400' }],
        'body-sm': ['14px', { lineHeight: '1.43', letterSpacing: '0', fontWeight: '400' }],
        caption: ['14px', { lineHeight: '1.29', letterSpacing: '0', fontWeight: '500' }],
        'caption-sm': ['13px', { lineHeight: '1.23', letterSpacing: '0', fontWeight: '400' }],
        badge: ['11px', { lineHeight: '1.18', letterSpacing: '0', fontWeight: '600' }],
        'micro-label': ['12px', { lineHeight: '1.33', letterSpacing: '0', fontWeight: '700' }],
        'uppercase-tag': ['8px', { lineHeight: '1.25', letterSpacing: '0.32px', fontWeight: '700' }],
        'button-md': ['16px', { lineHeight: '1.25', letterSpacing: '0', fontWeight: '500' }],
        'button-sm': ['14px', { lineHeight: '1.29', letterSpacing: '0', fontWeight: '500' }],
        link: ['14px', { lineHeight: '1.43', letterSpacing: '0', fontWeight: '400' }],
        'nav-link': ['16px', { lineHeight: '1.25', letterSpacing: '0', fontWeight: '600' }],
      },

      // ===== Border radius — Airbnb scale (override defaults) =====
      borderRadius: {
        none: '0px',
        xs: '4px',
        sm: '8px',
        md: '14px',
        lg: '20px',
        xl: '32px',
        '2xl': '32px', // alias to xl
        '3xl': '32px',
        full: '9999px',
      },

      // ===== Spacing — Airbnb tokens (additive) =====
      spacing: {
        'sec-xxs': '2px',
        'sec-xs': '4px',
        'sec-sm': '8px',
        'sec-md': '12px',
        'sec-base': '16px',
        'sec-lg': '24px',
        'sec-xl': '32px',
        'sec-xxl': '48px',
        section: '64px',
      },

      // ===== Box shadow — single tier =====
      boxShadow: {
        card:
          'rgba(0,0,0,0.02) 0 0 0 1px, rgba(0,0,0,0.04) 0 2px 6px 0, rgba(0,0,0,0.1) 0 4px 8px 0',
        'card-rest':
          'rgba(0,0,0,0.02) 0 0 0 1px, rgba(0,0,0,0.04) 0 2px 6px 0, rgba(0,0,0,0.1) 0 4px 8px 0',
        flat: 'none',
      },

      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },

      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(0.8)', opacity: '1' },
          '50%': { transform: 'scale(1)', opacity: '0.5' },
          '100%': { transform: 'scale(0.8)', opacity: '1' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        'bounce-subtle': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-5px)' },
        },
        wiggle: {
          '0%, 100%': { transform: 'rotate(-3deg)' },
          '50%': { transform: 'rotate(3deg)' },
        },
        'slide-up': {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'slide-down': {
          '0%': { transform: 'translateY(-10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'scale-in': {
          '0%': { transform: 'scale(0.9)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        glow: {
          '0%, 100%': { boxShadow: '0 0 5px rgba(244, 123, 32, 0.5)' },
          '50%': { boxShadow: '0 0 20px rgba(244, 123, 32, 0.8)' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },

      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        shimmer: 'shimmer 2s infinite',
        'pulse-ring': 'pulse-ring 2s ease-in-out infinite',
        float: 'float 3s ease-in-out infinite',
        'bounce-subtle': 'bounce-subtle 2s ease-in-out infinite',
        wiggle: 'wiggle 1s ease-in-out infinite',
        'slide-up': 'slide-up 0.5s ease-out',
        'slide-down': 'slide-down 0.5s ease-out',
        'fade-in': 'fade-in 0.5s ease-out',
        'scale-in': 'scale-in 0.3s ease-out',
        glow: 'glow 2s ease-in-out infinite',
        marquee: 'marquee 35s linear infinite',
      },
    },
  },
  plugins: [require('tailwindcss-animate'), require('@tailwindcss/typography')],
};

export default config;
