import SwiftUI
import SafariServices

struct AffiliateTrackingWebPayload: Identifiable, Equatable {
    let id = UUID()
    let url: URL
}

@Observable
@MainActor
final class ShopeeShareProcessingViewModel {
    var status = "Đang tiếp nhận link Shopee"
    var generatedAffiliateURL: URL?
    var originalURLText = ""
    var productName = "Shopee"
    var productImageURL: URL?
    var currentPrice = 0
    var priceBeforeDiscount = 0
    var historicalSold = 0
    var historyPrices: [Int] = []
    var historyTimestamps: [Int] = []
    var errorMessage: String?
    var resolvedDestinationText: String?
    var isReadyToOpen = false
    var isOpeningDestination = false
    var showOpenConfirmation = false
    var trackingWebPayload: AffiliateTrackingWebPayload?

    private var didOpenDestination = false
    private var fallbackDestinationURL: URL?
    private var resolvedDestinationURL: URL?
    private var shouldUseAffiliateDestination: Bool {
        generatedAffiliateURL != nil
    }

    var openActionTitle: String {
        shouldUseAffiliateDestination ? "Mở Shopee nhận hạt gạo" : "Mở Shopee"
    }

    var openActionMessage: String {
        shouldUseAffiliateDestination
            ? "Link nhận hạt gạo đã sẵn sàng. Mở Shopee bằng link này để đảm bảo đơn hàng được ghi nhận hạt gạo."
            : "Chưa tạo được link nhận hạt gạo. Bạn có thể mở link Shopee gốc để tiếp tục."
    }

    func start(
        originalURL: String,
        isAuthenticated: Bool,
        autoOpenDestination: Bool,
        onFinish: @escaping () -> Void
    ) {
        let sanitizedOriginalURL = ShopeeSharedURLSanitizer.sanitize(originalURL)
            ?? originalURL.trimmingCharacters(in: .whitespacesAndNewlines)
        let fallbackURL = URL(string: sanitizedOriginalURL)
        originalURLText = sanitizedOriginalURL

        Task {
            await withTaskGroup(of: Void.self) { group in
                group.addTask {
                    await self.fetchPriceHistory(url: sanitizedOriginalURL)
                }

                if isAuthenticated {
                    group.addTask {
                        await self.generateAffiliateLink(url: sanitizedOriginalURL)
                    }
                } else {
                    errorMessage = "Chưa đăng nhập, sẽ mở link Shopee gốc."
                }
            }

            await self.prepareDestination(fallbackURL: fallbackURL)
            if autoOpenDestination, self.isReadyToOpen {
                try? await Task.sleep(for: .milliseconds(700))
                await self.confirmOpen(onFinish: onFinish)
            }
        }
    }

