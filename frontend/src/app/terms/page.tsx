import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle, Mail, Scale } from 'lucide-react';
import { getLegalLocale, getLegalLocaleSwitcher, type LegalLocale } from '@/lib/legal-locale';

export const metadata: Metadata = {
  title: 'Terms of Use - Vun Vén',
  description:
    'Terms of Use for Vun Vén: accounts, rice rewards, affiliate tracking, goal jars, redemptions, prohibited conduct, liability limits and dispute resolution.',
  alternates: {
    canonical: 'https://vunven.vn/terms',
  },
};

const updatedAt = '03/05/2026';

type LegalSection = {
  id: string;
  title: string;
  body: string[];
};

type TermsContent = {
  eyebrow: string;
  title: string;
  description: string;
  updatedLabel: string;
  effectiveLabel: string;
  toc: string;
  notice: React.ReactNode;
  sections: LegalSection[];
  contactTitle: string;
  contactBody: React.ReactNode;
};

const viSections: LegalSection[] = [
  {
    id: 'gioi-thieu',
    title: '1. Giới thiệu và phạm vi áp dụng',
    body: [
      'Điều khoản sử dụng này điều chỉnh việc truy cập và sử dụng website, ứng dụng, tiện ích trình duyệt, công cụ tạo link, chương trình hạt gạo thưởng, hũ mục tiêu, đổi thưởng và các dịch vụ liên quan của Vun Vén.',
      'Khi tạo tài khoản, đăng nhập, bấm tạo link, mua sắm qua liên kết, gửi yêu cầu hỗ trợ hoặc tiếp tục sử dụng Vun Vén, bạn xác nhận đã đọc, hiểu và đồng ý bị ràng buộc bởi Điều khoản này, Chính sách bảo mật và các chính sách được công bố kèm theo.',
      'Nếu bạn không đồng ý với bất kỳ nội dung nào, vui lòng ngừng sử dụng Vun Vén và không thực hiện giao dịch qua liên kết của chúng tôi.',
    ],
  },
  {
    id: 'vai-tro',
    title: '2. Vai trò của Vun Vén',
    body: [
      'Vun Vén là nền tảng affiliate và hạt gạo thưởng, hỗ trợ người dùng tạo hoặc truy cập liên kết mua sắm, theo dõi đơn đủ điều kiện và nhận hạt gạo thưởng khi đối tác xác nhận giao dịch hợp lệ.',
      'Vun Vén không phải người bán hàng, nhà vận chuyển, nhà sản xuất, đơn vị bảo hành, đơn vị xử lý đổi trả hoặc bên quyết định cuối cùng về chất lượng hàng hóa/dịch vụ của đối tác thương mại điện tử.',
      'Giá bán, tồn kho, phí vận chuyển, voucher, điều kiện thanh toán, chính sách đổi trả, bảo hành và chăm sóc sau bán hàng do sàn thương mại điện tử, nhà bán hàng hoặc đối tác nơi bạn hoàn tất đơn hàng quyết định.',
      'Các thông tin giá, ưu đãi, lịch sử giá, mô tả sản phẩm, hình ảnh, tồn kho hoặc tỷ lệ hạt gạo trên Vun Vén chỉ mang tính tham khảo tại thời điểm hiển thị và có thể thay đổi trước khi bạn thanh toán.',
    ],
  },
  {
    id: 'tai-khoan',
    title: '3. Tài khoản người dùng',
    body: [
      'Bạn cần cung cấp thông tin trung thực, đầy đủ, cập nhật và chịu trách nhiệm về tính chính xác của thông tin đăng ký, thông tin nhận thưởng, tài khoản ngân hàng, số điện thoại, email và các dữ liệu bạn gửi lên Vun Vén.',
      'Mỗi cá nhân chỉ nên sử dụng một tài khoản Vun Vén. Việc tạo nhiều tài khoản để tự giới thiệu, lạm dụng khuyến mãi, né giới hạn, trục lợi hạt gạo hoặc gây sai lệch hệ thống có thể dẫn đến khóa tài khoản, hủy hạt gạo và từ chối thanh toán.',
      'Bạn chịu trách nhiệm bảo mật email, mật khẩu, mã OTP, token, thiết bị đăng nhập và các hoạt động phát sinh từ tài khoản của mình. Nếu nghi ngờ bị truy cập trái phép, bạn cần thông báo ngay cho Vun Vén.',
      'Vun Vén có quyền yêu cầu xác minh bổ sung khi phát hiện rủi ro gian lận, tranh chấp, yêu cầu rút/đổi thưởng bất thường hoặc khi cần tuân thủ quy định pháp luật.',
    ],
  },
  {
    id: 'hat-gao',
    title: '4. Hạt gạo thưởng và trạng thái ghi nhận',
    body: [
      'Hạt gạo thưởng là điểm/giá trị thưởng nội bộ do Vun Vén ghi nhận dựa trên giao dịch đủ điều kiện qua liên kết affiliate và dữ liệu xác nhận từ đối tác. Hạt gạo không phải tiền điện tử, không phải tiền gửi, không phát sinh lãi và không được chuyển nhượng ngoài hệ thống nếu Vun Vén chưa hỗ trợ.',
      'Một giao dịch có thể ở các trạng thái như chờ ghi nhận, chờ duyệt, đã duyệt, đã từ chối, đã đổi thưởng hoặc đã điều chỉnh. Thời gian đối tác xác nhận thường phụ thuộc chu kỳ đối soát, hoàn/hủy đơn, chính sách sàn và có thể kéo dài nhiều ngày hoặc nhiều tháng.',
      'Hạt gạo chỉ được xem là có thể dùng khi đã được duyệt và hiển thị là khả dụng trong tài khoản. Hạt gạo đang chờ duyệt, đang bị giữ để tra soát, đang nằm trong hũ mục tiêu hoặc đang xử lý đổi thưởng có thể không dùng được cho giao dịch khác.',
      'Vun Vén có quyền điều chỉnh, thu hồi hoặc hủy hạt gạo nếu đơn hàng bị hủy, hoàn, trả, đối tác từ chối, phát hiện gian lận, lỗi kỹ thuật, ghi nhận trùng, sai dữ liệu hoặc vi phạm Điều khoản này.',
    ],
  },
  {
    id: 'dieu-kien-ghi-nhan',
    title: '5. Điều kiện để được ghi nhận hạt gạo',
    body: [
      'Bạn cần truy cập đối tác thông qua liên kết do Vun Vén cung cấp hoặc tạo từ công cụ của Vun Vén, hoàn tất đơn trong điều kiện tracking hợp lệ và không làm gián đoạn luồng ghi nhận bằng việc xóa cookie, chặn tracking, dùng link khác hoặc thay đổi nguồn giới thiệu.',
      'Đơn hàng có thể không được nhận hạt gạo nếu bị hủy, hoàn trả, đổi sản phẩm, thanh toán thất bại, dùng mã/voucher không hợp lệ, mua sản phẩm bị loại trừ, mua cho mục đích gian lận/bán lại hoặc đối tác không xác nhận hoa hồng cho Vun Vén.',
      'Một số nền tảng/đối tác có thể thay đổi chính sách hoa hồng, danh mục được tính thưởng, tỷ lệ, thời gian duyệt hoặc điều kiện tracking mà không báo trước. Vun Vén sẽ cố gắng cập nhật thông tin nhưng không bảo đảm mọi thay đổi được phản ánh tức thì.',
    ],
  },
  {
    id: 'doi-thuong-rut-tien',
    title: '6. Đổi thưởng, rút tiền và hũ mục tiêu',
    body: [
      'Người dùng có thể dùng hạt gạo khả dụng để đổi quà, voucher, rút tiền hoặc gom vào hũ mục tiêu theo các tính năng mà Vun Vén hỗ trợ tại từng thời điểm.',
      'Mức rút/đổi tối thiểu hiện tại là 10.000 VNĐ hoặc mức khác được hiển thị trong tài khoản tại thời điểm gửi yêu cầu. Yêu cầu rút/đổi có thể cần là bội số phù hợp với cấu hình hệ thống, đối tác thanh toán hoặc loại phần thưởng.',
      'Thời gian xử lý rút/đổi thường từ 1-3 ngày làm việc sau khi thông tin hợp lệ, nhưng có thể kéo dài hơn khi cần đối soát, xác minh, nghỉ lễ, lỗi ngân hàng/ví điện tử hoặc kiểm tra rủi ro.',
      'Người dùng phải cung cấp chính xác thông tin tài khoản ngân hàng/ví điện tử nhận thưởng. Vun Vén không chịu trách nhiệm đối với việc chuyển sai, chậm hoặc thất bại do thông tin người dùng cung cấp không chính xác, không còn hoạt động hoặc không khớp chủ tài khoản.',
      'Hạt gạo đã gom vào hũ mục tiêu được xem là phần đã được giữ riêng trong tài khoản. Bạn có thể cần rút hạt gạo khỏi hũ trước khi dùng cho mục đích đổi thưởng/rút tiền nếu tính năng yêu cầu.',
      'Vun Vén có quyền tạm dừng xử lý đổi thưởng/rút tiền để kiểm tra giao dịch, xác minh tài khoản, đối soát dữ liệu, xử lý lỗi hệ thống hoặc tuân thủ yêu cầu pháp luật.',
    ],
  },
  {
    id: 'quy-trinh',
    title: '7. Quy trình sử dụng dịch vụ',
    body: [
      'Bước 1: Người dùng đăng nhập tài khoản Vun Vén và tạo link hoặc bấm vào ưu đãi/đối tác được hiển thị trên nền tảng.',
      'Bước 2: Người dùng được chuyển sang website/app của đối tác để tự kiểm tra thông tin cuối cùng và hoàn tất đơn hàng như bình thường.',
      'Bước 3: Hệ thống hoặc đối tác affiliate ghi nhận đơn hàng ở trạng thái tạm tính nếu tracking hợp lệ. Trạng thái này chưa phải hạt gạo khả dụng.',
      'Bước 4: Sau khi hết thời gian đổi trả/hoàn hủy và đối tác xác nhận hoa hồng, hạt gạo được duyệt vào số dư khả dụng hoặc bị từ chối/điều chỉnh nếu không đủ điều kiện.',
      'Bước 5: Người dùng có thể gom hạt gạo vào hũ mục tiêu, đổi quà hoặc rút thưởng theo điều kiện đang áp dụng.',
    ],
  },
  {
    id: 'hanh-vi-bi-cam',
    title: '8. Hành vi bị cấm',
    body: [
      'Bạn không được sử dụng Vun Vén để gian lận hạt gạo, tự giới thiệu không trung thực, tạo tài khoản ảo, dùng bot/script, can thiệp tracking, khai thác lỗi, spam link, giả mạo danh tính, đăng nội dung vi phạm pháp luật hoặc gây ảnh hưởng đến hệ thống và người dùng khác.',
      'Bạn không được thu thập dữ liệu trái phép, đảo ngược kỹ thuật, tấn công, quét lỗ hổng, phá hoại, làm quá tải, can thiệp mã nguồn, vượt quyền truy cập hoặc sử dụng Vun Vén cho mục đích vi phạm pháp luật.',
      'Khi phát hiện vi phạm hoặc nghi ngờ rủi ro, Vun Vén có thể cảnh báo, giới hạn tính năng, tạm khóa, khóa vĩnh viễn, hủy hạt gạo, từ chối thanh toán, gỡ nội dung hoặc cung cấp thông tin cho cơ quan có thẩm quyền theo quy định.',
    ],
  },
  {
    id: 'noi-dung-ben-thu-ba',
    title: '9. Nội dung, liên kết và dịch vụ bên thứ ba',
    body: [
      'Vun Vén có thể hiển thị liên kết, hình ảnh, thông tin sản phẩm, mã ưu đãi, dữ liệu giá, nội dung cộng đồng hoặc tài liệu từ bên thứ ba. Các nội dung này có thể thay đổi, hết hạn hoặc không còn chính xác tại thời điểm bạn truy cập.',
      'Khi rời Vun Vén để sang website/app của đối tác, bạn chịu sự điều chỉnh bởi điều khoản và chính sách bảo mật của đối tác đó. Vun Vén không kiểm soát toàn bộ nội dung, quy trình thanh toán, xử lý dữ liệu hoặc dịch vụ sau bán hàng của bên thứ ba.',
    ],
  },
  {
    id: 'so-huu-tri-tue',
    title: '10. Sở hữu trí tuệ',
    body: [
      'Nhãn hiệu, giao diện, mã nguồn, nội dung, biểu tượng, thiết kế, tài liệu, quy trình, dữ liệu tổng hợp và các tài sản trí tuệ khác của Vun Vén thuộc quyền sở hữu hoặc quyền sử dụng hợp pháp của Vun Vén và bên cấp phép liên quan.',
      'Bạn không được sao chép, phân phối, chỉnh sửa, khai thác thương mại, dùng nhãn hiệu hoặc tạo sản phẩm phái sinh từ tài sản của Vun Vén nếu không có sự đồng ý bằng văn bản.',
    ],
  },
  {
    id: 'gioi-han-trach-nhiem',
    title: '11. Giới hạn trách nhiệm',
    body: [
      'Trong phạm vi pháp luật cho phép, Vun Vén không chịu trách nhiệm đối với thiệt hại gián tiếp, mất lợi nhuận, mất dữ liệu, mất cơ hội kinh doanh, lỗi từ đối tác, lỗi mạng, lỗi thiết bị, lỗi trình duyệt, chặn cookie/tracking hoặc quyết định mua hàng của người dùng.',
      'Vun Vén không bảo đảm dịch vụ luôn không gián đoạn, không lỗi hoặc mọi giao dịch đều được đối tác ghi nhận. Chúng tôi sẽ nỗ lực hợp lý để duy trì hệ thống, xử lý sự cố và hỗ trợ tra soát khi có dữ liệu phù hợp.',
    ],
  },
  {
    id: 'thay-doi',
    title: '12. Thay đổi điều khoản',
    body: [
      'Vun Vén có thể cập nhật Điều khoản này để phản ánh thay đổi về sản phẩm, quy trình vận hành, đối tác, yêu cầu bảo mật hoặc quy định pháp luật. Phiên bản mới sẽ được công bố trên website và có hiệu lực kể từ ngày cập nhật, trừ khi có thông báo khác.',
      'Việc bạn tiếp tục sử dụng Vun Vén sau khi Điều khoản được cập nhật được xem là bạn đồng ý với phiên bản mới.',
    ],
  },
  {
    id: 'luat-ap-dung',
    title: '13. Luật áp dụng và giải quyết tranh chấp',
    body: [
      'Điều khoản này được điều chỉnh bởi pháp luật Việt Nam, bao gồm nhưng không giới hạn ở các quy định về giao dịch điện tử, bảo vệ quyền lợi người tiêu dùng, an toàn thông tin mạng, bảo vệ dữ liệu cá nhân và thương mại điện tử khi áp dụng.',
      'Nếu phát sinh tranh chấp, hai bên ưu tiên thương lượng thiện chí. Trường hợp không giải quyết được, tranh chấp sẽ được xử lý theo quy định pháp luật có thẩm quyền tại Việt Nam.',
    ],
  },
];

