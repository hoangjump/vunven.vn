import SwiftUI

@Observable
@MainActor
final class SecuritySettingsViewModel {
    static let telegramBotUsername = "anhquangia_vunven_bot"

    var isLoadingStatus = false
    var isVerifying = false
    var isUpdatingOtp = false
    var isUnlinking = false
    var isTelegramLinked = false
    var withdrawalOtpEnabled = false
    var linkedName: String?
    var linkedEmail: String?
    var verificationCode = ""
    var error: String?
    var successMessage: String?
    var incomingLinkMessage: String?
    var incomingLinkToken: String?
    var isAutoLinkingFromDeepLink = false
    private var lastAutoVerifiedToken: String?

    private let telegramService = TelegramBotService()
    private var currentLanguage: AppLanguage {
        if let raw = UserDefaults.standard.string(forKey: "app.selected_language"),
           let language = AppLanguage(rawValue: raw) {
            return language
        }
        return .vietnamese
    }

    var normalizedVerificationCode: String {
        verificationCode.trimmingCharacters(in: .whitespacesAndNewlines).uppercased()
    }

    var canSubmitVerificationCode: Bool {
        !normalizedVerificationCode.isEmpty && !isVerifying
    }

    func telegramStatusTitle(_ languageManager: AppLanguageManager) -> String {
        isTelegramLinked ? languageManager.text(.telegramLinked) : languageManager.text(.telegramNotLinked)
    }

    func telegramStatusSubtitle(_ languageManager: AppLanguageManager) -> String {
        if let linkedName, !linkedName.isEmpty, let linkedEmail, !linkedEmail.isEmpty {
            return "\(linkedName) • \(linkedEmail)"
        }
        if let linkedName, !linkedName.isEmpty {
            return linkedName
        }
        if let linkedEmail, !linkedEmail.isEmpty {
            return linkedEmail
        }
        switch languageManager.selectedLanguage {
        case .vietnamese:
            return "Mở @\(Self.telegramBotUsername), lấy mã liên kết rồi nhập lại vào app."
        case .english:
            return "Open @\(Self.telegramBotUsername), get the verification code, then enter it back in the app."
        }
    }

    func otpStatusSubtitle(_ languageManager: AppLanguageManager) -> String {
        if !isTelegramLinked {
            return languageManager.text(.otpNeedTelegram)
        }
        return withdrawalOtpEnabled
            ? languageManager.text(.otpEnabledDescription)
            : languageManager.text(.otpDisabledDescription)
    }

    var isBusy: Bool {
        isLoadingStatus || isVerifying || isUpdatingOtp || isUnlinking || isAutoLinkingFromDeepLink
    }

    func loadStatus(showLoading: Bool = true) async {
        if showLoading {
            isLoadingStatus = true
        }
        error = nil

        defer {
            if showLoading {
                isLoadingStatus = false
            }
        }

        do {
            apply(status: try await telegramService.getStatus())
        } catch {
            self.error = error.localizedDescription
        }
    }

    func handleIncomingTelegramConnectToken(_ token: String?) async {
        guard let token, !token.isEmpty else { return }
        guard lastAutoVerifiedToken != token else { return }

        lastAutoVerifiedToken = token
        incomingLinkToken = token
        incomingLinkMessage = currentLanguage == .vietnamese
            ? "App đã nhận link kết nối Telegram. Đang xác nhận liên kết..."
            : "The app received a Telegram connect link. Verifying now..."

        await autoLinkFromDeepLink()
    }

    func verifyTelegramCode() async -> Bool {
        guard !isVerifying else { return false }

        let code = normalizedVerificationCode
        guard !code.isEmpty else {
            error = currentLanguage == .vietnamese
                ? "Vui lòng nhập mã liên kết từ Telegram."
                : "Please enter the verification code from Telegram."
            return false
        }

        isVerifying = true
        error = nil
        successMessage = nil
        defer { isVerifying = false }

        do {
            successMessage = try await telegramService.verifyCode(code)
            verificationCode = ""
            incomingLinkToken = nil
            incomingLinkMessage = nil
            await loadStatus(showLoading: false)
            HapticManager.notification(.success)
            return true
        } catch {
            self.error = error.localizedDescription
            return false
        }
    }

