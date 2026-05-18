import type { Metadata } from 'next';
import Link from 'next/link';
import { Database, Lock, Mail, ShieldCheck, UserCheck } from 'lucide-react';
import { getLegalLocale, getLegalLocaleSwitcher, type LegalLocale } from '@/lib/legal-locale';

export const metadata: Metadata = {
  title: 'Privacy Policy - Vun Vén',
  description:
    'Vun Vén Privacy Policy: personal data, processing purposes, data sharing, retention, security, user rights and contact.',
  alternates: {
    canonical: 'https://vunven.vn/privacy',
  },
};

const updatedAt = '03/05/2026';

type LegalSection = {
  id: string;
  title: string;
  body: string[];
};

type Highlight = {
  icon: typeof Database;
  title: string;
  desc: string;
};

type PrivacyContent = {
  eyebrow: string;
  title: string;
  description: string;
  updatedLabel: string;
  effectiveLabel: string;
  toc: string;
  highlights: Highlight[];
  sections: LegalSection[];
  contactTitle: string;
  contactBody: React.ReactNode;
};

const viSections: LegalSection[] = [
  {
    id: 'pham-vi',
    title: '1. Phạm vi áp dụng',
    body: [
      'Chính sách bảo mật này mô tả cách Vun Vén thu thập, sử dụng, lưu trữ, bảo vệ, chia sẻ và xử lý dữ liệu cá nhân khi bạn sử dụng website, ứng dụng, tiện ích trình duyệt, công cụ tạo link, chương trình hạt gạo thưởng, hũ mục tiêu, đổi thưởng và các dịch vụ liên quan.',
      'Chính sách này được xây dựng có tham chiếu các quy định pháp luật Việt Nam hiện hành về bảo vệ dữ liệu cá nhân, an toàn thông tin mạng, giao dịch điện tử, bảo vệ quyền lợi người tiêu dùng và thương mại điện tử khi áp dụng.',
    ],
  },
  {
    id: 'du-lieu-thu-thap',
    title: '2. Nhóm dữ liệu có thể được thu thập',
    body: [
      'Thông tin tài khoản: họ tên, email, số điện thoại, ảnh đại diện, mã giới thiệu, trạng thái xác minh, cấp bậc thành viên và các thông tin bạn chủ động cung cấp.',
      'Thông tin đăng nhập qua bên thứ ba: nếu bạn chọn đăng nhập bằng Google/Facebook hoặc phương thức tương tự, Vun Vén có thể nhận tên, email, ảnh đại diện, mã định danh tài khoản và trạng thái xác thực do nhà cung cấp trả về. Vun Vén không nhận hoặc lưu mật khẩu gốc của tài khoản bên thứ ba.',
      'Thông tin giao dịch/hạt gạo: lượt bấm link, link đã tạo, đối tác mua sắm, đơn hàng được ghi nhận, trạng thái cashback, số dư hạt gạo, hũ mục tiêu, lịch sử đổi thưởng, yêu cầu rút tiền, thông tin tài khoản ngân hàng hoặc ví nhận thưởng.',
      'Thông tin hỗ trợ và nội dung do người dùng tạo: yêu cầu hỗ trợ, bình luận, bài viết, tin nhắn, phản hồi, hình ảnh, tệp đính kèm hoặc nội dung bạn gửi qua các kênh của Vun Vén.',
      'Thông tin kỹ thuật: địa chỉ IP, user-agent, cookie, định danh phiên, thiết bị, hệ điều hành, trình duyệt, thời gian đăng nhập, lịch sử thao tác cần thiết, log bảo mật, token thông báo, sự kiện lỗi và dữ liệu chống gian lận.',
      'Thông tin từ bên thứ ba: dữ liệu đăng nhập Google/Facebook nếu bạn chọn, dữ liệu đối soát từ đối tác affiliate, dữ liệu thanh toán/đổi thưởng từ nhà cung cấp dịch vụ liên quan và thông tin công khai hoặc được bạn cho phép kết nối.',
    ],
  },
  {
    id: 'muc-dich',
    title: '3. Mục đích xử lý dữ liệu',
    body: [
      'Tạo, xác thực và quản lý tài khoản; duy trì phiên đăng nhập; bảo vệ tài khoản; xử lý yêu cầu hỗ trợ; gửi thông báo cần thiết liên quan đến dịch vụ.',
      'Theo dõi lượt bấm link, ghi nhận đơn hàng, đối soát dữ liệu với đối tác, tính toán hạt gạo thưởng, quản lý hũ mục tiêu, xử lý đổi thưởng/rút tiền và giải quyết tra soát.',
      'Phát hiện, ngăn chặn và xử lý gian lận, spam, lạm dụng khuyến mãi, hành vi bất thường, tấn công hệ thống hoặc vi phạm điều khoản sử dụng.',
      'Cải thiện chất lượng sản phẩm, đo lường hiệu quả tính năng, phân tích hiệu năng, sửa lỗi, cá nhân hóa nội dung phù hợp và phát triển các tiện ích mới.',
      'Gửi thông tin về ưu đãi, tính năng, nhắc nhở, khảo sát hoặc nội dung tiếp thị nếu phù hợp với lựa chọn của bạn và quy định pháp luật.',
      'Tuân thủ nghĩa vụ pháp lý, yêu cầu của cơ quan có thẩm quyền, quy định về kế toán/thuế, bảo vệ quyền lợi hợp pháp của Vun Vén, người dùng và bên thứ ba.',
    ],
  },
  {
    id: 'co-so-xu-ly',
    title: '4. Cơ sở xử lý và sự đồng ý',
    body: [
      'Vun Vén xử lý dữ liệu dựa trên một hoặc nhiều cơ sở phù hợp: sự đồng ý của bạn, nhu cầu thực hiện dịch vụ bạn yêu cầu, nghĩa vụ pháp lý, lợi ích hợp pháp trong vận hành/bảo mật hệ thống và xử lý tranh chấp.',
      'Bạn có thể rút lại sự đồng ý đối với một số hoạt động không bắt buộc như tiếp thị hoặc thông báo tùy chọn. Việc rút lại đồng ý không ảnh hưởng đến tính hợp pháp của hoạt động xử lý đã thực hiện trước đó và có thể làm một số tính năng không còn hoạt động đầy đủ.',
    ],
  },
  {
    id: 'chia-se',
    title: '5. Chia sẻ dữ liệu với bên thứ ba',
    body: [
      'Vun Vén có thể chia sẻ dữ liệu cần thiết với đối tác affiliate, sàn thương mại điện tử, nhà cung cấp hạ tầng, email, thông báo, phân tích, thanh toán, lưu trữ, bảo mật, chăm sóc khách hàng hoặc đơn vị xử lý dữ liệu thay mặt Vun Vén.',
      'Dữ liệu được chia sẻ theo nguyên tắc cần thiết, phù hợp với mục đích xử lý, có biện pháp bảo vệ hợp lý và không bán dữ liệu cá nhân của bạn cho bên thứ ba vì mục đích thương mại độc lập.',
      'Vun Vén có thể tiết lộ dữ liệu khi được yêu cầu hợp lệ bởi cơ quan nhà nước có thẩm quyền, tòa án, trọng tài hoặc khi cần bảo vệ quyền, tài sản, an toàn của Vun Vén, người dùng và cộng đồng.',
    ],
  },
  {
    id: 'cookie',
    title: '6. Cookie, tracking và công nghệ tương tự',
    body: [
      'Vun Vén sử dụng cookie, local storage, token, pixel hoặc công nghệ tương tự để duy trì đăng nhập, bảo mật phiên, ghi nhận luồng affiliate, đo lường hiệu năng, ghi nhớ tùy chọn và chống gian lận.',
      'Nếu bạn chặn hoặc xóa cookie/tracking, một số tính năng có thể không hoạt động chính xác và giao dịch mua sắm có thể không được đối tác ghi nhận hạt gạo thưởng.',
    ],
  },
  {
    id: 'luu-tru',
    title: '7. Lưu trữ và thời hạn xử lý',
    body: [
      'Vun Vén lưu trữ dữ liệu trong thời gian cần thiết để cung cấp dịch vụ, xử lý hạt gạo/đổi thưởng, giải quyết khiếu nại, tuân thủ nghĩa vụ pháp lý, phục vụ kiểm toán, chống gian lận và bảo vệ quyền lợi hợp pháp.',
      'Dữ liệu tài khoản thường được lưu trong thời gian bạn còn sử dụng dịch vụ. Dữ liệu giao dịch, đối soát, đổi thưởng/rút tiền và chứng từ liên quan có thể được lưu tối thiểu 5 năm hoặc lâu hơn nếu pháp luật, kế toán, thuế, kiểm toán hoặc tranh chấp yêu cầu.',
      'Log kỹ thuật, dữ liệu bảo mật, cookie hoặc dữ liệu đo lường có thể được lưu trong khoảng 12-24 tháng hoặc thời hạn khác phù hợp với mục đích vận hành, bảo mật và chống gian lận.',
      'Khi tài khoản bị xóa hoặc dữ liệu không còn cần thiết, Vun Vén sẽ xóa, ẩn danh, tổng hợp hoặc lưu trữ hạn chế trong thời hạn hợp lý, thông thường trong vòng 90 ngày đối với dữ liệu không thuộc diện phải tiếp tục lưu giữ.',
    ],
  },
  {
    id: 'bao-mat',
    title: '8. Biện pháp bảo mật',
    body: [
      'Vun Vén áp dụng các biện pháp kỹ thuật và tổ chức phù hợp như mã hóa đường truyền SSL/TLS, băm mật khẩu nếu có đăng nhập bằng mật khẩu, kiểm soát truy cập, phân quyền, ghi log, giám sát bất thường, sao lưu, giới hạn hiển thị thông tin nhạy cảm và quy trình xử lý sự cố.',
      'Với đăng nhập qua Google/Facebook hoặc nhà cung cấp tương tự, Vun Vén sử dụng cơ chế xác thực theo chuẩn OAuth hoặc cơ chế do nhà cung cấp hỗ trợ, không yêu cầu bạn cung cấp mật khẩu của tài khoản bên thứ ba cho Vun Vén.',
      'Không hệ thống nào an toàn tuyệt đối. Bạn cần bảo mật tài khoản, không chia sẻ mật khẩu/OTP/token, đăng xuất khỏi thiết bị lạ và thông báo ngay khi phát hiện dấu hiệu truy cập trái phép.',
    ],
  },
  {
    id: 'quyen-nguoi-dung',
    title: '9. Quyền của người dùng đối với dữ liệu cá nhân',
    body: [
      'Tùy quy định pháp luật áp dụng, bạn có thể có quyền được biết, đồng ý, truy cập, chỉnh sửa, rút lại đồng ý, yêu cầu xóa/hạn chế xử lý, phản đối xử lý, khiếu nại hoặc yêu cầu cung cấp thông tin liên quan đến dữ liệu cá nhân của mình.',
      'Vun Vén có thể cần xác minh danh tính trước khi xử lý yêu cầu. Một số yêu cầu có thể bị từ chối hoặc giới hạn nếu ảnh hưởng đến nghĩa vụ pháp lý, phòng chống gian lận, giải quyết tranh chấp, quyền lợi của người khác hoặc dữ liệu cần thiết để cung cấp dịch vụ.',
    ],
  },
  {
    id: 'tre-em',
    title: '10. Dữ liệu của trẻ em',
    body: [
      'Vun Vén không chủ đích cung cấp dịch vụ cho trẻ em khi chưa có sự đồng ý hoặc giám sát phù hợp của cha mẹ/người giám hộ theo quy định pháp luật.',
      'Nếu bạn cho rằng trẻ em đã cung cấp dữ liệu cá nhân cho Vun Vén không phù hợp, vui lòng liên hệ để chúng tôi kiểm tra và xử lý trong phạm vi hợp lý.',
    ],
  },
  {
    id: 'cap-nhat',
    title: '11. Cập nhật chính sách',
    body: [
      'Vun Vén có thể cập nhật Chính sách bảo mật để phản ánh thay đổi về sản phẩm, công nghệ, đối tác, quy trình vận hành hoặc quy định pháp luật. Phiên bản mới sẽ được đăng trên website và có hiệu lực kể từ ngày cập nhật, trừ khi có thông báo khác.',
    ],
  },
];

