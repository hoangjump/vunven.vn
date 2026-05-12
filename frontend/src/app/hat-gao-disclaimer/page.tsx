import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle, Clock, ExternalLink, Mail, ShieldCheck, Wallet } from 'lucide-react';
import { getLegalLocale, getLegalLocaleSwitcher, type LegalLocale } from '@/lib/legal-locale';

export const metadata: Metadata = {
  title: 'Rice Rewards and Affiliate Disclaimer - Vun Vén',
  description:
    'Disclaimer about Vun Vén rice rewards, affiliate tracking, e-commerce partners, reference prices, order recognition and redemptions.',
  alternates: {
    canonical: 'https://vunven.vn/hat-gao-disclaimer',
  },
};

const updatedAt = '03/05/2026';

type LegalSection = { id: string; title: string; body: string[] };
type Highlight = { icon: typeof ExternalLink; title: string; desc: string };
type DisclaimerContent = {
  eyebrow: string;
  title: string;
  description: string;
  updatedLabel: string;
  effectiveLabel: string;
  toc: string;
  highlights: Highlight[];
  notice: React.ReactNode;
  sections: LegalSection[];
  contactTitle: string;
  contactBody: React.ReactNode;
};

const viSections: LegalSection[] = [
  { id: 'ban-chat', title: '1. Bản chất của hạt gạo thưởng', body: ['Hạt gạo thưởng là điểm/giá trị thưởng nội bộ được Vun Vén ghi nhận khi giao dịch mua sắm qua liên kết affiliate đáp ứng điều kiện và được đối tác xác nhận. Hạt gạo không phải tiền điện tử, không phải tiền gửi, không phải công cụ thanh toán độc lập và không phát sinh lãi.', 'Hạt gạo chỉ có thể sử dụng trong phạm vi tính năng Vun Vén hỗ trợ, ví dụ đổi quà, rút thưởng, gom vào hũ mục tiêu hoặc các hình thức khác được công bố tại từng thời điểm.'] },
  { id: 'khong-phai-nguoi-ban', title: '2. Vun Vén không phải người bán', body: ['Vun Vén là nền tảng affiliate/hạt gạo thưởng, không trực tiếp bán hàng, giao hàng, thu tiền đơn mua sắm trên sàn, bảo hành, đổi trả hoặc quyết định chất lượng sản phẩm/dịch vụ.', 'Khi bạn bấm mua, giao dịch được thực hiện trên website/app của đối tác như sàn thương mại điện tử, nhà bán hàng, nền tảng affiliate hoặc đơn vị cung cấp dịch vụ liên quan. Quyền và nghĩa vụ mua bán phát sinh giữa bạn và bên bán/đối tác theo chính sách của họ.'] },
  { id: 'tracking', title: '3. Ghi nhận hạt gạo phụ thuộc tracking và đối soát', body: ['Việc ghi nhận hạt gạo phụ thuộc vào cookie, link affiliate, mã tracking, phiên truy cập, dữ liệu đơn hàng, trạng thái thanh toán, trạng thái hoàn/hủy và kết quả đối soát từ đối tác.', 'Một đơn hàng có thể không được ghi nhận hoặc bị từ chối nếu tracking bị mất, cookie bị chặn/xóa, dùng trình duyệt ẩn danh, dùng link/mã khác, đơn bị hủy/hoàn/trả, sản phẩm bị loại trừ, đối tác thay đổi chính sách hoặc đối tác không trả hoa hồng cho Vun Vén.', 'Vun Vén có thể hỗ trợ tra soát trong phạm vi dữ liệu hiện có, nhưng không cam kết mọi đơn hàng đều được ghi nhận nếu đối tác không xác nhận hoặc dữ liệu tracking không hợp lệ.'] },
  { id: 'gia-uu-dai', title: '4. Giá, ưu đãi và thông tin sản phẩm chỉ mang tính tham khảo', body: ['Giá bán, voucher, tồn kho, phí vận chuyển, hình ảnh, mô tả, lịch sử giá, tỷ lệ hạt gạo hoặc ưu đãi hiển thị trên Vun Vén có thể được lấy từ đối tác, nguồn công khai, API, dữ liệu người dùng hoặc hệ thống tổng hợp và có thể thay đổi nhanh chóng.', 'Trước khi thanh toán, bạn cần kiểm tra lại giá cuối cùng, điều kiện voucher, phí vận chuyển, thời gian giao hàng, chính sách đổi trả, bảo hành và thông tin người bán trực tiếp trên website/app của đối tác.', 'Vun Vén không chịu trách nhiệm nếu thông tin tham khảo trên Vun Vén khác với thông tin cuối cùng tại thời điểm bạn thanh toán trên nền tảng đối tác.'] },
  { id: 'thoi-gian-duyet', title: '5. Thời gian duyệt và điều chỉnh hạt gạo', body: ['Hạt gạo thường cần thời gian chờ đối tác xác nhận, đối soát, kiểm tra hoàn/hủy/trả hàng và xử lý dữ liệu. Với một số đối tác, thời gian ghi nhận tạm tính có thể trong 24-72 giờ, còn thời gian duyệt chính thức có thể từ 30-90 ngày hoặc lâu hơn tùy chu kỳ đối soát.', 'Các trạng thái phổ biến gồm: chờ ghi nhận, chờ duyệt/đang xử lý, đã duyệt, bị từ chối, đã đổi thưởng hoặc đã điều chỉnh. Chỉ hạt gạo đã duyệt và khả dụng mới có thể dùng để đổi/rút/gom theo điều kiện đang áp dụng.', 'Vun Vén có quyền điều chỉnh tăng, giảm, giữ, thu hồi hoặc hủy hạt gạo nếu phát hiện sai sót, ghi nhận trùng, đối tác điều chỉnh hoa hồng, đơn hàng thay đổi trạng thái, có dấu hiệu gian lận hoặc vi phạm Điều khoản sử dụng.'] },
  { id: 'khieu-nai', title: '6. Tra soát và khiếu nại hạt gạo', body: ['Nếu sau thời gian hợp lý bạn chưa thấy đơn hàng được ghi nhận, bạn có thể gửi yêu cầu hỗ trợ kèm thông tin đơn hàng, thời gian mua, đối tác, giá trị đơn, ảnh chụp màn hình và các bằng chứng liên quan.', 'Vun Vén sẽ kiểm tra trong phạm vi dữ liệu có sẵn và có thể chuyển yêu cầu đến đối tác affiliate nếu cần. Thời gian xử lý tra soát phụ thuộc vào mức độ đầy đủ của thông tin và phản hồi của đối tác.', 'Quyết định cuối cùng về việc đối tác có xác nhận hoa hồng hay không có thể nằm ngoài quyền kiểm soát trực tiếp của Vun Vén. Nếu đối tác không xác nhận, Vun Vén có thể không thể cộng hạt gạo cho đơn đó.'] },
  { id: 'doi-thuong', title: '7. Đổi thưởng và rút tiền không phải bảo đảm tức thời', body: ['Việc đổi thưởng, rút tiền hoặc sử dụng hạt gạo phụ thuộc vào số dư khả dụng, điều kiện tối thiểu, trạng thái tài khoản, xác minh thông tin, tình trạng hệ thống, tồn kho quà/voucher, đối tác thanh toán và kiểm soát rủi ro.', 'Vun Vén có thể tạm giữ hoặc từ chối yêu cầu đổi thưởng/rút tiền nếu cần kiểm tra giao dịch, xác minh danh tính, xử lý tranh chấp, nghi ngờ gian lận hoặc có yêu cầu từ cơ quan có thẩm quyền.'] },
  { id: 'trach-nhiem-nguoi-dung', title: '8. Trách nhiệm của người dùng', body: ['Bạn cần tự kiểm tra thông tin trước khi mua hàng, giữ bằng chứng đơn hàng khi cần tra soát, sử dụng tài khoản đúng mục đích, không gian lận tracking, không tạo nhiều tài khoản để trục lợi và không khai thác lỗi hệ thống.', 'Bạn chịu trách nhiệm với quyết định mua hàng, lựa chọn nhà bán, kiểm tra điều kiện voucher, chính sách đổi trả/bảo hành và các rủi ro phát sinh từ giao dịch với bên thứ ba.'] },
  { id: 'gioi-han', title: '9. Giới hạn trách nhiệm của Vun Vén', body: ['Trong phạm vi pháp luật cho phép, Vun Vén không chịu trách nhiệm đối với thiệt hại gián tiếp, mất cơ hội nhận thưởng, sai lệch giá, lỗi đối tác, lỗi trình duyệt, mất tracking, sự cố mạng, chặn cookie, quyết định mua hàng hoặc tranh chấp chất lượng hàng hóa/dịch vụ giữa bạn và bên bán.', 'Trách nhiệm của Vun Vén, nếu có, chỉ giới hạn trong phạm vi dịch vụ do Vun Vén trực tiếp cung cấp và theo quy định tại Điều khoản sử dụng.'] },
];

