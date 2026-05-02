import SwiftUI

// MARK: - ViewModel

@Observable
@MainActor
final class WithdrawalViewModel {
    var amountText = ""
    var isLoading = false
    var isSubmitting = false
    var isRequestingOTP = false
    var error: String?
    var otpInfoMessage: String?
    var limits: WithdrawalLimits?
    var methods: [WithdrawalMethod] = []
    var history: [WithdrawalItem] = []
    var bankAccounts: [BankAccount] = []
    var telegramStatus: TelegramBotStatus?
    var selectedBankId: Int?
    var selectedMethod: WithdrawalMethodType = .bankTransfer
    var selectedHistoryFilter: WithdrawalHistoryFilter = .all
    var submittedWithdrawal: WithdrawalItem?

    // E-wallet
    var ewalletType = "momo"
    var ewalletNumber = ""
    var otpCode = ""
    var hasRequestedOTPForCurrentAttempt = false

    private(set) var hasPendingRequest = false

    private let service = WithdrawalService()
    private let telegramService = TelegramBotService()

    let quickAmounts = [10_000, 50_000, 100_000, 200_000, 500_000, 1_000_000]

    var normalizedAmountText: String {
        amountText.filter { $0.isNumber }
    }

    var amountValue: Int {
        Int(normalizedAmountText) ?? 0
    }

    var selectedBank: BankAccount? {
        bankAccounts.first { $0.bankAccountId == selectedBankId }
    }

    var normalizedEwalletType: String {
        ewalletType.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
    }

    var normalizedEwalletNumber: String {
        ewalletNumber.filter { $0.isNumber }
    }

    var selectedEwalletDisplayName: String {
        AccountDetails.displayName(for: normalizedEwalletType)
    }

    var normalizedOTPCode: String {
        otpCode.trimmingCharacters(in: .whitespacesAndNewlines)
    }

    var withdrawalOtpEnabled: Bool {
        telegramStatus?.withdrawalOtpEnabled == true
    }

    var availableMethods: [WithdrawalMethod] {
        let supportedMethods = methods.filter { $0.method.isSupportedByApp }
        if supportedMethods.isEmpty {
            return [WithdrawalMethod(method: .bankTransfer, name: "Bank Transfer")]
        }
        return supportedMethods
    }

    var formattedRequiredXu: String? {
        guard amountValue > 0 else { return nil }
        return Int(ceil(Double(amountValue) / Config.coinRate)).riceGrains
    }

    var isBankTransferSelected: Bool {
        selectedMethod == .bankTransfer
    }

    var shouldShowBankOnboarding: Bool {
        isBankTransferSelected && bankAccounts.isEmpty
    }

    func loadData() async {
        isLoading = true
        defer { isLoading = false }

        do {
            async let limitsTask = service.getLimits()
            async let methodsTask = service.getMethods()
            async let banksTask = service.getBankAccounts()
            async let historyTask = service.getHistory(status: selectedHistoryFilter.queryValue)
            async let telegramStatusTask = try? telegramService.getStatus()

            limits = try await limitsTask
            methods = (try? await methodsTask) ?? []
            bankAccounts = (try? await banksTask) ?? []
            telegramStatus = await telegramStatusTask

            let historyPage = (try? await historyTask) ?? .empty
            history = normalizedHistory(historyPage.items)

            if selectedHistoryFilter == .all {
                hasPendingRequest = history.contains { $0.status == .pending || $0.status == .processing }
            } else {
                let allHistory = (try? await service.getHistory()) ?? .empty
                hasPendingRequest = normalizedHistory(allHistory.items).contains { $0.status == .pending || $0.status == .processing }
            }

            if !availableMethods.contains(where: { $0.method == selectedMethod }) {
                selectedMethod = availableMethods.first?.method ?? .bankTransfer
            }

            if let currentBankId = selectedBankId,
               bankAccounts.contains(where: { $0.bankAccountId == currentBankId }) {
                selectedBankId = currentBankId
            } else {
                selectedBankId = bankAccounts.first(where: { $0.isDefault == true })?.bankAccountId
                    ?? bankAccounts.first?.bankAccountId
            }

            if !withdrawalOtpEnabled {
                otpCode = ""
                hasRequestedOTPForCurrentAttempt = false
            }
        } catch let caughtError {
            self.error = caughtError.localizedDescription
        }
    }