const enSections: LegalSection[] = [
  {
    id: 'introduction',
    title: '1. Introduction and scope',
    body: [
      'These Terms of Use govern your access to and use of the Vun Vén website, applications, browser extensions, link creation tools, rice rewards program, goal jars, redemptions and related services.',
      'By creating an account, signing in, creating a link, shopping through an affiliate link, submitting a support request or continuing to use Vun Vén, you confirm that you have read, understood and agreed to be bound by these Terms, the Privacy Policy and other published policies.',
      'If you do not agree with any part of these Terms, please stop using Vun Vén and do not make purchases through our links.',
    ],
  },
  {
    id: 'role',
    title: '2. Vun Vén’s role',
    body: [
      'Vun Vén is an affiliate and rice rewards platform that helps users create or access shopping links, track eligible orders and receive rice rewards when partners confirm valid transactions.',
      'Vun Vén is not the seller, carrier, manufacturer, warranty provider, return processor or final decision-maker regarding the quality of goods or services sold by e-commerce partners.',
      'Prices, stock, shipping fees, vouchers, payment terms, return policies, warranties and after-sales support are determined by the marketplace, seller or partner where you complete the order.',
      'Product prices, offers, price history, descriptions, images, stock and reward rates shown on Vun Vén are for reference only and may change before checkout.',
    ],
  },
  {
    id: 'account',
    title: '3. User accounts',
    body: [
      'You must provide truthful, complete and up-to-date information and are responsible for the accuracy of your registration details, reward information, bank account, phone number, email and other data submitted to Vun Vén.',
      'Each individual should use only one Vun Vén account. Creating multiple accounts to abuse referrals, promotions, limits or rice rewards may result in account suspension, reward cancellation and payment refusal.',
      'You are responsible for protecting your email, password, OTP, tokens, devices and all activities under your account. If you suspect unauthorized access, you should notify Vun Vén promptly.',
      'Vun Vén may request additional verification when detecting fraud risk, disputes, unusual redemption or withdrawal requests, or when required for legal compliance.',
    ],
  },
  {
    id: 'rice-rewards',
    title: '4. Rice rewards and order status',
    body: [
      'Rice rewards are internal reward points or value recorded by Vun Vén based on eligible affiliate transactions and partner confirmation data. Rice rewards are not cryptocurrency, deposits or independent payment instruments, do not earn interest and are not transferable outside Vun Vén unless supported.',
      'A transaction may appear as pending, under review, approved, rejected, redeemed or adjusted. Partner confirmation depends on reconciliation cycles, return/cancellation periods and marketplace policies, and may take days or months.',
      'Rice rewards are usable only after approval and when displayed as available in your account. Pending, held, goal-jarred or processing rewards may not be usable for other transactions.',
      'Vun Vén may adjust, reclaim or cancel rice rewards if an order is cancelled, refunded, returned, rejected by a partner, duplicated, affected by technical error, fraudulent or in breach of these Terms.',
    ],
  },
  {
    id: 'eligibility',
    title: '5. Conditions for rice reward recognition',
    body: [
      'You must access the partner through a link provided by Vun Vén or created with Vun Vén tools, complete the order under valid tracking conditions and avoid interrupting tracking by deleting cookies, blocking tracking, using another link or changing the referral source.',
      'Orders may not receive rice rewards if they are cancelled, refunded, exchanged, fail payment, use invalid vouchers, involve excluded products, are for fraudulent/resale purposes or are not commission-confirmed by the partner.',
      'Some platforms or partners may change commission policies, eligible categories, rates, approval times or tracking conditions without prior notice. Vun Vén will try to update information but does not guarantee immediate reflection of every change.',
    ],
  },
  {
    id: 'redemption',
    title: '6. Redemptions, withdrawals and goal jars',
    body: [
      'Users may use available rice rewards to redeem gifts, vouchers, withdraw cash or save into goal jars depending on features supported by Vun Vén at the time.',
      'The current minimum withdrawal/redemption amount is 10,000 VND or another amount displayed in your account at the time of request. Requests may need to follow increments required by system settings, payment partners or reward types.',
      'Processing usually takes 1-3 business days after valid information is provided, but may take longer due to reconciliation, verification, holidays, banking/e-wallet issues or risk checks.',
      'Users must provide accurate bank or e-wallet receiving information. Vun Vén is not responsible for incorrect, delayed or failed transfers caused by inaccurate, inactive or mismatched user-provided information.',
      'Rice rewards saved in a goal jar are treated as reserved within your account. You may need to withdraw them from the jar before using them for redemption or withdrawal if required by the feature.',
      'Vun Vén may pause, hold or refuse redemption/withdrawal requests to verify transactions, confirm identity, reconcile data, handle system issues or comply with legal requirements.',
    ],
  },
  {
    id: 'process',
    title: '7. Service process',
    body: [
      'Step 1: The user signs in to Vun Vén and creates a link or clicks an offer/partner shown on the platform.',
      'Step 2: The user is redirected to the partner website/app to verify final information and complete the order normally.',
      'Step 3: The system or affiliate partner records the order as estimated or pending if tracking is valid. This is not yet available rice rewards.',
      'Step 4: After return/cancellation periods and partner commission confirmation, rice rewards are approved to available balance or rejected/adjusted if ineligible.',
      'Step 5: Users may save rice rewards into goal jars, redeem gifts or withdraw rewards according to applicable conditions.',
    ],
  },
  {
    id: 'prohibited-conduct',
    title: '8. Prohibited conduct',
    body: [
      'You must not use Vun Vén to commit reward fraud, dishonest self-referrals, fake account creation, bot/script abuse, tracking interference, exploit abuse, link spam, impersonation, unlawful content posting or actions that affect the system or other users.',
      'You must not unlawfully collect data, reverse engineer, attack, scan vulnerabilities, sabotage, overload, interfere with source code, bypass access controls or use Vun Vén for illegal purposes.',
      'When violations or risk are detected, Vun Vén may warn, limit features, suspend or terminate accounts, cancel rice rewards, refuse payment, remove content or provide information to competent authorities as required by law.',
    ],
  },
  {
    id: 'third-party-content',
    title: '9. Third-party content, links and services',
    body: [
      'Vun Vén may display links, images, product information, promo codes, price data, community content or materials from third parties. Such content may change, expire or become inaccurate when you access it.',
      'When you leave Vun Vén for a partner website/app, you are subject to that partner’s terms and privacy policies. Vun Vén does not fully control third-party content, checkout flows, data processing or after-sales services.',
    ],
  },
  {
    id: 'intellectual-property',
    title: '10. Intellectual property',
    body: [
      'Vun Vén trademarks, interface, source code, content, icons, designs, documents, workflows, aggregate data and other intellectual property are owned or lawfully used by Vun Vén and relevant licensors.',
      'You must not copy, distribute, modify, commercially exploit, use trademarks or create derivative products from Vun Vén assets without written consent.',
    ],
  },
  {
    id: 'liability',
    title: '11. Limitation of liability',
    body: [
      'To the extent permitted by law, Vun Vén is not liable for indirect damages, lost profits, lost data, lost business opportunities, partner errors, network/device/browser errors, cookie/tracking blocking or user purchasing decisions.',
      'Vun Vén does not guarantee uninterrupted, error-free service or that every transaction will be recorded by partners. We will make reasonable efforts to maintain the system, resolve incidents and support investigations when suitable data is available.',
    ],
  },
  {
    id: 'changes',
    title: '12. Changes to these Terms',
    body: [
      'Vun Vén may update these Terms to reflect product, operational, partner, security or legal changes. The new version will be published on the website and take effect from the update date unless stated otherwise.',
      'Your continued use of Vun Vén after updated Terms are published means you accept the updated version.',
    ],
  },
  {
    id: 'law-disputes',
    title: '13. Governing law and dispute resolution',
    body: [
      'These Terms are governed by the laws of Vietnam, including but not limited to rules on electronic transactions, consumer protection, cybersecurity, personal data protection and e-commerce where applicable.',
      'If a dispute arises, the parties will first attempt good-faith negotiation. If unresolved, the dispute will be handled by competent authorities under Vietnamese law.',
    ],
  },
];