const enSections: LegalSection[] = [
  {
    id: 'scope',
    title: '1. Scope',
    body: [
      'This Privacy Policy describes how Vun Vén collects, uses, stores, protects, shares and processes personal data when you use our website, applications, browser extensions, link tools, rice rewards program, goal jars, redemptions and related services.',
      'This Policy is prepared with reference to applicable Vietnamese laws on personal data protection, cybersecurity, electronic transactions, consumer protection and e-commerce where relevant.',
    ],
  },
  {
    id: 'data-collected',
    title: '2. Data we may collect',
    body: [
      'Account information: name, email, phone number, avatar, referral code, verification status, membership tier and information you actively provide.',
      'Third-party login information: if you sign in with Google/Facebook or a similar provider, Vun Vén may receive your name, email, avatar, account identifier and authentication status from that provider. Vun Vén does not receive or store the original password of your third-party account.',
      'Transaction and rice rewards information: link clicks, created links, shopping partners, recorded orders, cashback status, rice rewards balance, goal jars, redemption history, withdrawal requests, bank account or e-wallet receiving information.',
      'Support and user-generated content: support requests, comments, posts, messages, feedback, images, attachments or content submitted through Vun Vén channels.',
      'Technical information: IP address, user agent, cookies, session identifiers, device, operating system, browser, login time, necessary activity history, security logs, notification tokens, error events and anti-fraud data.',
      'Third-party information: login data from Google/Facebook if selected, reconciliation data from affiliate partners, payment/redemption data from service providers and public or permissioned information.',
    ],
  },
  {
    id: 'purposes',
    title: '3. Purposes of processing',
    body: [
      'Create, authenticate and manage accounts; maintain sessions; protect accounts; handle support requests; send necessary service-related notifications.',
      'Track link clicks, record orders, reconcile partner data, calculate rice rewards, manage goal jars, process redemptions/withdrawals and resolve investigations.',
      'Detect, prevent and handle fraud, spam, promotion abuse, abnormal behavior, system attacks or terms violations.',
      'Improve product quality, measure feature performance, analyze reliability, fix bugs, personalize relevant content and develop new utilities.',
      'Send offers, feature updates, reminders, surveys or marketing content where appropriate under your choices and applicable law.',
      'Comply with legal obligations, competent authority requests, accounting/tax requirements and protect legitimate interests of Vun Vén, users and third parties.',
    ],
  },
  {
    id: 'legal-basis',
    title: '4. Processing basis and consent',
    body: [
      'Vun Vén processes data based on one or more appropriate grounds: your consent, the need to perform requested services, legal obligations, legitimate interests in operation/security and dispute handling.',
      'You may withdraw consent for certain non-essential activities such as marketing or optional notifications. Withdrawal does not affect the lawfulness of processing already performed and may limit some features.',
    ],
  },
  {
    id: 'sharing',
    title: '5. Sharing data with third parties',
    body: [
      'Vun Vén may share necessary data with affiliate partners, e-commerce platforms, infrastructure, email, notification, analytics, payment, storage, security, customer support providers or processors acting on behalf of Vun Vén.',
      'Data is shared on a necessary and purpose-limited basis with reasonable safeguards, and Vun Vén does not sell your personal data to third parties for their independent commercial purposes.',
      'Vun Vén may disclose data when validly required by competent authorities, courts, arbitration bodies or when necessary to protect rights, property and safety of Vun Vén, users and the community.',
    ],
  },
  {
    id: 'cookies',
    title: '6. Cookies, tracking and similar technologies',
    body: [
      'Vun Vén uses cookies, local storage, tokens, pixels or similar technologies to maintain login, secure sessions, record affiliate flows, measure performance, remember preferences and prevent fraud.',
      'If you block or delete cookies/tracking, some features may not work correctly and shopping transactions may not be recognized by partners for rice rewards.',
    ],
  },
  {
    id: 'retention',
    title: '7. Retention and processing period',
    body: [
      'Vun Vén retains data for as long as necessary to provide services, process rice rewards/redemptions, resolve complaints, comply with legal obligations, support audits, prevent fraud and protect legitimate interests.',
      'Account data is generally retained while you use the service. Transaction, reconciliation, redemption/withdrawal and related records may be retained for at least 5 years or longer if required by law, accounting, tax, audit or disputes.',
      'Technical logs, security data, cookies or analytics data may be retained for 12-24 months or another period suitable for operation, security and anti-fraud purposes.',
      'When an account is deleted or data is no longer necessary, Vun Vén will delete, anonymize, aggregate or restrict storage within a reasonable period, typically within 90 days for data not required to be retained.',
    ],
  },
  {
    id: 'security',
    title: '8. Security measures',
    body: [
      'Vun Vén applies appropriate technical and organizational measures such as SSL/TLS encryption, password hashing where password login exists, access controls, permissions, logging, anomaly monitoring, backups, limited display of sensitive information and incident handling procedures.',
      'For Google/Facebook or similar sign-in, Vun Vén uses OAuth or provider-supported authentication mechanisms and does not require you to provide your third-party account password to Vun Vén.',
      'No system is absolutely secure. You should protect your account, avoid sharing passwords/OTP/tokens, sign out of unfamiliar devices and notify us promptly if you detect unauthorized access.',
    ],
  },
  {
    id: 'user-rights',
    title: '9. User rights over personal data',
    body: [
      'Depending on applicable law, you may have rights to know, consent, access, correct, withdraw consent, request deletion/restriction, object, complain or request information about your personal data.',
      'Vun Vén may need to verify your identity before handling requests. Some requests may be refused or limited if they affect legal obligations, fraud prevention, dispute resolution, rights of others or data needed to provide services.',
    ],
  },
  {
    id: 'children',
    title: '10. Children’s data',
    body: [
      'Vun Vén does not intentionally provide services to children without appropriate consent or supervision from parents/guardians as required by law.',
      'If you believe a child has provided personal data to Vun Vén inappropriately, please contact us so we can review and handle it within a reasonable scope.',
    ],
  },
  {
    id: 'updates',
    title: '11. Policy updates',
    body: [
      'Vun Vén may update this Privacy Policy to reflect product, technology, partner, operational or legal changes. The new version will be posted on the website and take effect from the update date unless otherwise stated.',
    ],
  },
];