    func sanitizeAmountInput() {
        amountText = normalizedAmountText
        if error != nil {
            error = nil
        }
    }

    func sanitizeOTPInput() {
        otpCode = otpCode.replacingOccurrences(of: "\n", with: "")
        if error != nil {
            error = nil
        }
    }

    func selectMethod(_ method: WithdrawalMethodType) {
        selectedMethod = method
        error = nil
    }

    func selectHistoryFilter(_ filter: WithdrawalHistoryFilter) async {
        guard selectedHistoryFilter != filter else { return }
        selectedHistoryFilter = filter
        await loadData()
    }

    func selectBank(_ bankId: Int) {
        selectedBankId = bankId
        error = nil
    }

    func submit(availableCoinBalance: Int) async -> Bool {
        guard !isSubmitting else { return false }

        guard amountValue > 0 else {
            error = "Vui lòng nhập số tiền muốn rút"
            return false
        }

        if let validationMessage = validationMessage(availableCoinBalance: availableCoinBalance) {
            error = validationMessage
            return false
        }

        isSubmitting = true
        error = nil
        defer { isSubmitting = false }

        do {
            let item = try await service.requestWithdrawal(
                amount: amountValue,
                method: selectedMethod,
                accountDetails: accountDetailsPayload(),
                otpCode: withdrawalOtpEnabled ? normalizedOTPCode : nil
            )
            submittedWithdrawal = item
            hasPendingRequest = true
            history.insert(item, at: 0)
            otpInfoMessage = nil
            hasRequestedOTPForCurrentAttempt = false
            HapticManager.notification(.success)
            await loadData()
            return true
        } catch let apiError as APIError {
            if case .clientError(let message) = apiError {
                error = message
            } else {
                error = apiError.localizedDescription
            }
        } catch let caughtError {
            self.error = caughtError.localizedDescription
        }
        return false
    }

    func resetSuccessState() {
        submittedWithdrawal = nil
        amountText = ""
        ewalletNumber = ""
        otpCode = ""
        hasRequestedOTPForCurrentAttempt = false
        error = nil
    }

    func requestOTP() async {
        guard !isRequestingOTP else { return }

        isRequestingOTP = true
        error = nil
        otpInfoMessage = nil
        defer { isRequestingOTP = false }

        do {
            otpInfoMessage = try await service.requestOTP()
            hasRequestedOTPForCurrentAttempt = true
            HapticManager.notification(.success)
        } catch {
            self.error = error.localizedDescription
        }
    }

    func validationMessage(availableCoinBalance: Int) -> String? {
        if hasPendingRequest {
            return "Bạn đang có yêu cầu đổi thưởng chờ xử lý"
        }

        if isBankTransferSelected && bankAccounts.isEmpty {
            return "Bạn cần thêm ít nhất 1 tài khoản ngân hàng trước khi đổi thưởng."
        }

        if amountValue == 0 {
            return nil
        }

        if amountValue < Config.minWithdrawal {
            return "Số tiền rút tối thiểu là 10,000đ"
        }

        if let limits {
            if amountValue > Int(limits.maxPerRequest) {
                return "Số tiền rút tối đa mỗi lần là \(Int(limits.maxPerRequest).vnd)"
            }
            if amountValue > Int(limits.remainingTodayValue) {
                return "Hạng \(limits.rankDisplayName): giới hạn rút \(Int(limits.dailyLimit).vnd)/ngày"
            }
            if amountValue > Int(limits.remainingMonthValue) {
                return "Hạng \(limits.rankDisplayName): giới hạn rút \(Int(limits.monthlyLimit).vnd)/tháng"
            }
        }

        let availableVND = Int(Double(availableCoinBalance) * Config.coinRate)
        if amountValue > availableVND {
            return "Số dư không đủ. Bạn có \(availableCoinBalance.riceGrains)"
        }

        switch selectedMethod {
        case .bankTransfer:
            if selectedBank == nil {
                return "Vui lòng chọn tài khoản ngân hàng nhận tiền"
            }
        case .ewallet:
            if normalizedEwalletNumber.isEmpty {
                return "Vui lòng nhập số điện thoại ví điện tử"
            }
        case .paypal, .unsupported:
            return "Phương thức này hiện chưa được hỗ trợ trên ứng dụng"
        }

        if withdrawalOtpEnabled && !hasRequestedOTPForCurrentAttempt {
            return "Vui lòng gửi mã OTP Telegram trước khi tiếp tục đổi thưởng."
        }

        if withdrawalOtpEnabled && normalizedOTPCode.isEmpty {
            return "Vui lòng nhập mã OTP để xác nhận thao tác đổi thưởng."
        }

        return nil
    }

