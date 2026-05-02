import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const commonDisallow = [
    // Auth & private pages
    '/api/',
    '/login',
    '/register',
    '/dashboard/',
    '/profile/',
    '/settings/',
    '/doi-thuong/',
    '/saved/',
    '/nhap-don/',
    '/connect/',
    '/payment/',

    // Admin & staff
    '/admin/',

    // Internal routes
    '/_next/',

    // Block ALL query string URLs (prevents spam ?game/ ?ios/ ?play/ etc.)
    '/*?',
  ];

  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/s/post/',
          // Re-allow useful query params blocked by /*?
          '/*?ref=',
          '/*?code=',
          '/*?page=',
        ],
        disallow: [...commonDisallow, '/s/'],
      },
      {
        userAgent: 'Googlebot',
        allow: [
          '/',
          '/s/post/',
          '/*?ref=',
          '/*?code=',
          '/*?page=',
        ],
        disallow: [...commonDisallow, '/s/'],
      },
      {
        userAgent: 'facebookexternalhit',
        allow: [
          '/',
          '/s/post/',
          '/*?ref=',
          '/*?code=',
          '/*?page=',
        ],
        disallow: [...commonDisallow, '/s/'],
      },
      {
        userAgent: 'Twitterbot',
        allow: [
          '/',
          '/s/post/',
          '/*?ref=',
          '/*?code=',
          '/*?page=',
        ],
        disallow: [...commonDisallow, '/s/'],
      },
      {
        userAgent: 'TelegramBot',
        allow: [
          '/',
          '/s/post/',
          '/*?ref=',
          '/*?code=',
          '/*?page=',
        ],
        disallow: [...commonDisallow, '/s/'],
      },
      {
        userAgent: 'WhatsApp',
        allow: [
          '/',
          '/s/post/',
          '/*?ref=',
          '/*?code=',
          '/*?page=',
        ],
        disallow: [...commonDisallow, '/s/'],
      },
      {
        userAgent: 'Discordbot',
        allow: [
          '/',
          '/s/post/',
          '/*?ref=',
          '/*?code=',
          '/*?page=',
        ],
        disallow: [...commonDisallow, '/s/'],
      },
      {
        userAgent: 'LinkedInBot',
        allow: [
          '/',
          '/s/post/',
          '/*?ref=',
          '/*?code=',
          '/*?page=',
        ],
        disallow: [...commonDisallow, '/s/'],
      },
      {
        userAgent: 'Slackbot',
        allow: [
          '/',
          '/s/post/',
          '/*?ref=',
          '/*?code=',
          '/*?page=',
        ],
        disallow: [...commonDisallow, '/s/'],
      },
    ],
    sitemap: 'https://vunven.vn/sitemap.xml',
  };
}
