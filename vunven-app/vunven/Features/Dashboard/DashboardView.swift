import SwiftUI

// MARK: - ViewModel

@Observable
@MainActor
final class DashboardViewModel {
    var user: User?
    var summary: CashbackSummary?
    var coinBalance: CoinBalance?
    var rankInfo: UserRankInfo?
    var recentTransactions: [Transaction] = []
    var randomDealProducts: [FlashDealProduct] = []
    var dashboardCampaignLinks: [AccessTradeCampaignLink] = []
    var banners: [Banner] = []
    var homeShortcuts: [MobileExtensionShortcut] = []
    var isLoading = false
    var error: String?

    // Link generator
    var linkInput = ""
    var generatedLink = ""
    var isGenerating = false
    var showCopied = false
    var linkError: String?
    var priceHistory: PriceHistoryResponse?
    var isLoadingPrice = false

    var detectedPlatform: String {
        let url = linkInput.lowercased()
        if url.contains("shopee") || url.contains("shp.ee") { return "shopee" }
        if url.contains("tiktok") || url.contains("vt.tiktok") { return "tiktok" }
        if url.contains("lazada") || url.contains("s.lazada") { return "lazada" }
        return ""
    }

    var platformName: String {
        switch detectedPlatform {
        case "shopee": return "Shopee"
        case "tiktok": return "TikTok Shop"
        case "lazada": return "Lazada"
        default: return ""
        }
    }

    var platformIcon: String {
        switch detectedPlatform {
        case "shopee": return "cart.fill"
        case "tiktok": return "music.note"
        case "lazada": return "bag.fill"
        default: return "link"
        }
    }

    func load(isAuthenticated: Bool, currentUserId: Int? = nil) async {
        let cache = CacheManager.shared

        // Phase 1: Load cached data instantly (no loading indicator)
        let hasCachedData = await loadFromCache(
            isAuthenticated: isAuthenticated,
            currentUserId: currentUserId
        )

        // Show loading only if no cached data
        if !hasCachedData {
            isLoading = true
        }
        error = nil

        // Phase 2: Fetch fresh data in background
        // Public data — parallel fetch
        async let freshBanners: [Banner]? = try? APIClient.shared.request(.banners())
        async let freshCampaigns: [AccessTradeCampaignLink]? = try? APIClient.shared.request(.accessTradeCampaignLinks(surface: "ios_dashboard"))
        async let freshHomeShortcuts: [MobileExtensionShortcut]? = try? APIClient.shared.request(.mobileExtensions(placement: "home.shortcuts"))

        let (b, c, shortcuts) = await (freshBanners, freshCampaigns, freshHomeShortcuts)

        if let b {
            banners = b
            await cache.save(b, for: AppCache.banners)
        }
        if let c {
            dashboardCampaignLinks = c
            await cache.save(c, for: AppCache.dashboardCampaigns)
        }
        homeShortcuts = (shortcuts ?? [])
            .filter { $0.actionType == "native_module" }
            .sorted { ($0.sortOrder ?? Int.max) < ($1.sortOrder ?? Int.max) }

        await loadRandomDeals()

        if isAuthenticated {
            do {
                let u: User = try await APIClient.shared.request(.me)
                let s: CashbackSummary = try await APIClient.shared.request(.cashbackSummary)
                let bal: CoinBalance? = try? await APIClient.shared.requestDirect(.balance)
                let r: UserRankInfo? = try? await APIClient.shared.request(.rank)
                let tx: TransactionsResponse? = try? await APIClient.shared.request(.transactions(page: 1, limit: 5))

                user = u
                summary = s
                coinBalance = bal
                rankInfo = r
                recentTransactions = tx?.data ?? []

                await cache.save(u, for: AppCache.userProfile(userId: u.userId))
                await cache.save(s, for: AppCache.cashbackSummary(userId: u.userId))
                if let bal {
                    await cache.save(bal, for: AppCache.coinBalance(userId: u.userId))
                }
            } catch {
                self.error = error.localizedDescription
            }
        }

        isLoading = false
    }

    /// Load cached data for instant display. Returns true if any data was loaded.
    private func loadFromCache(isAuthenticated: Bool, currentUserId: Int?) async -> Bool {
        let cache = CacheManager.shared
        var loaded = false

        if let cached: [Banner] = await cache.loadStale(for: AppCache.banners) {
            banners = cached
            loaded = true
        }
        if let cached: [AccessTradeCampaignLink] = await cache.loadStale(for: AppCache.dashboardCampaigns) {
            dashboardCampaignLinks = cached
            loaded = true
        }

        if isAuthenticated {
            let cachedUserId = await cache.activeUserID()
            let resolvedUserId = currentUserId ?? cachedUserId
            if let resolvedUserId {
                if let cached: User = await cache.loadStale(for: AppCache.userProfile(userId: resolvedUserId)) {
                    user = cached
                    loaded = true
                }
                if let cached: CashbackSummary = await cache.loadStale(for: AppCache.cashbackSummary(userId: resolvedUserId)) {
                    summary = cached
                    loaded = true
                }
                if let cached: CoinBalance = await cache.loadStale(for: AppCache.coinBalance(userId: resolvedUserId)) {
                    coinBalance = cached
                    loaded = true
                }
            }
        }

        return loaded
    }

    private func loadRandomDeals() async {
        guard let slots: FlashDealTimeSlotsResponse = try? await APIClient.shared.request(.flashDealTimeSlots) else {
            randomDealProducts = []
            return
        }

        guard let startTime = slots.defaultStartTime ?? slots.timeSlots.first?.startTime,
              let response: FlashDealProductsResponse = try? await APIClient.shared.request(
                .flashDealProducts(startTime: startTime, priceRange: "1K")
              ) else {
            randomDealProducts = []
            return
        }

        randomDealProducts = Array(response.products.shuffled().prefix(16))
    }

    func generateLink() async {
        guard !linkInput.isEmpty else { return }
        isGenerating = true
        linkError = nil
        priceHistory = nil
        generatedLink = ""

        do {
            switch detectedPlatform {
            case "shopee":
                // Shopee: { success, shortLink } — NOT wrapped in data
                let response: ShopeeGenerateLinkResponse = try await APIClient.shared.requestDirect(.generateShopeeLink(url: linkInput))
                if response.success == true, let link = response.shortLink {
                    generatedLink = link
                } else {
                    linkError = response.message ?? "Không tạo được link"
                }

            case "tiktok":
                let data: GenerateLinkData = try await APIClient.shared.request(.generateTikTokLink(url: linkInput))
                generatedLink = data.shortUrl ?? data.affiliateUrl ?? ""

            case "lazada":
                let data: GenerateLinkData = try await APIClient.shared.request(.generateLazadaLink(url: linkInput))
                generatedLink = data.shortUrl ?? data.affiliateUrl ?? ""

            default:
                // Fallback unified endpoint
                let response: [String: String] = try await APIClient.shared.request(
                    .generateLink(url: linkInput)
                )
                generatedLink = response["shortUrl"] ?? response["affiliateUrl"] ?? response["url"] ?? ""
            }

            if !generatedLink.isEmpty {
                HapticManager.notification(.success)
            } else {
                linkError = "Không tạo được link nhận hạt gạo"
            }
        } catch let error as APIError {
            if case .clientError(let msg) = error {
                linkError = msg
            } else {
                linkError = error.localizedDescription
            }
        } catch {
            linkError = error.localizedDescription
        }
        isGenerating = false

        // Fetch price history (Shopee only)
        if detectedPlatform == "shopee" && !linkInput.isEmpty {
            isLoadingPrice = true
            do {
                let result: PriceHistoryResponse = try await APIClient.shared.requestDirect(.priceHistory(url: linkInput))
                priceHistory = result
                #if DEBUG
                print("[PriceHistory] product: \(result.product?.name ?? "nil"), prices count: \(result.history?.prices?.count ?? 0)")
                #endif
            } catch {
                #if DEBUG
                print("[PriceHistory] Error: \(error)")
                #endif
            }
            isLoadingPrice = false
        }
    }

    func pasteFromClipboard() {
        if let string = UIPasteboard.general.string {
            linkInput = string
        }
    }

    func copyLink() {
        UIPasteboard.general.string = generatedLink
        showCopied = true
        HapticManager.notification(.success)
        Task { @MainActor in
            try? await Task.sleep(for: .seconds(2))
            showCopied = false
        }
    }
}

// MARK: - Dashboard View