    private func autoLinkFromDeepLink() async {
        guard !isAutoLinkingFromDeepLink, let token = incomingLinkToken, !token.isEmpty else { return }

        isAutoLinkingFromDeepLink = true
        error = nil
        successMessage = nil
        defer { isAutoLinkingFromDeepLink = false }

        do {
            try await telegramService.verifyLinkToken(token)
            incomingLinkMessage = currentLanguage == .vietnamese
                ? "Token hợp lệ. Đang hoàn tất liên kết Telegram..."
                : "Token is valid. Completing Telegram linking..."

            successMessage = try await telegramService.completeLink(token: token)
            incomingLinkToken = nil
            incomingLinkMessage = nil
            await loadStatus(showLoading: false)
            HapticManager.notification(.success)
        } catch {
            lastAutoVerifiedToken = nil
            incomingLinkToken = nil
            self.error = error.localizedDescription
            incomingLinkMessage = currentLanguage == .vietnamese
                ? "Không thể tự động liên kết Telegram bằng link này. Bạn có thể thử lại thủ công."
                : "Automatic Telegram linking failed for this link. Please try the manual flow."
        }
    }

    func updateWithdrawalOtp(enabled: Bool) async -> Bool {
        guard !isUpdatingOtp else { return false }

        let previousValue = withdrawalOtpEnabled
        withdrawalOtpEnabled = enabled
        isUpdatingOtp = true
        error = nil
        successMessage = nil
        defer { isUpdatingOtp = false }

        do {
            let latestEnabled = try await telegramService.updateOtpSettings(enabled: enabled)
            withdrawalOtpEnabled = latestEnabled
            successMessage = latestEnabled
                ? (currentLanguage == .vietnamese
                    ? "Đã bật OTP đổi thưởng thành công."
                    : "Reward OTP has been enabled.")
                : (currentLanguage == .vietnamese
                    ? "Đã tắt OTP đổi thưởng thành công."
                    : "Reward OTP has been disabled.")
            await loadStatus(showLoading: false)
            HapticManager.notification(.success)
            return true
        } catch {
            withdrawalOtpEnabled = previousValue
            self.error = error.localizedDescription
            return false
        }
    }

    func unlinkTelegram() async -> Bool {
        guard !isUnlinking else { return false }

        isUnlinking = true
        error = nil
        successMessage = nil
        defer { isUnlinking = false }

        do {
            successMessage = try await telegramService.unlink()
            verificationCode = ""
            await loadStatus(showLoading: false)
            HapticManager.notification(.success)
            return true
        } catch {
            self.error = error.localizedDescription
            return false
        }
    }

    private func apply(status: TelegramBotStatus) {
        isTelegramLinked = status.linked
        linkedName = status.linkedName
        linkedEmail = status.linkedEmail
        withdrawalOtpEnabled = status.withdrawalOtpEnabled

        if !status.linked {
            linkedName = nil
            linkedEmail = nil
            withdrawalOtpEnabled = false
        }
    }
}

struct SecuritySettingsView: View {
    @Environment(\.openURL) private var openURL
    @Environment(\.scenePhase) private var scenePhase
    @Environment(AuthManager.self) private var authManager
    @Environment(AppLanguageManager.self) private var languageManager
    @State private var vm = SecuritySettingsViewModel()
    @State private var showUnlinkAlert = false
    @State private var showDeleteAccountAlert = false
    @State private var isDeletingAccount = false
    @State private var showDisableOtpConfirmation = false
    @State private var disableOtpConfirmationCode = ""
    @State private var disableOtpConfirmationInput = ""
    let initialTelegramConnectToken: String?

    init(initialTelegramConnectToken: String? = nil) {
        self.initialTelegramConnectToken = initialTelegramConnectToken
    }

    private var telegramWebURL: URL {
        URL(string: "https://t.me/\(SecuritySettingsViewModel.telegramBotUsername)")!
    }

