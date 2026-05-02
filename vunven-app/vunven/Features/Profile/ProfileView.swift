import SwiftUI

@Observable
final class ProfileViewModel {
    var coinBalance: CoinBalance?
    var rankInfo: UserRankInfo?
    var bankAccounts: [BankAccount] = []
    var isLoading = false

    func load() async {
        isLoading = true
        coinBalance = try? await APIClient.shared.requestDirect(.balance)
        rankInfo = try? await APIClient.shared.request(.rank)
        bankAccounts = (try? await APIClient.shared.request(.bankAccounts) as [BankAccount]) ?? []
        isLoading = false
    }

    func setDefault(_ id: Int) async {
        try? await APIClient.shared.requestVoid(.setDefaultBankAccount(id))
        await load()
    }

    func deleteBank(_ id: Int) async {
        try? await APIClient.shared.requestVoid(.deleteBankAccount(id))
        await load()
    }
}

struct ProfileView: View {
    @Environment(AuthManager.self) private var authManager
    @Environment(DeepLinkRouter.self) private var deepLinkRouter
    @Environment(AppLanguageManager.self) private var languageManager
    @State private var vm = ProfileViewModel()
    @State private var showLogoutAlert = false
    @State private var showLogin = false
    @State private var showSecuritySettings = false
    @State private var symbolAnimationToken = 0

    var body: some View {
        NavigationStack {
            Group {
                if !authManager.isAuthenticated {
                    guestView
                } else {
                    mainView
                }
            }
            .navigationDestination(isPresented: Binding(
                get: { showSecuritySettings },
                set: {
                    showSecuritySettings = $0
                    deepLinkRouter.showSecuritySettings = $0
                    if !$0 {
                        deepLinkRouter.telegramConnectToken = nil
                    }
                }
            )) {
                SecuritySettingsView(initialTelegramConnectToken: deepLinkRouter.telegramConnectToken)
            }
        }
        .onAppear {
            symbolAnimationToken += 1
            if deepLinkRouter.showSecuritySettings {
                showSecuritySettings = true
            }
        }
        .onChange(of: deepLinkRouter.showSecuritySettings) { _, newValue in
            showSecuritySettings = newValue
        }
    }

    // MARK: - Guest

    private var guestView: some View {
        ScrollView {
            VStack(spacing: 24) {
                Spacer().frame(height: 40)
                AnimatedSFSymbol("person.crop.circle", color: Color.tvGray400, size: 56, weight: .regular, trigger: symbolAnimationToken)
                VStack(spacing: 8) {
                    Text(languageManager.text(.profileGuestTitle))
                        .font(.system(size: 18, weight: .bold))
                    Text(languageManager.text(.profileGuestSubtitle))
                        .font(.system(size: 14))
                        .foregroundStyle(Color.tvGray500)
                }
                PrimaryButton(languageManager.text(.login)) { showLogin = true }
                    .padding(.horizontal, 32)
                Spacer().frame(height: 100)
            }
            .padding(16)
        }
        .background(Color.tvBackground)
        .navigationTitle(languageManager.text(.profileTitle))
        .sheet(isPresented: $showLogin) { LoginView() }
    }

    // MARK: - Main

    private var mainView: some View {
        ScrollView(showsIndicators: false) {
            VStack(spacing: 16) {
                // Header
                if let user = authManager.user {
                    profileHeader(user: user)
                }

                // hạt gạo Balance Card
                xuBalanceCard

                // Quick Actions
                quickActions

                // Referral Code
                if let code = authManager.user?.referralCode, !code.isEmpty {
                    referralCard(code: code)
                }

                // Personal Info
                if let user = authManager.user {
                    personalInfoSection(user: user)
                }

                // Bank Accounts
                bankAccountsSection

                // Rank
                if let rankInfo = vm.rankInfo {
                    rankSection(rankInfo: rankInfo)
                }

                // Settings
                settingsSection

                // Account deletion
                deleteAccountShortcutSection

                // Logout
                logoutSection

                // Footer
                Text(languageManager.text(.footerMadeInVietnam))
                    .font(.system(size: 11))
                    .foregroundStyle(Color.tvGray400)
                    .padding(.top, 8)

                Spacer().frame(height: 100)
            }
            .padding(.horizontal, 16)
            .padding(.top, 8)
        }
        .background(Color.tvBackground)
        .navigationTitle(languageManager.text(.profileTitle))
        .refreshable {
            await authManager.refreshUserProfile()
            await vm.load()
        }
        .task { await vm.load() }
        .alert(languageManager.text(.logoutConfirmTitle), isPresented: $showLogoutAlert) {
            Button(languageManager.text(.cancel), role: .cancel) {}
            Button(languageManager.text(.logout), role: .destructive) {
                Task { await authManager.logout() }
            }
        } message: {
            Text(languageManager.text(.logoutConfirmMessage))
        }
    }