struct DashboardView: View {
    @Environment(AuthManager.self) private var authManager
    @Environment(DeepLinkRouter.self) private var deepLinkRouter
    @State private var vm = DashboardViewModel()
    @State private var showLogin = false
    @State private var bannerPage = 0
    @State private var bannerTimer: Timer?
    @State private var chartSelectedIndex: Int? = nil
    @State private var selectedDealProduct: FlashDealProduct?
    @State private var selectedCampaignRedirect: AccessTradeCampaignRedirectTarget?
    @State private var campaignAlertMessage: String?
    @State private var coachmarkStep: DashboardCoachmarkStep?
    @State private var miniAppAnimationToken = 0
    @AppStorage("dashboard_coachmark_seen_v1") private var hasSeenDashboardCoachmark = false
    @FocusState private var isLinkInputFocused: Bool

    var body: some View {
        NavigationStack {
        ScrollView(showsIndicators: false) {
            VStack(spacing: 0) {
                // Header
                headerBar
                    .padding(.horizontal, 16)
                    .padding(.top, 8)
                    .padding(.bottom, 12)

                // Banner
                bannerSection

                // Link Input
                linkInputSection
                    .padding(.horizontal, 16)
                    .padding(.top, 16)
                    .coachmarkHighlight(active: coachmarkStep == .linkInput)
                    .zIndex(coachmarkStep == .linkInput ? 2 : 0)

                // Core user flows
                primaryFlowSection
                    .padding(.horizontal, 16)
                    .padding(.top, 12)
                    .coachmarkHighlight(active: coachmarkStep == .miniApp)
                    .zIndex(coachmarkStep == .miniApp ? 2 : 0)

                // Cashback Summary → tap to hạt gạo history
                if let summary = vm.summary {
                    NavigationLink {
                        XuHistoryView()
                    } label: {
                        CashbackSummaryCard(
                            summary: summary,
                            coinBalance: vm.coinBalance,
                            userCoinBalance: authManager.user?.coinBalance ?? 0
                        )
                    }
                    .padding(.horizontal, 16)
                    .padding(.top, 12)
                }

                // Deal cards
                dealsSection
                    .padding(.horizontal, 16)
                    .padding(.top, 12)

                if !vm.randomDealProducts.isEmpty {
                    randomDealsSection
                        .padding(.horizontal, 16)
                        .padding(.top, 16)
                }

                if !vm.dashboardCampaignLinks.isEmpty {
                    campaignLinksSection
                        .padding(.horizontal, 16)
                        .padding(.top, 16)
                }

                // Recent Transactions
                if authManager.isAuthenticated && !vm.recentTransactions.isEmpty {
                    transactionsSection
                        .padding(.horizontal, 16)
                        .padding(.top, 16)
                }

                Spacer().frame(height: 100)
            }
        }
        .background(Color.tvBackground)
        .refreshable { await vm.load(isAuthenticated: authManager.isAuthenticated, currentUserId: authManager.user?.userId) }
        .task { await vm.load(isAuthenticated: authManager.isAuthenticated, currentUserId: authManager.user?.userId) }
        .onAppear {
            startCoachmarkIfNeeded()
            playMiniAppAnimation(after: .milliseconds(700))
        }
        .onChange(of: authManager.isAuthenticated) { _, isAuthenticated in
            Task {
                await vm.load(isAuthenticated: isAuthenticated, currentUserId: authManager.user?.userId)
            }
        }
        .onChange(of: authManager.user?.userId) { _, userId in
            guard authManager.isAuthenticated else { return }
            Task {
                await vm.load(isAuthenticated: true, currentUserId: userId)
            }
        }
        .sheet(isPresented: $showLogin) { LoginView() }
        .fullScreenCover(item: $selectedDealProduct) { product in
            AffiliateRedirectView(
                url: URL(string: product.productUrl)!,
                productName: product.productName
            )
        }
        .fullScreenCover(item: $selectedCampaignRedirect) { target in
            AffiliateRedirectView(
                url: target.url,
                productName: target.productName
            )
        }
        .alert("Không thể mở ưu đãi", isPresented: Binding(
            get: { campaignAlertMessage != nil },
            set: { if !$0 { campaignAlertMessage = nil } }
        )) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(campaignAlertMessage ?? "")
        }
        .overlay {
            if let coachmarkStep {
                DashboardCoachmarkOverlay(
                    step: coachmarkStep,
                    onSkip: finishCoachmark,
                    onNext: advanceCoachmark
                )
                .zIndex(1)
            }
        }
        } // NavigationStack
    }

    private func startCoachmarkIfNeeded() {
        guard !hasSeenDashboardCoachmark, coachmarkStep == nil else { return }
        Task { @MainActor in
            try? await Task.sleep(for: .milliseconds(550))
            guard !hasSeenDashboardCoachmark, coachmarkStep == nil else { return }
            withAnimation(.easeInOut(duration: 0.2)) {
                coachmarkStep = .linkInput
            }
        }
    }

    private func advanceCoachmark() {
        switch coachmarkStep {
        case .linkInput:
            withAnimation(.easeInOut(duration: 0.2)) {
                coachmarkStep = .miniApp
            }
            playMiniAppAnimation(after: .milliseconds(220))
        case .miniApp, .none:
            finishCoachmark()
        }
    }

    private func finishCoachmark() {
        hasSeenDashboardCoachmark = true
        withAnimation(.easeInOut(duration: 0.2)) {
            coachmarkStep = nil
        }
    }

    private func playMiniAppAnimation(after delay: Duration? = nil) {
        Task { @MainActor in
            if let delay {
                try? await Task.sleep(for: delay)
            }
            miniAppAnimationToken += 1
        }
    }

    private func miniAppTapFeedback() {
        miniAppAnimationToken += 1
        HapticManager.impact(.light)
    }

    // MARK: - Header Bar (Logo + hạt gạo + Avatar)

    private var headerBar: some View {
        HStack(spacing: 12) {
            // Logo
            Image(Config.logoAssetName)
                .resizable()
                .scaledToFit()
                .frame(height: 32)

            Spacer()

            if authManager.isAuthenticated {
                // hạt gạo balance pill
                Button {
                    // Navigate to profile/balance
                } label: {
                    HStack(spacing: 6) {
                        Image(systemName: "dollarsign.circle.fill")
                            .font(.system(size: 16))
                            .foregroundStyle(Color.tvPrimary)
                        Text((authManager.user?.coinBalance ?? 0).riceGrains)
                            .font(.system(size: 13, weight: .semibold))
                            .foregroundStyle(Color.tvGray900)
                    }
                    .padding(.horizontal, 12)
                    .padding(.vertical, 6)
                    .background(Color.tvGray100)
                    .clipShape(Capsule())
                }

                // Avatar
                if let user = authManager.user {
                    avatarView(user: user)
                }
            } else {
                Button {
                    showLogin = true
                } label: {
                    Text("Đăng nhập")
                        .font(.system(size: 13, weight: .semibold))
                        .foregroundStyle(.white)
                        .padding(.horizontal, 16)
                        .padding(.vertical, 8)
                        .background(Color.tvPrimary)
                        .clipShape(Capsule())
                }
            }
        }
    }

    private func avatarView(user: User) -> some View {
        Group {
            if let avatarUrl = user.avatar, let url = URL(string: avatarUrl) {
                AsyncImage(url: url) { image in
                    image.resizable().scaledToFill()
                } placeholder: {
                    avatarPlaceholder(user: user)
                }
            } else {
                avatarPlaceholder(user: user)
            }
        }
        .frame(width: 34, height: 34)
        .clipShape(Circle())
    }

    private func avatarPlaceholder(user: User) -> some View {
        ZStack {
            Circle().fill(Color.tvPrimary.opacity(0.12))
            Text(String(user.fullName.prefix(1)).uppercased())
                .font(.system(size: 14, weight: .bold))
                .foregroundStyle(Color.tvPrimary)
        }
    }

    // MARK: - Banner Carousel

    private var bannerSection: some View {
        Group {
            if !vm.banners.isEmpty {
                TabView(selection: $bannerPage) {
                    ForEach(Array(vm.banners.enumerated()), id: \.element.id) { index, banner in
                        Button {
                            // Track click
                            Task { try? await APIClient.shared.requestVoid(.bannerClick(banner.bannerId)) }
                            // Open link
                            if let linkUrl = banner.linkUrl {
                                if banner.linkType == "deeplink", let _ = URL(string: linkUrl) {
                                    // Handle in-app deep link
                                    NotificationCenter.default.post(
                                        name: .handleDeepLink,
                                        object: nil,
                                        userInfo: ["url": linkUrl]
                                    )
                                } else if let url = URL(string: linkUrl) {
                                    if !deepLinkRouter.openShortLink(url) {
                                        UIApplication.shared.open(url)
                                    }
                                }
                            }
                        } label: {
                            AsyncImage(url: URL(string: banner.imageUrl)) { phase in
                                switch phase {
                                case .success(let image):
                                    image
                                        .resizable()
                                        .scaledToFit()
                                default:
                                    bannerPlaceholder(title: banner.title)
                                }
                            }
                            .frame(maxWidth: .infinity)
                            .frame(height: 170)
                            .clipShape(RoundedRectangle(cornerRadius: 14))
                        }
                        .padding(.horizontal, 16)
                        .tag(index)
                    }
                }
                .frame(height: 186)
                .tabViewStyle(.page(indexDisplayMode: .automatic))
                .onAppear { startBannerTimer() }
                .onDisappear { bannerTimer?.invalidate() }
            } else {
                RoundedRectangle(cornerRadius: 14)
                    .fill(
                        LinearGradient(
                            colors: [Color.tvPrimary, Color.tvPrimary.opacity(0.75)],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        )
                    )
                    .frame(height: 170)
                    .overlay {
                        VStack(spacing: 8) {
                            Text("Hạt gạo thưởng mua sắm")
                                .font(.title3.bold())
                                .foregroundStyle(.white)
                            Text("Shopee · TikTok Shop · Lazada")
                                .font(.subheadline)
                                .foregroundStyle(.white.opacity(0.85))
                        }
                    }
                    .padding(.horizontal, 16)
            }
        }
    }

    private func startBannerTimer() {
        bannerTimer?.invalidate()
        guard vm.banners.count > 1 else { return }
        bannerTimer = Timer.scheduledTimer(withTimeInterval: 4, repeats: true) { _ in
            Task { @MainActor in
                withAnimation(.easeInOut(duration: 0.4)) {
                    bannerPage = (bannerPage + 1) % vm.banners.count
                }
            }
        }
    }

    private func bannerPlaceholder(title: String) -> some View {
        RoundedRectangle(cornerRadius: 14)
            .fill(
                LinearGradient(
                    colors: [Color.tvPrimary.opacity(0.9), Color.tvPrimary.opacity(0.6)],
                    startPoint: .topLeading,
                    endPoint: .bottomTrailing
                )
            )
            .overlay {
                VStack(spacing: 6) {
                    Text(title)
                        .font(.headline)
                        .foregroundStyle(.white)
                }
                .padding()
            }
    }

    // MARK: - Link Input Section

    private var linkInputSection: some View {
        VStack(spacing: 0) {
            if vm.generatedLink.isEmpty {
                // Input mode
                VStack(spacing: 8) {
                    HStack(spacing: 10) {
                        HStack(spacing: 8) {
                            Image(systemName: vm.detectedPlatform.isEmpty ? "link" : vm.platformIcon)
                                .font(.system(size: 15))
                                .foregroundStyle(vm.detectedPlatform.isEmpty ? Color.tvGray400 : Color.tvPrimary)

                            TextField("Dán link sản phẩm...", text: $vm.linkInput)
                                .font(.system(size: 14))
                                .textInputAutocapitalization(.never)
                                .autocorrectionDisabled()
                                .focused($isLinkInputFocused)
                                .onChange(of: vm.linkInput) {
                                    // Auto-generate when platform detected (paste or type full URL)
                                    if !vm.detectedPlatform.isEmpty && !vm.isGenerating && vm.generatedLink.isEmpty {
                                        Task { await vm.generateLink() }
                                    }
                                }

                            if vm.linkInput.isEmpty {
                                Button(action: vm.pasteFromClipboard) {
                                    Text("Dán")
                                        .font(.system(size: 12, weight: .semibold))
                                        .foregroundStyle(Color.tvPrimary)
                                        .padding(.horizontal, 10)
                                        .padding(.vertical, 5)
                                        .background(Color.tvPrimaryLight)
                                        .clipShape(Capsule())
                                }
                            } else {
                                Button {
                                    vm.linkInput = ""
                                } label: {
                                    Image(systemName: "xmark.circle.fill")
                                        .font(.system(size: 16))
                                        .foregroundStyle(Color.tvGray400)
                                }
                            }

                            if vm.isGenerating {
                                ProgressView().scaleEffect(0.7)
                            }
                        }
                        .padding(.horizontal, 12)
                        .frame(height: 44)
                        .background(Color.tvGray50)
                        .clipShape(RoundedRectangle(cornerRadius: 10))
                    }

                    if !vm.detectedPlatform.isEmpty {
                        HStack(spacing: 4) {
                            Circle().fill(Color.tvPrimary).frame(width: 6, height: 6)
                            Text("\(vm.platformName) detected")
                                .font(.system(size: 11, weight: .medium))
                                .foregroundStyle(Color.tvPrimary)
                            Spacer()
                        }
                    }

                    if let error = vm.linkError {
                        HStack(spacing: 4) {
                            Image(systemName: "exclamationmark.circle").font(.system(size: 12))
                            Text(error).font(.system(size: 12))
                        }
                        .foregroundStyle(Color.tvDanger)
                        .frame(maxWidth: .infinity, alignment: .leading)
                    }
                }
                .padding(14)
                .tvCard()
            } else {
                // Result mode — link replaces input
                VStack(spacing: 12) {
                    // Guide text (replaces input)
                    HStack(spacing: 8) {
                        Image(systemName: "hand.tap.fill")
                            .font(.system(size: 14))
                            .foregroundStyle(Color.tvPrimary)
                        Text("Hãy bấm link bên dưới để nhận hạt gạo ngay bạn nhé ^^")
                            .font(.system(size: 13, weight: .medium))
                            .foregroundStyle(Color.tvGray700)
                        Spacer()
                        Button {
                            vm.linkInput = ""
                            vm.generatedLink = ""
                            vm.priceHistory = nil
                            vm.linkError = nil
                        } label: {
                            Image(systemName: "xmark.circle.fill")
                                .font(.system(size: 18))
                                .foregroundStyle(Color.tvGray400)
                        }
                    }
                    .padding(.horizontal, 14)
                    .frame(height: 44)
                    .background(Color.tvPrimaryLight)
                    .clipShape(RoundedRectangle(cornerRadius: 10))

                    // Tappable link
                    Button {
                        if let url = URL(string: vm.generatedLink) {
                            if !deepLinkRouter.openShortLink(url) {
                                UIApplication.shared.open(url)
                            }
                        }
                    } label: {
                        HStack(spacing: 10) {
                            Image(systemName: vm.platformIcon)
                                .font(.system(size: 16))
                                .foregroundStyle(Color.tvPrimary)

                            Text(vm.generatedLink)
                                .font(.system(size: 13, weight: .medium))
                                .foregroundStyle(Color.tvPrimary)
                                .lineLimit(1)

                            Spacer()

                            Image(systemName: "arrow.up.right")
                                .font(.system(size: 12, weight: .bold))
                                .foregroundStyle(Color.tvPrimary)
                        }
                        .padding(.horizontal, 14)
                        .frame(height: 46)
                        .background(Color.tvPrimaryLight)
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                    }

                    // Product info
                    if let product = vm.priceHistory?.product {
                        HStack(spacing: 12) {
                            if let imageUrl = product.image, let url = URL(string: imageUrl) {
                                AsyncImage(url: url) { image in
                                    image.resizable().scaledToFill()
                                } placeholder: {
                                    RoundedRectangle(cornerRadius: 8).fill(Color.tvGray100)
                                }
                                .frame(width: 56, height: 56)
                                .clipShape(RoundedRectangle(cornerRadius: 10))
                            }

                            VStack(alignment: .leading, spacing: 4) {
                                Text(product.name ?? "Sản phẩm")
                                    .font(.system(size: 14, weight: .medium))
                                    .lineLimit(2)
                                    .foregroundStyle(Color.tvGray900)

                                HStack(spacing: 8) {
                                    if product.price > 0 {
                                        Text(Double(product.price).vnd)
                                            .font(.system(size: 15, weight: .bold))
                                            .foregroundStyle(Color.tvDanger)
                                    }
                                    if product.price_before_discount > product.price {
                                        Text(Double(product.price_before_discount).vnd)
                                            .font(.system(size: 12))
                                            .foregroundStyle(Color.tvGray400)
                                            .strikethrough()

                                        let discount = 100 - (product.price * 100 / max(product.price_before_discount, 1))
                                        Text("-\(discount)%")
                                            .font(.system(size: 11, weight: .bold))
                                            .foregroundStyle(.white)
                                            .padding(.horizontal, 5)
                                            .padding(.vertical, 2)
                                            .background(Color.tvDanger)
                                            .clipShape(RoundedRectangle(cornerRadius: 4))
                                    }
                                }

                                // Rating + sold
                                HStack(spacing: 10) {
                                    if let rating = product.rating_avg, !rating.isEmpty, rating != "0" {
                                        HStack(spacing: 2) {
                                            Image(systemName: "star.fill")
                                                .font(.system(size: 9))
                                                .foregroundStyle(Color.tvWarning)
                                            Text(rating)
                                                .font(.system(size: 11))
                                                .foregroundStyle(Color.tvGray500)
                                        }
                                    }
                                    if product.historical_sold > 0 {
                                        Text("Đã bán \(product.historical_sold > 1000 ? "\(product.historical_sold / 1000)K+" : "\(product.historical_sold)")")
                                            .font(.system(size: 11))
                                            .foregroundStyle(Color.tvGray500)
                                    }
                                    if let location = product.shop_location, !location.isEmpty {
                                        Text(location)
                                            .font(.system(size: 11))
                                            .foregroundStyle(Color.tvGray400)
                                    }
                                }
                            }
                            Spacer()
                        }
                    }

                    // Price chart
                    if let history = vm.priceHistory?.history, history.priceValues.count > 1 {
                        priceChartView(prices: history.priceValues, timestamps: history.tsValues)
                    } else if vm.priceHistory?.product != nil && !vm.isLoadingPrice {
                        HStack(spacing: 6) {
                            Image(systemName: "chart.line.uptrend.xyaxis").font(.system(size: 12))
                            Text("Chưa có dữ liệu lịch sử giá").font(.system(size: 11))
                        }
                        .foregroundStyle(Color.tvGray400)
                    }

                    if vm.isLoadingPrice {
                        HStack(spacing: 6) {
                            ProgressView().scaleEffect(0.7)
                            Text("Đang tải lịch sử giá...").font(.system(size: 11)).foregroundStyle(Color.tvGray400)
                        }
                    }

                    // Action buttons
                    HStack(spacing: 10) {
                        Button(action: vm.copyLink) {
                            HStack(spacing: 5) {
                                Image(systemName: vm.showCopied ? "checkmark" : "doc.on.doc")
                                    .font(.system(size: 13))
                                Text(vm.showCopied ? "Đã chép!" : "Sao chép link")
                                    .font(.system(size: 13, weight: .semibold))
                            }
                            .foregroundStyle(.white)
                            .frame(maxWidth: .infinity)
                            .frame(height: 40)
                            .background(vm.showCopied ? Color.tvSuccess : Color.tvPrimary)
                            .clipShape(RoundedRectangle(cornerRadius: 10))
                        }

                        ShareLink(item: vm.generatedLink) {
                            HStack(spacing: 5) {
                                Image(systemName: "square.and.arrow.up")
                                    .font(.system(size: 13))
                                Text("Chia sẻ")
                                    .font(.system(size: 13, weight: .medium))
                            }
                            .foregroundStyle(Color.tvGray700)
                            .frame(maxWidth: .infinity)
                            .frame(height: 40)
                            .background(Color.tvGray100)
                            .clipShape(RoundedRectangle(cornerRadius: 10))
                        }
                    }
                }
                .padding(14)
                .tvCard()
            }
        }
    }

    // MARK: - Price Chart

    private func priceChartView(prices: [Int], timestamps: [Int]) -> some View {
        let currentPrice = prices.last ?? 0
        let minPrice = prices.min() ?? 0
        let maxPrice = prices.max() ?? 0
        let variation = maxPrice > 0 ? (maxPrice - minPrice) * 100 / maxPrice : 0

        let priceStatus: String = {
            guard prices.count > 1 else { return "—" }
            let recent = prices.suffix(3)
            let avg = recent.reduce(0, +) / max(recent.count, 1)
            if abs(currentPrice - avg) < avg / 20 { return "Ổn định" }
            return currentPrice < avg ? "Đang giảm" : "Đang tăng"
        }()

        return VStack(spacing: 10) {
            // Summary cards
            HStack(spacing: 8) {
                priceSummaryCard(label: "HIỆN TẠI", value: Double(currentPrice).vnd, subtitle: priceStatus, color: Color.tvGray700, bgColor: Color.tvGray50)
                priceSummaryCard(label: "THẤP", value: Double(minPrice).vnd, subtitle: nil, color: Color.tvSuccess, bgColor: Color.tvSuccessLight)
                priceSummaryCard(label: "CAO", value: Double(maxPrice).vnd, subtitle: nil, color: Color.tvPrimary, bgColor: Color.tvPrimaryLight)
                priceSummaryCard(label: "BIẾN", value: "\(variation)%", subtitle: nil, color: Color.tvWarning, bgColor: Color.tvWarningLight)
            }

            // Interactive Chart
            VStack(spacing: 4) {
                GeometryReader { geo in
                    let chartMinP = Double(minPrice) * 0.95
                    let chartMaxP = Double(maxPrice) * 1.05
                    let range = max(chartMaxP - chartMinP, 1)
                    let leftMargin: CGFloat = 36
                    let bottomMargin: CGFloat = 18
                    let topMargin: CGFloat = 24 // space for tooltip
                    let w = geo.size.width - leftMargin
                    let h = geo.size.height - bottomMargin - topMargin

                    // Y-axis grid lines + labels
                    ForEach(0..<4, id: \.self) { i in
                        let fraction = Double(i) / 3.0
                        let yVal = chartMinP + range * (1 - fraction)
                        let y = topMargin + h * fraction

                        Path { path in
                            path.move(to: CGPoint(x: leftMargin, y: y))
                            path.addLine(to: CGPoint(x: leftMargin + w, y: y))
                        }
                        .stroke(Color.tvGray200, lineWidth: 0.5)

                        Text(compactPrice(yVal))
                            .font(.system(size: 8))
                            .foregroundStyle(Color.tvGray400)
                            .position(x: 16, y: y)
                    }

                    // Gradient fill
                    smoothFilledPath(prices: prices, chartMinP: chartMinP, range: range, w: w, h: h, offsetX: leftMargin, topOffset: topMargin)
                        .fill(
                            LinearGradient(
                                colors: [Color.tvPrimary.opacity(0.3), Color.tvPrimary.opacity(0.03)],
                                startPoint: .top,
                                endPoint: .bottom
                            )
                        )

                    // Smooth line
                    smoothLinePath(prices: prices, chartMinP: chartMinP, range: range, w: w, h: h, offsetX: leftMargin, topOffset: topMargin)
                        .stroke(Color.tvPrimary, lineWidth: 2)

                    // Current price dot
                    let lastX = leftMargin + w
                    let lastY = topMargin + h * (1 - (Double(currentPrice) - chartMinP) / range)
                    Circle().fill(Color.tvPrimary.opacity(0.2)).frame(width: 14, height: 14).position(x: lastX, y: lastY)
                    Circle().fill(Color.tvPrimary).frame(width: 6, height: 6).position(x: lastX, y: lastY)

                    // Selected point tooltip
                    if let idx = chartSelectedIndex, idx < prices.count {
                        let sx = leftMargin + w * Double(idx) / Double(max(prices.count - 1, 1))
                        let sy = topMargin + h * (1 - (Double(prices[idx]) - chartMinP) / range)

                        // Vertical line
                        Path { path in
                            path.move(to: CGPoint(x: sx, y: topMargin))
                            path.addLine(to: CGPoint(x: sx, y: topMargin + h))
                        }
                        .stroke(Color.tvGray400, style: StrokeStyle(lineWidth: 0.5, dash: [4]))

                        // Dot
                        Circle().fill(.white).frame(width: 10, height: 10).position(x: sx, y: sy)
                        Circle().fill(Color.tvPrimary).frame(width: 6, height: 6).position(x: sx, y: sy)

                        // Tooltip box
                        let tooltipDate = idx < timestamps.count ? formatTimestamp(timestamps[idx]) : ""
                        let tooltipPrice = Double(prices[idx]).vnd

                        VStack(spacing: 2) {
                            Text(tooltipDate)
                                .font(.system(size: 9))
                                .foregroundStyle(Color.tvGray500)
                            Text(tooltipPrice)
                                .font(.system(size: 11, weight: .bold))
                                .foregroundStyle(Color.tvPrimary)
                        }
                        .padding(.horizontal, 8)
                        .padding(.vertical, 4)
                        .background(Color.white)
                        .clipShape(RoundedRectangle(cornerRadius: 6))
                        .shadow(color: .black.opacity(0.1), radius: 4, x: 0, y: 2)
                        .position(x: min(max(sx, 50), geo.size.width - 50), y: topMargin - 2)
                    }

                    // X-axis date labels
                    let dateCount = min(timestamps.count, prices.count)
                    if dateCount > 1 {
                        let labelIndices = xAxisLabelIndices(count: dateCount, maxLabels: 4)
                        ForEach(labelIndices, id: \.self) { i in
                            let x = leftMargin + w * Double(i) / Double(max(dateCount - 1, 1))
                            Text(formatTimestamp(timestamps[i]))
                                .font(.system(size: 7))
                                .foregroundStyle(Color.tvGray400)
                                .position(x: x, y: topMargin + h + 10)
                        }
                    }

                    // Drag gesture overlay
                    Color.clear
                        .contentShape(Rectangle())
                        .gesture(
                            DragGesture(minimumDistance: 0)
                                .onChanged { value in
                                    let x = value.location.x - leftMargin
                                    let idx = Int(round(x / w * Double(prices.count - 1)))
                                    chartSelectedIndex = max(0, min(idx, prices.count - 1))
                                }
                                .onEnded { _ in
                                    DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) {
                                        withAnimation(.easeOut(duration: 0.2)) {
                                            chartSelectedIndex = nil
                                        }
                                    }
                                }
                        )
                }
                .frame(height: 150)
            }

            // Footer
            Text("Nguồn: vunven.vn • Chỉ mang tính tham khảo")
                .font(.system(size: 9))
                .foregroundStyle(Color.tvGray400)
        }
    }

    private func priceSummaryCard(label: String, value: String, subtitle: String?, color: Color, bgColor: Color) -> some View {
        VStack(spacing: 3) {
            Text(label)
                .font(.system(size: 8, weight: .semibold))
                .foregroundStyle(Color.tvGray500)
            Text(value)
                .font(.system(size: 11, weight: .bold))
                .foregroundStyle(color)
                .lineLimit(1)
                .minimumScaleFactor(0.7)
            if let subtitle {
                Text("— \(subtitle)")
                    .font(.system(size: 8))
                    .foregroundStyle(Color.tvGray400)
            }
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 8)
        .background(bgColor)
        .clipShape(RoundedRectangle(cornerRadius: 8))
    }

    private func compactPrice(_ value: Double) -> String {
        if value >= 1_000_000 { return String(format: "%.1fM", value / 1_000_000) }
        if value >= 1_000 { return String(format: "%.0fk", value / 1_000) }
        return "\(Int(value))"
    }

    // Catmull-Rom spline → smooth curve through all points
    private func smoothLinePath(prices: [Int], chartMinP: Double, range: Double, w: CGFloat, h: CGFloat, offsetX: CGFloat, topOffset: CGFloat = 0) -> Path {
        let points = prices.enumerated().map { (i, price) in
            CGPoint(
                x: offsetX + w * Double(i) / Double(max(prices.count - 1, 1)),
                y: topOffset + h * (1 - (Double(price) - chartMinP) / range)
            )
        }
        return catmullRomPath(points: points)
    }

    private func smoothFilledPath(prices: [Int], chartMinP: Double, range: Double, w: CGFloat, h: CGFloat, offsetX: CGFloat, topOffset: CGFloat = 0) -> Path {
        let points = prices.enumerated().map { (i, price) in
            CGPoint(
                x: offsetX + w * Double(i) / Double(max(prices.count - 1, 1)),
                y: topOffset + h * (1 - (Double(price) - chartMinP) / range)
            )
        }
        var path = catmullRomPath(points: points)
        if let last = points.last {
            path.addLine(to: CGPoint(x: last.x, y: topOffset + h))
        }
        if let first = points.first {
            path.addLine(to: CGPoint(x: first.x, y: topOffset + h))
        }
        path.closeSubpath()
        return path
    }

    private func catmullRomPath(points: [CGPoint], alpha: CGFloat = 0.5) -> Path {
        var path = Path()
        guard points.count > 1 else { return path }

        path.move(to: points[0])

        if points.count == 2 {
            path.addLine(to: points[1])
            return path
        }

        for i in 0..<points.count - 1 {
            let p0 = i > 0 ? points[i - 1] : points[i]
            let p1 = points[i]
            let p2 = points[i + 1]
            let p3 = i + 2 < points.count ? points[i + 2] : points[i + 1]

            let cp1 = CGPoint(
                x: p1.x + (p2.x - p0.x) / 6,
                y: p1.y + (p2.y - p0.y) / 6
            )
            let cp2 = CGPoint(
                x: p2.x - (p3.x - p1.x) / 6,
                y: p2.y - (p3.y - p1.y) / 6
            )
            path.addCurve(to: p2, control1: cp1, control2: cp2)
        }
        return path
    }

    private func xAxisLabelIndices(count: Int, maxLabels: Int) -> [Int] {
        guard count > 1 else { return [0] }
        if count <= maxLabels { return Array(0..<count) }
        var indices: [Int] = [0]
        let step = Double(count - 1) / Double(maxLabels - 1)
        for i in 1..<maxLabels - 1 {
            indices.append(Int(Double(i) * step))
        }
        indices.append(count - 1)
        return indices
    }

    private func formatTimestamp(_ ts: Int) -> String {
        // API may return seconds or milliseconds
        let interval = ts > 1_000_000_000_000 ? Double(ts) / 1000.0 : Double(ts)
        let date = Date(timeIntervalSince1970: interval)
        let df = DateFormatter()
        df.dateFormat = "dd/MM/yyyy"
        return df.string(from: date)
    }

    // MARK: - Primary Flow Section

    private var primaryFlowSection: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 6) {
                Image(systemName: "square.grid.2x2.fill")
                    .font(.system(size: 12, weight: .semibold))
                    .foregroundStyle(Color.tvPrimary)

                Text("Mini app")
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(Color.tvGray900)

                Text("mua sắm")
                    .font(.system(size: 12))
                    .foregroundStyle(Color.tvGray500)

                Spacer()
            }
            .padding(.horizontal, 14)
            .padding(.top, 12)

            LazyVGrid(columns: miniAppGridColumns, alignment: .center, spacing: 14) {
                Button {
                    miniAppTapFeedback()
                    guard authManager.isAuthenticated else {
                        showLogin = true
                        return
                    }
                    isLinkInputFocused = true
                } label: {
                    flowActionLabel(
                        icon: "link.circle.fill",
                        title: "Tạo link",
                        color: .tvPrimary,
                        trigger: miniAppAnimationToken
                    )
                }

                if authManager.isAuthenticated {
                    NavigationLink {
                        OrderClaimsView()
                    } label: {
                        flowActionLabel(
                            icon: "doc.text.viewfinder",
                            title: "Nhập đơn",
                            color: .tvInfo,
                            trigger: miniAppAnimationToken
                        )
                    }
                    .simultaneousGesture(TapGesture().onEnded { miniAppTapFeedback() })
                } else {
                    Button {
                        miniAppTapFeedback()
                        showLogin = true
                    } label: {
                        flowActionLabel(
                            icon: "doc.text.viewfinder",
                            title: "Nhập đơn",
                            color: .tvInfo,
                            trigger: miniAppAnimationToken
                        )
                    }
                }

                if authManager.isAuthenticated {
                    NavigationLink {
                        XuHistoryView()
                    } label: {
                        flowActionLabel(
                            icon: "clock.arrow.circlepath",
                            title: "Lịch sử hạt gạo",
                            color: .tvSuccess,
                            trigger: miniAppAnimationToken
                        )
                    }
                    .simultaneousGesture(TapGesture().onEnded { miniAppTapFeedback() })
                } else {
                    Button {
                        miniAppTapFeedback()
                        showLogin = true
                    } label: {
                        flowActionLabel(
                            icon: "clock.arrow.circlepath",
                            title: "Lịch sử hạt gạo",
                            color: .tvSuccess,
                            trigger: miniAppAnimationToken
                        )
                    }
                }

                if authManager.isAuthenticated {
                    NavigationLink {
                        WithdrawalView()
                    } label: {
                        flowActionLabel(
                            icon: "banknote",
                            title: "Đổi thưởng",
                            color: .tvWarning,
                            trigger: miniAppAnimationToken
                        )
                    }
                    .simultaneousGesture(TapGesture().onEnded { miniAppTapFeedback() })
                } else {
                    Button {
                        miniAppTapFeedback()
                        showLogin = true
                    } label: {
                        flowActionLabel(
                            icon: "banknote",
                            title: "Đổi thưởng",
                            color: .tvWarning,
                            trigger: miniAppAnimationToken
                        )
                    }
                }

                NavigationLink {
                    Deal1KView()
                } label: {
                    flowActionLabel(
                        icon: "tag.fill",
                        title: "Săn deal",
                        color: .tvDanger,
                        trigger: miniAppAnimationToken
                    )
                }
                .simultaneousGesture(TapGesture().onEnded { miniAppTapFeedback() })

                Button {
                    miniAppTapFeedback()
                    deepLinkRouter.selectedTab = 2
                } label: {
                    flowActionLabel(
                        icon: "bubble.left.and.bubble.right.fill",
                        title: "Cộng đồng",
                        color: .tvGray700,
                        trigger: miniAppAnimationToken
                    )
                }

                ForEach(vm.homeShortcuts.filter { $0.moduleKey == "facebook_offer" }) { shortcut in
                    NavigationLink {
                        FacebookOfferView()
                    } label: {
                        flowActionLabel(
                            icon: "percent",
                            title: shortcutMiniAppTitle(shortcut),
                            color: .tvInfo,
                            trigger: miniAppAnimationToken
                        )
                    }
                    .simultaneousGesture(TapGesture().onEnded { miniAppTapFeedback() })
                }
            }
            .padding(.horizontal, 14)
            .padding(.bottom, 14)
        }
        .tvCard()
        .buttonStyle(.plain)
    }

    private var miniAppGridColumns: [GridItem] {
        Array(repeating: GridItem(.flexible(), spacing: 12), count: 4)
    }

    private func shortcutMiniAppTitle(_ shortcut: MobileExtensionShortcut) -> String {
        shortcut.title ?? shortcut.displayName ?? "Facebook"
    }

    private func flowActionLabel(icon: String, title: String, color: Color, trigger: Int) -> some View {
        VStack(spacing: 7) {
            ZStack {
                Circle()
                    .fill(color.opacity(0.11))
                    .frame(width: 46, height: 46)

                AnimatedSFSymbol(icon, color: color, size: 18, weight: .semibold, trigger: trigger)
            }

            Text(title)
                .font(.system(size: 11, weight: .medium))
                .foregroundStyle(Color.tvGray700)
                .multilineTextAlignment(.center)
                .lineLimit(2)
                .minimumScaleFactor(0.86)
                .frame(height: 28, alignment: .top)
        }
        .frame(width: 66)
        .contentShape(Rectangle())
    }

    // MARK: - Deals Section

    private var dealsSection: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 10) {
                NavigationLink {
                    Deal1KView()
                } label: {
                    dealCard(icon: "bolt.fill", title: "Deal 1K", subtitle: "Flash sale Shopee", color: Color.tvDanger)
                }

                NavigationLink {
                    ShopeeXuView()
                } label: {
                    dealCard(icon: "gift.fill", title: "Shopee hạt gạo", subtitle: "Shop phát hạt gạo live", color: Color.tvWarning)
                }

                NavigationLink {
                    LazadaDealsView()
                } label: {
                    dealCard(icon: "tag.fill", title: "Deal Lazada", subtitle: "Giảm giá hot", color: Color(red: 0.1, green: 0.1, blue: 0.8))
                }
            }
        }
    }

    private func dealCard(icon: String, title: String, subtitle: String, color: Color) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            ZStack {
                RoundedRectangle(cornerRadius: 10)
                    .fill(color.opacity(0.1))
                    .frame(width: 36, height: 36)
                Image(systemName: icon)
                    .font(.system(size: 15))
                    .foregroundStyle(color)
            }
            Text(title)
                .font(.system(size: 14, weight: .bold))
                .foregroundStyle(Color.tvGray900)
            Text(subtitle)
                .font(.system(size: 11))
                .foregroundStyle(Color.tvGray500)
        }
        .frame(width: 130, alignment: .leading)
        .padding(14)
        .tvCard()
    }

    private var campaignLinksSection: some View {
        let sections = vm.dashboardCampaignLinks.groupedCampaignSections()

        return VStack(alignment: .leading, spacing: 12) {
            VStack(alignment: .leading, spacing: 2) {
                Text("Ưu đãi hạt gạo")
                    .font(.system(size: 16, weight: .bold))
                    .foregroundStyle(Color.tvGray900)
                Text("Mở ưu đãi đối tác ngay trong app")
                    .font(.system(size: 12))
                    .foregroundStyle(Color.tvGray500)
            }

            VStack(alignment: .leading, spacing: 18) {
                ForEach(sections) { section in
                    AccessTradeCampaignSectionView(
                        section: section,
                        layout: .horizontal,
                        showsSeeAllLink: true
                    ) { campaign in
                        openCampaign(campaign)
                    }
                }
            }
        }
    }

    private func openCampaign(_ campaign: AccessTradeCampaignLink) {
        if !authManager.isAuthenticated {
            showLogin = true
            return
        }

        Task {
            do {
                let response: AccessTradeCampaignLinkGenerateResponse = try await APIClient.shared.requestDirect(
                    .generateAccessTradeCampaignLink(slug: campaign.slug)
                )

                if response.success, let shortLink = response.shortLink, let url = URL(string: shortLink) {
                    await MainActor.run {
                        selectedCampaignRedirect = AccessTradeCampaignRedirectTarget(
                            url: url,
                            productName: campaign.name
                        )
                    }
                } else {
                    await MainActor.run {
                        campaignAlertMessage = response.message ?? "Không thể tạo link nhận hạt gạo"
                    }
                }
            } catch let error as APIError {
                await MainActor.run {
                    if case .clientError(let message) = error {
                        campaignAlertMessage = message
                    } else {
                        campaignAlertMessage = error.localizedDescription
                    }
                }
            } catch {
                await MainActor.run {
                    campaignAlertMessage = error.localizedDescription
                }
            }
        }
    }

    private var randomDealsSection: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text("Deal 1K Ngẫu Nhiên")
                        .font(.system(size: 16, weight: .bold))
                        .foregroundStyle(Color.tvGray900)
                    Text("4x4 deal hot để lướt nhanh")
                        .font(.system(size: 12))
                        .foregroundStyle(Color.tvGray500)
                }

                Spacer()

                NavigationLink {
                    Deal1KView()
                } label: {
                    HStack(spacing: 2) {
                        Text("Xem tất cả")
                            .font(.system(size: 13))
                        Image(systemName: "chevron.right")
                            .font(.system(size: 10))
                    }
                    .foregroundStyle(Color.tvPrimary)
                }
            }

            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: 4), spacing: 8) {
                ForEach(vm.randomDealProducts) { product in
                    randomDealCell(product)
                }
            }
            .padding(12)
            .background(
                LinearGradient(
                    colors: [Color.tvPrimaryLight.opacity(0.45), Color.white],
                    startPoint: .topLeading,
                    endPoint: .bottomTrailing
                )
            )
            .overlay(
                RoundedRectangle(cornerRadius: 18)
                    .stroke(Color.tvPrimary.opacity(0.08), lineWidth: 1)
            )
            .clipShape(RoundedRectangle(cornerRadius: 18))
            .shadow(color: Color.tvPrimary.opacity(0.06), radius: 12, x: 0, y: 6)
        }
    }

    private func randomDealCell(_ product: FlashDealProduct) -> some View {
        Button {
            selectedDealProduct = product
        } label: {
            ZStack(alignment: .bottomLeading) {
                AsyncImage(url: URL(string: product.fullImageUrl)) { image in
                    image
                        .resizable()
                        .scaledToFill()
                } placeholder: {
                    RoundedRectangle(cornerRadius: 12)
                        .fill(Color.tvGray100)
                        .overlay {
                            Image(systemName: "photo")
                                .font(.system(size: 16))
                                .foregroundStyle(Color.tvGray400)
                        }
                }
                .frame(height: 78)
                .clipShape(RoundedRectangle(cornerRadius: 12))

                LinearGradient(
                    colors: [.clear, .black.opacity(0.6)],
                    startPoint: .top,
                    endPoint: .bottom
                )
                .clipShape(RoundedRectangle(cornerRadius: 12))

                VStack(alignment: .leading, spacing: 2) {
                    Text(product.price)
                        .font(.system(size: 11, weight: .bold))
                        .foregroundStyle(.white)
                        .lineLimit(1)

                    Text(product.productName)
                        .font(.system(size: 9, weight: .medium))
                        .foregroundStyle(.white.opacity(0.92))
                        .lineLimit(2)
                }
                .padding(6)
            }
        }
        .buttonStyle(.plain)
    }

    // MARK: - Transactions Section

    private var transactionsSection: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("Giao dịch gần đây")
                    .font(.system(size: 16, weight: .bold))
                Spacer()
                NavigationLink {
                    TransactionsView()
                } label: {
                    HStack(spacing: 2) {
                        Text("Xem tất cả")
                            .font(.system(size: 13))
                        Image(systemName: "chevron.right")
                            .font(.system(size: 10))
                    }
                    .foregroundStyle(Color.tvPrimary)
                }
            }

            ForEach(vm.recentTransactions) { tx in
                TransactionRow(transaction: tx)
            }
        }
    }
}

