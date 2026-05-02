/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  images: {
    domains: ['localhost', 'api.vunven.vn', 'vunven.vn', 'i.ibb.co', 'files.catbox.moe', 'cdn.vunven.vn'],
  },
};

module.exports = nextConfig;