    var body: some View {
        ScrollView(showsIndicators: false) {
            VStack(spacing: 16) {
                telegramCard
                otpCard

                if let successMessage = vm.successMessage {
                    statusMessage(successMessage, color: .tvSuccess)
                }

                if let incomingLinkMessage = vm.incomingLinkMessage {
                    statusMessage(incomingLinkMessage, color: .tvInfo)
                }

                if let error = vm.error {
                    statusMessage(error, color: .tvDanger)
                }

                noteCard
                legalCard
                deleteAccountCard
            }
            .padding(16)
            .padding(.bottom, 100)
        }
        .background(Color.tvBackground)
        .navigationTitle(languageManager.text(.securityTitle))
        .navigationBarTitleDisplayMode(.inline)
        .task {
            await vm.handleIncomingTelegramConnectToken(initialTelegramConnectToken)
            await vm.loadStatus()
        }
        .refreshable {
            await vm.loadStatus()
        }
        .onChange(of: scenePhase) { _, newPhase in
            guard newPhase == .active else { return }
            Task {
                await vm.loadStatus(showLoading: false)
            }
        }
        .alert(languageManager.text(.unlinkTelegramTitle), isPresented: $showUnlinkAlert) {
            Button(languageManager.text(.no), role: .cancel) {}
            Button(languageManager.text(.unlinkTelegramConfirm), role: .destructive) {
                Task {
                    _ = await vm.unlinkTelegram()
                }
            }
        } message: {
            Text(languageManager.text(.unlinkTelegramMessage))
        }
        .alert("Xóa tài khoản?", isPresented: $showDeleteAccountAlert) {
            Button("Hủy", role: .cancel) {}
            Button("Xóa tài khoản", role: .destructive) {
                Task { await deleteAccount() }
            }
        } message: {
            Text("Tài khoản sẽ được gửi yêu cầu xóa, phiên đăng nhập hiện tại sẽ kết thúc ngay. Bạn vẫn có thể liên hệ hỗ trợ nếu cần xử lý dữ liệu đang chờ.")
        }
        .sheet(isPresented: $showDisableOtpConfirmation, onDismiss: resetDisableOtpConfirmation) {
            disableOtpConfirmationSheet
        }
    }