// MARK: - Quick Actions Grid

struct QuickActionsGrid: View {
    let isAuthenticated: Bool
    let onLoginRequired: () -> Void

    var dynamicShortcuts: [MobileExtensionShortcut] = []

    private var allItems: [QuickActionGridItem] {
        var items: [QuickActionGridItem] = [
            .dailyCheckin,
            .orderClaims,
            .referral,
            .leaderboard,
        ]

        items.append(contentsOf: dynamicShortcuts.compactMap(QuickActionGridItem.init(shortcut:)))
        return items
    }

    var body: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 16) {
                ForEach(allItems) { item in
                    quickActionButton(for: item)
                        .frame(width: 74)
                }
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 12)
        }
        .tvCard()
        .buttonStyle(.plain)
    }

    @ViewBuilder
    private func quickActionButton(for item: QuickActionGridItem) -> some View {
        switch item {
        case .dailyCheckin:
            if isAuthenticated {
                NavigationLink { DailyCheckinView() } label: {
                    QuickActionItem(icon: "checkmark.seal.fill", label: "Điểm danh\nhàng ngày", color: .tvPrimary)
                }
            } else {
                Button(action: onLoginRequired) {
                    QuickActionItem(icon: "checkmark.seal.fill", label: "Điểm danh\nhàng ngày", color: .tvPrimary)
                }
            }

        case .orderClaims:
            if isAuthenticated {
                NavigationLink { OrderClaimsView() } label: {
                    QuickActionItem(icon: "doc.text.magnifyingglass", label: "Nhập đơn\nthưởng hạt gạo", color: .tvInfo)
                }
            } else {
                Button(action: onLoginRequired) {
                    QuickActionItem(icon: "doc.text.magnifyingglass", label: "Nhập đơn\nthưởng hạt gạo", color: .tvInfo)
                }
            }

        case .referral:
            if isAuthenticated {
                NavigationLink { ReferralView() } label: {
                    QuickActionItem(icon: "person.2.fill", label: "Giới thiệu\nbạn bè", color: .tvSuccess)
                }
            } else {
                Button(action: onLoginRequired) {
                    QuickActionItem(icon: "person.2.fill", label: "Giới thiệu\nbạn bè", color: .tvSuccess)
                }
            }

        case .leaderboard:
            NavigationLink { LeaderboardView() } label: {
                QuickActionItem(icon: "trophy.fill", label: "Bảng\nXếp Hạng", color: .tvWarning)
            }

        case .facebookOffer(let shortcut):
            NavigationLink { FacebookOfferView() } label: {
                QuickActionItem(
                    icon: "bubble.left.and.bubble.right.fill",
                    label: normalizedLabel(for: shortcut),
                    color: .tvInfo
                )
            }
        }
    }

    private func normalizedLabel(for shortcut: MobileExtensionShortcut) -> String {
        let raw = shortcut.title ?? shortcut.displayName ?? "Facebook Offer"
        if raw.contains(" ") {
            let parts = raw.split(separator: " ", maxSplits: 1).map(String.init)
            if parts.count == 2 {
                return "\(parts[0])\n\(parts[1])"
            }
        }
        return raw
    }
}