function getContent(locale: LegalLocale): TermsContent {
  if (locale === 'vi') {
    return {
      eyebrow: 'Điều khoản pháp lý',
      title: 'Điều khoản sử dụng',
      description: 'Các điều kiện khi sử dụng Vun Vén để tạo link mua sắm, nhận hạt gạo, gom vào hũ mục tiêu, đổi thưởng và sử dụng các công cụ liên quan.',
      updatedLabel: 'Cập nhật lần cuối',
      effectiveLabel: 'Có hiệu lực từ',
      toc: 'Mục lục',
      notice: (
        <>
          Vun Vén là nền tảng affiliate/hạt gạo thưởng, không phải sàn thương mại điện tử và không trực tiếp bán hàng. Vui lòng đọc thêm phần <Link href="/hat-gao-disclaimer" className="font-semibold text-vv-orange hover:text-vv-orangeHover">miễn trừ hạt gạo thưởng</Link> trước khi mua sắm.
        </>
      ),
      sections: viSections,
      contactTitle: '14. Liên hệ',
      contactBody: (
        <>
          Nếu có câu hỏi về Điều khoản sử dụng, vui lòng liên hệ Vun Vén qua trang <Link href="/contact" className="font-semibold text-vv-orange hover:text-vv-orangeHover">Liên hệ</Link> hoặc kênh hỗ trợ trong tài khoản.
        </>
      ),
    };
  }

  return {
    eyebrow: 'Legal terms',
    title: 'Terms of Use',
    description: 'The conditions for using Vun Vén to create shopping links, earn rice rewards, save into goal jars, redeem rewards and use related tools.',
    updatedLabel: 'Last updated',
    effectiveLabel: 'Effective from',
    toc: 'Contents',
    notice: (
      <>
        Vun Vén is an affiliate/rice rewards platform, not an e-commerce marketplace and not a direct seller. Please also read the <Link href="/hat-gao-disclaimer" className="font-semibold text-vv-orange hover:text-vv-orangeHover">rice rewards disclaimer</Link> before shopping.
      </>
    ),
    sections: enSections,
    contactTitle: '14. Contact',
    contactBody: (
      <>
        If you have questions about these Terms of Use, please contact Vun Vén through the <Link href="/contact" className="font-semibold text-vv-orange hover:text-vv-orangeHover">Contact</Link> page or the support channel in your account.
      </>
    ),
  };
}