    private func accountDetailsPayload() -> [String: Any] {
        switch selectedMethod {
        case .bankTransfer:
            guard let bank = selectedBank else { return [:] }
            return [
                "bankName": bank.bankName,
                "bankAccount": bank.accountNumber,
                "accountHolder": bank.accountHolderName,
            ]
        case .ewallet:
            return [
                "ewalletType": normalizedEwalletType,
                "ewalletNumber": normalizedEwalletNumber,
                // Mirror generic account fields so older backend/admin views can still render recipient info.
                "bankName": selectedEwalletDisplayName,
                "bankAccount": normalizedEwalletNumber,
            ]
        case .paypal, .unsupported:
            return [:]
        }
    }

    private func normalizedHistory(_ items: [WithdrawalItem]) -> [WithdrawalItem] {
        var chosenByKey: [String: WithdrawalItem] = [:]
        var orderedKeys: [String] = []

        for item in items {
            let key = item.historyDedupKey
            if let existing = chosenByKey[key] {
                chosenByKey[key] = preferredHistoryItem(existing, item)
            } else {
                chosenByKey[key] = item
                orderedKeys.append(key)
            }
        }

        return orderedKeys.compactMap { chosenByKey[$0] }
    }

    private func preferredHistoryItem(_ lhs: WithdrawalItem, _ rhs: WithdrawalItem) -> WithdrawalItem {
        if lhs.hasMeaningfulAccountDetails != rhs.hasMeaningfulAccountDetails {
            return lhs.hasMeaningfulAccountDetails ? lhs : rhs
        }
        return lhs.withdrawalId >= rhs.withdrawalId ? lhs : rhs
    }
}

// MARK: - View

struct WithdrawalView: View {
    let embedded: Bool

    @Environment(AuthManager.self) private var authManager
    @State private var vm = WithdrawalViewModel()

    init(embedded: Bool = false) {
        self.embedded = embedded
    }

    private var availableCoinBalance: Int {
        authManager.user?.coinBalance ?? 0
    }

    private var availableVND: Int {
        Int(Double(availableCoinBalance) * Config.coinRate)
    }

    private var inlineMessage: String? {
        if let error = vm.error {
            return error
        }
        if vm.hasPendingRequest || vm.shouldShowBankOnboarding {
            return nil
        }
        return vm.validationMessage(availableCoinBalance: availableCoinBalance)
    }

    private var isSubmitDisabled: Bool {
        vm.amountValue == 0 || vm.validationMessage(availableCoinBalance: availableCoinBalance) != nil
    }

    var body: some View {
        Group {
            if embedded {
                content
            } else {
                ScrollView(showsIndicators: false) {
                    content
                }
            }
        }
        .background(Color.tvBackground)
        .if(!embedded) {
            $0.navigationTitle("Đổi thưởng")
                .navigationBarTitleDisplayMode(.inline)
                .refreshable { await vm.loadData() }
        }
        .task { await vm.loadData() }
        .overlay {
            if vm.isLoading, vm.limits == nil, vm.history.isEmpty {
                ProgressView()
            }
        }
        .onChange(of: vm.amountText) { _, _ in
            vm.sanitizeAmountInput()
        }
        .onChange(of: vm.otpCode) { _, _ in
            vm.sanitizeOTPInput()
        }
    }