private enum QuickActionGridItem: Identifiable {
    case dailyCheckin
    case orderClaims
    case referral
    case leaderboard
    case facebookOffer(MobileExtensionShortcut)

    nonisolated init?(shortcut: MobileExtensionShortcut) {
        switch shortcut.moduleKey {
        case "facebook_offer":
            self = .facebookOffer(shortcut)
        default:
            return nil
        }
    }

    nonisolated var id: String {
        switch self {
        case .dailyCheckin:
            return "daily_checkin"
        case .orderClaims:
            return "order_claims"
        case .referral:
            return "referral"
        case .leaderboard:
            return "leaderboard"
        case .facebookOffer(let shortcut):
            return "facebook_offer_\(shortcut.id)"
        }
    }
}

struct QuickActionItem: View {
    let icon: String
    let label: String
    let color: Color

    var body: some View {
        VStack(spacing: 8) {
            ZStack {
                Circle()
                    .fill(color.opacity(0.1))
                    .frame(width: 44, height: 44)
                Image(systemName: icon)
                    .font(.system(size: 18))
                    .foregroundStyle(color)
            }

            Text(label)
                .font(.system(size: 11))
                .foregroundStyle(Color.tvGray700)
                .multilineTextAlignment(.center)
                .lineLimit(2)
                .fixedSize(horizontal: false, vertical: true)
        }
        .frame(maxWidth: .infinity)
    }
}