function getContent(locale: LegalLocale): PrivacyContent {
  if (locale === 'vi') {
    return {
      eyebrow: 'Bảo vệ dữ liệu',
      title: 'Chính sách bảo mật',
      description: 'Cách Vun Vén thu thập, sử dụng và bảo vệ dữ liệu cá nhân khi bạn nhận hạt gạo, gom hũ mục tiêu, đổi thưởng và dùng các công cụ liên quan.',
      updatedLabel: 'Cập nhật lần cuối',
      effectiveLabel: 'Có hiệu lực từ',
      toc: 'Mục lục',
      highlights: [
        { icon: Database, title: 'Thu thập tối thiểu', desc: 'Chỉ xử lý dữ liệu cần cho dịch vụ và bảo mật.' },
        { icon: ShieldCheck, title: 'Bảo vệ hợp lý', desc: 'Áp dụng phân quyền, mã hóa và giám sát.' },
        { icon: UserCheck, title: 'Tôn trọng quyền', desc: 'Hỗ trợ yêu cầu truy cập, chỉnh sửa, rút đồng ý.' },
      ],
      sections: viSections,
      contactTitle: '12. Liên hệ về dữ liệu cá nhân',
      contactBody: (
        <>
          Nếu có câu hỏi hoặc yêu cầu liên quan đến dữ liệu cá nhân, vui lòng liên hệ Vun Vén qua trang <Link href="/contact" className="font-semibold text-vv-orange hover:text-vv-orangeHover">Liên hệ</Link> hoặc kênh hỗ trợ trong tài khoản.
        </>
      ),
    };
  }

  return {
    eyebrow: 'Data protection',
    title: 'Privacy Policy',
    description: 'How Vun Vén collects, uses and protects personal data when you earn rice rewards, save into goal jars, redeem rewards and use related tools.',
    updatedLabel: 'Last updated',
    effectiveLabel: 'Effective from',
    toc: 'Contents',
    highlights: [
      { icon: Database, title: 'Data minimization', desc: 'We process data needed for service delivery and security.' },
      { icon: ShieldCheck, title: 'Reasonable protection', desc: 'We apply permissions, encryption and monitoring.' },
      { icon: UserCheck, title: 'Respect for rights', desc: 'We support access, correction and consent withdrawal requests.' },
    ],
    sections: enSections,
    contactTitle: '12. Contact about personal data',
    contactBody: (
      <>
        If you have questions or requests about personal data, please contact Vun Vén through the <Link href="/contact" className="font-semibold text-vv-orange hover:text-vv-orangeHover">Contact</Link> page or the support channel in your account.
      </>
    ),
  };
}