const enSections: LegalSection[] = [
  { id: 'nature', title: '1. Nature of rice rewards', body: ['Rice rewards are internal reward points or value recorded by Vun Vén when affiliate shopping transactions meet applicable conditions and are confirmed by partners. Rice rewards are not cryptocurrency, deposits, independent payment instruments and do not earn interest.', 'Rice rewards may only be used within features supported by Vun Vén, such as gifts, withdrawals, goal jars or other options announced from time to time.'] },
  { id: 'not-seller', title: '2. Vun Vén is not the seller', body: ['Vun Vén is an affiliate/rice rewards platform and does not directly sell, deliver, collect payment for marketplace orders, provide warranties, process returns or decide product/service quality.', 'When you click to buy, the transaction is completed on a partner website/app such as an e-commerce marketplace, seller, affiliate platform or related service provider. Purchase rights and obligations arise between you and the seller/partner under their policies.'] },
  { id: 'tracking', title: '3. Rice recognition depends on tracking and reconciliation', body: ['Rice recognition depends on cookies, affiliate links, tracking codes, sessions, order data, payment status, cancellation/refund status and partner reconciliation results.', 'An order may not be recorded or may be rejected if tracking is lost, cookies are blocked/deleted, incognito browsing is used, another link/code is used, the order is cancelled/refunded/returned, the product is excluded, partner policies change or the partner does not pay commission to Vun Vén.', 'Vun Vén may support investigations based on available data, but does not guarantee every order will be recorded if the partner does not confirm it or tracking data is invalid.'] },
  { id: 'reference-info', title: '4. Prices, offers and product information are references only', body: ['Prices, vouchers, stock, shipping fees, images, descriptions, price history, rice reward rates or offers shown on Vun Vén may come from partners, public sources, APIs, user data or aggregation systems and may change quickly.', 'Before checkout, you should verify the final price, voucher terms, shipping fees, delivery time, return/warranty policy and seller information directly on the partner website/app.', 'Vun Vén is not responsible if reference information on Vun Vén differs from final information at checkout on the partner platform.'] },
  { id: 'approval-time', title: '5. Approval time and rice adjustments', body: ['Rice rewards often require time for partner confirmation, reconciliation, cancellation/refund checks and data processing. Some partners may show estimated recognition within 24-72 hours, while official approval may take 30-90 days or longer depending on reconciliation cycles.', 'Common statuses include pending recognition, under review/processing, approved, rejected, redeemed or adjusted. Only approved and available rice rewards may be used for redemption, withdrawal or goal jars under current conditions.', 'Vun Vén may increase, decrease, hold, reclaim or cancel rice rewards if errors, duplicates, partner commission adjustments, order status changes, fraud signals or Terms violations are found.'] },
  { id: 'claims', title: '6. Rice reward investigations and claims', body: ['If your order is not recorded after a reasonable period, you may submit a support request with order information, purchase time, partner, order value, screenshots and related evidence.', 'Vun Vén will review available data and may forward the request to the affiliate partner when needed. Processing time depends on the completeness of information and partner response.', 'The final decision on whether a partner confirms commission may be outside Vun Vén’s direct control. If the partner does not confirm, Vun Vén may be unable to add rice rewards for that order.'] },
  { id: 'redemption', title: '7. Redemptions and withdrawals are not instant guarantees', body: ['Redemptions, withdrawals or rice reward usage depend on available balance, minimum conditions, account status, verification, system status, gift/voucher inventory, payment partners and risk controls.', 'Vun Vén may hold or refuse redemption/withdrawal requests when transaction review, identity verification, dispute handling, suspected fraud or competent authority requests require it.'] },
  { id: 'user-responsibility', title: '8. User responsibilities', body: ['You should verify information before purchasing, keep order evidence for investigations, use your account properly, avoid tracking fraud, avoid creating multiple accounts for abuse and avoid exploiting system bugs.', 'You are responsible for purchase decisions, seller selection, voucher terms, return/warranty policies and risks arising from third-party transactions.'] },
  { id: 'liability', title: '9. Vun Vén liability limits', body: ['To the extent permitted by law, Vun Vén is not liable for indirect damages, lost reward opportunities, price differences, partner errors, browser errors, lost tracking, network incidents, cookie blocking, purchase decisions or product/service quality disputes between you and sellers.', 'Vun Vén’s liability, if any, is limited to services directly provided by Vun Vén and as stated in the Terms of Use.'] },
];