private struct AccessTradeCampaignRedirectTarget: Identifiable {
    let id = UUID()
    let url: URL
    let productName: String
}

struct AccessTradeCampaignCard: View {
    let campaign: AccessTradeCampaignLink
    let width: CGFloat?
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            VStack(alignment: .leading, spacing: 8) {
                CachedRemoteImage(urlString: campaign.coverImageUrl) { image in
                    image
                        .resizable()
                        .scaledToFit()
                        .padding(14)
                } placeholder: {
                    RoundedRectangle(cornerRadius: 14)
                        .fill(Color.tvGray100)
                        .overlay {
                            Image(systemName: "photo")
                                .foregroundStyle(Color.tvGray400)
                        }
                }
                .frame(maxWidth: .infinity)
                .frame(height: 92)
                .background(Color.white)
                .clipShape(RoundedRectangle(cornerRadius: 16))
                .overlay(
                    RoundedRectangle(cornerRadius: 16)
                        .stroke(Color.tvGray100, lineWidth: 1)
                )

                VStack(alignment: .leading, spacing: 3) {
                    Text(campaign.name)
                        .font(.system(size: 12, weight: .semibold))
                        .foregroundStyle(Color.tvGray900)
                        .lineLimit(1)

                    Text(campaign.cashbackLabel)
                        .font(.system(size: 10, weight: .medium))
                        .foregroundStyle(Color.tvPrimary)
                        .lineLimit(1)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.horizontal, 2)
            }
            .if(width != nil) { view in
                view.frame(width: width, alignment: .leading)
            }
            .if(width == nil) { view in
                view.frame(maxWidth: .infinity, alignment: .leading)
            }
        }
        .buttonStyle(.plain)
    }
}

