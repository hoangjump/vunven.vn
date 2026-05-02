import type { Metadata } from 'next';
import { AlertTriangle, Wallet, ShieldCheck, Ban, Scale, RefreshCw, Mail } from 'lucide-react';
import Link from 'next/link';
import { FadeIn } from '@/components/fade-in';

export const metadata: Metadata = {
  title: 'Điều Khoản Sử Dụng - Vun Vén | Hoàn Tiền Mua Sắm Online',
  description: 'Điều khoản sử dụng dịch vụ hạt gạo thưởng mua sắm online Vun Vén. Quy định về tài khoản, hạt gạo thưởng, đổi thưởng, bảo mật và quyền lợi người dùng.',
  keywords: [
    'điều khoản sử dụng Vun Vén',
    'quy định hạt gạo thưởng',
    'chính sách cashback',
    'terms of service vunven',
  ],
  openGraph: {
    title: 'Điều Khoản Sử Dụng | Vun Vén',
    description: 'Quy định về tài khoản, hạt gạo thưởng, đổi thưởng và quyền lợi người dùng.',
    url: 'https://vunven.vn/terms',
    siteName: 'Vun Vén',
    locale: 'vi_VN',
    type: 'website',
    images: [
      {
        url: 'https://vunven.vn/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Vun Vén - Hạt gạo thưởng mua sắm online',
      },
    ],
  },
  alternates: {
    canonical: 'https://vunven.vn/terms',
  },
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="border-b border-gray-100 bg-white py-10 md:py-14">
        <div className="container mx-auto px-4">
          <FadeIn className="mx-auto max-w-4xl">
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-orange-600">
              Điều khoản
            </p>
            <h1 className="text-4xl font-bold text-gray-950 md:text-5xl">
              Điều khoản Sử dụng
            </h1>
            <p className="mt-4 max-w-2xl text-lg leading-8 text-gray-600">
              Các điều kiện chính khi dùng Vun Vén để tạo link, mua sắm và nhận hạt gạo thưởng.
            </p>
            <p className="mt-4 text-sm text-gray-500">
              Cập nhật lần cuối: 01/02/2026 • Có hiệu lực từ: 01/02/2026
            </p>
          </FadeIn>
        </div>
      </section>

      {/* Content */}
      <div className="container mx-auto px-4 pb-20">
        <div className="max-w-4xl mx-auto">
          <FadeIn delay={0.1} className="rounded-2xl border border-gray-200 bg-white p-6 md:p-10">
            {/* Giới thiệu */}
            <div className="mb-10 rounded-xl border border-orange-100 bg-orange-50 p-5">
              <p className="text-gray-700 leading-relaxed">
                Vun Vén giúp người dùng tạo link mua sắm, theo dõi đơn đủ điều kiện và nhận hạt gạo thưởng từ
                các đối tác affiliate. Khi đăng ký tài khoản hoặc tiếp tục sử dụng website, ứng dụng di động
                hay tiện ích trình duyệt của Vun Vén, bạn đồng ý với các điều khoản dưới đây.
              </p>
            </div>

            <section className="mb-10 rounded-xl border border-gray-200 bg-white p-5">
              <div className="mb-4">
                <h2 className="text-2xl font-bold text-gray-900">Vai trò của Vun Vén</h2>
              </div>
              <ul className="list-disc list-inside text-gray-700 space-y-2">
                <li>Vun Vén không phải bên bán hàng, giao hàng, bảo hành hay xử lý đổi trả sản phẩm.</li>
                <li>Khi bấm mua, bạn sẽ được chuyển sang Shopee, Lazada hoặc website/app của đối tác để hoàn tất đơn.</li>
                <li>Hạt gạo thưởng chỉ được ghi nhận khi tracking hợp lệ và đối tác xác nhận đơn đủ điều kiện.</li>
                <li>Giá, voucher, ưu đãi và lịch sử giá trên Vun Vén là dữ liệu tham khảo; giá cuối cùng luôn nằm ở trang của đối tác.</li>
              </ul>
              <p className="text-gray-700 mt-4">
                Bạn có thể đọc bản ngắn gọn tại <Link href="/hat-gao-disclaimer" className="font-semibold text-orange-600 hover:text-orange-700">miễn trừ hạt gạo thưởng/Affiliate</Link>.
              </p>
            </section>

            {/* Mục 1 - Định nghĩa */}
            <section className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <span className="text-blue-600 font-bold">📖</span>
                </div>
                <h2 className="text-2xl font-bold text-gray-900">1. Định nghĩa</h2>
              </div>
              
              <div className="space-y-3 text-gray-600">
                <p><strong>"Hạt gạo thưởng":</strong> Khoản điểm thưởng mà Vun Vén ghi nhận vào tài khoản người dùng dựa trên giá trị đơn hàng hợp lệ mua tại đối tác thương nhân thông qua Nền tảng.</p>
                <p><strong>"Hoa hồng":</strong> Khoản tiền Vun Vén nhận được từ đối tác thương nhân khi người dùng hoàn thành giao dịch mua hàng hợp lệ.</p>
                <p><strong>"Tỷ lệ chia sẻ":</strong> Phần trăm hoa hồng mà Vun Vén chia sẻ lại cho người dùng dưới dạng Hạt gạo thưởng, do VunVen toàn quyền quyết định và có thể thay đổi theo thời gian.</p>
                <p><strong>"Đối tác thương nhân":</strong> Các cửa hàng, sàn thương mại điện tử hợp tác với Vun Vén để cung cấp ưu đãi hạt gạo.</p>
                <p><strong>"Giao dịch hợp lệ":</strong> Giao dịch mua hàng đáp ứng đầy đủ điều kiện được quy định tại Điều 4.</p>
              </div>
            </section>

            {/* Mục 2 - Tài khoản */}
            <section className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <span className="text-green-600 font-bold">👤</span>
                </div>
                <h2 className="text-2xl font-bold text-gray-900">2. Tài khoản người dùng</h2>
              </div>
              
              <div className="space-y-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">2.1. Điều kiện đăng ký:</h3>
                  <ul className="list-disc list-inside text-gray-600 space-y-1">
                    <li>Bạn phải từ đủ 18 tuổi trở lên hoặc có sự đồng ý của người giám hộ hợp pháp</li>
                    <li>Cung cấp thông tin chính xác, đầy đủ và cập nhật</li>
                    <li>Sử dụng email và số điện thoại hợp lệ, có thể xác minh</li>
                    <li>Là cư dân hợp pháp tại Việt Nam</li>
                  </ul>
                </div>

                <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                  <h3 className="font-semibold text-red-800 mb-2">2.2. Giới hạn tài khoản (Quan trọng):</h3>
                  <ul className="list-disc list-inside text-gray-700 space-y-1">
                    <li><strong>Mỗi cá nhân chỉ được phép sở hữu MỘT (01) tài khoản Vun Vén</strong></li>
                    <li>Mỗi số điện thoại chỉ được liên kết với một tài khoản</li>
                    <li>Mỗi tài khoản ngân hàng chỉ được liên kết với một tài khoản Vun Vén</li>
                    <li>Mỗi thiết bị chỉ nên đăng nhập một tài khoản</li>
                    <li>Vi phạm quy định này sẽ dẫn đến việc đình chỉ/chấm dứt TẤT CẢ các tài khoản liên quan và tịch thu toàn bộ số dư</li>
                  </ul>
                </div>

                <div className="p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">2.3. Bảo mật tài khoản:</h3>
                  <ul className="list-disc list-inside text-gray-600 space-y-1">
                    <li>Bạn chịu trách nhiệm hoàn toàn về bảo mật thông tin đăng nhập</li>
                    <li>Mọi hoạt động từ tài khoản của bạn được coi là do bạn thực hiện</li>
                    <li>Thông báo ngay cho VunVen nếu phát hiện truy cập trái phép</li>
                    <li>Vun Vén không chịu trách nhiệm về thiệt hại do bạn không bảo mật tài khoản</li>
                  </ul>
                </div>
              </div>
            </section>

            {/* Mục 3 - Cơ chế hạt gạo thưởng */}
            <section className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                  <Wallet className="w-5 h-5 text-orange-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">3. Cơ chế hạt gạo thưởng</h2>
              </div>
              
              <div className="space-y-4">
                <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
                  <h3 className="font-semibold text-orange-800 mb-2">3.1. Nguồn gốc hạt gạo thưởng:</h3>
                  <p className="text-gray-700 mb-2">
                    Vun Vén nhận <strong>hoa hồng từ đối tác thương nhân</strong> khi bạn mua hàng thông qua Nền tảng. 
                    Chúng tôi chia sẻ một phần hoa hồng này cho bạn dưới dạng Hạt gạo thưởng.
                  </p>
                  <p className="text-sm text-gray-600">
                    <em>Ví dụ: Nếu Vun Vén nhận 10% hoa hồng từ đối tác, chúng tôi có thể chia sẻ lại 5-8% cho bạn. 
                    Tỷ lệ chia sẻ cụ thể phụ thuộc vào từng đối tác và chương trình khuyến mãi.</em>
                  </p>
                </div>

                <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                  <h3 className="font-semibold text-yellow-800 mb-2">3.2. Quyền thay đổi mức hạt gạo thưởng:</h3>
                  <p className="text-gray-700">
                    <strong>Vun Vén có toàn quyền thay đổi mức hạt gạo thưởng BẤT CỨ LÚC NÀO mà không cần thông báo trước.</strong> 
                    Mức hạt gạo thưởng có thể:
                  </p>
                  <ul className="list-disc list-inside text-gray-600 mt-2 space-y-1">
                    <li>Thay đổi theo đối tác thương nhân</li>
                    <li>Thay đổi theo danh mục sản phẩm</li>
                    <li>Thay đổi theo chương trình khuyến mãi</li>
                    <li>Thay đổi theo thỏa thuận kinh doanh với đối tác</li>
                    <li>Giảm xuống 0% hoặc ngừng hạt gạo thưởng cho một số đối tác</li>
                  </ul>
                  <p className="text-sm text-gray-600 mt-2">
                    Mức hạt gạo thưởng hiển thị trên Nền tảng là tỷ lệ tại thời điểm bạn nhấp vào liên kết mua hàng.
                  </p>
                </div>

                <div className="p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">3.3. Trạng thái hạt gạo thưởng:</h3>
                  <div className="space-y-2 text-gray-600">
                    <p><span className="inline-block w-24 px-2 py-1 bg-blue-100 text-blue-700 rounded text-sm font-medium">Chờ duyệt</span> Giao dịch đang chờ đối tác xác nhận (30-90 ngày)</p>
                    <p><span className="inline-block w-24 px-2 py-1 bg-green-100 text-green-700 rounded text-sm font-medium">Đã duyệt</span> Đối tác xác nhận, hạt gạo thưởng sẵn sàng đổi thưởng</p>
                    <p><span className="inline-block w-24 px-2 py-1 bg-red-100 text-red-700 rounded text-sm font-medium">Từ chối</span> Giao dịch không hợp lệ hoặc bị hủy/hoàn trả</p>
                  </div>
                </div>

                <div className="p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">3.4. Bản chất của Hạt gạo thưởng:</h3>
                  <p className="text-gray-600">
                    Hạt gạo thưởng tích lũy trong tài khoản <strong>KHÔNG</strong> cấu thành quyền sở hữu tài sản hay 
                    ủy thác tiền. Đây chỉ là quyền được nhận khoản tiền thưởng theo điều kiện của Điều khoản này. 
                    Bạn không có quyền yêu cầu lãi suất hoặc bất kỳ khoản bồi thường nào khác trên số dư hạt gạo thưởng.
                  </p>
                </div>
              </div>
            </section>

            {/* Mục 4 - Điều kiện ghi nhận */}
            <section className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5 text-teal-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">4. Điều kiện ghi nhận hạt gạo thưởng</h2>
              </div>
              
              <div className="space-y-4">
                <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                  <h3 className="font-semibold text-green-800 mb-2">4.1. Điều kiện BẮT BUỘC:</h3>
                  <ul className="list-disc list-inside text-gray-700 space-y-1">
                    <li>Nhấp vào liên kết từ Nền tảng Vun Vén trước khi mua hàng</li>
                    <li>Bật cookies và không sử dụng chế độ ẩn danh (incognito)</li>
                    <li>Hoàn tất thanh toán trong cùng phiên truy cập</li>
                    <li>Không mở tab/cửa sổ trình duyệt khác trong quá trình mua hàng</li>
                    <li>Không sử dụng VPN, proxy hoặc các công cụ ẩn danh IP</li>
                    <li>Không hủy đơn hàng hoặc yêu cầu hoàn trả sản phẩm</li>
                  </ul>
                </div>

                <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                  <h3 className="font-semibold text-red-800 mb-2">4.2. Các trường hợp KHÔNG được nhận hạt gạo:</h3>
                  <ul className="list-disc list-inside text-gray-700 space-y-1">
                    <li>Đơn hàng bị hủy, hoàn trả một phần hoặc toàn bộ</li>
                    <li>Sử dụng mã giảm giá/voucher không thuộc VunVen (trừ khi có ghi chú cho phép)</li>
                    <li>Mua sắm không qua liên kết VunVen (truy cập trực tiếp, tìm kiếm Google...)</li>
                    <li>Cookies bị xóa hoặc bị chặn</li>
                    <li>Mua hàng cho mục đích thương mại, bán lại</li>
                    <li>Giao dịch được VunVen xác định là gian lận</li>
                    <li>Sản phẩm/danh mục bị loại trừ bởi đối tác</li>
                    <li>Thanh toán bằng phương thức không được hỗ trợ</li>
                    <li>Đơn hàng sử dụng hạt gạo thưởng, thẻ quà tặng của đối tác</li>
                  </ul>
                </div>

                <div className="p-4 bg-yellow-50 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">4.3. Thời gian xử lý:</h3>
                  <ul className="list-disc list-inside text-gray-600 space-y-1">
                    <li><strong>Ghi nhận tạm thời:</strong> 24-72 giờ sau khi đặt hàng</li>
                    <li><strong>Xác nhận từ đối tác:</strong> 30-90 ngày tùy theo đối tác</li>
                    <li><strong>Một số trường hợp đặc biệt:</strong> Có thể lên đến 120 ngày</li>
                  </ul>
                  <p className="text-sm text-gray-500 mt-2">
                    <em>Lưu ý: Vun Vén phụ thuộc vào dữ liệu từ đối tác thương nhân. Nếu đối tác không báo cáo 
                    giao dịch, chúng tôi không thể ghi nhận hạt gạo thưởng.</em>
                  </p>
                </div>
              </div>
            </section>

            {/* Mục 5 - Đổi thưởng */}
            <section className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                  <span className="text-purple-600 font-bold">💰</span>
                </div>
                <h2 className="text-2xl font-bold text-gray-900">5. Quy định đổi thưởng</h2>
              </div>
              
              <div className="space-y-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <tbody>
                      <tr className="bg-gray-100">
                        <td className="border border-gray-300 px-4 py-3 font-medium">Số tiền tối thiểu</td>
                        <td className="border border-gray-300 px-4 py-3"><strong>10.000 VNĐ</strong></td>
                      </tr>
                      <tr>
                        <td className="border border-gray-300 px-4 py-3 font-medium">Giới hạn rút mỗi lần</td>
                        <td className="border border-gray-300 px-4 py-3">Tối đa 5.000.000 VNĐ/lần</td>
                      </tr>
                      <tr className="bg-gray-100">
                        <td className="border border-gray-300 px-4 py-3 font-medium">Giới hạn rút mỗi ngày</td>
                        <td className="border border-gray-300 px-4 py-3">Tối đa 10.000.000 VNĐ/24 giờ</td>
                      </tr>
                      <tr>
                        <td className="border border-gray-300 px-4 py-3 font-medium">Thời gian xử lý</td>
                        <td className="border border-gray-300 px-4 py-3">1-3 ngày làm việc</td>
                      </tr>
                      <tr className="bg-gray-100">
                        <td className="border border-gray-300 px-4 py-3 font-medium">Phương thức</td>
                        <td className="border border-gray-300 px-4 py-3">Chuyển khoản ngân hàng nội địa Việt Nam</td>
                      </tr>
                      <tr>
                        <td className="border border-gray-300 px-4 py-3 font-medium">Phí đổi thưởng</td>
                        <td className="border border-gray-300 px-4 py-3">Miễn phí (có thể thay đổi)</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                  <h3 className="font-semibold text-yellow-800 mb-2">⚠️ Lưu ý quan trọng:</h3>
                  <ul className="list-disc list-inside text-gray-700 space-y-1">
                    <li>Thông tin tài khoản ngân hàng phải khớp với tên chủ tài khoản Vun Vén</li>
                    <li>Cung cấp sai thông tin ngân hàng có thể dẫn đến mất tiền và Vun Vén không chịu trách nhiệm</li>
                    <li>Vun Vén có quyền yêu cầu xác minh danh tính trước khi xử lý đổi thưởng</li>
                    <li>Vun Vén có quyền tạm giữ và điều tra các yêu cầu đổi thưởng đáng ngờ</li>
                  </ul>
                </div>
              </div>
            </section>

            {/* Mục 6 - Điều chỉnh và Tịch thu */}
            <section className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                  <RefreshCw className="w-5 h-5 text-red-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">6. Điều chỉnh số dư và Tịch thu</h2>
              </div>
              
              <div className="space-y-4">
                <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                  <h3 className="font-semibold text-red-800 mb-2">6.1. Vun Vén có quyền ĐIỀU CHỈNH (tăng/giảm) số dư khi:</h3>
                  <ul className="list-disc list-inside text-gray-700 space-y-1">
                    <li>Hạt gạo thưởng được ghi nhận sai do lỗi hệ thống</li>
                    <li>Đối tác thương nhân điều chỉnh/từ chối hoa hồng</li>
                    <li>Phát hiện giao dịch không hợp lệ sau khi đã ghi nhận</li>
                    <li>Đơn hàng bị hủy/hoàn trả sau khi hạt gạo thưởng đã được duyệt</li>
                  </ul>
                </div>

                <div className="p-4 bg-red-100 rounded-lg border border-red-300">
                  <h3 className="font-semibold text-red-900 mb-2">6.2. Vun Vén có quyền TỊCH THU TOÀN BỘ số dư khi:</h3>
                  <ul className="list-disc list-inside text-gray-800 space-y-1">
                    <li>Phát hiện người dùng sở hữu nhiều tài khoản</li>
                    <li>Phát hiện hành vi gian lận, lạm dụng hệ thống</li>
                    <li>Vi phạm Điều khoản sử dụng này</li>
                    <li>Tài khoản không hoạt động trong 12 tháng liên tiếp</li>
                    <li>Cung cấp thông tin giả mạo</li>
                  </ul>
                </div>

                <p className="text-gray-600 text-sm">
                  <em>Quyết định điều chỉnh hoặc tịch thu của VunVen là CUỐI CÙNG và không thể khiếu nại, 
                  trừ trường hợp có sai sót rõ ràng về mặt kỹ thuật được VunVen xác nhận.</em>
                </p>
              </div>
            </section>

            {/* Mục 7 - Hành vi bị cấm */}
            <section className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center">
                  <Ban className="w-5 h-5 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">7. Hành vi bị cấm</h2>
              </div>
              
              <div className="p-4 bg-gray-900 rounded-lg text-white">
                <p className="mb-3">Các hành vi sau đây bị NGHIÊM CẤM và sẽ dẫn đến chấm dứt tài khoản:</p>
                <ul className="list-disc list-inside space-y-2">
                  <li>Tạo nhiều tài khoản để trục lợi hạt gạo thưởng</li>
                  <li>Sử dụng bot, script, phần mềm tự động để tạo giao dịch ảo</li>
                  <li>Gian lận, làm giả giao dịch hoặc click</li>
                  <li>Đặt hàng rồi cố ý hủy/hoàn trả để lấy hạt gạo thưởng</li>
                  <li>Sử dụng thông tin người khác để đăng ký tài khoản</li>
                  <li>Chia sẻ liên kết VunVen trên các nền tảng bị cấm</li>
                  <li>Sử dụng từ khóa "VunVen" cho quảng cáo trả phí</li>
                  <li>Cố tình khai thác lỗ hổng hệ thống</li>
                  <li>Quấy rối nhân viên hỗ trợ hoặc người dùng khác</li>
                  <li>Đăng nội dung vi phạm pháp luật Việt Nam</li>
                </ul>
              </div>
            </section>

            {/* Mục 8 - Giới hạn trách nhiệm */}
            <section className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center">
                  <Scale className="w-5 h-5 text-indigo-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">8. Giới hạn trách nhiệm</h2>
              </div>
              
              <div className="space-y-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">8.1. Về sản phẩm/dịch vụ đối tác:</h3>
                  <p className="text-gray-600">
                    VunVen <strong>KHÔNG</strong> chịu trách nhiệm về chất lượng, giá cả, giao hàng, 
                    bảo hành hoặc bất kỳ vấn đề nào liên quan đến sản phẩm/dịch vụ của đối tác thương nhân. 
                    Mọi khiếu nại về sản phẩm vui lòng liên hệ trực tiếp với đối tác.
                  </p>
                </div>

                <div className="p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">8.2. Về hạt gạo thưởng:</h3>
                  <p className="text-gray-600">
                    Vun Vén chỉ có thể ghi nhận hạt gạo thưởng dựa trên dữ liệu từ đối tác. Nếu đối tác không báo cáo 
                    giao dịch hoặc từ chối hoa hồng, Vun Vén không có nghĩa vụ bồi thường hạt gạo thưởng cho người dùng.
                  </p>
                </div>

                <div className="p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">8.3. Miễn trừ:</h3>
                  <p className="text-gray-600">
                    Vun Vén không chịu trách nhiệm về bất kỳ thiệt hại gián tiếp, hậu quả, đặc biệt hoặc 
                    mang tính trừng phạt nào, kể cả khi đã được cảnh báo về khả năng xảy ra thiệt hại đó.
                  </p>
                </div>
              </div>
            </section>

            {/* Mục 9 - Chấm dứt */}
            <section className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-pink-100 rounded-lg flex items-center justify-center">
                  <span className="text-pink-600 font-bold">🔚</span>
                </div>
                <h2 className="text-2xl font-bold text-gray-900">9. Chấm dứt tài khoản</h2>
              </div>
              
              <div className="space-y-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">9.1. Do người dùng:</h3>
                  <p className="text-gray-600">
                    Bạn có thể yêu cầu đóng tài khoản bất cứ lúc nào. Vui lòng rút hết số dư trước khi đóng tài khoản. 
                    Số dư còn lại sau khi đóng tài khoản sẽ bị hủy và không thể khôi phục.
                  </p>
                </div>

                <div className="p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">9.2. Do VunVen:</h3>
                  <p className="text-gray-600 mb-2">
                    Vun Vén có quyền đình chỉ hoặc chấm dứt tài khoản của bạn khi:
                  </p>
                  <ul className="list-disc list-inside text-gray-600 space-y-1">
                    <li>Vi phạm Điều khoản này</li>
                    <li>Có hành vi gian lận hoặc đáng ngờ</li>
                    <li>Tài khoản không hoạt động trong 12 tháng</li>
                    <li>Theo yêu cầu của cơ quan có thẩm quyền</li>
                    <li>VunVen ngừng cung cấp dịch vụ</li>
                  </ul>
                </div>

                <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                  <h3 className="font-semibold text-yellow-800 mb-2">9.3. Hệ quả của chấm dứt:</h3>
                  <ul className="list-disc list-inside text-gray-700 space-y-1">
                    <li>Số dư chưa rút có thể bị tịch thu nếu chấm dứt do vi phạm</li>
                    <li>Hạt gạo thưởng đang chờ duyệt sẽ bị hủy</li>
                    <li>Dữ liệu cá nhân sẽ được xử lý theo Chính sách Bảo mật</li>
                  </ul>
                </div>
              </div>
            </section>

            {/* Mục 10 - Thuế */}
            <section className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-cyan-100 rounded-lg flex items-center justify-center">
                  <span className="text-cyan-600 font-bold">📊</span>
                </div>
                <h2 className="text-2xl font-bold text-gray-900">10. Nghĩa vụ thuế</h2>
              </div>
              
              <p className="text-gray-600 mb-4">
                Bạn chịu trách nhiệm hoàn toàn về các nghĩa vụ thuế liên quan đến khoản hạt gạo thưởng nhận được 
                từ Vun Vén theo quy định pháp luật Việt Nam. Vun Vén có thể:
              </p>
              <ul className="list-disc list-inside text-gray-600 space-y-1">
                <li>Yêu cầu cung cấp thông tin thuế (mã số thuế cá nhân) khi cần thiết</li>
                <li>Khấu trừ thuế tại nguồn theo quy định pháp luật</li>
                <li>Báo cáo thu nhập của bạn cho cơ quan thuế theo yêu cầu</li>
              </ul>
            </section>

            {/* Mục 11 - Sở hữu trí tuệ */}
            <section className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                  <span className="text-amber-600 font-bold">©</span>
                </div>
                <h2 className="text-2xl font-bold text-gray-900">11. Quyền sở hữu trí tuệ</h2>
              </div>
              
              <p className="text-gray-600 mb-4">
                Tất cả nội dung trên Nền tảng bao gồm nhưng không giới hạn: logo, tên thương hiệu "VunVen", 
                thiết kế giao diện, mã nguồn, cơ sở dữ liệu đều thuộc quyền sở hữu của Vun Vén hoặc bên cấp phép. 
                Bạn không được:
              </p>
              <ul className="list-disc list-inside text-gray-600 space-y-1">
                <li>Sao chép, phân phối, sửa đổi nội dung mà không có sự cho phép</li>
                <li>Sử dụng thương hiệu VunVen cho mục đích cá nhân hoặc thương mại</li>
                <li>Đăng ký tên miền, tài khoản mạng xã hội chứa "VunVen" hoặc tương tự</li>
              </ul>
            </section>

            {/* Mục 12 - Thay đổi điều khoản */}
            <section className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-lime-100 rounded-lg flex items-center justify-center">
                  <span className="text-lime-600 font-bold">📝</span>
                </div>
                <h2 className="text-2xl font-bold text-gray-900">12. Thay đổi Điều khoản</h2>
              </div>
              
              <p className="text-gray-600 mb-4">
                Vun Vén có quyền sửa đổi Điều khoản này bất cứ lúc nào. Các thay đổi sẽ:
              </p>
              <ul className="list-disc list-inside text-gray-600 space-y-1">
                <li>Được thông báo qua email hoặc trên Nền tảng ít nhất 7 ngày trước khi có hiệu lực</li>
                <li>Có hiệu lực ngay khi được đăng tải đối với các điều khoản liên quan đến bảo mật và gian lận</li>
                <li>Việc tiếp tục sử dụng dịch vụ sau ngày có hiệu lực được coi là chấp nhận điều khoản mới</li>
              </ul>
            </section>

            {/* Mục 13 - Luật điều chỉnh */}
            <section className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-violet-100 rounded-lg flex items-center justify-center">
                  <Scale className="w-5 h-5 text-violet-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">13. Luật điều chỉnh và Giải quyết tranh chấp</h2>
              </div>
              
              <div className="space-y-4">
                <p className="text-gray-600">
                  Điều khoản này được điều chỉnh và giải thích theo <strong>pháp luật nước Cộng hòa Xã hội Chủ nghĩa Việt Nam</strong>.
                </p>
                
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">Quy trình giải quyết tranh chấp:</h3>
                  <ol className="list-decimal list-inside text-gray-600 space-y-1">
                    <li><strong>Thương lượng:</strong> Các bên thương lượng trực tiếp trong vòng 30 ngày</li>
                    <li><strong>Tòa án:</strong> Nếu không đạt được thỏa thuận, tranh chấp được giải quyết tại Tòa án nhân dân có thẩm quyền tại TP. Hồ Chí Minh</li>
                  </ol>
                </div>
              </div>
            </section>

            {/* Mục 14 - Liên hệ */}
            <section className="mb-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                  <Mail className="w-5 h-5 text-orange-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">14. Liên hệ</h2>
              </div>
              
              <div className="p-6 bg-gradient-to-r from-orange-50 to-red-50 rounded-xl border border-orange-200">
                <p className="text-gray-700">
                  <strong>Email:</strong> vanhoang.forwork@gmail.com
                </p>
              </div>
            </section>

            {/* Tóm tắt điều khoản quan trọng */}
            <div className="mt-8 p-6 bg-yellow-50 rounded-xl border-2 border-yellow-300">
              <h3 className="font-bold text-yellow-800 mb-4 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                Tóm tắt các điều khoản quan trọng
              </h3>
              <ul className="space-y-2 text-gray-700">
                <li>✓ Mỗi người chỉ được 1 tài khoản - vi phạm sẽ bị tịch thu toàn bộ</li>
                <li>✓ Mức hạt gạo thưởng có thể thay đổi bất cứ lúc nào</li>
                <li>✓ Hạt gạo thưởng không phải tài sản của bạn cho đến khi rút thành công</li>
                <li>✓ Phải bật cookies và mua qua liên kết Vun Vén mới được nhận hạt gạo</li>
                <li>✓ Số dư tài khoản không hoạt động 12 tháng sẽ bị tịch thu</li>
                <li>✓ Vun Vén không chịu trách nhiệm về sản phẩm của đối tác</li>
                <li>✓ Gian lận sẽ bị chấm dứt tài khoản và tịch thu số dư</li>
              </ul>
            </div>

            {/* Link đến chính sách bảo mật */}
            <div className="mt-6 text-center">
              <Link 
                href="/privacy" 
                className="text-orange-600 hover:text-orange-700 font-medium hover:underline"
              >
                ← Xem Chính sách Bảo mật
              </Link>
            </div>
          </FadeIn>
        </div>
      </div>
    </div>
  );
}