    private var content: some View {
        VStack(spacing: 20) {
            if vm.submittedWithdrawal != nil {
                successView
            } else {
                withdrawalForm
            }

            historySection
        }
        .padding(.horizontal, 16)
        .padding(.top, embedded ? 4 : 14)
        .padding(.bottom, 100)
    }

    // MARK: - Form

    private var withdrawalForm: some View {
        VStack(spacing: 20) {
            infoCard

            if vm.availableMethods.count > 1 {
                methodSelectorCard
            }

            if vm.hasPendingRequest {
                pendingWarningCard
            }

            if vm.shouldShowBankOnboarding {
                bankOnboardingCard
            } else {
                amountCard

                switch vm.selectedMethod {
                case .bankTransfer:
                    bankSelectionCard
                case .ewallet:
                    ewalletCard
                case .paypal, .unsupported:
                    EmptyView()
                }

                if vm.withdrawalOtpEnabled {
                    otpCard
                }

                if let inlineMessage {
                    validationMessageRow(text: inlineMessage)
                }

                PrimaryButton("Đổi thưởng", isLoading: vm.isSubmitting) {
                    Task {
                        let success = await vm.submit(availableCoinBalance: availableCoinBalance)
                        if success {
                            await authManager.refreshUserProfile()
                        }
                    }
                }
                .opacity(isSubmitDisabled ? 0.55 : 1)
                .disabled(isSubmitDisabled)
            }
        }
    }

    private var infoCard: some View {
        VStack(spacing: 12) {
            HStack {
                VStack(alignment: .leading, spacing: 4) {
                    Text("Số dư khả dụng")
                        .font(.system(size: 13))
                        .foregroundStyle(Color.tvGray500)
                    Text(availableCoinBalance.riceGrains)
                        .font(.system(size: 18, weight: .bold))
                        .foregroundStyle(Color.tvPrimary)
                }

                Spacer()

                VStack(alignment: .trailing, spacing: 4) {
                    Text("Quy đổi")
                        .font(.system(size: 13))
                        .foregroundStyle(Color.tvGray500)
                    Text(availableVND.vnd)
                        .font(.system(size: 16, weight: .semibold))
                        .foregroundStyle(Color.tvGray900)
                }
            }

            if let limits = vm.limits {
                Divider()

                statRow(label: "Hạng", value: limits.rankDisplayName)
                statRow(label: "Tối đa mỗi lần", value: Int(limits.maxPerRequest).vnd)
                statRow(label: "Còn lại hôm nay", value: Int(limits.remainingTodayValue).vnd, valueColor: .tvSuccess)
                statRow(label: "Còn lại tháng này", value: Int(limits.remainingMonthValue).vnd, valueColor: .tvInfo)
            }
        }
        .padding(16)
        .tvCard()
    }

    private var methodSelectorCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Phương thức rút")
                .font(.system(size: 15, weight: .semibold))
                .foregroundStyle(Color.tvGray900)

