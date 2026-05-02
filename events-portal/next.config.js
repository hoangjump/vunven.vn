/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  images: {
    domains: ['cdn.vunven.vn', 'vunven.vn'],
  },
  // Phaser requires client-side only — disable SSR for game components
  transpilePackages: ['phaser'],
};

module.exports = nextConfig;