    private var telegramCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 10) {
                Image(systemName: "paperplane.circle.fill")
                    .font(.system(size: 30))
                    .foregroundStyle(vm.isTelegramLinked ? Color.tvSuccess : Color.tvPrimary)

                VStack(alignment: .leading, spacing: 4) {
                    Text(vm.telegramStatusTitle(languageManager))
                        .font(.system(size: 16, weight: .bold))
                        .foregroundStyle(Color.tvGray900)
                    Text(vm.telegramStatusSubtitle(languageManager))
                        .font(.system(size: 13))
                        .foregroundStyle(Color.tvGray500)
                }

                Spacer()
            }

            if vm.isLoadingStatus {
                HStack(spacing: 8) {
                    ProgressView()
                        .scaleEffect(0.85)
                    Text(languageManager.text(.telegramCheckingStatus))
                        .font(.system(size: 12))
                        .foregroundStyle(Color.tvGray500)
                }
            }

            if vm.isAutoLinkingFromDeepLink {
                HStack(spacing: 8) {
                    ProgressView()
                        .scaleEffect(0.85)
                    Text(languageManager.text(.telegramAutoSyncing))
                        .font(.system(size: 12))
                        .foregroundStyle(Color.tvGray500)
                }
            }

            Button {
                openTelegram(url: telegramWebURL)
            } label: {
                HStack {
                    Text(vm.isTelegramLinked ? languageManager.text(.telegramOpenBot) : languageManager.text(.telegramOpenForLink))
                        .font(.system(size: 14, weight: .semibold))
                    Spacer()
                    Image(systemName: "arrow.up.right")
                        .font(.system(size: 12, weight: .semibold))
                }
                .foregroundStyle(.white)
                .padding(.horizontal, 16)
                .frame(height: 48)
                .background(Color.tvPrimary)
                .clipShape(RoundedRectangle(cornerRadius: 12))
            }

            if !vm.isTelegramLinked && vm.incomingLinkToken == nil {
                VStack(alignment: .leading, spacing: 12) {
                    Text(languageManager.text(.telegramManualGuide))
                        .font(.system(size: 12))
                        .foregroundStyle(Color.tvGray500)

                    TVTextField(
                        placeholder: languageManager.text(.telegramCodePlaceholder),
                        text: $vm.verificationCode,
                        icon: "number.square.fill"
                    )

                    PrimaryButton(languageManager.text(.telegramConfirmCode), isLoading: vm.isVerifying) {
                        Task {
                            _ = await vm.verifyTelegramCode()
                        }
                    }
                    .disabled(!vm.canSubmitVerificationCode)
                    .opacity(vm.canSubmitVerificationCode ? 1 : 0.7)
                }
            } else {
                SecondaryButton(languageManager.text(.telegramUnlink), icon: "link.circle") {
                    showUnlinkAlert = true
                }
                .disabled(vm.isBusy)
                .opacity(vm.isBusy ? 0.7 : 1)
            }
        }
        .padding(16)
        .tvCard()
    }

    private var otpCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(alignment: .center, spacing: 12) {
                Image(systemName: vm.withdrawalOtpEnabled ? "checkmark.shield.fill" : "shield.slash.fill")
                    .font(.system(size: 22))
                    .foregroundStyle(vm.withdrawalOtpEnabled ? Color.tvSuccess : Color.tvWarning)

                VStack(alignment: .leading, spacing: 4) {
                    Text(languageManager.text(.otpWithdrawTitle))
                        .font(.system(size: 15, weight: .semibold))
                        .foregroundStyle(Color.tvGray900)
                    Text(vm.otpStatusSubtitle(languageManager))
                        .font(.system(size: 12))
                        .foregroundStyle(Color.tvGray500)
                }

                Spacer()

                Toggle("", isOn: Binding(
                    get: { vm.withdrawalOtpEnabled },
                    set: { newValue in
                        if !newValue && vm.withdrawalOtpEnabled {
                            presentDisableOtpConfirmation()
                            return
                        }

                        Task {
                            _ = await vm.updateWithdrawalOtp(enabled: newValue)
                        }
                    }
                ))
                .labelsHidden()
                .disabled(!vm.isTelegramLinked || vm.isUpdatingOtp || vm.isUnlinking)
            }

            if vm.isUpdatingOtp {
                HStack(spacing: 8) {
                    ProgressView()
                        .scaleEffect(0.85)
                    Text(languageManager.text(.otpUpdating))
                        .font(.system(size: 12))
                        .foregroundStyle(Color.tvGray500)
                }
            }
        }
        .padding(16)
        .tvCard()
    }

    private func statusMessage(_ text: String, color: Color) -> some View {
        Text(text)
            .font(.system(size: 13))
            .foregroundStyle(color)
            .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var disableOtpConfirmationSheet: some View {
        NavigationStack {
            VStack(alignment: .leading, spacing: 18) {
                VStack(alignment: .leading, spacing: 8) {
                    Text(languageManager.text(.disableOtpTitle))
                        .font(.system(size: 20, weight: .bold))
                        .foregroundStyle(Color.tvGray900)
                    Text(languageManager.text(.disableOtpDescription))
                        .font(.system(size: 14))
                        .foregroundStyle(Color.tvGray500)
                }

                VStack(alignment: .leading, spacing: 10) {
                    Text(languageManager.text(.disableOtpCodeLabel))
                        .font(.system(size: 13, weight: .semibold))
                        .foregroundStyle(Color.tvGray700)

                    Text(disableOtpConfirmationCode)
                        .font(.system(size: 28, weight: .bold, design: .monospaced))
                        .tracking(2)
                        .foregroundStyle(Color.tvPrimary)
                        .frame(maxWidth: .infinity, alignment: .center)
                        .padding(.vertical, 14)
                        .background(Color.tvPrimaryLight)
                        .clipShape(RoundedRectangle(cornerRadius: 14))
                }

                TVTextField(
                    placeholder: languageManager.text(.disableOtpPlaceholder),
                    text: $disableOtpConfirmationInput,
                    icon: "number.square.fill",
                    keyboardType: .numberPad
                )

                Text(languageManager.text(.disableOtpNote))
                    .font(.system(size: 12))
                    .foregroundStyle(Color.tvGray500)

                Spacer()

                HStack(spacing: 12) {
                    SecondaryButton(languageManager.text(.cancel), icon: "xmark") {
                        showDisableOtpConfirmation = false
                    }
                    .frame(maxWidth: .infinity)

                    PrimaryButton(languageManager.text(.disableOtpButton), isLoading: vm.isUpdatingOtp) {
                        Task {
                            guard disableOtpConfirmationInput.trimmingCharacters(in: .whitespacesAndNewlines) == disableOtpConfirmationCode else {
                                vm.error = languageManager.text(.codeMismatch)
                                return
                            }

                            let success = await vm.updateWithdrawalOtp(enabled: false)
                            if success {
                                showDisableOtpConfirmation = false
                            }
                        }
                    }
                    .frame(maxWidth: .infinity)
                    .disabled(disableOtpConfirmationInput.trimmingCharacters(in: .whitespacesAndNewlines) != disableOtpConfirmationCode || vm.isUpdatingOtp)
                    .opacity(disableOtpConfirmationInput.trimmingCharacters(in: .whitespacesAndNewlines) == disableOtpConfirmationCode && !vm.isUpdatingOtp ? 1 : 0.7)
                }
            }
            .padding(20)
            .background(Color.tvBackground)
            .navigationTitle(languageManager.text(.confirmTitle))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button(languageManager.text(.close)) {
                        showDisableOtpConfirmation = false
                    }
                }
            }
        }
        .presentationDetents([.medium])
        .presentationDragIndicator(.visible)
    }

    private func presentDisableOtpConfirmation() {
        disableOtpConfirmationCode = String(format: "%06d", Int.random(in: 0...999_999))
        disableOtpConfirmationInput = ""
        showDisableOtpConfirmation = true
    }

    private func resetDisableOtpConfirmation() {
        disableOtpConfirmationCode = ""
        disableOtpConfirmationInput = ""
    }

    private func openTelegram(url: URL) {
        if let appURL = telegramAppURL(from: url),
           UIApplication.shared.canOpenURL(appURL) {
            UIApplication.shared.open(appURL)
            return
        }

        openURL(url)
    }

    private func telegramAppURL(from url: URL) -> URL? {
        if url.scheme?.lowercased() == "tg" {
            return url
        }

        guard let host = url.host?.lowercased() else { return nil }
        let supportedHosts = ["t.me", "telegram.me", "www.t.me", "www.telegram.me"]
        guard supportedHosts.contains(host) else { return nil }

        let pathComponents = url.pathComponents.filter { $0 != "/" }
        guard let domain = pathComponents.first, !domain.isEmpty else { return nil }

        var components = URLComponents()
        components.scheme = "tg"
        components.host = "resolve"
        components.queryItems = [URLQueryItem(name: "domain", value: domain)]
        return components.url
    }

    private var noteCard: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(languageManager.text(.statusNoteTitle))
                .font(.system(size: 14, weight: .semibold))
                .foregroundStyle(Color.tvGray900)
            Text(languageManager.text(.statusNoteLine1))
                .font(.system(size: 12))
                .foregroundStyle(Color.tvGray500)
            Text(languageManager.text(.statusNoteLine2))
                .font(.system(size: 12))
                .foregroundStyle(Color.tvGray500)
        }
        .padding(16)
        .tvCard()
    }

    private var legalCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("Pháp lý & quyền riêng tư")
                .font(.system(size: 14, weight: .semibold))
                .foregroundStyle(Color.tvGray900)

            Link(destination: Config.privacyPolicyURL) {
                legalRow(icon: "hand.raised.fill", title: "Chính sách quyền riêng tư")
            }

            Link(destination: Config.termsURL) {
                legalRow(icon: "doc.text.fill", title: "Điều khoản sử dụng")
            }
        }
        .padding(16)
        .tvCard()
    }

    private func legalRow(icon: String, title: String) -> some View {
        HStack(spacing: 10) {
            Image(systemName: icon)
                .font(.system(size: 14, weight: .semibold))
                .foregroundStyle(Color.tvPrimary)
                .frame(width: 22)
            Text(title)
                .font(.system(size: 13, weight: .medium))
                .foregroundStyle(Color.tvGray700)
            Spacer()
            Image(systemName: "arrow.up.right")
                .font(.system(size: 11, weight: .bold))
                .foregroundStyle(Color.tvGray400)
        }
        .padding(.vertical, 4)
    }

    private var deleteAccountCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .top, spacing: 12) {
                Image(systemName: "trash.circle.fill")
                    .font(.system(size: 28))
                    .foregroundStyle(Color.tvDanger)

                VStack(alignment: .leading, spacing: 4) {
                    Text("Xóa tài khoản")
                        .font(.system(size: 15, weight: .bold))
                        .foregroundStyle(Color.tvGray900)
                    Text("Tài khoản sẽ bị xóa vĩnh viễn sau 30 ngày. Bạn có thể khôi phục trong thời gian chờ bằng cách đăng nhập lại.")
                        .font(.system(size: 12))
                        .foregroundStyle(Color.tvGray500)
                }
            }

            Button(role: .destructive) {
                showDeleteAccountAlert = true
            } label: {
                HStack {
                    if isDeletingAccount {
                        ProgressView()
                            .scaleEffect(0.85)
                    }
                    Text(isDeletingAccount ? "Đang xóa..." : "Xóa tài khoản")
                        .font(.system(size: 14, weight: .semibold))
                    Spacer()
                    Image(systemName: "chevron.right")
                        .font(.system(size: 12, weight: .semibold))
                }
                .foregroundStyle(Color.tvDanger)
                .padding(.horizontal, 16)
                .frame(height: 48)
                .background(Color.tvDanger.opacity(0.08))
                .clipShape(RoundedRectangle(cornerRadius: 12))
            }
            .disabled(isDeletingAccount)
        }
        .padding(16)
        .tvCard()
    }

    private func deleteAccount() async {
        guard !isDeletingAccount else { return }
        isDeletingAccount = true
        vm.error = nil
        defer { isDeletingAccount = false }

        do {
            try await authManager.deleteAccount()
            HapticManager.notification(.success)
        } catch {
            vm.error = error.localizedDescription
            HapticManager.notification(.warning)
        }
    }
}

#Preview {
    NavigationStack {
        SecuritySettingsView()
    }
    .environment(AppLanguageManager())
}
