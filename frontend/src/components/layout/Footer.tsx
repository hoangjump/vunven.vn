'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Separator } from '@/components/ui/separator';
import { useCmsSettings, useSocialLinks, useContactInfo } from '@/providers/CmsProvider';

interface FooterProps {
  className?: string;
}

export function Footer({ className = '' }: FooterProps) {
  const { settings } = useCmsSettings();
  const socialLinks = useSocialLinks();
  const contactInfo = useContactInfo();
  const currentYear = new Date().getFullYear();

  const footerLinks = {
    about: [
      { name: 'Về Chúng Tôi', href: '/about' },
      { name: 'Cơ Hội Nghề Nghiệp', href: '/careers' },
      { name: 'Tất Cả Đối Tác', href: '/partners' },
      { name: 'Thông tin báo chí', href: '/press' },
      { name: 'Blog', href: '/blog' },
    ],
    tools: [
      { name: 'Tải app qua iOS', href: '/download#ios' },
      { name: 'Tải app qua Playstore', href: '/download#android' },
      { name: 'Extension Chrome', href: '/extension' },
    ],
    howItWorks: [
      { name: 'Tích hạt gạo', href: '/how-it-works' },
      { name: 'Cách sử dụng', href: '/guide' },
      { name: 'FAQ', href: '/faq' },
    ],
    contact: [
      { name: 'Trò chuyện cùng chúng tôi', href: '/contact' },
      { name: 'Hỗ Trợ & Hỏi Đáp', href: '/support' },
      { name: 'Liên hệ hợp tác', href: '/partnership' },
    ],
  };

  // Build social links from CMS
  const socialMediaLinks = [
    { name: 'Facebook', icon: '📘', href: socialLinks.facebook },
    { name: 'Zalo', icon: '💬', href: socialLinks.zalo },
    { name: 'Telegram', icon: '✈️', href: socialLinks.telegram },
    { name: 'TikTok', icon: '🎵', href: socialLinks.tiktok },
    { name: 'YouTube', icon: '📺', href: socialLinks.youtube },
    { name: 'Instagram', icon: '📷', href: socialLinks.instagram },
  ].filter(s => s.href); // Only show links that have URL

  return (
    <footer className={`bg-[#5a3823] text-[#fff9ea] ${className}`}>
      <div className="container py-12 mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 max-w-6xl mx-auto">
          {/* Contact */}
          <div>
            <h3 className="font-semibold mb-4 text-[#fff9ea]">Liên Hệ</h3>
            <ul className="space-y-3">
              {footerLinks.contact.map((link) => (
                <li key={link.name}>
                  <Link 
                    href={link.href}
                    className="text-sm text-[#e8c88d] hover:text-white transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* About */}
          <div>
            <h3 className="font-semibold mb-4 text-[#fff9ea]">Vun Vén</h3>
            <ul className="space-y-3">
              {footerLinks.about.map((link) => (
                <li key={link.name}>
                  <Link 
                    href={link.href}
                    className="text-sm text-[#e8c88d] hover:text-white transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Tools */}
          <div>
            <h3 className="font-semibold mb-4 text-[#fff9ea]">Công cụ</h3>
            <ul className="space-y-3">
              {footerLinks.tools.map((link) => (
                <li key={link.name}>
                  <Link 
                    href={link.href}
                    className="text-sm text-[#e8c88d] hover:text-white transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* How it works */}
          <div>
            <h3 className="font-semibold mb-4 text-[#fff9ea]">Cách hoạt động</h3>
            <ul className="space-y-3">
              {footerLinks.howItWorks.map((link) => (
                <li key={link.name}>
                  <Link 
                    href={link.href}
                    className="text-sm text-[#e8c88d] hover:text-white transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Security Badge */}
          <div>
            <h3 className="font-semibold mb-4 text-[#fff9ea]">Nền tảng vận hành</h3>
            <div className="flex flex-col gap-3">
              <a href="https://www.digitalocean.com/" target="_blank" rel="noopener noreferrer">
                <Image 
                  src="https://web-platforms.sfo2.cdn.digitaloceanspaces.com/WWW/Badge%202.svg" 
                  alt="DigitalOcean Referral Badge" 
                  width={200}
                  height={40}
                  className="h-10 w-auto"
                  loading="lazy"
                />
              </a>
              <a href="https://www.cloudflare.com/" target="_blank" rel="noopener noreferrer">
                <Image 
                  src="https://static-common.shopback.com/2022/logos/cloudflare-logo.svg" 
                  alt="Cloudflare" 
                  width={160}
                  height={32}
                  className="h-8 w-auto"
                  loading="lazy"
                />
              </a>
            </div>
          </div>
        </div>

        {/* Support Section */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-8 max-w-6xl mx-auto py-4 px-4 rounded-xl bg-[#6f4a2d] border border-[#8c6239]">
          <span className="text-[#f8efd8] text-sm">Bạn cần hỗ trợ?</span>
          <div className="flex gap-2">
            {socialLinks.facebook && (
              <a 
                href={socialLinks.facebook}
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#fff9ea]/10 hover:bg-[#fff9ea]/15 border border-[#e8c88d]/25 hover:border-[#e8c88d]/50 transition-colors text-sm text-[#fff9ea] hover:text-white"
              >
                <svg className="w-4 h-4 text-blue-400" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
                Facebook
              </a>
            )}
            {socialLinks.telegram && (
              <a 
                href={socialLinks.telegram}
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#fff9ea]/10 hover:bg-[#fff9ea]/15 border border-[#e8c88d]/25 hover:border-[#e8c88d]/50 transition-colors text-sm text-[#fff9ea] hover:text-white"
              >
                <svg className="w-4 h-4 text-sky-400" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
                </svg>
                Telegram
              </a>
            )}
            {socialLinks.zalo && (
              <a 
                href={socialLinks.zalo}
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#fff9ea]/10 hover:bg-[#fff9ea]/15 border border-[#e8c88d]/25 hover:border-[#e8c88d]/50 transition-colors text-sm text-[#fff9ea] hover:text-white"
              >
                <svg className="w-4 h-4 text-blue-400" fill="currentColor" viewBox="0 0 48 48">
                  <path d="M24 4C12.954 4 4 12.954 4 24s8.954 20 20 20 20-8.954 20-20S35.046 4 24 4zm-5.2 29.4h-3.6v-9.6h3.6v9.6zm7.2 0h-3.6v-9.6h3.6v9.6zm7.2 0h-3.6v-9.6h3.6v9.6zm-14.4-12.8h18v-3.2h-18v3.2z"/>
                </svg>
                Zalo
              </a>
            )}
          </div>
        </div>

        <Separator className="my-8 bg-[#8c6239] max-w-6xl mx-auto" />

        <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-[#e8c88d] max-w-6xl mx-auto">
          <p className="text-center md:text-left">
            Địa chỉ: {contactInfo.address}
          </p>
          <div className="flex items-center gap-4">
            <Link href="/terms" className="hover:text-white transition-colors">
              Điều khoản
            </Link>
            <Link href="/privacy" className="hover:text-white transition-colors">
              Chính Sách Bảo Mật
            </Link>
            <Link href="/hat-gao-disclaimer" className="hover:text-white transition-colors">
              Miễn trừ Affiliate
            </Link>
          </div>
        </div>

        <p className="text-center text-[#cfae76] text-xs mt-4">
          {settings?.footerText || `© ${currentYear} Vun Vén. All rights reserved.`}
        </p>
      </div>
    </footer>
  );
}