    private func generateAffiliateLink(url: String) async {
        status = "Đang tạo link nhận hạt gạo"

        do {
            let response: ShopeeGenerateLinkResponse = try await APIClient.shared.requestDirect(.generateShopeeLink(url: url))
            if response.success == true,
               let shortLink = response.shortLink,
               let generatedURL = URL(string: shortLink) {
                generatedAffiliateURL = generatedURL
            }
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    private func fetchPriceHistory(url: String) async {
        status = "Đang phân tích biểu đồ giá"

        do {
            let response: PriceHistoryResponse = try await APIClient.shared.requestDirect(.priceHistory(url: url))
            if let name = response.product?.name, !name.isEmpty {
                productName = name
            }
            if let image = response.product?.image {
                productImageURL = URL(string: image)
            }
            historicalSold = response.product?.historical_sold ?? 0
            historyPrices = response.history?.priceValues ?? []
            historyTimestamps = response.history?.tsValues ?? []

            let historyCurrentPrice = historyPrices.last ?? 0
            let normalizedCurrentPrice = normalizedProductPrice(
                response.product?.price ?? 0,
                reference: historyCurrentPrice
            )
            currentPrice = normalizedCurrentPrice > 0 ? normalizedCurrentPrice : historyCurrentPrice

            let normalizedBeforeDiscount = normalizedProductPrice(
                response.product?.price_before_discount ?? 0,
                reference: max(currentPrice, historyCurrentPrice)
            )
            priceBeforeDiscount = normalizedBeforeDiscount > currentPrice ? normalizedBeforeDiscount : 0
        } catch {
            if errorMessage == nil {
                errorMessage = error.localizedDescription
            }
        }
    }

    private func prepareDestination(fallbackURL: URL?) async {
        status = generatedAffiliateURL == nil
            ? "Đã xử lý xong link Shopee"
            : "Đã tạo link nhận hạt gạo và biểu đồ giá"
        fallbackDestinationURL = fallbackURL
        let destination = generatedAffiliateURL ?? fallbackURL

        if let affiliateURL = generatedAffiliateURL {
            resolvedDestinationURL = affiliateURL
            resolvedDestinationText = affiliateURL.absoluteString
        } else if let destination {
            resolvedDestinationURL = await resolveDestinationURL(destination)
            resolvedDestinationText = resolvedDestinationURL?.absoluteString
        }

        isReadyToOpen = destination != nil
        showOpenConfirmation = isReadyToOpen
    }

    func confirmOpen(onFinish: @escaping () -> Void) async {
        guard !didOpenDestination else { return }
        didOpenDestination = true

        showOpenConfirmation = false
        isOpeningDestination = true
        status = shouldUseAffiliateDestination ? "Đang mở link nhận hạt gạo bằng Safari" : "Đang mở Shopee bằng link gốc"

        if let generatedAffiliateURL {
            trackingWebPayload = AffiliateTrackingWebPayload(url: generatedAffiliateURL)
            return
        }

        let destination = resolvedDestinationURL ?? generatedAffiliateURL ?? fallbackDestinationURL

        if let destination {
            let resolvedDestination: URL
            if let cachedResolvedDestination = resolvedDestinationURL {
                resolvedDestination = cachedResolvedDestination
            } else {
                resolvedDestination = await resolveDestinationURL(destination)
            }
            resolvedDestinationURL = resolvedDestination
            resolvedDestinationText = resolvedDestination.absoluteString
            await openPreferMarketplaceApp(resolvedDestination)
        }

        isOpeningDestination = false
        onFinish()
    }

    func finishTrackingWebView(onFinish: @escaping () -> Void) {
        trackingWebPayload = nil
        isOpeningDestination = false
        onFinish()
    }

    func dismissOpenConfirmation() {
        showOpenConfirmation = false
    }

    private func normalizedProductPrice(_ price: Int, reference: Int) -> Int {
        guard price > 0 else { return 0 }
        guard reference > 0 else { return price }

        var normalized = price
        while normalized > 0 && normalized * 10 <= reference {
            normalized *= 10
        }

        return normalized
    }

    private func resolveDestinationURL(_ url: URL) async -> URL {
        if let directRedirectURL = VunVenShortLinkResolver.directAPIRedirectURL(for: url) {
            status = "Đang lấy link Shopee từ API"
            let resolvedURL = await resolveRedirectChain(startingAt: directRedirectURL)
            if resolvedURL.absoluteString != directRedirectURL.absoluteString {
                return resolvedURL
            }
        }

        return await resolveRedirectChain(startingAt: url)
    }

    private func resolveRedirectChain(startingAt startURL: URL) async -> URL {
        var currentURL = startURL
        var visited = Set<String>()
        let delegate = ShortLinkRedirectStopper()
        let session = URLSession(configuration: .ephemeral, delegate: delegate, delegateQueue: nil)

        for _ in 0..<8 {
            let currentAbsolute = currentURL.absoluteString
            guard visited.insert(currentAbsolute).inserted else { break }

            if isMarketplaceURL(currentURL) {
                status = "Đã nhận link Shopee"
                return currentURL
            }

            var request = URLRequest(url: currentURL)
            request.httpMethod = "GET"
            request.timeoutInterval = 15
            request.setValue("ios", forHTTPHeaderField: "X-Platform")
            request.setValue("text/html,application/xhtml+xml,application/json", forHTTPHeaderField: "Accept")

            do {
                let (data, response) = try await session.data(for: request)
                guard let httpResponse = response as? HTTPURLResponse else {
                    return currentURL
                }

                if (300...399).contains(httpResponse.statusCode),
                   let location = httpResponse.value(forHTTPHeaderField: "Location"),
                   let nextURL = URL(string: location, relativeTo: currentURL)?.absoluteURL {
                    currentURL = nextURL
                    status = isMarketplaceURL(nextURL) ? "Đã nhận link Shopee" : "Đang theo dõi chuyển hướng"
                    continue
                }

                if let embeddedURL = extractMarketplaceURL(from: data) {
                    status = "Đã nhận link Shopee"
                    return embeddedURL
                }

                return currentURL
            } catch {
                errorMessage = error.localizedDescription
                return currentURL
            }
        }

        return currentURL
    }

    private func isMarketplaceURL(_ url: URL) -> Bool {
        let host = (url.host ?? "").lowercased()
        return host.contains("shopee.vn")
            || host.contains("shp.ee")
            || host.contains("s.shopee.vn")
            || host.contains("lazada.vn")
            || host.contains("s.lazada.vn")
    }

    private func extractMarketplaceURL(from data: Data) -> URL? {
        guard let html = String(data: data, encoding: .utf8) else { return nil }
        let patterns = [
            #"https?:\\?/\\?/(?:s\.)?shopee\.vn[^"'<\s\\]+"#,
            #"https?:\\?/\\?/shp\.ee[^"'<\s\\]+"#,
            #"https?:\\?/\\?/(?:s\.)?lazada\.vn[^"'<\s\\]+"#,
        ]

        for pattern in patterns {
            guard let regex = try? NSRegularExpression(pattern: pattern) else { continue }
            let range = NSRange(html.startIndex..<html.endIndex, in: html)
            guard let match = regex.firstMatch(in: html, range: range),
                  let matchRange = Range(match.range, in: html) else { continue }

            let raw = String(html[matchRange])
                .replacingOccurrences(of: "\\/", with: "/")
                .replacingOccurrences(of: "&amp;", with: "&")
            if let url = URL(string: raw) {
                return url
            }
        }

        return nil
    }

    private func openPreferMarketplaceApp(_ url: URL) async {
        if isMarketplaceURL(url) {
            let openedAsUniversalLink = await UIApplication.shared.open(
                url,
                options: [.universalLinksOnly: true]
            )
            if openedAsUniversalLink {
                return
            }
        }

        await UIApplication.shared.open(url)
    }
}

private enum ShopeeSharedURLSanitizer {
    static func sanitize(_ rawValue: String) -> String? {
        if let shortShopeeURL = extractShopeeShortURL(from: rawValue) {
            return shortShopeeURL
        }

        let trailingJunk = CharacterSet.whitespacesAndNewlines
            .union(CharacterSet(charactersIn: ".,;:!?)>]}'\"\\"))
        let trimmed = rawValue.trimmingCharacters(in: trailingJunk)

        guard let components = URLComponents(string: trimmed),
              let scheme = components.scheme?.lowercased(),
              ["http", "https"].contains(scheme),
              components.host != nil else {
            return nil
        }

        return components.url?.absoluteString ?? trimmed
    }

    private static func extractShopeeShortURL(from rawValue: String) -> String? {
        let pattern = #"https?://s\.shopee\.[A-Za-z.]+/[A-Za-z0-9]+"#
        guard let regex = try? NSRegularExpression(pattern: pattern),
              let match = regex.firstMatch(in: rawValue, range: NSRange(rawValue.startIndex..., in: rawValue)),
              let range = Range(match.range, in: rawValue) else {
            return nil
        }

        return String(rawValue[range])
    }
}

struct AffiliateTrackingWebView: View {
    let url: URL
    let onFinish: () -> Void

    var body: some View {
        AffiliateSafariView(url: url, onFinish: onFinish)
            .ignoresSafeArea()
    }
}

private struct AffiliateSafariView: UIViewControllerRepresentable {
    let url: URL
    let onFinish: () -> Void

    func makeCoordinator() -> Coordinator {
        Coordinator(onFinish: onFinish)
    }

    func makeUIViewController(context: Context) -> SFSafariViewController {
        let configuration = SFSafariViewController.Configuration()
        configuration.entersReaderIfAvailable = false
        configuration.barCollapsingEnabled = false

        let controller = SFSafariViewController(url: url, configuration: configuration)
        controller.delegate = context.coordinator
        controller.preferredBarTintColor = .systemBackground
        controller.preferredControlTintColor = UIColor(Color.tvPrimary)
        return controller
    }

    func updateUIViewController(_ uiViewController: SFSafariViewController, context: Context) {}

    final class Coordinator: NSObject, SFSafariViewControllerDelegate {
        private let onFinish: () -> Void

        init(onFinish: @escaping () -> Void) {
            self.onFinish = onFinish
        }

        func safariViewControllerDidFinish(_ controller: SFSafariViewController) {
            onFinish()
        }
    }
}

struct ShopeeShareProcessingView: View {
    let originalURL: String
    let autoOpenDestination: Bool
    let onFinish: () -> Void

    @Environment(AuthManager.self) private var authManager
    @State private var vm = ShopeeShareProcessingViewModel()
    @State private var dots = ""

    var body: some View {
        ZStack {
            LinearGradient(
                colors: [Color.white, Color.tvGray50],
                startPoint: .top,
                endPoint: .bottom
            )
            .ignoresSafeArea()

            ScrollView {
                VStack(spacing: 12) {
                    Color.clear.frame(height: 4)

                    Image(Config.logoAssetName)
                        .resizable()
                        .scaledToFit()
                        .frame(width: 104)

                    ProgressView()
                        .tint(Color.tvPrimary)
                        .scaleEffect(0.9)

                    VStack(spacing: 5) {
                        Text("\(vm.status)\(dots)")
                            .font(.system(size: 16, weight: .bold))
                            .foregroundStyle(Color.tvGray900)
                            .multilineTextAlignment(.center)
                            .lineLimit(2)

                        Text(vm.productName)
                            .font(.system(size: 12, weight: .medium))
                            .foregroundStyle(Color.tvGray500)
                            .lineLimit(2)
                            .multilineTextAlignment(.center)
                            .padding(.horizontal, 20)
                    }
                    .padding(.bottom, 2)

                    VStack(spacing: 11) {
                        linkBlock(title: "Link gốc", value: vm.originalURLText, tint: Color.tvGray500)

                        if let generatedLink = vm.generatedAffiliateURL?.absoluteString {
                            linkBlock(title: "Link nhận hạt gạo", value: generatedLink, tint: Color.tvPrimary)
                        }

                        if hasProductDetails {
                            productSummary
                        } else {
                            productLoadingSummary
                        }

                        if hasPriceMetrics {
                            priceMetrics
                        }

                        PriceHistoryChart(
                            prices: vm.historyPrices,
                            timestamps: vm.historyTimestamps,
                            state: chartState
                        )
                        .frame(height: hasPriceMetrics ? 150 : 172)

                        Text("Nguồn: vunven.vn  •  Chỉ mang tính tham khảo")
                            .font(.system(size: 11, weight: .medium))
                            .foregroundStyle(Color.tvGray400)
                            .frame(maxWidth: .infinity, alignment: .center)

                        if vm.isReadyToOpen && !autoOpenDestination {
                            openConfirmationCard
                        }
                    }
                    .padding(.horizontal, 14)
                    .padding(.top, 14)
                    .padding(.bottom, 12)
                    .background(Color.white)
                    .clipShape(RoundedRectangle(cornerRadius: 22))
                    .shadow(color: Color.black.opacity(0.035), radius: 16, y: 8)
                    .padding(.horizontal, 14)

                    HStack(spacing: 7) {
                        Image(systemName: autoOpenDestination ? "bolt.fill" : "chart.line.uptrend.xyaxis")
                            .font(.system(size: 13))
                        Text(bottomStatusText)
                            .font(.system(size: 13, weight: .semibold))
                    }
                    .foregroundStyle(Color.tvPrimary)
                    .padding(.horizontal, 16)
                    .padding(.vertical, 9)
                    .background(Color.tvPrimaryLight)
                    .clipShape(Capsule())

                    if let errorMessage = vm.errorMessage {
                        Text(errorMessage)
                            .font(.system(size: 12))
                            .foregroundStyle(Color.tvGray500)
                            .multilineTextAlignment(.center)
                            .padding(.horizontal, 28)
                    }

                    Color.clear.frame(height: 20)
                }
                .padding(.top, 8)
                .padding(.bottom, 18)
            }
        }
        .task {
            Task {
                for _ in 0..<10 {
                    for i in 1...3 {
                        try? await Task.sleep(for: .milliseconds(280))
                        dots = String(repeating: ".", count: i)
                    }
                }
            }

            vm.start(
                originalURL: originalURL,
                isAuthenticated: authManager.isAuthenticated,
                autoOpenDestination: autoOpenDestination,
                onFinish: onFinish
            )
        }
        .confirmationDialog(
            "Mở Shopee?",
            isPresented: Binding(
                get: { !autoOpenDestination && vm.showOpenConfirmation },
                set: { if !$0 { vm.dismissOpenConfirmation() } }
            ),
            titleVisibility: .visible
        ) {
            Button(vm.openActionTitle) {
                Task { await vm.confirmOpen(onFinish: onFinish) }
            }
            Button("Ở lại xem biểu đồ", role: .cancel) {
                vm.dismissOpenConfirmation()
            }
        } message: {
            Text(vm.openActionMessage)
        }
        .fullScreenCover(
            isPresented: Binding(
                get: { vm.trackingWebPayload != nil },
                set: { if !$0 { vm.trackingWebPayload = nil } }
            )
        ) {
            if let payload = vm.trackingWebPayload {
                AffiliateTrackingWebView(url: payload.url) {
                    vm.finishTrackingWebView(onFinish: onFinish)
                }
            }
        }
    }

    private var chartState: PriceHistoryChart.State {
        if vm.historyPrices.count > 1 {
            return .chart
        }
        return vm.errorMessage == nil ? .loading : .unavailable
    }

    private var bottomStatusText: String {
        if autoOpenDestination {
            return vm.isOpeningDestination
                ? "Đang mở Shopee bằng link nhận hạt gạo"
                : "Sẽ tự mở Shopee khi xử lý xong"
        }

        return vm.historyPrices.count > 1 ? "Biểu đồ giá đã sẵn sàng" : "Đang chuẩn bị biểu đồ"
    }

    private var hasProductDetails: Bool {
        vm.productName != "Shopee"
            || vm.productImageURL != nil
            || vm.currentPrice > 0
            || vm.historicalSold > 0
    }

    private var hasPriceMetrics: Bool {
        vm.currentPrice > 0 || vm.historyPrices.count > 1
    }

    @ViewBuilder
    private var productSummary: some View {
        HStack(alignment: .center, spacing: 10) {
            productImage

            VStack(alignment: .leading, spacing: 3) {
                Text(vm.productName)
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(Color.tvGray900)
                    .lineLimit(2)

                HStack(spacing: 6) {
                    if vm.currentPrice > 0 {
                        Text(formatCurrency(vm.currentPrice))
                            .font(.system(size: 16, weight: .bold))
                            .foregroundStyle(Color(red: 1, green: 0.32, blue: 0.26))
                            .lineLimit(1)
                            .minimumScaleFactor(0.72)
                    }

                    if vm.priceBeforeDiscount > vm.currentPrice, vm.currentPrice > 0 {
                        Text(formatCurrency(vm.priceBeforeDiscount))
                            .font(.system(size: 11, weight: .semibold))
                            .foregroundStyle(Color.tvGray400)
                            .strikethrough()
                            .lineLimit(1)
                            .minimumScaleFactor(0.75)

                        Text("-\(discountPercent)%")
                            .font(.system(size: 10, weight: .bold))
                            .foregroundStyle(.white)
                            .padding(.horizontal, 6)
                            .padding(.vertical, 3)
                            .background(Color.red)
                            .clipShape(RoundedRectangle(cornerRadius: 6))
                    }
                }

                if vm.historicalSold > 0 {
                    Text("Đã bán \(formatSold(vm.historicalSold))")
                        .font(.system(size: 11, weight: .medium))
                        .foregroundStyle(Color.tvGray500)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(.top, 1)
    }

    private var productLoadingSummary: some View {
        HStack(spacing: 10) {
            imagePlaceholder
                .frame(width: 48, height: 48)

            VStack(alignment: .leading, spacing: 6) {
                Text("Đang lấy thông tin sản phẩm")
                    .font(.system(size: 13, weight: .bold))
                    .foregroundStyle(Color.tvGray700)

                Text("App sẽ hỏi xác nhận trước khi mở Shopee.")
                    .font(.system(size: 11, weight: .medium))
                    .foregroundStyle(Color.tvGray400)
                    .lineLimit(2)
            }

            Spacer(minLength: 0)
        }
        .padding(.vertical, 2)
    }

    @ViewBuilder
    private var productImage: some View {
        if let imageURL = vm.productImageURL {
            CachedRemoteImage(urlString: imageURL.absoluteString) { image in
                image
                    .resizable()
                    .scaledToFill()
            } placeholder: {
                imagePlaceholder
            }
            .frame(width: 48, height: 48)
            .clipShape(RoundedRectangle(cornerRadius: 11))
        } else {
            imagePlaceholder
                .frame(width: 48, height: 48)
        }
    }

    private var imagePlaceholder: some View {
        RoundedRectangle(cornerRadius: 13)
            .fill(Color.tvGray100)
            .overlay {
                Image(systemName: "photo")
                    .foregroundStyle(Color.tvGray400)
            }
    }

    private var priceMetrics: some View {
        let current = vm.historyPrices.last ?? vm.currentPrice
        let low = vm.historyPrices.min() ?? 0
        let high = vm.historyPrices.max() ?? 0
        let first = max(vm.historyPrices.first ?? current, 1)
        let change = current > 0 ? Int(round((Double(current - first) / Double(first)) * 100)) : 0

        return HStack(spacing: 7) {
            PriceMetricCard(title: "HIỆN TẠI", value: current > 0 ? formatCurrency(current) : "--", subtitle: "Ổn định", tint: Color.tvGray500, background: Color.tvGray50)
            PriceMetricCard(title: "THẤP", value: low > 0 ? formatCurrency(low) : "--", subtitle: nil, tint: .green, background: Color.green.opacity(0.10))
            PriceMetricCard(title: "CAO", value: high > 0 ? formatCurrency(high) : "--", subtitle: nil, tint: .orange, background: Color.orange.opacity(0.10))
            PriceMetricCard(title: "BIẾN", value: current > 0 ? "\(change > 0 ? "+" : "")\(change)%" : "--", subtitle: nil, tint: .yellow, background: Color.yellow.opacity(0.14))
        }
    }

    private var discountPercent: Int {
        guard vm.priceBeforeDiscount > vm.currentPrice, vm.currentPrice > 0 else { return 0 }
        return Int(round((1 - Double(vm.currentPrice) / Double(max(vm.priceBeforeDiscount, 1))) * 100))
    }

    private func formatCurrency(_ value: Int) -> String {
        let formatter = NumberFormatter()
        formatter.numberStyle = .decimal
        formatter.groupingSeparator = "."
        formatter.decimalSeparator = ","
        let amount = formatter.string(from: NSNumber(value: value)) ?? "\(value)"
        return "\(amount)đ"
    }

    private func formatSold(_ value: Int) -> String {
        if value >= 1_000_000 {
            return String(format: "%.1fM", Double(value) / 1_000_000).replacingOccurrences(of: ".0", with: "")
        }
        if value >= 1_000 {
            return String(format: "%.0fk", Double(value) / 1_000)
        }
        return "\(value)"
    }

    private func linkBlock(title: String, value: String, tint: Color) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title)
                .font(.system(size: 11, weight: .semibold))
                .foregroundStyle(Color.tvGray500)
                .frame(maxWidth: .infinity, alignment: .leading)

            Text(value)
                .font(.system(size: 13, weight: .semibold))
                .foregroundStyle(tint)
                .lineLimit(1)
                .minimumScaleFactor(0.75)
                .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 10)
        .background(Color.tvGray50)
        .clipShape(RoundedRectangle(cornerRadius: 16))
    }

    private var openConfirmationCard: some View {
        VStack(spacing: 8) {
            Text(vm.openActionMessage)
                .font(.system(size: 11, weight: .medium))
                .foregroundStyle(Color.tvGray500)
                .multilineTextAlignment(.center)
                .lineLimit(3)

            Button {
                Task { await vm.confirmOpen(onFinish: onFinish) }
            } label: {
                HStack(spacing: 7) {
                    if vm.isOpeningDestination {
                        ProgressView()
                            .tint(.white)
                            .scaleEffect(0.8)
                    } else {
                        Image(systemName: "arrow.up.forward.app.fill")
                            .font(.system(size: 12, weight: .bold))
                    }
                    Text(vm.openActionTitle)
                        .font(.system(size: 13, weight: .bold))
                        .lineLimit(1)
                        .minimumScaleFactor(0.75)
                }
                .foregroundStyle(.white)
                .frame(maxWidth: .infinity)
                .padding(.vertical, 10)
                .background(Color.tvPrimary)
                .clipShape(RoundedRectangle(cornerRadius: 14))
            }
            .disabled(vm.isOpeningDestination)
        }
        .padding(10)
        .background(Color.tvPrimaryLight)
        .clipShape(RoundedRectangle(cornerRadius: 16))
    }
}

private struct PriceMetricCard: View {
    let title: String
    let value: String
    let subtitle: String?
    let tint: Color
    let background: Color

    var body: some View {
        VStack(spacing: 3) {
            Text(title)
                .font(.system(size: 7.5, weight: .bold))
                .foregroundStyle(Color.tvGray500)
                .lineLimit(1)

            Text(value)
                .font(.system(size: 10, weight: .bold))
                .foregroundStyle(tint)
                .lineLimit(1)
                .minimumScaleFactor(0.6)

            Text(subtitle ?? " ")
                .font(.system(size: 7.5, weight: .medium))
                .foregroundStyle(Color.tvGray400)
                .lineLimit(1)
        }
        .frame(maxWidth: .infinity)
        .frame(height: 46)
        .background(background)
        .clipShape(RoundedRectangle(cornerRadius: 11))
    }
}

private struct PriceHistoryChart: View {
    enum State {
        case loading
        case unavailable
        case chart
    }

    let prices: [Int]
    let timestamps: [Int]
    let state: State

    var body: some View {
        GeometryReader { geometry in
            let layout = chartLayout(size: geometry.size)
            let points = chartPoints(layout: layout)

            ZStack {
                Color.white

                if state == .chart, points.count > 1 {
                    grid(layout: layout)

                    fillPath(points: points, baseline: layout.plotRect.maxY)
                        .fill(
                            LinearGradient(
                                colors: [Color.tvPrimary.opacity(0.18), Color.tvPrimary.opacity(0.03)],
                                startPoint: .top,
                                endPoint: .bottom
                            )
                        )

                    smoothPath(points: points)
                        .stroke(Color.tvPrimary, style: StrokeStyle(lineWidth: 2.15, lineCap: .round, lineJoin: .round))

                    if let current = points.last {
                        Circle()
                            .fill(Color.tvPrimary.opacity(0.18))
                            .frame(width: 16, height: 16)
                            .position(current)

                        Circle()
                            .fill(Color.tvPrimary)
                            .frame(width: 7, height: 7)
                            .position(current)
                    }
                } else {
                    placeholder(size: geometry.size)
                }

                if state == .chart {
                    axisLabels(layout: layout)
                }
            }
        }
    }

    private var placeholderText: String {
        switch state {
        case .loading:
            "Đang lấy lịch sử giá..."
        case .unavailable:
            "Chưa lấy được lịch sử giá"
        case .chart:
            "Chưa đủ dữ liệu để vẽ biểu đồ"
        }
    }

    private func chartLayout(size: CGSize) -> ChartLayout {
        ChartLayout(
            plotRect: CGRect(
                x: 34,
                y: 8,
                width: max(size.width - 42, 1),
                height: max(size.height - 30, 1)
            )
        )
    }

    private func chartPoints(layout: ChartLayout) -> [CGPoint] {
        guard prices.count > 1 else { return [] }

        let minPrice = prices.min() ?? 0
        let maxPrice = prices.max() ?? 0
        let chartMin = Double(minPrice) * 0.95
        let chartMax = Double(maxPrice) * 1.05
        let range = max(chartMax - chartMin, 1)

        return prices.enumerated().map { index, price in
            CGPoint(
                x: layout.plotRect.minX + layout.plotRect.width * CGFloat(index) / CGFloat(max(prices.count - 1, 1)),
                y: layout.plotRect.minY + layout.plotRect.height * (1 - CGFloat((Double(price) - chartMin) / range))
            )
        }
    }

    private func grid(layout: ChartLayout) -> some View {
        Path { path in
            for index in 0...3 {
                let y = layout.plotRect.minY + CGFloat(index) / 3 * layout.plotRect.height
                path.move(to: CGPoint(x: layout.plotRect.minX, y: y))
                path.addLine(to: CGPoint(x: layout.plotRect.maxX, y: y))
            }
        }
        .stroke(Color.tvGray400.opacity(0.16), lineWidth: 0.7)
    }

    private func placeholder(size: CGSize) -> some View {
        ZStack {
            RoundedRectangle(cornerRadius: 18)
                .fill(Color.tvGray50)

            VStack(spacing: 8) {
                Image(systemName: "chart.xyaxis.line")
                    .font(.system(size: 22, weight: .medium))
                    .foregroundStyle(Color.tvPrimary.opacity(0.45))

                Text(placeholderText)
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(Color.tvGray400)
            }
        }
        .frame(width: size.width, height: size.height)
    }

    private func axisLabels(layout: ChartLayout) -> some View {
        ZStack {
            ForEach(0..<4, id: \.self) { index in
                let fraction = Double(index) / 3
                let value = axisPriceValue(fraction: fraction)
                let y = layout.plotRect.minY + layout.plotRect.height * CGFloat(fraction)
                Text(compactPrice(value))
                    .font(.system(size: 10, weight: .medium))
                    .foregroundStyle(Color.tvGray400.opacity(0.9))
                    .frame(width: 32, alignment: .leading)
                    .position(x: 16, y: y)
            }

            ForEach(xAxisLabelItems(layout: layout), id: \.index) { item in
                Text(formatTimestamp(item.timestamp))
                    .font(.system(size: 9, weight: .medium))
                    .foregroundStyle(Color.tvGray400.opacity(0.9))
                    .frame(width: 62)
                    .position(x: item.x, y: layout.plotRect.maxY + 16)
            }
        }
    }

    private func axisPriceValue(fraction: Double) -> Double {
        let minPrice = prices.min() ?? 0
        let maxPrice = prices.max() ?? 0
        let chartMin = Double(minPrice) * 0.95
        let chartMax = Double(maxPrice) * 1.05
        return chartMin + (chartMax - chartMin) * (1 - fraction)
    }

    private func xAxisLabelItems(layout: ChartLayout) -> [XAxisLabelItem] {
        guard !timestamps.isEmpty else { return [] }

        let indices = xAxisLabelIndices(count: timestamps.count, maxLabels: 4)
        return indices.map { index in
            let rawX = layout.plotRect.minX + layout.plotRect.width * CGFloat(index) / CGFloat(max(timestamps.count - 1, 1))
            return XAxisLabelItem(
                index: index,
                timestamp: timestamps[index],
                x: min(max(rawX, 32), layout.plotRect.maxX - 32)
            )
        }
    }

    private func xAxisLabelIndices(count: Int, maxLabels: Int) -> [Int] {
        guard count > 1 else { return [0] }
        if count <= maxLabels { return Array(0..<count) }

        var indices = [0]
        let step = Double(count - 1) / Double(maxLabels - 1)
        for i in 1..<maxLabels - 1 {
            indices.append(Int(Double(i) * step))
        }
        indices.append(count - 1)
        return indices
    }

    private func compactPrice(_ value: Double) -> String {
        if value >= 1_000_000 { return String(format: "%.1fM", value / 1_000_000) }
        if value >= 1_000 { return String(format: "%.0fk", value / 1_000) }
        return "\(Int(value))"
    }

    private func formatTimestamp(_ ts: Int) -> String {
        let interval = ts > 1_000_000_000_000 ? Double(ts) / 1000.0 : Double(ts)
        let date = Date(timeIntervalSince1970: interval)
        let formatter = DateFormatter()
        formatter.dateFormat = "dd/MM/yyyy"
        return formatter.string(from: date)
    }

    private func smoothPath(points: [CGPoint]) -> Path {
        Path { path in
            guard points.count > 1 else { return }
            path.move(to: points[0])

            if points.count == 2 {
                path.addLine(to: points[1])
                return
            }

            for index in 0..<(points.count - 1) {
                let p0 = index > 0 ? points[index - 1] : points[index]
                let p1 = points[index]
                let p2 = points[index + 1]
                let p3 = index + 2 < points.count ? points[index + 2] : points[index + 1]
                let cp1 = CGPoint(x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6)
                let cp2 = CGPoint(x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6)
                path.addCurve(to: p2, control1: cp1, control2: cp2)
            }
        }
    }

    private func fillPath(points: [CGPoint], baseline: CGFloat) -> Path {
        var path = smoothPath(points: points)
        if let first = points.first, let last = points.last {
            path.addLine(to: CGPoint(x: last.x, y: baseline))
            path.addLine(to: CGPoint(x: first.x, y: baseline))
            path.closeSubpath()
        }
        return path
    }
}

private struct ChartLayout {
    let plotRect: CGRect
}

private struct XAxisLabelItem {
    let index: Int
    let timestamp: Int
    let x: CGFloat
}
