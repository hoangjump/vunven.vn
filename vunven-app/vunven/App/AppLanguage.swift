import Foundation
import Observation

enum AppLanguage: String, CaseIterable, Identifiable {
    case vietnamese = "vi"
    case english = "en"

    var id: String { rawValue }
}

enum AppTextKey: String {
    case tabHome
    case tabVoucher
    case tabDeal
    case tabRewards
    case tabProfile

    case languageSection
    case languageTitle
    case languageSubtitle
    case languageVietnamese
    case languageEnglish

    case profileTitle
    case profileGuestTitle
    case profileGuestSubtitle
    case login
    case footerMadeInVietnam
    case logout
    case logoutConfirmTitle
    case logoutConfirmMessage
    case cancel

    case availableCoinBalance
    case withdraw
    case quickReferral
    case quickRank
    case quickNotifications
    case quickSupport

    case referralCode
    case share
    case personalInfoSection
    case edit
    case fullName
    case email
    case phone
    case notUpdated

    case bankAccountsSection
    case manage
    case noBankAccount
    case bankDefault

    case viewMemberRank
    case accountSection
    case security
    case securitySubtitle
    case notifications
    case notificationsSubtitle
    case supportCenter
    case supportSubtitle

    case securityTitle
    case telegramLinked
    case telegramNotLinked
    case telegramOpenBot
    case telegramOpenForLink
    case telegramCheckingStatus
    case telegramAutoSyncing
    case telegramManualGuide
    case telegramCodePlaceholder
    case telegramConfirmCode
    case telegramUnlink

    case otpWithdrawTitle
    case otpNeedTelegram
    case otpEnabledDescription
    case otpDisabledDescription
    case otpUpdating

    case statusNoteTitle
    case statusNoteLine1
    case statusNoteLine2

    case unlinkTelegramTitle
    case unlinkTelegramConfirm
    case unlinkTelegramMessage
    case no

    case disableOtpTitle
    case disableOtpDescription
    case disableOtpCodeLabel
    case disableOtpPlaceholder
    case disableOtpNote
    case disableOtpButton
    case confirmTitle
    case close
    case codeMismatch
}

@Observable
final class AppLanguageManager {
    private let storageKey = "app.selected_language"
    var selectedLanguage: AppLanguage {
        didSet {
            UserDefaults.standard.set(selectedLanguage.rawValue, forKey: storageKey)
        }
    }

    init() {
        if let raw = UserDefaults.standard.string(forKey: storageKey),
           let language = AppLanguage(rawValue: raw) {
            self.selectedLanguage = language
        } else {
            self.selectedLanguage = .vietnamese
        }
    }

    func text(_ key: AppTextKey) -> String {
        switch selectedLanguage {
        case .vietnamese:
            return Self.vi[key] ?? key.rawValue
        case .english:
            return Self.en[key] ?? key.rawValue
        }
    }

    func setLanguage(_ language: AppLanguage) {
        selectedLanguage = language
    }

    func rankSummary(rankName: String, totalOrders: Int) -> String {
        switch selectedLanguage {
        case .vietnamese:
            return "\(rankName) • \(totalOrders) đơn"
        case .english:
            return "\(rankName) • \(totalOrders) orders"
        }
    }
}