            ForEach(vm.availableMethods) { method in
                Button {
                    vm.selectMethod(method.method)
                    HapticManager.impact(.light)
                } label: {
                    HStack(spacing: 12) {
                        Image(systemName: method.method.icon)
                            .font(.system(size: 16))
                            .foregroundStyle(vm.selectedMethod == method.method ? Color.tvPrimary : Color.tvGray500)
                            .frame(width: 20)

                        VStack(alignment: .leading, spacing: 2) {
                            Text(method.displayName)
                                .font(.system(size: 14, weight: .medium))
                                .foregroundStyle(Color.tvGray900)
                            Text(method.method.displayName)
                                .font(.system(size: 12))
                                .foregroundStyle(Color.tvGray500)
                        }

                        Spacer()

                        Image(systemName: vm.selectedMethod == method.method ? "checkmark.circle.fill" : "circle")
                            .font(.system(size: 20))
                            .foregroundStyle(vm.selectedMethod == method.method ? Color.tvPrimary : Color.tvGray200)
                    }
                    .padding(12)
                    .background(vm.selectedMethod == method.method ? Color.tvPrimaryLight : Color.tvGray50)
                    .clipShape(RoundedRectangle(cornerRadius: 12))
                }
            }
        }
        .padding(16)
        .tvCard()
    }

    private var pendingWarningCard: some View {
        HStack(spacing: 10) {
            Image(systemName: "clock.badge.exclamationmark")
                .font(.system(size: 18))
                .foregroundStyle(Color.tvWarning)

            VStack(alignment: .leading, spacing: 4) {
                Text("Bạn đang có yêu cầu đổi thưởng chờ xử lý")
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundStyle(Color.tvGray900)
                Text("Nút đổi thưởng sẽ được mở lại sau khi yêu cầu hiện tại hoàn tất.")
                    .font(.system(size: 12))
                    .foregroundStyle(Color.tvGray500)
            }

            Spacer()
        }
        .padding(14)
        .background(Color.tvWarningLight)
        .clipShape(RoundedRectangle(cornerRadius: 14))
    }

    private var bankOnboardingCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 10) {
                Image(systemName: "building.columns.circle.fill")
                    .font(.system(size: 32))
                    .foregroundStyle(Color.tvPrimary)

                VStack(alignment: .leading, spacing: 4) {
                    Text("Thêm tài khoản ngân hàng")
                        .font(.system(size: 16, weight: .bold))
                        .foregroundStyle(Color.tvGray900)
                    Text("Bạn cần thêm ít nhất 1 tài khoản ngân hàng trước khi đổi thưởng.")
                        .font(.system(size: 13))
                        .foregroundStyle(Color.tvGray500)
                }
            }

            NavigationLink {
                BankAccountsView()
            } label: {
                HStack {
                    Text("Thêm tài khoản ngân hàng")
                        .font(.system(size: 14, weight: .semibold))
                    Spacer()
                    Image(systemName: "arrow.right")
                        .font(.system(size: 12, weight: .semibold))
                }
                .foregroundStyle(.white)
                .padding(.horizontal, 16)
                .frame(height: 50)
                .background(Color.tvPrimary)
                .clipShape(RoundedRectangle(cornerRadius: 12))
            }
        }
        .padding(16)
        .tvCard()
    }

    private var amountCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("Số tiền rút (VNĐ)")
                .font(.system(size: 15, weight: .semibold))
                .foregroundStyle(Color.tvGray900)

            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: 3), spacing: 8) {
                ForEach(vm.quickAmounts, id: \.self) { amount in
                    Button {
                        vm.amountText = "\(amount)"
                        vm.error = nil
                    } label: {
                        Text(amount.vnd)
                            .font(.system(size: 13, weight: .medium))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 10)
                            .background(vm.amountValue == amount ? Color.tvPrimary : Color.tvGray100)
                            .foregroundStyle(vm.amountValue == amount ? .white : Color.tvGray700)
                            .clipShape(RoundedRectangle(cornerRadius: 10))
                    }
                }
            }

            HStack(spacing: 10) {
                Image(systemName: "banknote")
                    .font(.system(size: 16))
                    .foregroundStyle(Color.tvGray400)

                TextField("Nhập số tiền muốn rút", text: $vm.amountText)
                    .font(.system(size: 16, weight: .medium))
                    .keyboardType(.numberPad)

                if !vm.amountText.isEmpty {
                    Button {
                        vm.amountText = ""
                        vm.error = nil
                    } label: {
                        Image(systemName: "xmark.circle.fill")
                            .font(.system(size: 16))
                            .foregroundStyle(Color.tvGray400)
                    }
                }
            }
            .padding(.horizontal, 14)
            .frame(height: 52)
            .background(Color.tvGray50)
            .clipShape(RoundedRectangle(cornerRadius: 12))

            VStack(alignment: .leading, spacing: 6) {
                Text("Tối thiểu \(Config.minWithdrawal.vnd)")
                    .font(.system(size: 12))
                    .foregroundStyle(Color.tvGray500)

                if vm.amountValue > 0 {
                    HStack(spacing: 6) {
                        Text("Quy đổi:")
                            .font(.system(size: 12))
                            .foregroundStyle(Color.tvGray500)
                        Text(vm.amountValue.vnd)
                            .font(.system(size: 12, weight: .semibold))
                            .foregroundStyle(Color.tvPrimary)
                        if let requiredXu = vm.formattedRequiredXu {
                            Text("• \(requiredXu)")
                                .font(.system(size: 12))
                                .foregroundStyle(Color.tvGray500)
                        }
                    }
                }
            }
        }
        .padding(16)
        .tvCard()
    }

    private var bankSelectionCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("Tài khoản nhận")
                    .font(.system(size: 15, weight: .semibold))
                    .foregroundStyle(Color.tvGray900)

                Spacer()

                NavigationLink {
                    BankAccountsView()
                } label: {
                    Text("Quản lý")
                        .font(.system(size: 13, weight: .medium))
                        .foregroundStyle(Color.tvPrimary)
                }
            }

            ForEach(vm.bankAccounts) { bank in
                Button {
                    vm.selectBank(bank.bankAccountId)
                    HapticManager.impact(.light)
                } label: {
                    HStack(spacing: 12) {
                        if let url = bank.logoURL {
                            AsyncImage(url: url) { image in
                                image.resizable().scaledToFit()
                            } placeholder: {
                                bankIconPlaceholder
                            }
                            .frame(width: 38, height: 38)
                            .clipShape(RoundedRectangle(cornerRadius: 9))
                        } else {
                            bankIconPlaceholder
                        }

                        VStack(alignment: .leading, spacing: 4) {
                            Text(bank.displayName)
                                .font(.system(size: 14, weight: .semibold))
                                .foregroundStyle(Color.tvGray900)
                            Text(bank.accountNumber)
                                .font(.system(size: 13, weight: .medium))
                                .foregroundStyle(Color.tvGray700)
                            Text(bank.accountHolderName)
                                .font(.system(size: 12))
                                .foregroundStyle(Color.tvGray500)
                        }

                        Spacer()

                        Image(systemName: vm.selectedBankId == bank.bankAccountId ? "checkmark.circle.fill" : "circle")
                            .font(.system(size: 20))
                            .foregroundStyle(vm.selectedBankId == bank.bankAccountId ? Color.tvPrimary : Color.tvGray200)
                    }
                    .padding(12)
                    .background(vm.selectedBankId == bank.bankAccountId ? Color.tvPrimaryLight : Color.tvGray50)
                    .clipShape(RoundedRectangle(cornerRadius: 12))
                }
            }
        }
        .padding(16)
        .tvCard()
    }

    private var ewalletCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("Ví nhận tiền")
                .font(.system(size: 15, weight: .semibold))
                .foregroundStyle(Color.tvGray900)

            HStack(spacing: 8) {
                walletTypeButton(title: "MoMo", value: "momo")
                walletTypeButton(title: "ZaloPay", value: "zalopay")
            }

            TVTextField(
                placeholder: "Số điện thoại ví điện tử",
                text: $vm.ewalletNumber,
                icon: "phone.fill",
                keyboardType: .numberPad
            )
        }
        .padding(16)
        .tvCard()
    }

    private var otpCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(alignment: .top, spacing: 10) {
                Image(systemName: "lock.shield.fill")
                    .font(.system(size: 20))
                    .foregroundStyle(Color.tvPrimary)

                VStack(alignment: .leading, spacing: 4) {
                    Text("Xác thực OTP đổi thưởng")
                        .font(.system(size: 15, weight: .semibold))
                        .foregroundStyle(Color.tvGray900)
                    Text("OTP đổi thưởng đang bật. Hãy lấy mã OTP từ Telegram, nhập vào app và gửi cùng yêu cầu đổi thưởng.")
                        .font(.system(size: 12))
                        .foregroundStyle(Color.tvGray500)
                }
            }

            TVTextField(
                placeholder: "Nhập mã OTP từ Telegram",
                text: $vm.otpCode,
                icon: "number.square.fill"
            )

            HStack(spacing: 10) {
                PrimaryButton("Gửi Mã OTP", isLoading: vm.isRequestingOTP) {
                    Task {
                        await vm.requestOTP()
                    }
                }
                .frame(maxWidth: .infinity)

                SecondaryButton("Mở Telegram", icon: "paperplane.fill") {
                    openTelegramBot()
                }
                .disabled(vm.isRequestingOTP)
                .opacity(vm.isRequestingOTP ? 0.7 : 1)
            }

            if let otpInfoMessage = vm.otpInfoMessage {
                otpStatusMessageRow(text: otpInfoMessage, color: .tvSuccess, icon: "checkmark.circle.fill")
            }
        }
        .padding(16)
        .tvCard()
    }

    private func walletTypeButton(title: String, value: String) -> some View {
        Button {
            vm.ewalletType = value
            vm.error = nil
        } label: {
            Text(title)
                .font(.system(size: 13, weight: .medium))
                .frame(maxWidth: .infinity)
                .padding(.vertical, 11)
                .background(vm.ewalletType == value ? Color.tvPrimary : Color.tvGray100)
                .foregroundStyle(vm.ewalletType == value ? .white : Color.tvGray700)
                .clipShape(RoundedRectangle(cornerRadius: 10))
        }
    }

    private func validationMessageRow(text: String) -> some View {
        HStack(spacing: 6) {
            Image(systemName: "exclamationmark.circle.fill")
                .font(.system(size: 13))
            Text(text)
                .font(.system(size: 13))
        }
        .foregroundStyle(Color.tvDanger)
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func otpStatusMessageRow(text: String, color: Color, icon: String) -> some View {
        HStack(spacing: 6) {
            Image(systemName: icon)
                .font(.system(size: 13))
            Text(text)
                .font(.system(size: 13))
        }
        .foregroundStyle(color)
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    // MARK: - Success

    private var successView: some View {
        let item = vm.submittedWithdrawal

        return VStack(spacing: 20) {
            Image(systemName: "checkmark.circle.fill")
                .font(.system(size: 56))
                .foregroundStyle(Color.tvSuccess)

            VStack(spacing: 6) {
                Text("Yêu cầu đổi thưởng đã được tạo")
                    .font(.system(size: 18, weight: .bold))
                    .foregroundStyle(Color.tvGray900)

                if let item {
                    Text("\(Int(item.amount).vnd) đang chờ xử lý. Tiền sẽ được chuyển khi yêu cầu được duyệt.")
                        .font(.system(size: 14))
                        .foregroundStyle(Color.tvGray500)
                        .multilineTextAlignment(.center)
                }
            }

            if let details = item?.accountDetails {
                VStack(alignment: .leading, spacing: 6) {
                    Text(details.titleText)
                        .font(.system(size: 14, weight: .semibold))
                        .foregroundStyle(Color.tvGray900)
                    if let subtitle = details.subtitleText {
                        Text(subtitle)
                            .font(.system(size: 13))
                            .foregroundStyle(Color.tvGray700)
                    }
                    if let detail = details.detailText {
                        Text(detail)
                            .font(.system(size: 12))
                            .foregroundStyle(Color.tvGray500)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(14)
                .background(Color.tvGray50)
                .clipShape(RoundedRectangle(cornerRadius: 12))
            }

            PrimaryButton("Xong") {
                vm.resetSuccessState()
            }
        }
        .padding(20)
        .tvCard()
    }

    // MARK: - History

    private var historySection: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                Text("Lịch sử đổi thưởng")
                    .font(.system(size: 15, weight: .semibold))
                    .foregroundStyle(Color.tvGray900)
                Spacer()
            }

            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    ForEach(WithdrawalHistoryFilter.allCases) { filter in
                        Button {
                            Task { await vm.selectHistoryFilter(filter) }
                        } label: {
                            Text(filter.displayName)
                                .font(.system(size: 12, weight: .medium))
                                .padding(.horizontal, 12)
                                .padding(.vertical, 8)
                                .background(vm.selectedHistoryFilter == filter ? Color.tvPrimary : Color.tvGray100)
                                .foregroundStyle(vm.selectedHistoryFilter == filter ? .white : Color.tvGray700)
                                .clipShape(Capsule())
                        }
                    }
                }
            }

            if vm.history.isEmpty {
                EmptyStateView(
                    icon: "tray",
                    title: "Chưa có lịch sử đổi thưởng",
                    message: "Các yêu cầu đổi thưởng của bạn sẽ hiển thị tại đây."
                )
                .tvCard()
            } else {
                ForEach(vm.history) { item in
                    historyRow(item)
                }
            }
        }
    }

    private func historyRow(_ item: WithdrawalItem) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .top, spacing: 12) {
                VStack(alignment: .leading, spacing: 4) {
                    Text("#\(item.withdrawalId) • \(Int(item.amount).vnd)")
                        .font(.system(size: 14, weight: .semibold))
                        .foregroundStyle(Color.tvGray900)

                    if let summary = item.accountDetails?.summaryText {
                        Text(summary)
                            .font(.system(size: 12))
                            .foregroundStyle(Color.tvGray500)
                            .lineLimit(2)
                    }

                    if let requestedAt = item.requestedAt {
                        Text(formatDate(requestedAt))
                            .font(.system(size: 11))
                            .foregroundStyle(Color.tvGray400)
                    }
                }

                Spacer()

                HStack(spacing: 5) {
                    Image(systemName: item.status.icon)
                        .font(.system(size: 11))
                    Text(item.status.displayName)
                        .font(.system(size: 11, weight: .medium))
                }
                .foregroundStyle(item.status.color)
                .padding(.horizontal, 8)
                .padding(.vertical, 6)
                .background(item.status.backgroundColor)
                .clipShape(Capsule())
            }

            if let note = item.adminNote, !note.isEmpty {
                Text(note)
                    .font(.system(size: 12))
                    .foregroundStyle(Color.tvDanger)
            }
        }
        .padding(14)
        .tvCard()
    }

    // MARK: - Helpers

    private func statRow(label: String, value: String, valueColor: Color = .tvGray700) -> some View {
        HStack {
            Text(label)
                .font(.system(size: 13))
                .foregroundStyle(Color.tvGray500)
            Spacer()
            Text(value)
                .font(.system(size: 13, weight: .medium))
                .foregroundStyle(valueColor)
        }
    }

    private var bankIconPlaceholder: some View {
        RoundedRectangle(cornerRadius: 9)
            .fill(Color.tvGray100)
            .frame(width: 38, height: 38)
            .overlay {
                Image(systemName: "building.columns")
                    .font(.system(size: 16))
                    .foregroundStyle(Color.tvGray400)
            }
    }

    private func formatDate(_ dateString: String) -> String {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        if let date = formatter.date(from: dateString) {
            return formatOutput(date)
        }
        formatter.formatOptions = [.withInternetDateTime]
        if let date = formatter.date(from: dateString) {
            return formatOutput(date)
        }
        return dateString
    }

    private func formatOutput(_ date: Date) -> String {
        let formatter = DateFormatter()
        formatter.dateFormat = "dd/MM/yyyy HH:mm"
        return formatter.string(from: date)
    }

    private func openTelegramBot() {
        if let appURL = URL(string: "tg://resolve?domain=\(SecuritySettingsViewModel.telegramBotUsername)"),
           UIApplication.shared.canOpenURL(appURL) {
            UIApplication.shared.open(appURL)
            return
        }

        if let webURL = URL(string: "https://t.me/\(SecuritySettingsViewModel.telegramBotUsername)") {
            UIApplication.shared.open(webURL)
        }
    }
}

#Preview {
    NavigationStack {
        WithdrawalView()
            .environment(AuthManager())
    }
}