    // MARK: - Profile Header

    private func profileHeader(user: User) -> some View {
        HStack(spacing: 14) {
            // Avatar
            if let avatarUrl = user.avatar, let url = URL(string: avatarUrl) {
                AsyncImage(url: url) { image in
                    image.resizable().scaledToFill()
                } placeholder: {
                    avatarPlaceholder(user: user)
                }
                .frame(width: 56, height: 56)
                .clipShape(Circle())
            } else {
                avatarPlaceholder(user: user)
                    .frame(width: 56, height: 56)
            }

            VStack(alignment: .leading, spacing: 4) {
                Text(user.displayName)
                    .font(.system(size: 18, weight: .bold))
                Text(user.email)
                    .font(.system(size: 13))
                    .foregroundStyle(Color.tvGray500)
                // Rank badge — dùng nameVi từ API rank, fallback hardcode
                HStack(spacing: 4) {
                    Circle()
                        .fill(Color.rankColor(for: user.rankCode ?? "trainee"))
                        .frame(width: 8, height: 8)
                    Text(vm.rankInfo?.currentRank.nameVi ?? vm.rankInfo?.currentRank.name ?? user.rankName)
                        .font(.system(size: 12, weight: .medium))
                        .foregroundStyle(Color.rankColor(for: user.rankCode ?? "trainee"))
                }
            }
            Spacer()
        }
        .padding(16)
        .tvCard()
    }

    private func avatarPlaceholder(user: User) -> some View {
        ZStack {
            Circle().fill(Color.tvPrimary.opacity(0.12))
            Text(String(user.fullName.prefix(1)).uppercased())
                .font(.system(size: 20, weight: .bold))
                .foregroundStyle(Color.tvPrimary)
        }
    }

    // MARK: - hạt gạo Balance Card