private extension AppLanguageManager {
    static let vi: [AppTextKey: String] = [
        .tabHome: "Trang chủ",
        .tabVoucher: "Voucher",
        .tabDeal: "Deal",
        .tabRewards: "Đổi quà",
        .tabProfile: "Cá nhân",

        .languageSection: "NGÔN NGỮ",
        .languageTitle: "Ngôn ngữ",
        .languageSubtitle: "Chọn ngôn ngữ hiển thị cho ứng dụng",
        .languageVietnamese: "Tiếng Việt",
        .languageEnglish: "English",

        .profileTitle: "Cá nhân",
        .profileGuestTitle: "Đăng nhập để quản lý tài khoản",
        .profileGuestSubtitle: "Xem hạt gạo, đổi thưởng, giới thiệu bạn bè",
        .login: "Đăng nhập",
        .footerMadeInVietnam: "\(Config.appName) v1.0.0 • Made with ♥ in Vietnam",
        .logout: "Đăng xuất",
        .logoutConfirmTitle: "Đăng xuất",
        .logoutConfirmMessage: "Bạn có chắc muốn đăng xuất không?",
        .cancel: "Hủy",

        .availableCoinBalance: "Hạt gạo khả dụng",
        .withdraw: "Đổi thưởng",
        .quickReferral: "Giới thiệu",
        .quickRank: "Hạng",
        .quickNotifications: "Thông báo",
        .quickSupport: "Hỗ trợ",

        .referralCode: "MÃ GIỚI THIỆU",
        .share: "Chia sẻ",
        .personalInfoSection: "THÔNG TIN CÁ NHÂN",
        .edit: "Chỉnh sửa",
        .fullName: "Họ và tên",
        .email: "Email",
        .phone: "Số điện thoại",
        .notUpdated: "Chưa cập nhật",

        .bankAccountsSection: "TÀI KHOẢN NGÂN HÀNG",
        .manage: "Quản lý",
        .noBankAccount: "Chưa có tài khoản ngân hàng",
        .bankDefault: "Mặc định",

        .viewMemberRank: "Xem hạng thành viên",
        .accountSection: "TÀI KHOẢN",
        .security: "Bảo mật",
        .securitySubtitle: "OTP đổi thưởng & Telegram",
        .notifications: "Thông báo",
        .notificationsSubtitle: "Quản lý thông báo",
        .supportCenter: "Trung tâm hỗ trợ",
        .supportSubtitle: "Tạo ticket & theo dõi hỗ trợ",

        .securityTitle: "Bảo mật",
        .telegramLinked: "Đã liên kết Telegram",
        .telegramNotLinked: "Chưa liên kết Telegram",
        .telegramOpenBot: "Mở Bot Telegram",
        .telegramOpenForLink: "Mở Telegram Để Liên Kết",
        .telegramCheckingStatus: "Đang kiểm tra trạng thái Telegram...",
        .telegramAutoSyncing: "Đang tự động đồng bộ liên kết Telegram...",
        .telegramManualGuide: "Sau khi mở bot, lấy mã liên kết rồi nhập vào đây để hoàn tất trên app.",
        .telegramCodePlaceholder: "Nhập mã liên kết, ví dụ ABC123",
        .telegramConfirmCode: "Xác Nhận Mã Liên Kết",
        .telegramUnlink: "Hủy Liên Kết Telegram",

        .otpWithdrawTitle: "OTP đổi thưởng",
        .otpNeedTelegram: "Bạn cần liên kết Telegram trước khi bật OTP cho đổi thưởng.",
        .otpEnabledDescription: "OTP đổi thưởng đang bật. Mỗi lần đổi thưởng app sẽ yêu cầu nhập mã OTP từ Telegram.",
        .otpDisabledDescription: "OTP đổi thưởng đang tắt. Bạn có thể bật bất cứ lúc nào.",
        .otpUpdating: "Đang cập nhật OTP đổi thưởng...",

        .statusNoteTitle: "Lưu ý",
        .statusNoteLine1: "Trạng thái liên kết Telegram và trạng thái OTP được lấy từ `GET /telegram-bot/status`.",
        .statusNoteLine2: "Sau mỗi thao tác liên kết, bật/tắt OTP hoặc hủy liên kết, app sẽ tự refresh lại trạng thái.",

        .unlinkTelegramTitle: "Hủy liên kết Telegram?",
        .unlinkTelegramConfirm: "Hủy liên kết",
        .unlinkTelegramMessage: "Sau khi hủy liên kết, OTP đổi thưởng cũng sẽ bị tắt.",
        .no: "Không",

        .disableOtpTitle: "Xác nhận tắt OTP",
        .disableOtpDescription: "Để tránh tắt nhầm OTP đổi thưởng, vui lòng nhập lại mã xác nhận bên dưới rồi tiếp tục.",
        .disableOtpCodeLabel: "Mã xác nhận",
        .disableOtpPlaceholder: "Nhập lại mã xác nhận",
        .disableOtpNote: "Lưu ý: đây là bước xác nhận trên app để tránh thao tác nhầm. Sau khi xác nhận, app mới gửi yêu cầu tắt OTP lên server.",
        .disableOtpButton: "Tắt OTP",
        .confirmTitle: "Xác nhận",
        .close: "Đóng",
        .codeMismatch: "Mã xác nhận không khớp. Vui lòng kiểm tra lại."
    ]