type PageProps = {
  searchParams?: {
    lang?: string | string[];
  };
};

export default function TermsPage({ searchParams }: PageProps) {
  const locale = getLegalLocale(searchParams);
  const content = getContent(locale);
  const localeOptions = getLegalLocaleSwitcher('/terms', locale);

  return (
    <main className="min-h-screen bg-canvas text-ink">
      <section className="border-b border-hairline-soft bg-canvas py-10 md:py-14">
        <div className="container mx-auto max-w-5xl px-4">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-sm bg-surface-soft text-vv-orange shadow-card">
              <Scale className="h-7 w-7" />
            </div>
            <div className="vv-lang-switcher flex rounded-full p-1 text-body-sm">
              {localeOptions.map((option) => (
                <Link
                  key={option.locale}
                  href={option.href}
                  className={`rounded-full px-4 py-2 transition-colors ${option.active ? 'vv-lang-option-active-orange' : 'vv-lang-option hover:bg-surface-soft'}`}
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
          <div className="rounded-md border border-hairline bg-canvas p-5 text-ink shadow-card">
            <div className="flex gap-3">
              <AlertTriangle className="mt-1 h-5 w-5 flex-shrink-0 text-vv-orange" />
              <p className="text-body-md leading-7">{content.notice}</p>
            </div>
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
