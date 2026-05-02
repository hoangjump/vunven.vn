'use client';

const MAIN_SITE = 'https://vunven.vn';

const footerLinks = {
  contact: [
    { name: 'Trò chuyện cùng chúng tôi', href: '/contact' },
    { name: 'Hỗ Trợ & Hỏi Đáp', href: '/support' },
    { name: 'Liên hệ hợp tác', href: '/partnership' },
  ],
  about: [
    { name: 'Về Chúng Tôi', href: '/about' },
    { name: 'Cơ Hội Nghề Nghiệp', href: '/careers' },
    { name: 'Tất Cả Đối Tác', href: '/partners' },
    { name: 'Blog', href: '/blog' },
  ],
  tools: [
    { name: 'Tải app qua iOS', href: '/download#ios' },
    { name: 'Tải app qua Playstore', href: '/download#android' },
    { name: 'Extension Chrome', href: '/extension' },
  ],
  howItWorks: [
    { name: 'Hoàn Tiền Online', href: '/how-it-works' },
    { name: 'Cách sử dụng', href: '/guide' },
    { name: 'FAQ', href: '/faq' },
  ],
};

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-slate-900 text-white">
      <div className="container py-12 mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 max-w-6xl mx-auto">
          {/* Contact */}
          <div>
            <h3 className="font-semibold mb-4 text-white">Liên Hệ</h3>
            <ul className="space-y-3">
              {footerLinks.contact.map((link) => (
                <li key={link.name}>
                  <a
                    href={`${MAIN_SITE}${link.href}`}
                    className="text-sm text-gray-400 hover:text-white transition-colors"
                  >
                    {link.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* About */}
          <div>
            <h3 className="font-semibold mb-4 text-white">Vun Vén</h3>
            <ul className="space-y-3">
              {footerLinks.about.map((link) => (
                <li key={link.name}>
                  <a
                    href={`${MAIN_SITE}${link.href}`}
                    className="text-sm text-gray-400 hover:text-white transition-colors"
                  >
                    {link.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Tools */}
          <div>
            <h3 className="font-semibold mb-4 text-white">Công cụ</h3>
            <ul className="space-y-3">
              {footerLinks.tools.map((link) => (
                <li key={link.name}>
                  <a
                    href={`${MAIN_SITE}${link.href}`}
                    className="text-sm text-gray-400 hover:text-white transition-colors"
                  >
                    {link.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* How it works */}
          <div>
            <h3 className="font-semibold mb-4 text-white">Cách hoạt động</h3>
            <ul className="space-y-3">
              {footerLinks.howItWorks.map((link) => (
                <li key={link.name}>
                  <a
                    href={`${MAIN_SITE}${link.href}`}
                    className="text-sm text-gray-400 hover:text-white transition-colors"
                  >
                    {link.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Security Badge */}
          <div>
            <h3 className="font-semibold mb-4 text-white">Được đảm bảo bởi</h3>
            <div className="flex flex-col gap-3">
              <a href="https://www.digitalocean.com/" target="_blank" rel="noopener noreferrer">
                <img
                  src="https://web-platforms.sfo2.cdn.digitaloceanspaces.com/WWW/Badge%202.svg"
                  alt="DigitalOcean Referral Badge"
                  className="h-10"
                />
              </a>
              <a href="https://www.cloudflare.com/" target="_blank" rel="noopener noreferrer">
                <img
                  src="https://static-common.shopback.com/2022/logos/cloudflare-logo.svg"
                  alt="Cloudflare"
                  className="h-8"
                />
              </a>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="my-8 border-t border-slate-700 max-w-6xl mx-auto" />

        <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-gray-400 max-w-6xl mx-auto">
          <p className="text-center md:text-left">
            Thanh toán được bảo mật bởi PayOS
          </p>
          <div className="flex items-center gap-4">
            <a href={`${MAIN_SITE}/terms`} className="hover:text-white transition-colors">
              Điều khoản
            </a>
            <a href={`${MAIN_SITE}/privacy`} className="hover:text-white transition-colors">
              Chính Sách Bảo Mật
            </a>
          </div>
        </div>

        <p className="text-center text-gray-500 text-xs mt-4">
          &copy; {currentYear} Vun Vén. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