private enum AccessTradeCampaignSectionLayout: Equatable {
    case horizontal
    case grid
}

private struct AccessTradeCampaignSectionView: View {
    let section: AccessTradeCampaignSection
    let layout: AccessTradeCampaignSectionLayout
    let showsSeeAllLink: Bool
    let action: (AccessTradeCampaignLink) -> Void

    private let columns = Array(repeating: GridItem(.flexible(), spacing: 12), count: 3)

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .center, spacing: 8) {
                Text("\(section.name) \(section.emoji)")
                    .font(.system(size: 16, weight: .bold))
                    .foregroundStyle(Color.tvGray900)
                Spacer()

                if showsSeeAllLink {
                    NavigationLink {
                        AccessTradeCampaignsView(
                            focusSectionSlug: section.slug,
                            focusSectionName: section.name,
                            focusSectionEmoji: section.emoji
                        )
                    } label: {
                        HStack(spacing: 4) {
                            Text("Xem tất cả")
                                .font(.system(size: 13, weight: .semibold))
                            Image(systemName: "chevron.right")
                                .font(.system(size: 10, weight: .bold))
                        }
                        .foregroundStyle(Color.tvPrimary)
                    }
                }
            }

            if layout == .horizontal {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(alignment: .top, spacing: 12) {
                        ForEach(section.items) { campaign in
                            AccessTradeCampaignCard(campaign: campaign, width: 132) {
                                action(campaign)
                            }
                        }
                    }
                }
            } else {
                LazyVGrid(columns: columns, alignment: .leading, spacing: 14) {
                    ForEach(section.items) { campaign in
                        AccessTradeCampaignCard(campaign: campaign, width: nil) {
                            action(campaign)
                        }
                    }
                }
            }
        }
    }
}