function getContent(locale: LegalLocale): DisclaimerContent {
  if (locale === 'vi') {
    return {
      eyebrow: 'Hạt gạo thưởng / Affiliate',
      title: 'Miễn trừ hạt gạo thưởng và Affiliate',
      description: 'Thông tin quan trọng về vai trò của Vun Vén, điều kiện tracking, thời gian duyệt, giá tham khảo và giới hạn trách nhiệm khi bạn mua sắm qua liên kết affiliate.',
      updatedLabel: 'Cập nhật lần cuối',
      effectiveLabel: 'Có hiệu lực từ',
      toc: 'Mục lục',
      highlights: [
        { icon: ExternalLink, title: 'Không bán hàng', desc: 'Giao dịch mua bán hoàn tất trên nền tảng đối tác.' },
        { icon: Clock, title: 'Chờ đối soát', desc: 'Hạt gạo phụ thuộc xác nhận từ đối tác affiliate.' },
        { icon: Wallet, title: 'Không phải tiền gửi', desc: 'Hạt gạo là điểm thưởng nội bộ, không phát sinh lãi.' },
      ],
      notice: <>Trang này là phần giải thích ngắn gọn, không thay thế <Link href="/terms" className="font-semibold text-vv-orange hover:text-vv-orangeHover">Điều khoản sử dụng</Link> và <Link href="/privacy" className="font-semibold text-vv-orange hover:text-vv-orangeHover">Chính sách bảo mật</Link>. Nếu có khác biệt, Điều khoản sử dụng và chính sách chi tiết được ưu tiên áp dụng trong phạm vi phù hợp.</>,
      sections: viSections,
      contactTitle: '10. Liên hệ và tra soát',
      contactBody: <>Nếu cần tra soát hạt gạo, vui lòng gửi thông tin đơn hàng, thời gian mua, đối tác, giá trị đơn và bằng chứng liên quan qua trang <Link href="/support/tickets" className="font-semibold text-vv-orange hover:text-vv-orangeHover">Hỗ trợ</Link> để Vun Vén kiểm tra trong phạm vi dữ liệu có sẵn.</>,
    };
  }

  return {
    eyebrow: 'Rice rewards / Affiliate',
    title: 'Rice Rewards and Affiliate Disclaimer',
    description: 'Important information about Vun Vén’s role, tracking conditions, approval time, reference prices and liability limits when you shop through affiliate links.',
    updatedLabel: 'Last updated',
    effectiveLabel: 'Effective from',
    toc: 'Contents',
    highlights: [
      { icon: ExternalLink, title: 'Not a seller', desc: 'Purchases are completed on partner platforms.' },
      { icon: Clock, title: 'Reconciliation needed', desc: 'Rice rewards depend on affiliate partner confirmation.' },
      { icon: Wallet, title: 'Not a deposit', desc: 'Rice rewards are internal points and do not earn interest.' },
    ],
    notice: <>This page is a summary explanation and does not replace the <Link href="/terms" className="font-semibold text-vv-orange hover:text-vv-orangeHover">Terms of Use</Link> or <Link href="/privacy" className="font-semibold text-vv-orange hover:text-vv-orangeHover">Privacy Policy</Link>. If there is any difference, the Terms of Use and detailed policies prevail where applicable.</>,
    sections: enSections,
    contactTitle: '10. Contact and investigations',
    contactBody: <>If you need a rice reward investigation, please submit order information, purchase time, partner, order value and related evidence through <Link href="/support/tickets" className="font-semibold text-vv-orange hover:text-vv-orangeHover">Support</Link> so Vun Vén can review available data.</>,
  };
}