type PageProps = {
  searchParams?: {
    lang?: string | string[];
  };
};

export default function PrivacyPage({ searchParams }: PageProps) {
  const locale = getLegalLocale(searchParams);
  const content = getContent(locale);
  const localeOptions = getLegalLocaleSwitcher('/privacy', locale);

  return (
    <main className="min-h-screen bg-canvas text-ink">
      <section className="border-b border-hairline-soft bg-canvas py-10 md:py-14">
        <div className="container mx-auto max-w-5xl px-4">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-sm bg-surface-soft text-vv-orange shadow-card">
              <Lock className="h-7 w-7" />
            </div>
            <div className="vv-lang-switcher flex rounded-full p-1 text-body-sm">
              {localeOptions.map((option) => (
                <Link
                  key={option.locale}
                  href={option.href}
                  className={`rounded-full px-4 py-2 transition-colors ${option.active ? 'vv-lang-option-active-sprout' : 'vv-lang-option hover:bg-surface-soft'}`}
                  aria-current={option.active ? 'page' : undefined}
                  title={option.label}
                >
                  {option.shortLabel}
                </Link>
              ))}
            </div>
          </div>
          <p className="mb-3 text-body-sm font-semibold uppercase tracking-[0.18em] text-vv-orange">{content.eyebrow}</p>
          <h1 className="text-display-xl text-ink">{content.title}</h1>
          <p className="mt-4 max-w-3xl text-body-md leading-8 text-vv-textMuted">{content.description}</p>
          <p className="mt-4 text-body-sm text-vv-textMuted">{content.updatedLabel}: {updatedAt} • {content.effectiveLabel}: {updatedAt}</p>
        </div>
      </section>

      <section className="container mx-auto grid max-w-5xl gap-6 px-4 py-8 lg:grid-cols-[280px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-md border border-hairline bg-canvas p-4 shadow-card">
            <p className="mb-3 text-title-md text-ink">{content.toc}</p>
            <nav className="space-y-1 text-body-sm">
              {content.sections.map((section) => (
                <a key={section.id} href={`#${section.id}`} className="block rounded-sm px-3 py-2 text-vv-textMuted hover:bg-surface-soft hover:text-ink">
                  {section.title}
                </a>
              ))}
            </nav>
          </div>
        </aside>

        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-3">
            {content.highlights.map((item) => (
              <div key={item.title} className="rounded-md border border-hairline bg-canvas p-4 shadow-card">
                <item.icon className="h-6 w-6 text-vv-orange" />
                <p className="mt-3 text-title-md text-ink">{item.title}</p>
                <p className="mt-1 text-body-sm leading-6 text-vv-textMuted">{item.desc}</p>
              </div>
            ))}
          </div>

          {content.sections.map((section) => (
            <section key={section.id} id={section.id} className="scroll-mt-24 rounded-md border border-hairline bg-canvas p-6 shadow-card md:p-8">
              <h2 className="text-display-sm text-ink">{section.title}</h2>
              <div className="mt-4 space-y-4 leading-8 text-vv-textMuted">
                {section.body.map((paragraph) => (
                  <p key={paragraph} className="text-body-md">{paragraph}</p>
                ))}
              </div>
            </section>
          ))}

          <section className="rounded-md border border-hairline bg-canvas p-6 shadow-card md:p-8">
            <div className="flex gap-3">
              <Mail className="mt-1 h-5 w-5 flex-shrink-0 text-vv-orange" />
              <div>
                <h2 className="text-display-sm text-ink">{content.contactTitle}</h2>
                <p className="mt-3 text-body-md leading-8 text-vv-textMuted">{content.contactBody}</p>
              </div>
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