@Observable
final class AccessTradeCampaignsViewModel {
    var campaigns: [AccessTradeCampaignLink] = []
    var isLoading = false
    var error: String?

    func load() async {
        isLoading = true
        error = nil
        do {
            let response: [AccessTradeCampaignLink] = try await APIClient.shared.request(
                .accessTradeCampaignLinks(surface: "ios_page")
            )
            campaigns = response
        } catch {
            campaigns = []
            self.error = error.localizedDescription
        }
        isLoading = false
    }
}

struct AccessTradeCampaignsView: View {
    @Environment(AuthManager.self) private var authManager
    @State private var vm = AccessTradeCampaignsViewModel()
    @State private var showLogin = false
    @State private var selectedRedirect: AccessTradeCampaignRedirectTarget?
    @State private var alertMessage: String?
    let focusSectionSlug: String?
    let focusSectionName: String?
    let focusSectionEmoji: String?

    init(
        focusSectionSlug: String? = nil,
        focusSectionName: String? = nil,
        focusSectionEmoji: String? = nil
    ) {
        self.focusSectionSlug = focusSectionSlug
        self.focusSectionName = focusSectionName
        self.focusSectionEmoji = focusSectionEmoji
    }

    private var displayedSections: [AccessTradeCampaignSection] {
        let sections = vm.campaigns.groupedCampaignSections()
        guard let focusSectionSlug else { return sections }
        return sections.filter { $0.slug == focusSectionSlug }
    }