type PageProps = {
  searchParams?: {
    lang?: string | string[];
  };
};

export default function HatGaoDisclaimerPage({ searchParams }: PageProps) {
  const locale = getLegalLocale(searchParams);
  const content = getContent(locale);
  const localeOptions = getLegalLocaleSwitcher('/hat-gao-disclaimer', locale);

  return (
    <main className="min-h-screen bg-vv-cream text-vv-soil">
      <section className="border-b border-vv-border bg-vv-cream py-10 md:py-14">
        <div className="container mx-auto max-w-5xl px-4">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-vv-orange shadow-sm">
              <AlertTriangle className="h-7 w-7" />
            </div>
            <div className="vv-lang-switcher flex rounded-full p-1 text-sm font-bold">
              {localeOptions.map((option) => (
                <Link
                  key={option.locale}
                  href={option.href}
                  className={`rounded-full px-4 py-2 transition-colors ${option.active ? 'vv-lang-option-active-orange' : 'vv-lang-option hover:bg-vv-cream'}`}
                  aria-current={option.active ? 'page' : undefined}
                  title={option.label}
                >
                  {option.shortLabel}
                </Link>
              ))}
            </div>
          </div>
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-vv-orange">{content.eyebrow}</p>
          <h1 className="text-4xl font-bold tracking-tight text-vv-soil md:text-5xl">{content.title}</h1>
          <p className="mt-4 max-w-3xl text-lg leading-8 text-vv-muted">{content.description}</p>
          <p className="mt-4 text-sm text-vv-muted">{content.updatedLabel}: {updatedAt} • {content.effectiveLabel}: {updatedAt}</p>
        </div>
      </section>

      <section className="container mx-auto grid max-w-5xl gap-6 px-4 py-8 lg:grid-cols-[280px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-vv-border bg-white p-4 shadow-sm">
            <p className="mb-3 font-semibold text-vv-soil">{content.toc}</p>
            <nav className="space-y-1 text-sm">
              {content.sections.map((section) => (
                <a key={section.id} href={`#${section.id}`} className="block rounded-xl px-3 py-2 text-vv-muted hover:bg-vv-cream hover:text-vv-soil">{section.title}</a>
              ))}
            </nav>
          </div>
        </aside>

        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-3">
            {content.highlights.map((item) => (
              <div key={item.title} className="rounded-2xl border border-vv-border bg-white p-4 shadow-sm">
                <item.icon className="h-6 w-6 text-vv-orange" />
                <p className="mt-3 font-semibold text-vv-soil">{item.title}</p>
                <p className="mt-1 text-sm leading-6 text-vv-muted">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-vv-border bg-white p-5 text-vv-soil shadow-sm">
            <div className="flex gap-3">
              <ShieldCheck className="mt-1 h-5 w-5 flex-shrink-0 text-vv-sprout" />
              <p className="leading-7">{content.notice}</p>
            </div>
          </div>

          {content.sections.map((section) => (
            <section key={section.id} id={section.id} className="scroll-mt-24 rounded-2xl border border-vv-border bg-white p-6 shadow-sm md:p-8">
              <h2 className="text-2xl font-bold text-vv-soil">{section.title}</h2>
              <div className="mt-4 space-y-4 leading-8 text-vv-brown">
                {section.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              </div>
            </section>
          ))}

          <section className="rounded-2xl border border-vv-border bg-white p-6 shadow-sm md:p-8">
            <div className="flex gap-3">
              <Mail className="mt-1 h-5 w-5 flex-shrink-0 text-vv-orange" />
              <div>
                <h2 className="text-2xl font-bold text-vv-soil">{content.contactTitle}</h2>
                <p className="mt-3 leading-8 text-vv-brown">{content.contactBody}</p>
              </div>
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
