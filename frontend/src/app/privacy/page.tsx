import type { Metadata } from 'next';
import { Lock, Eye, Database, Bell, UserCheck, FileText, Mail } from 'lucide-react';
import Link from 'next/link';
import { FadeIn } from '@/components/fade-in';

export const metadata: Metadata = {
  title: 'Chính Sách Bảo Mật - Vun Vén | Bảo Vệ Thông Tin Người Dùng',
  description: 'Chính sách bảo mật thông tin cá nhân của Vun Vén. Cam kết bảo vệ dữ liệu người dùng, không chia sẻ thông tin cho bên thứ ba.',
  keywords: [
    'chính sách bảo mật Vun Vén',
    'bảo vệ thông tin cá nhân',
    'privacy policy vunven',
    'bảo mật dữ liệu',
  ],
  openGraph: {
    title: 'Chính Sách Bảo Mật | Vun Vén',
    description: 'Cam kết bảo vệ thông tin cá nhân người dùng Vun Vén.',
    url: 'https://vunven.vn/privacy',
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
    canonical: 'https://vunven.vn/privacy',
  },
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="border-b border-gray-100 bg-white py-10 md:py-14">
        <div className="container mx-auto px-4">
          <FadeIn className="mx-auto max-w-4xl">
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-orange-600">
              Chính sách
            </p>
            <h1 className="text-4xl font-bold text-gray-950 md:text-5xl">
              Chính sách Bảo mật
            </h1>
            <p className="mt-4 max-w-2xl text-lg leading-8 text-gray-600">
              Cách Vun Vén thu thập, dùng và bảo vệ thông tin khi bạn dùng website hoặc ứng dụng.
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
                Chính sách này giải thích các loại dữ liệu Vun Vén có thể xử lý khi bạn dùng website,
                ứng dụng hoặc các công cụ liên quan. Chúng tôi xây dựng chính sách dựa trên quy định
                hiện hành của Việt Nam, bao gồm <strong>Nghị định 13/2023/NĐ-CP</strong> về bảo vệ dữ liệu cá nhân
                và <strong> Luật An ninh mạng 2018</strong>.
              </p>
            </div>

            <section className="mb-10 rounded-xl border border-gray-200 bg-white p-5">
              <div className="mb-4">
                <h2 className="text-2xl font-bold text-gray-900">Nhóm thông tin có thể được thu thập</h2>
              </div>
              <p className="text-gray-700 leading-relaxed mb-4">
                Tùy tính năng bạn sử dụng, Vun Vén có thể ghi nhận một số nhóm thông tin dưới đây để vận hành tài khoản, xử lý hạt gạo thưởng, hỗ trợ người dùng và giảm gian lận:
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-2">
                <li>Thông tin tài khoản: email, số điện thoại, họ tên, ảnh đại diện và mã giới thiệu nếu có.</li>
                <li>Hạt gạo thưởng và đổi thưởng: đơn hàng, yêu cầu tra soát, lịch sử cashback, thông tin ngân hàng và yêu cầu đổi thưởng.</li>
                <li>Nội dung bạn tạo: bài viết, bình luận, tin nhắn, ticket hỗ trợ, hình ảnh hoặc tệp đính kèm.</li>
                <li>Thiết bị và định danh kỹ thuật: userId, tài khoản OAuth, token thông báo đẩy, thiết bị, hệ điều hành và phiên bản app.</li>
                <li>Dữ liệu sử dụng: lượt bấm link, nguồn tracking, tương tác với deal/campaign, IP, user-agent và lịch sử đăng nhập.</li>
                <li>Dữ liệu vận hành: log lỗi, log bảo mật, sự kiện chống lạm dụng, IP bị chặn hoặc được cho phép.</li>
              </ul>
              <p className="text-gray-700 leading-relaxed mt-4">
                Vun Vén không lưu mật khẩu dạng thô và không hiển thị token/secret gốc trong công cụ quản trị. Các thông tin nhạy cảm như tài khoản ngân hàng hoặc token thiết bị được che bớt khi không cần xem đầy đủ.
              </p>
            </section>

            {/* Mục 1 */}
            <section className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                  <Database className="w-5 h-5 text-red-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">1. Dữ liệu cá nhân chúng tôi thu thập</h2>
              </div>
              
              <p className="text-gray-600 mb-4">
                Theo Điều 2, Nghị định 13/2023/NĐ-CP, "Dữ liệu cá nhân" là thông tin dưới dạng ký hiệu, 
                chữ viết, chữ số, hình ảnh, âm thanh hoặc dạng tương tự gắn liền với một con người cụ thể. 
                Chúng tôi thu thập các loại dữ liệu sau:
              </p>

              <div className="space-y-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">1.1. Dữ liệu cá nhân cơ bản:</h3>
                  <ul className="list-disc list-inside text-gray-600 space-y-1">
                    <li>Họ và tên đầy đủ theo giấy tờ tùy thân</li>
                    <li>Địa chỉ email và số điện thoại di động</li>
                    <li>Ngày tháng năm sinh</li>
                    <li>Giới tính</li>
                    <li>Địa chỉ thường trú (nếu cần cho mục đích thanh toán)</li>
                  </ul>
                </div>

                <div className="p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">1.2. Dữ liệu tài chính:</h3>
                  <ul className="list-disc list-inside text-gray-600 space-y-1">
                    <li>Thông tin tài khoản ngân hàng (số tài khoản, tên ngân hàng, chi nhánh)</li>
                    <li>Lịch sử giao dịch hạt gạo thưởng và đổi thưởng trên nền tảng</li>
                    <li>Số dư tài khoản Vun Vén</li>
                  </ul>
                </div>

                <div className="p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">1.3. Dữ liệu kỹ thuật:</h3>
                  <ul className="list-disc list-inside text-gray-600 space-y-1">
                    <li>Địa chỉ IP, loại trình duyệt, hệ điều hành</li>
                    <li>Cookies và các công nghệ theo dõi tương tự</li>
                    <li>Thông tin thiết bị (device ID, model, phiên bản OS)</li>
                    <li>Dữ liệu nhấp chuột (click tracking) để ghi nhận hạt gạo thưởng</li>
                    <li>Thời gian truy cập, trang đã xem, hành vi sử dụng</li>
                  </ul>
                </div>

                <div className="p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">1.4. Dữ liệu từ bên thứ ba:</h3>
                  <ul className="list-disc list-inside text-gray-600 space-y-1">
                    <li>Thông tin từ tài khoản mạng xã hội (Facebook, Google) khi đăng nhập</li>
                    <li>Dữ liệu giao dịch từ đối tác thương nhân</li>
                    <li>Thông tin xác minh danh tính từ đơn vị cung cấp dịch vụ KYC</li>
                  </ul>
                </div>
              </div>
            </section>

            {/* Mục 2 */}
            <section className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Eye className="w-5 h-5 text-blue-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">2. Mục đích xử lý dữ liệu</h2>
              </div>
              
              <p className="text-gray-600 mb-4">
                Theo Điều 3, Nghị định 13/2023/NĐ-CP, chúng tôi chỉ xử lý dữ liệu cá nhân cho các mục đích 
                sau đây và đã được bạn đồng ý:
              </p>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="p-4 border border-gray-200 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">Quản lý dịch vụ:</h3>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li>• Tạo và quản lý tài khoản người dùng</li>
                    <li>• Theo dõi và ghi nhận hạt gạo thưởng từ giao dịch</li>
                    <li>• Xử lý yêu cầu đổi thưởng về tài khoản ngân hàng</li>
                    <li>• Cung cấp hỗ trợ khách hàng</li>
                  </ul>
                </div>

                <div className="p-4 border border-gray-200 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">Cải thiện dịch vụ:</h3>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li>• Phân tích hành vi người dùng để tối ưu trải nghiệm</li>
                    <li>• Phát triển tính năng và sản phẩm mới</li>
                    <li>• Cá nhân hóa nội dung và ưu đãi</li>
                    <li>• Nghiên cứu thị trường</li>
                  </ul>
                </div>

                <div className="p-4 border border-gray-200 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">Marketing & Truyền thông:</h3>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li>• Gửi thông báo về ưu đãi, khuyến mãi</li>
                    <li>• Email marketing (có thể từ chối bất cứ lúc nào)</li>
                    <li>• Thông báo đẩy (push notification)</li>
                    <li>• Quảng cáo có nhắm mục tiêu</li>
                  </ul>
                </div>

                <div className="p-4 border border-gray-200 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">Bảo mật & Tuân thủ:</h3>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li>• Phát hiện và ngăn chặn gian lận</li>
                    <li>• Xác minh danh tính người dùng</li>
                    <li>• Tuân thủ nghĩa vụ pháp lý và thuế</li>
                    <li>• Hợp tác với cơ quan có thẩm quyền khi được yêu cầu</li>
                  </ul>
                </div>
              </div>
            </section>

            {/* Mục 3 */}
            <section className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <Lock className="w-5 h-5 text-green-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">3. Biện pháp bảo mật</h2>
              </div>
              
              <p className="text-gray-600 mb-4">
                Theo Điều 26, Nghị định 13/2023/NĐ-CP, chúng tôi áp dụng các biện pháp kỹ thuật và tổ chức 
                phù hợp để bảo vệ dữ liệu cá nhân:
              </p>

              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3 bg-green-50 rounded-lg">
                  <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-xs">✓</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-900">Mã hóa SSL/TLS 256-bit:</span>
                    <span className="text-gray-600"> Tất cả dữ liệu truyền tải được mã hóa theo tiêu chuẩn ngành</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-green-50 rounded-lg">
                  <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-xs">✓</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-900">Mã hóa mật khẩu bcrypt:</span>
                    <span className="text-gray-600"> Mật khẩu không được lưu dưới dạng văn bản thuần</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-green-50 rounded-lg">
                  <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-xs">✓</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-900">Hệ thống tường lửa đa lớp:</span>
                    <span className="text-gray-600"> Bảo vệ máy chủ khỏi các cuộc tấn công mạng</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-green-50 rounded-lg">
                  <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-xs">✓</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-900">Kiểm soát truy cập:</span>
                    <span className="text-gray-600"> Chỉ nhân viên có thẩm quyền mới được truy cập dữ liệu</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-green-50 rounded-lg">
                  <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-xs">✓</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-900">Giám sát 24/7:</span>
                    <span className="text-gray-600"> Hệ thống phát hiện xâm nhập và cảnh báo tự động</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-green-50 rounded-lg">
                  <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-xs">✓</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-900">Sao lưu dữ liệu định kỳ:</span>
                    <span className="text-gray-600"> Đảm bảo khôi phục dữ liệu trong trường hợp sự cố</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Mục 4 */}
            <section className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Bell className="w-5 h-5 text-purple-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">4. Chia sẻ dữ liệu với bên thứ ba</h2>
              </div>
              
              <p className="text-gray-600 mb-4">
                <strong>Chúng tôi không bán dữ liệu cá nhân của bạn.</strong> Tuy nhiên, để cung cấp dịch vụ, 
                chúng tôi có thể chia sẻ dữ liệu trong các trường hợp sau:
              </p>

              <div className="space-y-4">
                <div className="p-4 border-l-4 border-orange-500 bg-orange-50">
                  <h3 className="font-semibold text-gray-900 mb-2">Đối tác thương nhân:</h3>
                  <p className="text-gray-600 text-sm">
                    Chia sẻ mã đơn hàng, thông tin giao dịch để xác nhận và ghi nhận hạt gạo thưởng. 
                    Không chia sẻ thông tin cá nhân nhạy cảm như số tài khoản ngân hàng.
                  </p>
                </div>

                <div className="p-4 border-l-4 border-blue-500 bg-blue-50">
                  <h3 className="font-semibold text-gray-900 mb-2">Đối tác thanh toán:</h3>
                  <p className="text-gray-600 text-sm">
                    Ngân hàng và cổng thanh toán để xử lý yêu cầu đổi thưởng của bạn. 
                    Được mã hóa và tuân thủ tiêu chuẩn PCI DSS.
                  </p>
                </div>

                <div className="p-4 border-l-4 border-green-500 bg-green-50">
                  <h3 className="font-semibold text-gray-900 mb-2">Nhà cung cấp dịch vụ:</h3>
                  <p className="text-gray-600 text-sm">
                    Hosting, phân tích dữ liệu, email marketing. Các bên này bị ràng buộc bởi 
                    thỏa thuận bảo mật và chỉ được sử dụng dữ liệu cho mục đích cung cấp dịch vụ cho VunVen.
                  </p>
                </div>

                <div className="p-4 border-l-4 border-red-500 bg-red-50">
                  <h3 className="font-semibold text-gray-900 mb-2">Cơ quan có thẩm quyền:</h3>
                  <p className="text-gray-600 text-sm">
                    Theo yêu cầu của cơ quan nhà nước có thẩm quyền theo quy định pháp luật, 
                    bao gồm cơ quan thuế, công an, tòa án khi có lệnh/quyết định hợp pháp.
                  </p>
                </div>
              </div>
            </section>

            {/* Mục 5 */}
            <section className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <FileText className="w-5 h-5 text-yellow-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">5. Cookies và công nghệ theo dõi</h2>
              </div>
              
              <p className="text-gray-600 mb-4">
                Cookies là tệp dữ liệu nhỏ được lưu trên thiết bị của bạn. Chúng tôi sử dụng cookies để:
              </p>

              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="border border-gray-300 px-4 py-2 text-left">Loại Cookie</th>
                      <th className="border border-gray-300 px-4 py-2 text-left">Mục đích</th>
                      <th className="border border-gray-300 px-4 py-2 text-left">Thời hạn</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-gray-300 px-4 py-2 font-medium">Thiết yếu</td>
                      <td className="border border-gray-300 px-4 py-2">Duy trì phiên đăng nhập, bảo mật</td>
                      <td className="border border-gray-300 px-4 py-2">Phiên làm việc</td>
                    </tr>
                    <tr className="bg-gray-50">
                      <td className="border border-gray-300 px-4 py-2 font-medium">Theo dõi giao dịch</td>
                      <td className="border border-gray-300 px-4 py-2">Ghi nhận nhấp chuột và hạt gạo thưởng</td>
                      <td className="border border-gray-300 px-4 py-2">30 ngày</td>
                    </tr>
                    <tr>
                      <td className="border border-gray-300 px-4 py-2 font-medium">Phân tích</td>
                      <td className="border border-gray-300 px-4 py-2">Google Analytics, thống kê truy cập</td>
                      <td className="border border-gray-300 px-4 py-2">2 năm</td>
                    </tr>
                    <tr className="bg-gray-50">
                      <td className="border border-gray-300 px-4 py-2 font-medium">Quảng cáo</td>
                      <td className="border border-gray-300 px-4 py-2">Facebook Pixel, quảng cáo nhắm mục tiêu</td>
                      <td className="border border-gray-300 px-4 py-2">90 ngày</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="mt-4 p-4 bg-yellow-50 rounded-lg">
                <p className="text-sm text-gray-700">
                  <strong>⚠️ Lưu ý quan trọng:</strong> Việc tắt cookies có thể khiến chúng tôi không thể 
                  theo dõi giao dịch của bạn và <strong>bạn sẽ không nhận được nhận hạt gạo</strong> từ các đơn hàng. 
                  Vui lòng bật cookies khi sử dụng Vun Vén để đảm bảo hạt gạo thưởng được ghi nhận.
                </p>
              </div>
            </section>

            {/* Mục 6 */}
            <section className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center">
                  <UserCheck className="w-5 h-5 text-teal-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">6. Quyền của chủ thể dữ liệu</h2>
              </div>
              
              <p className="text-gray-600 mb-4">
                Theo Điều 9, Nghị định 13/2023/NĐ-CP, bạn có các quyền sau đối với dữ liệu cá nhân của mình:
              </p>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="p-4 border border-gray-200 rounded-lg hover:border-orange-300 transition-colors">
                  <h3 className="font-semibold text-gray-900 mb-2">🔍 Quyền được biết</h3>
                  <p className="text-sm text-gray-600">
                    Được biết về việc xử lý dữ liệu cá nhân của mình, trừ trường hợp pháp luật có quy định khác.
                  </p>
                </div>

                <div className="p-4 border border-gray-200 rounded-lg hover:border-orange-300 transition-colors">
                  <h3 className="font-semibold text-gray-900 mb-2">✅ Quyền đồng ý</h3>
                  <p className="text-sm text-gray-600">
                    Đồng ý hoặc không đồng ý cho phép xử lý dữ liệu cá nhân, trừ trường hợp pháp luật có quy định khác.
                  </p>
                </div>

                <div className="p-4 border border-gray-200 rounded-lg hover:border-orange-300 transition-colors">
                  <h3 className="font-semibold text-gray-900 mb-2">📂 Quyền truy cập</h3>
                  <p className="text-sm text-gray-600">
                    Truy cập để xem, chỉnh sửa dữ liệu cá nhân của mình đang được lưu trữ.
                  </p>
                </div>

                <div className="p-4 border border-gray-200 rounded-lg hover:border-orange-300 transition-colors">
                  <h3 className="font-semibold text-gray-900 mb-2">🚫 Quyền rút lại đồng ý</h3>
                  <p className="text-sm text-gray-600">
                    Rút lại sự đồng ý bất cứ lúc nào. Việc rút lại không ảnh hưởng đến tính hợp pháp của việc xử lý trước đó.
                  </p>
                </div>

                <div className="p-4 border border-gray-200 rounded-lg hover:border-orange-300 transition-colors">
                  <h3 className="font-semibold text-gray-900 mb-2">🗑️ Quyền xóa dữ liệu</h3>
                  <p className="text-sm text-gray-600">
                    Yêu cầu xóa dữ liệu cá nhân trong các trường hợp theo quy định của pháp luật.
                  </p>
                </div>

                <div className="p-4 border border-gray-200 rounded-lg hover:border-orange-300 transition-colors">
                  <h3 className="font-semibold text-gray-900 mb-2">⏸️ Quyền hạn chế xử lý</h3>
                  <p className="text-sm text-gray-600">
                    Yêu cầu hạn chế xử lý dữ liệu cá nhân của mình trong một số trường hợp.
                  </p>
                </div>

                <div className="p-4 border border-gray-200 rounded-lg hover:border-orange-300 transition-colors">
                  <h3 className="font-semibold text-gray-900 mb-2">📤 Quyền cung cấp dữ liệu</h3>
                  <p className="text-sm text-gray-600">
                    Yêu cầu cung cấp cho mình dữ liệu cá nhân đã cung cấp theo định dạng phù hợp.
                  </p>
                </div>

                <div className="p-4 border border-gray-200 rounded-lg hover:border-orange-300 transition-colors">
                  <h3 className="font-semibold text-gray-900 mb-2">⚖️ Quyền khiếu nại</h3>
                  <p className="text-sm text-gray-600">
                    Khiếu nại, tố cáo hoặc khởi kiện theo quy định của pháp luật về bảo vệ dữ liệu cá nhân.
                  </p>
                </div>
              </div>

              <div className="mt-4 p-4 bg-red-50 rounded-lg border border-red-200">
                <p className="text-sm text-gray-700">
                  <strong>⚠️ Lưu ý:</strong> Việc yêu cầu xóa dữ liệu hoặc rút lại đồng ý có thể dẫn đến việc 
                  chúng tôi không thể tiếp tục cung cấp dịch vụ và <strong>số dư hạt gạo thưởng chưa rút có thể bị mất</strong>. 
                  Vui lòng rút hết số dư trước khi yêu cầu xóa tài khoản.
                </p>
              </div>
            </section>

            {/* Mục 7 */}
            <section className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center">
                  <span className="text-indigo-600 font-bold">⏱️</span>
                </div>
                <h2 className="text-2xl font-bold text-gray-900">7. Thời hạn lưu trữ dữ liệu</h2>
              </div>
              
              <p className="text-gray-600 mb-4">
                Chúng tôi lưu trữ dữ liệu cá nhân theo các nguyên tắc sau:
              </p>

              <ul className="space-y-2 text-gray-600">
                <li className="flex items-start gap-2">
                  <span className="text-orange-500 mt-1">•</span>
                  <span><strong>Dữ liệu tài khoản:</strong> Trong suốt thời gian tài khoản còn hoạt động và 5 năm sau khi đóng tài khoản (theo quy định kế toán)</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-orange-500 mt-1">•</span>
                  <span><strong>Dữ liệu giao dịch:</strong> 10 năm theo quy định của Luật Kế toán 2015</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-orange-500 mt-1">•</span>
                  <span><strong>Dữ liệu marketing:</strong> Cho đến khi bạn từ chối nhận thông tin</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-orange-500 mt-1">•</span>
                  <span><strong>Dữ liệu kỹ thuật:</strong> 2 năm hoặc theo thời hạn cookies</span>
                </li>
              </ul>
            </section>

            {/* Mục 8 */}
            <section className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-pink-100 rounded-lg flex items-center justify-center">
                  <span className="text-pink-600 font-bold">🌏</span>
                </div>
                <h2 className="text-2xl font-bold text-gray-900">8. Chuyển giao dữ liệu ra nước ngoài</h2>
              </div>
              
              <p className="text-gray-600 mb-4">
                Theo Điều 25, Nghị định 13/2023/NĐ-CP, việc chuyển dữ liệu cá nhân ra nước ngoài chỉ được 
                thực hiện khi đáp ứng các điều kiện sau:
              </p>

              <ul className="space-y-2 text-gray-600">
                <li className="flex items-start gap-2">
                  <span className="text-green-500 mt-1">✓</span>
                  <span>Có sự đồng ý của chủ thể dữ liệu</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-500 mt-1">✓</span>
                  <span>Quốc gia tiếp nhận có mức độ bảo vệ dữ liệu tương đương hoặc cao hơn Việt Nam</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-500 mt-1">✓</span>
                  <span>Có các biện pháp bảo vệ dữ liệu phù hợp (hợp đồng mẫu, quy tắc nội bộ)</span>
                </li>
              </ul>

              <p className="text-gray-600 mt-4">
                Một số dữ liệu có thể được lưu trữ trên máy chủ đặt tại Singapore và Hoa Kỳ 
                (Amazon Web Services, Google Cloud Platform) với các biện pháp bảo vệ theo tiêu chuẩn quốc tế.
              </p>
            </section>

            {/* Mục 9 */}
            <section className="mb-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-cyan-100 rounded-lg flex items-center justify-center">
                  <span className="text-cyan-600 font-bold">📝</span>
                </div>
                <h2 className="text-2xl font-bold text-gray-900">9. Thay đổi chính sách</h2>
              </div>
              
              <p className="text-gray-600 mb-4">
                Chúng tôi có thể cập nhật Chính sách Bảo mật này để phản ánh các thay đổi trong hoạt động 
                kinh doanh hoặc yêu cầu pháp lý. Khi có thay đổi quan trọng:
              </p>

              <ul className="space-y-2 text-gray-600">
                <li className="flex items-start gap-2">
                  <span className="text-orange-500 mt-1">•</span>
                  <span>Chúng tôi sẽ thông báo qua email hoặc thông báo trên website ít nhất 7 ngày trước khi có hiệu lực</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-orange-500 mt-1">•</span>
                  <span>Phiên bản cập nhật sẽ được đăng tải trên trang này với ngày có hiệu lực mới</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-orange-500 mt-1">•</span>
                  <span>Việc tiếp tục sử dụng dịch vụ sau ngày có hiệu lực được coi là chấp nhận chính sách mới</span>
                </li>
              </ul>
            </section>

            {/* Mục 10 - Liên hệ */}
            <section className="mb-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                  <Mail className="w-5 h-5 text-orange-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">10. Liên hệ</h2>
              </div>
              
              <p className="text-gray-600 mb-4">
                Nếu bạn có câu hỏi hoặc yêu cầu liên quan đến dữ liệu cá nhân, vui lòng liên hệ:
              </p>

              <div className="p-6 bg-gradient-to-r from-orange-50 to-red-50 rounded-xl border border-orange-200">
                <p className="text-gray-700">
                  <strong>Email:</strong> vanhoang.forwork@gmail.com
                </p>
              </div>
            </section>

            {/* Luật điều chỉnh */}
            <div className="mt-8 pt-8 border-t border-gray-200">
              <h3 className="font-bold text-gray-900 mb-3">Luật điều chỉnh</h3>
              <p className="text-sm text-gray-600">
                Chính sách Bảo mật này được điều chỉnh và giải thích theo pháp luật Việt Nam, bao gồm 
                Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân, Luật An ninh mạng 2018, và các văn bản 
                pháp luật liên quan. Mọi tranh chấp phát sinh sẽ được giải quyết tại Tòa án nhân dân có 
                thẩm quyền tại Việt Nam.
              </p>
            </div>

            {/* Link đến điều khoản */}
            <div className="mt-6 text-center">
              <Link 
                href="/terms" 
                className="text-orange-600 hover:text-orange-700 font-medium hover:underline"
              >
                Xem Điều khoản sử dụng →
              </Link>
            </div>
          </FadeIn>
        </div>
      </div>
    </div>
  );
}
