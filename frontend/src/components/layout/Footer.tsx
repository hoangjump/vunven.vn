'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Facebook, Send, MessageCircle, Music2, Youtube, Instagram, Globe } from 'lucide-react';
import { FooterColumn } from '@/components/ui/footer-column';
import { useCmsSettings, useSocialLinks, useContactInfo } from '@/providers/CmsProvider';

interface FooterProps {
  className?: string;
}

/**
 * Footer — Airbnb-style 3+ column light footer with legal-band.
 *
 * Spec:
 *  - <footer class="border-t border-hairline bg-canvas">
 *  - Desktop: columns of FooterColumn — gutter 24px
 *  - Mobile: 1 col stacked
 *  - Legal-band: border-t hairline, caption-sm muted, copyright + legal links + lang/currency + socials
 *  - py-section (64px)
 *
 * See .kiro/specs/airbnb-style-redesign/design.md §3.3 Footer
 */
export function Footer({ className = '' }: FooterProps) {
  const { settings } = useCmsSettings();
  const socialLinks = useSocialLinks();
  const contactInfo = useContactInfo();
  const currentYear = new Date().getFullYear();

  const aboutLinks = [
    { label: 'Về Vun Vén', href: '/about' },
    { label: 'Cẩm nang', href: '/blog' },
    { label: 'Báo chí', href: '/press' },
    { label: 'Tuyển dụng', href: '/careers' },
  ];

  const supportLinks = [
    { label: 'Trung tâm hỗ trợ', href: '/support' },
    { label: 'Liên hệ Vun Vén', href: '/contact' },
    { label: 'Câu hỏi thường gặp', href: '/faq' },
  ];

  const partnerLinks = [
    { label: 'Đối tác & hợp tác', href: '/partnership' },
    { label: 'Danh sách đối tác', href: '/partners' },
  ];

  const toolLinks = [
    { label: 'Tải ứng dụng', href: '/download' },
    { label: 'Extension Chrome', href: '/extension' },
    { label: 'Cách tích hạt gạo', href: '/how-it-works' },
    { label: 'Hướng dẫn sử dụng', href: '/guide' },
  ];

  return (
    <footer className={`border-t border-hairline bg-canvas text-ink ${className}`}>
      <div className="container mx-auto px-4 py-section">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 tablet:grid-cols-4">
          <FooterColumn title="Vun Vén" links={aboutLinks} />
          <FooterColumn title="Hỗ trợ" links={supportLinks} />
          <FooterColumn title="Đối tác" links={partnerLinks} />
          <FooterColumn title="Công cụ" links={toolLinks} />
        </div>

        {/* Platform partners — kept for legacy attribution */}
        <div className="mx-auto mt-12 flex max-w-6xl flex-col items-start gap-4">
          <p className="text-caption text-vv-textMuted">Nền tảng vận hành</p>
          <div className="flex flex-wrap items-center gap-6">
            <a href="https://www.digitalocean.com/" target="_blank" rel="noopener noreferrer" aria-label="DigitalOcean">
              <Image
                src="https://web-platforms.sfo2.cdn.digitaloceanspaces.com/WWW/Badge%202.svg"
                alt="DigitalOcean Referral Badge"
                width={200}
                height={40}
                className="h-9 w-auto"
                loading="lazy"
              />
            </a>
            <a href="https://www.cloudflare.com/" target="_blank" rel="noopener noreferrer" aria-label="Cloudflare">
              <Image
                src="https://static-common.shopback.com/2022/logos/cloudflare-logo.svg"
                alt="Cloudflare"
                width={160}
                height={32}
                className="h-7 w-auto"
                loading="lazy"
              />
            </a>
          </div>
        </div>
      </div>

      {/* Legal band */}
      <div className="border-t border-hairline">
        <div className="container mx-auto flex flex-col gap-4 px-4 py-6 text-caption-sm text-vv-textMuted tablet:flex-row tablet:items-center tablet:justify-between">
          <div className="flex flex-col gap-2 tablet:flex-row tablet:items-center tablet:gap-4">
            <p>© {currentYear} Vun Vén · vunven.vn</p>
            {contactInfo.address && (
              <p className="hidden tablet:inline">·</p>
            )}
            {contactInfo.address && <p>{contactInfo.address}</p>}
          </div>

          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <li>
              <Link href="/privacy" className="transition-colors hover:text-ink hover:underline">
                Quyền riêng tư
              </Link>
            </li>
            <li>
              <Link href="/terms" className="transition-colors hover:text-ink hover:underline">
                Điều khoản
              </Link>
            </li>
            <li>
              <Link
                href="/hat-gao-disclaimer"
                className="transition-colors hover:text-ink hover:underline"
              >
                Miễn trừ Affiliate
              </Link>
            </li>
            <li className="flex items-center gap-1.5">
              <Globe className="h-4 w-4" aria-hidden /> Tiếng Việt (VN)
            </li>
            <li>VND</li>
            <li className="flex items-center gap-3">
              {socialLinks.facebook && (
                <a
                  href={socialLinks.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="transition-colors hover:text-ink"
                >
                  <Facebook className="h-4 w-4" aria-hidden />
                </a>
              )}
              {socialLinks.telegram && (
                <a
                  href={socialLinks.telegram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Telegram"
                  className="transition-colors hover:text-ink"
                >
                  <Send className="h-4 w-4" aria-hidden />
                </a>
              )}
              {socialLinks.zalo && (
                <a
                  href={socialLinks.zalo}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Zalo"
                  className="transition-colors hover:text-ink"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden />
                </a>
              )}
              {socialLinks.tiktok && (
                <a
                  href={socialLinks.tiktok}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok"
                  className="transition-colors hover:text-ink"
                >
                  <Music2 className="h-4 w-4" aria-hidden />
                </a>
              )}
              {socialLinks.youtube && (
                <a
                  href={socialLinks.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="transition-colors hover:text-ink"
                >
                  <Youtube className="h-4 w-4" aria-hidden />
                </a>
              )}
              {socialLinks.instagram && (
                <a
                  href={socialLinks.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="transition-colors hover:text-ink"
                >
                  <Instagram className="h-4 w-4" aria-hidden />
                </a>
              )}
            </li>
          </ul>
        </div>

        {settings?.footerText && (
          <p className="container mx-auto px-4 pb-6 text-center text-caption-sm text-vv-textMutedSoft">
            {settings.footerText}
          </p>
        )}
      </div>
    </footer>
  );
}