    static let en: [AppTextKey: String] = [
        .tabHome: "Home",
        .tabVoucher: "Voucher",
        .tabDeal: "Deals",
        .tabRewards: "Rewards",
        .tabProfile: "Profile",

        .languageSection: "LANGUAGE",
        .languageTitle: "Language",
        .languageSubtitle: "Choose the display language for the app",
        .languageVietnamese: "Tiếng Việt",
        .languageEnglish: "English",

        .profileTitle: "Profile",
        .profileGuestTitle: "Sign in to manage your account",
        .profileGuestSubtitle: "View balance, withdraw, and invite friends",
        .login: "Sign In",
        .footerMadeInVietnam: "\(Config.appName) v1.0.0 • Made with ♥ in Vietnam",
        .logout: "Sign Out",
        .logoutConfirmTitle: "Sign Out",
        .logoutConfirmMessage: "Are you sure you want to sign out?",
        .cancel: "Cancel",

        .availableCoinBalance: "Available Points",
        .withdraw: "Redeem",
        .quickReferral: "Referral",
        .quickRank: "Rank",
        .quickNotifications: "Notifications",
        .quickSupport: "Support",

        .referralCode: "REFERRAL CODE",
        .share: "Share",
        .personalInfoSection: "PERSONAL INFO",
        .edit: "Edit",
        .fullName: "Full Name",
        .email: "Email",
        .phone: "Phone",
        .notUpdated: "Not updated",

        .bankAccountsSection: "BANK ACCOUNTS",
        .manage: "Manage",
        .noBankAccount: "No bank account added yet",
        .bankDefault: "Default",

        .viewMemberRank: "View member rank",
        .accountSection: "ACCOUNT",
        .security: "Security",
        .securitySubtitle: "Withdrawal OTP & Telegram",
        .notifications: "Notifications",
        .notificationsSubtitle: "Manage notifications",
        .supportCenter: "Support Center",
        .supportSubtitle: "Create tickets and track support",

        .securityTitle: "Security",
        .telegramLinked: "Telegram linked",
        .telegramNotLinked: "Telegram not linked",
        .telegramOpenBot: "Open Telegram Bot",
        .telegramOpenForLink: "Open Telegram to Link",
        .telegramCheckingStatus: "Checking Telegram status...",
        .telegramAutoSyncing: "Syncing Telegram link automatically...",
        .telegramManualGuide: "Open the bot, get the verification code, then enter it here to finish inside the app.",
        .telegramCodePlaceholder: "Enter verification code, e.g. ABC123",
        .telegramConfirmCode: "Confirm Verification Code",
        .telegramUnlink: "Unlink Telegram",

        .otpWithdrawTitle: "Withdrawal OTP",
        .otpNeedTelegram: "You need to link Telegram before enabling withdrawal OTP.",
        .otpEnabledDescription: "Withdrawal OTP is enabled. The app will ask for a Telegram OTP each time you withdraw.",
        .otpDisabledDescription: "Withdrawal OTP is disabled. You can enable it at any time.",
        .otpUpdating: "Updating withdrawal OTP...",

        .statusNoteTitle: "Notes",
        .statusNoteLine1: "Telegram link status and OTP status are read from `GET /telegram-bot/status`.",
        .statusNoteLine2: "After linking, toggling OTP, or unlinking Telegram, the app refreshes status automatically.",

        .unlinkTelegramTitle: "Unlink Telegram?",
        .unlinkTelegramConfirm: "Unlink",
        .unlinkTelegramMessage: "When Telegram is unlinked, withdrawal OTP will also be turned off.",
        .no: "No",

        .disableOtpTitle: "Confirm OTP Disable",
        .disableOtpDescription: "To avoid disabling withdrawal OTP by mistake, re-enter the confirmation code below before continuing.",
        .disableOtpCodeLabel: "Confirmation code",
        .disableOtpPlaceholder: "Re-enter confirmation code",
        .disableOtpNote: "This confirmation step happens inside the app to avoid mistakes. Only after confirmation will the app send the disable request to the server.",
        .disableOtpButton: "Disable OTP",
        .confirmTitle: "Confirm",
        .close: "Close",
        .codeMismatch: "Confirmation code does not match. Please try again."
    ]
}