    var body: some View {
        ScrollView(showsIndicators: false) {
            VStack(alignment: .leading, spacing: 14) {
                Text(pageSubtitle)
                    .font(.system(size: 13))
                    .foregroundStyle(Color.tvGray500)

                LazyVStack(alignment: .leading, spacing: 20) {
                    ForEach(displayedSections) { section in
                        AccessTradeCampaignSectionView(
                            section: section,
                            layout: .grid,
                            showsSeeAllLink: false
                        ) { campaign in
                            openCampaign(campaign)
                        }
                    }
                }

                if !vm.isLoading && displayedSections.isEmpty {
                    VStack(spacing: 8) {
                        Image(systemName: "tray")
                            .font(.system(size: 28))
                            .foregroundStyle(Color.tvGray400)
                        Text(vm.error ?? "Chưa có ưu đãi nào")
                            .font(.system(size: 13))
                            .foregroundStyle(Color.tvGray500)
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 40)
                }
            }
            .padding(16)
        }
        .background(Color.tvBackground)
        .navigationTitle(pageTitle)
        .task { await vm.load() }
        .refreshable { await vm.load() }
        .sheet(isPresented: $showLogin) { LoginView() }
        .fullScreenCover(item: $selectedRedirect) { target in
            AffiliateRedirectView(url: target.url, productName: target.productName)
        }
        .alert("Không thể mở ưu đãi", isPresented: Binding(
            get: { alertMessage != nil },
            set: { if !$0 { alertMessage = nil } }
        )) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(alertMessage ?? "")
        }
        .overlay {
            if vm.isLoading && displayedSections.isEmpty {
                ProgressView()
            }
        }
    }

    private var pageTitle: String {
        if let focusSectionName, !focusSectionName.isEmpty {
            return focusSectionName
        }
        return "Ưu đãi hạt gạo"
    }

    private var pageSubtitle: String {
        if let focusSectionName, !focusSectionName.isEmpty {
            if let focusSectionEmoji, !focusSectionEmoji.isEmpty {
                return "Lướt toàn bộ đối tác trong nhóm \(focusSectionName) \(focusSectionEmoji) ngay trong app."
            }
            return "Lướt toàn bộ đối tác trong nhóm \(focusSectionName) ngay trong app."
        }
        return "Ưu đãi hạt gạo từ các đối tác đang mở trên \(Config.appName)."
    }

    private func openCampaign(_ campaign: AccessTradeCampaignLink) {
        if !authManager.isAuthenticated {
            showLogin = true
            return
        }

        Task {
            do {
                let response: AccessTradeCampaignLinkGenerateResponse = try await APIClient.shared.requestDirect(
                    .generateAccessTradeCampaignLink(slug: campaign.slug)
                )

                if response.success, let shortLink = response.shortLink, let url = URL(string: shortLink) {
                    await MainActor.run {
                        selectedRedirect = AccessTradeCampaignRedirectTarget(
                            url: url,
                            productName: campaign.name
                        )
                    }
                } else {
                    await MainActor.run {
                        alertMessage = response.message ?? "Không thể tạo link nhận hạt gạo"
                    }
                }
            } catch let error as APIError {
                await MainActor.run {
                    if case .clientError(let message) = error {
                        alertMessage = message
                    } else {
                        alertMessage = error.localizedDescription
                    }
                }
            } catch {
                await MainActor.run {
                    alertMessage = error.localizedDescription
                }
            }
        }
    }
}

// MARK: - Dashboard Coachmark

private enum DashboardCoachmarkStep {
    case linkInput
    case miniApp

    var title: String {
        switch self {
        case .linkInput:
            return "Dán link để nhận hạt gạo"
        case .miniApp:
            return "Mini app mua sắm nằm ở đây"
        }
    }

    var message: String {
        switch self {
        case .linkInput:
            return "Copy link Shopee, Lazada hoặc TikTok Shop rồi dán vào ô này. \(Config.appName) sẽ tạo link nhận hạt gạo để bạn mua như bình thường."
        case .miniApp:
            return "Sau khi mua, bạn có thể nhập đơn, xem lịch sử hạt gạo, đổi thưởng, săn deal và vào cộng đồng ngay từ cụm này."
        }
    }

    var primaryButtonTitle: String {
        switch self {
        case .linkInput: return "Tiếp"
        case .miniApp: return "Đã hiểu"
        }
    }

    var progressText: String {
        switch self {
        case .linkInput: return "1/2"
        case .miniApp: return "2/2"
        }
    }
}

private struct DashboardCoachmarkOverlay: View {
    let step: DashboardCoachmarkStep
    let onSkip: () -> Void
    let onNext: () -> Void

    var body: some View {
        GeometryReader { proxy in
            let cardWidth = min(proxy.size.width - 32, 344)
            let cardHeight: CGFloat = 178
            let cardY = step == .linkInput
                ? min(proxy.size.height - cardHeight / 2 - 118, 330)
                : 250

            ZStack {
                Color.black.opacity(0.48)
                    .ignoresSafeArea()
                    .onTapGesture(perform: onNext)

                coachmarkCard
                    .frame(width: cardWidth)
                    .position(x: proxy.size.width / 2, y: cardY)
            }
        }
        .transition(.opacity)
    }

    private var coachmarkCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text(step.progressText)
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(Color.tvPrimary)
                    .padding(.horizontal, 9)
                    .padding(.vertical, 5)
                    .background(Color.tvPrimaryLight)
                    .clipShape(Capsule())

                Spacer()

                Button("Bỏ qua", action: onSkip)
                    .font(.system(size: 13, weight: .medium))
                    .foregroundStyle(Color.tvGray500)
            }

            VStack(alignment: .leading, spacing: 6) {
                Text(step.title)
                    .font(.system(size: 18, weight: .bold))
                    .foregroundStyle(Color.tvGray900)

                Text(step.message)
                    .font(.system(size: 14))
                    .lineSpacing(2)
                    .foregroundStyle(Color.tvGray700)
                    .fixedSize(horizontal: false, vertical: true)
            }

            Button(action: onNext) {
                Text(step.primaryButtonTitle)
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundStyle(.white)
                    .frame(maxWidth: .infinity)
                    .frame(height: 42)
                    .background(Color.tvPrimary)
                    .clipShape(RoundedRectangle(cornerRadius: 12))
            }
        }
        .padding(16)
        .background(Color.tvCard)
        .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
        .shadow(color: Color.black.opacity(0.18), radius: 22, x: 0, y: 10)
    }
}

private struct CoachmarkHighlightModifier: ViewModifier {
    let active: Bool

    func body(content: Content) -> some View {
        content
            .overlay {
                if active {
                    RoundedRectangle(cornerRadius: 22, style: .continuous)
                        .stroke(Color.white, lineWidth: 3)
                        .padding(-5)
                        .shadow(color: Color.tvPrimary.opacity(0.45), radius: 18, x: 0, y: 0)
                        .allowsHitTesting(false)
                }
            }
    }
}

private extension View {
    func coachmarkHighlight(active: Bool) -> some View {
        modifier(CoachmarkHighlightModifier(active: active))
    }
}

// MARK: - Guest Banner

struct GuestBannerView: View {
    let onLogin: () -> Void

    var body: some View {
        VStack(spacing: 14) {
            HStack(spacing: 12) {
                Image(systemName: "dollarsign.arrow.circlepath")
                    .font(.system(size: 36))
                    .foregroundStyle(Color.tvPrimary)

                VStack(alignment: .leading, spacing: 4) {
                    Text("Hạt gạo thưởng mua sắm")
                        .font(.headline)
                    Text("Shopee · TikTok Shop · Lazada")
                        .font(.caption)
                        .foregroundStyle(Color.tvGray500)
                }

                Spacer()
            }

            Button(action: onLogin) {
                HStack(spacing: 6) {
                    Image(systemName: "person.crop.circle.badge.plus")
                        .font(.subheadline)
                    Text("Đăng nhập để nhận hạt gạo")
                        .font(.subheadline)
                        .fontWeight(.semibold)
                }
                .frame(maxWidth: .infinity)
                .frame(height: 44)
                .background(Color.tvPrimary)
                .foregroundStyle(.white)
                .clipShape(RoundedRectangle(cornerRadius: 10))
            }
        }
        .padding(16)
        .background(
            LinearGradient(
                colors: [Color.tvPrimaryLight, Color.tvCard],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
        )
        .clipShape(RoundedRectangle(cornerRadius: 16))
    }
}

#Preview {
    DashboardView()
        .environment(AuthManager())
}
