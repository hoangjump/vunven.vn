'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Home, Search } from 'lucide-react';
import { TedLoader } from '@/components/ui/ted-loader';

const techStack = [
  { name: 'TypeScript', icon: 'https://cdn.simpleicons.org/typescript/3178C6' },
  { name: 'PostgreSQL', icon: 'https://cdn.simpleicons.org/postgresql/4169E1' },
  { name: 'Redis', icon: 'https://cdn.simpleicons.org/redis/DC382D' },
  { name: 'Docker', icon: 'https://cdn.simpleicons.org/docker/2496ED' },
  { name: 'React', icon: 'https://cdn.simpleicons.org/react/61DAFB' },
  { name: 'Tailwind CSS', icon: 'https://cdn.simpleicons.org/tailwindcss/06B6D4' },
  { name: 'shadcn/ui', icon: 'https://cdn.simpleicons.org/shadcnui/000000' },
  { name: 'Chart.js', icon: 'https://cdn.simpleicons.org/chartdotjs/FF6384' },
  { name: 'Shopee', icon: 'https://cdn.simpleicons.org/shopee/EE4D2D' },
  { name: 'DigitalOcean', icon: 'https://cdn.simpleicons.org/digitalocean/0080FF' },
  { name: 'Cloudflare', icon: 'https://cdn.simpleicons.org/cloudflare/F38020' },
];

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 py-12">
      <div className="text-center max-w-2xl mx-auto">
        {/* Ted + 404 combined */}
        <div className="mb-6 flex flex-col items-center">
          {/* Ted loader */}
          <div className="mb-2">
            <TedLoader size="lg" />
          </div>
          
          {/* Big 404 text */}
          <p className="text-[120px] md:text-[180px] font-black text-transparent bg-clip-text bg-gradient-to-br from-orange-400 via-red-500 to-pink-500 leading-none select-none tracking-tight" aria-hidden="true">
            404
          </p>
        </div>

        {/* Message */}
        <div className="space-y-3 mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800">
            Ối! Trang này không tồn tại
          </h1>
          <p className="text-gray-500 text-base md:text-lg max-w-md mx-auto">
            Có vẻ như trang bạn tìm đã bay mất rồi...
            <br />
            Có thể link bị sai hoặc trang đã được di chuyển.
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center mb-10">
          <Button asChild size="lg" className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 shadow-lg shadow-orange-500/25">
            <Link href="/">
              <Home className="w-4 h-4 mr-2" />
              Về Trang Chủ
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="border-gray-300 hover:border-orange-400 hover:text-orange-500">
            <Link href="/merchants">
              <Search className="w-4 h-4 mr-2" />
              Tìm Cửa Hàng
            </Link>
          </Button>
        </div>

        {/* Quick links */}
        <div className="pt-6 border-t border-gray-100">
          <p className="text-sm text-gray-400 mb-3">Hoặc thử các trang phổ biến:</p>
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
            <Link href="/how-it-works" className="text-sm text-orange-500 hover:text-orange-600 hover:underline transition">
              Cách hoạt động
            </Link>
            <Link href="/dashboard" className="text-sm text-orange-500 hover:text-orange-600 hover:underline transition">
              Dashboard
            </Link>
            <Link href="/faq" className="text-sm text-orange-500 hover:text-orange-600 hover:underline transition">
              FAQ
            </Link>
            <Link href="/support" className="text-sm text-orange-500 hover:text-orange-600 hover:underline transition">
              Hỗ trợ
            </Link>
          </div>
        </div>
      </div>

      {/* Tech Stack Scrolling Bar */}
      <div className="w-full mt-12 overflow-hidden py-6">
        <p className="text-xs text-gray-400 text-center mb-4">Được xây dựng với 💖 bởi</p>
        <div className="relative">
          {/* Gradient overlays */}
          <div className="absolute left-0 top-0 bottom-0 w-16 bg-gradient-to-r from-white to-transparent z-10" />
          <div className="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-white to-transparent z-10" />
          
          {/* Scrolling container */}
          <div className="flex overflow-hidden">
            <div className="flex animate-marquee whitespace-nowrap">
              {techStack.map((tech, i) => (
                <div key={i} className="flex items-center gap-2 mx-6">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={tech.icon} alt={tech.name} className="w-5 h-5 flex-shrink-0" />
                  <span className="text-sm text-gray-600">{tech.name}</span>
                </div>
              ))}
            </div>
            <div className="flex animate-marquee whitespace-nowrap" aria-hidden="true">
              {techStack.map((tech, i) => (
                <div key={`dup-${i}`} className="flex items-center gap-2 mx-6">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={tech.icon} alt={tech.name} className="w-5 h-5 flex-shrink-0" />
                  <span className="text-sm text-gray-600">{tech.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Custom animation style */}
      <style jsx>{`
        @keyframes marquee {
          0% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(-100%);
          }
        }
        .animate-marquee {
          animation: marquee 25s linear infinite;
        }
      `}</style>
    </div>
  );
}