    private var xuBalanceCard: some View {
        NavigationLink {
            XuHistoryView()
        } label: {
        VStack(spacing: 12) {
            HStack {
                VStack(alignment: .leading, spacing: 4) {
                    Text(languageManager.text(.availableCoinBalance))
                        .font(.system(size: 12))
                        .foregroundStyle(.white.opacity(0.8))
                    Text((authManager.user?.coinBalance ?? 0).riceGrains)
                        .font(.system(size: 26, weight: .bold))
                        .foregroundStyle(.white)
                    if let equiv = vm.coinBalance?.vndEquivalent {
                        Text("≈ \(equiv.vnd)")
                            .font(.system(size: 12))
                            .foregroundStyle(.white.opacity(0.7))
                    }
                }
                Spacer()
                NavigationLink {
                    WithdrawalView()
                } label: {
                    HStack(spacing: 4) {
                        AnimatedSFSymbol("banknote", color: Color.tvPrimary, size: 13, weight: .semibold, trigger: symbolAnimationToken)
                        Text(languageManager.text(.withdraw))
                            .font(.system(size: 13, weight: .semibold))
                    }
                    .foregroundStyle(Color.tvPrimary)
                    .padding(.horizontal, 14)
                    .padding(.vertical, 8)
                    .background(.white)
                    .clipShape(Capsule())
                }
            }
        }
        .padding(16)
        .background(
            LinearGradient(
                colors: [Color.tvPrimary, Color.tvPrimary.opacity(0.8)],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
        )
        .clipShape(RoundedRectangle(cornerRadius: 16))
        } // end NavigationLink
    }

    // MARK: - Quick Actions

    private var quickActions: some View {
        HStack(spacing: 0) {
            NavigationLink { ReferralView() } label: {
                quickActionItem(icon: "person.2.badge.plus", label: languageManager.text(.quickReferral), color: .tvPrimary)
            }
            NavigationLink { LeaderboardView() } label: {
                quickActionItem(icon: "chart.bar.xaxis", label: languageManager.text(.quickRank), color: .tvWarning)
            }
            NavigationLink { NotificationsView() } label: {
                quickActionItem(icon: "bell.badge.fill", label: languageManager.text(.quickNotifications), color: .tvPrimary)
            }
            NavigationLink { SupportView() } label: {
                quickActionItem(icon: "questionmark.bubble.fill", label: languageManager.text(.quickSupport), color: .tvInfo)
            }
        }
        .padding(.vertical, 12)
        .tvCard()
    }

    private func quickActionItem(icon: String, label: String, color: Color) -> some View {
        VStack(spacing: 6) {
            ZStack {
                RoundedRectangle(cornerRadius: 10)
                    .fill(color.opacity(0.09))
                    .frame(width: 40, height: 40)
                AnimatedSFSymbol(icon, color: color, size: 16, weight: .semibold, trigger: symbolAnimationToken)
            }
            Text(label)
                .font(.system(size: 11))
                .foregroundStyle(Color.tvGray700)
        }
        .frame(maxWidth: .infinity)
    }

    // MARK: - Referral Code

    private func referralCard(code: String) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(languageManager.text(.referralCode))
                .font(.system(size: 11, weight: .semibold))
                .foregroundStyle(Color.tvGray500)

            HStack {
                Text(code)
                    .font(.system(size: 20, weight: .bold))
                    .tracking(1)

                Spacer()

                Button {
                    UIPasteboard.general.string = code
                    HapticManager.notification(.success)
                } label: {
                    Image(systemName: "doc.on.doc")
                        .font(.system(size: 14))
                        .foregroundStyle(Color.tvGray500)
                        .padding(8)
                        .background(Color.tvGray100)
                        .clipShape(RoundedRectangle(cornerRadius: 8))
                }

                ShareLink(item: "Đăng ký \(Config.appName) nhận hạt gạo mua sắm: \(Config.webBaseURL)/register?ref=\(code)") {
                    HStack(spacing: 4) {
                        Image(systemName: "square.and.arrow.up")
                            .font(.system(size: 12))
                        Text(languageManager.text(.share))
                            .font(.system(size: 13, weight: .semibold))
                    }
                    .foregroundStyle(.white)
                    .padding(.horizontal, 14)
                    .padding(.vertical, 8)
                    .background(Color.tvPrimary)
                    .clipShape(Capsule())
                }
            }
        }
        .padding(16)
        .tvCard()
    }

    // MARK: - Personal Info

    private func personalInfoSection(user: User) -> some View {
        NavigationLink {
            EditProfileView()
        } label: {
            VStack(alignment: .leading, spacing: 0) {
                HStack {
                    sectionHeader(languageManager.text(.personalInfoSection))
                    Spacer()
                    Text(languageManager.text(.edit))
                        .font(.system(size: 13))
                        .foregroundStyle(Color.tvPrimary)
                        .padding(.trailing, 16)
                        .padding(.top, 12)
                }

                infoRow(icon: "person.text.rectangle", title: languageManager.text(.fullName), value: user.displayName)
                Divider().padding(.leading, 52)
                infoRow(icon: "envelope.fill", title: languageManager.text(.email), value: user.email)
                Divider().padding(.leading, 52)
                infoRow(icon: "phone.fill", title: languageManager.text(.phone), value: user.phone ?? languageManager.text(.notUpdated))
            }
            .tvCard()
        }
    }

    // MARK: - Bank Accounts

    private var bankAccountsSection: some View {
        NavigationLink {
            BankAccountsView()
        } label: {
            VStack(alignment: .leading, spacing: 0) {
                HStack {
                    sectionHeader(languageManager.text(.bankAccountsSection))
                    Spacer()
                    HStack(spacing: 2) {
                        Text(languageManager.text(.manage))
                            .font(.system(size: 13))
                            .foregroundStyle(Color.tvPrimary)
                        Image(systemName: "chevron.right")
                            .font(.system(size: 10))
                            .foregroundStyle(Color.tvPrimary)
                    }
                    .padding(.trailing, 16)
                    .padding(.top, 12)
                }

                if vm.bankAccounts.isEmpty {
                    Text(languageManager.text(.noBankAccount))
                        .font(.system(size: 13))
                        .foregroundStyle(Color.tvGray400)
                        .padding(16)
                } else {
                    ForEach(vm.bankAccounts) { bank in
                        bankRow(bank: bank)
                        if bank.id != vm.bankAccounts.last?.id {
                            Divider().padding(.horizontal, 16)
                        }
                    }
                }
            }
            .tvCard()
        }
    }

    private func bankRow(bank: BankAccount) -> some View {
        HStack(spacing: 12) {
            AsyncImage(url: bank.logoURL) { image in
                image.resizable().scaledToFit()
            } placeholder: {
                RoundedRectangle(cornerRadius: 6)
                    .fill(Color.tvGray100)
                    .overlay {
                        Text(bank.bankCode.prefix(2))
                            .font(.system(size: 10, weight: .bold))
                            .foregroundStyle(Color.tvGray500)
                    }
            }
            .frame(width: 32, height: 32)
            .clipShape(RoundedRectangle(cornerRadius: 6))

            VStack(alignment: .leading, spacing: 2) {
                HStack(spacing: 6) {
                    Text(bank.bankShortName ?? bank.bankCode)
                        .font(.system(size: 14, weight: .semibold))
                    if bank.isDefault == true {
                        Text(languageManager.text(.bankDefault))
                            .font(.system(size: 9, weight: .semibold))
                            .foregroundStyle(Color.tvPrimary)
                            .padding(.horizontal, 6)
                            .padding(.vertical, 2)
                            .background(Color.tvPrimaryLight)
                            .clipShape(Capsule())
                    }
                }
                Text(bank.accountNumber)
                    .font(.system(size: 13, weight: .medium))
                    .foregroundStyle(Color.tvGray700)
                Text(bank.accountHolderName)
                    .font(.system(size: 11))
                    .foregroundStyle(Color.tvGray500)
            }

            Spacer()
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 12)
    }

    // MARK: - Rank

    private func rankSection(rankInfo: UserRankInfo) -> some View {
        NavigationLink {
            // TODO: RankDetailView
        } label: {
            HStack(spacing: 12) {
                ZStack {
                    RoundedRectangle(cornerRadius: 10)
                        .fill(Color.rankColor(for: rankInfo.currentRank.code).opacity(0.1))
                        .frame(width: 40, height: 40)
                    AnimatedSFSymbol("crown.fill", color: Color.rankColor(for: rankInfo.currentRank.code), size: 16, weight: .semibold, trigger: symbolAnimationToken)
                }
                VStack(alignment: .leading, spacing: 2) {
                    Text(languageManager.text(.viewMemberRank))
                        .font(.system(size: 14, weight: .medium))
                        .foregroundStyle(Color.tvGray900)
                    Text(languageManager.rankSummary(rankName: rankInfo.currentRank.nameVi ?? rankInfo.currentRank.name, totalOrders: rankInfo.totalOrders))
                        .font(.system(size: 12))
                        .foregroundStyle(Color.tvGray500)
                }
                Spacer()
                Image(systemName: "chevron.right")
                    .font(.system(size: 12))
                    .foregroundStyle(Color.tvGray400)
            }
            .padding(14)
            .tvCard()
        }
    }

    // MARK: - Settings

    private var settingsSection: some View {
        VStack(alignment: .leading, spacing: 0) {
            sectionHeader(languageManager.text(.accountSection))

            VStack(alignment: .leading, spacing: 10) {
                HStack(alignment: .top, spacing: 12) {
                    AnimatedSFSymbol("globe.asia.australia.fill", color: Color.tvGray500, size: 16, weight: .regular, trigger: symbolAnimationToken)
                        .frame(width: 24)

                    VStack(alignment: .leading, spacing: 4) {
                        Text(languageManager.text(.languageTitle))
                            .font(.system(size: 14, weight: .medium))
                            .foregroundStyle(Color.tvGray900)
                        Text(languageManager.text(.languageSubtitle))
                            .font(.system(size: 12))
                            .foregroundStyle(Color.tvGray500)
                    }

                    Spacer(minLength: 12)
                }

                Picker("", selection: Binding(
                    get: { languageManager.selectedLanguage },
                    set: { languageManager.setLanguage($0) }
                )) {
                    Text(languageManager.text(.languageVietnamese)).tag(AppLanguage.vietnamese)
                    Text(languageManager.text(.languageEnglish)).tag(AppLanguage.english)
                }
                .pickerStyle(.segmented)
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 12)

            Divider().padding(.leading, 52)
            NavigationLink {
                SecuritySettingsView()
            } label: {
                settingsRow(icon: "lock.shield.fill", title: languageManager.text(.security), subtitle: languageManager.text(.securitySubtitle))
            }
            Divider().padding(.leading, 52)
            NavigationLink {
                NotificationsView()
            } label: {
                settingsRow(icon: "bell.fill", title: languageManager.text(.notifications), subtitle: languageManager.text(.notificationsSubtitle))
            }
            Divider().padding(.leading, 52)
            NavigationLink {
                SupportView()
            } label: {
                settingsRow(icon: "questionmark.circle.fill", title: languageManager.text(.supportCenter), subtitle: languageManager.text(.supportSubtitle))
            }
        }
        .tvCard()
    }

    private var deleteAccountShortcutSection: some View {
        NavigationLink {
            SecuritySettingsView()
        } label: {
            HStack(spacing: 12) {
                AnimatedSFSymbol("trash.circle.fill", color: Color.tvDanger, size: 18, weight: .semibold, trigger: symbolAnimationToken)
                    .frame(width: 24)

                VStack(alignment: .leading, spacing: 2) {
                    Text("Xóa tài khoản")
                        .font(.system(size: 14, weight: .semibold))
                        .foregroundStyle(Color.tvDanger)
                    Text("Xóa vĩnh viễn sau 30 ngày, có thể khôi phục trong thời gian chờ")
                        .font(.system(size: 12))
                        .foregroundStyle(Color.tvGray500)
                }

                Spacer()

                Image(systemName: "chevron.right")
                    .font(.system(size: 12))
                    .foregroundStyle(Color.tvGray400)
            }
            .padding(14)
            .tvCard()
        }
    }

    // MARK: - Logout

    private var logoutSection: some View {
        Button {
            showLogoutAlert = true
        } label: {
            HStack(spacing: 12) {
                AnimatedSFSymbol("rectangle.portrait.and.arrow.right", color: Color.tvDanger, size: 16, weight: .semibold, trigger: symbolAnimationToken)
                Text(languageManager.text(.logout))
                    .font(.system(size: 14, weight: .medium))
                    .foregroundStyle(Color.tvDanger)
                Spacer()
                Image(systemName: "chevron.right")
                    .font(.system(size: 12))
                    .foregroundStyle(Color.tvGray400)
            }
            .padding(14)
            .tvCard()
        }
    }

    // MARK: - Helpers

    private func sectionHeader(_ title: String) -> some View {
        Text(title)
            .font(.system(size: 11, weight: .semibold))
            .foregroundStyle(Color.tvGray500)
            .padding(.horizontal, 16)
            .padding(.top, 14)
            .padding(.bottom, 8)
    }

    private func infoRow(icon: String, title: String, value: String) -> some View {
        HStack(spacing: 12) {
            AnimatedSFSymbol(icon, color: Color.tvGray500, size: 16, weight: .regular, trigger: symbolAnimationToken)
                .frame(width: 24)

            VStack(alignment: .leading, spacing: 2) {
                Text(title)
                    .font(.system(size: 14, weight: .medium))
                    .foregroundStyle(Color.tvGray900)
                Text(value)
                    .font(.system(size: 12))
                    .foregroundStyle(Color.tvGray500)
            }

            Spacer()

            Image(systemName: "chevron.right")
                .font(.system(size: 12))
                .foregroundStyle(Color.tvGray400)
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 12)
    }

    private func settingsRow(icon: String, title: String, subtitle: String) -> some View {
        HStack(spacing: 12) {
            AnimatedSFSymbol(icon, color: Color.tvGray500, size: 16, weight: .regular, trigger: symbolAnimationToken)
                .frame(width: 24)

            VStack(alignment: .leading, spacing: 2) {
                Text(title)
                    .font(.system(size: 14, weight: .medium))
                    .foregroundStyle(Color.tvGray900)
                Text(subtitle)
                    .font(.system(size: 12))
                    .foregroundStyle(Color.tvGray500)
            }

            Spacer()

            Image(systemName: "chevron.right")
                .font(.system(size: 12))
                .foregroundStyle(Color.tvGray400)
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 12)
    }
}

struct ProfileRow: View {
    let icon: String
    let title: String
    let color: Color

    var body: some View {
        HStack(spacing: 12) {
            AnimatedSFSymbol(icon, color: color, size: 16, weight: .regular)
                .frame(width: 24)
            Text(title)
        }
    }
}

#Preview {
    ProfileView()
        .environment(AuthManager())
        .environment(DeepLinkRouter())
        .environment(AppLanguageManager())
}
