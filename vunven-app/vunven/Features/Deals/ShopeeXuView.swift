import SwiftUI

enum ShopeeXuSortMode: String {
    case top
    case latest

    var title: String {
        switch self {
        case .top: "hạt gạo nhiều"
        case .latest: "Mới nhất"
        }
    }

    var icon: String {
        switch self {
        case .top: "chart.line.uptrend.xyaxis"
        case .latest: "clock"
        }
    }
}

@Observable
final class ShopeeXuViewModel {
    var items: [ShopeeXuItem] = []
    var isLoading = false
    var selectedFilter = "ALL"
    var selectedSort: ShopeeXuSortMode = .top
    var refreshTimer: Timer?
    var lastUpdatedAt: Date?

    let filters = [("ALL", "Tất cả"), ("1K", "1K+"), ("2K", "2K+"), ("5K", "5K+")]

    var totalXu: Int { items.reduce(0) { $0 + ($1.maxcoin ?? 0) } }
    var totalShops: Int { items.count }
    var averageXu: Int { totalShops == 0 ? 0 : totalXu / max(totalShops, 1) }

    var lastUpdatedText: String {
        guard let lastUpdatedAt else { return "--:--" }
        let formatter = DateFormatter()
        formatter.dateFormat = "HH:mm"
        return formatter.string(from: lastUpdatedAt)
    }

    var filteredItems: [ShopeeXuItem] {
        var result = items

        switch selectedFilter {
        case "1K":
            result = result.filter { ($0.maxcoin ?? 0) >= 1_000 }
        case "2K":
            result = result.filter { ($0.maxcoin ?? 0) >= 2_000 }
        case "5K":
            result = result.filter { ($0.maxcoin ?? 0) >= 5_000 }
        default:
            break
        }

        switch selectedSort {
        case .top:
            result.sort {
                let leftCoin = $0.maxcoin ?? 0
                let rightCoin = $1.maxcoin ?? 0
                if leftCoin != rightCoin { return leftCoin > rightCoin }
                return ($0.startTime ?? 0) > ($1.startTime ?? 0)
            }
        case .latest:
            result.sort {
                let leftTime = $0.startTime ?? 0
                let rightTime = $1.startTime ?? 0
                if leftTime != rightTime { return leftTime > rightTime }
                return ($0.maxcoin ?? 0) > ($1.maxcoin ?? 0)
            }
        }

        return result
    }

    func load() async {
        let cache = CacheManager.shared

        // Load cached data for instant display
        if items.isEmpty, let cached: [ShopeeXuItem] = await cache.loadStale(for: AppCache.shopeeXu) {
            items = cached
        }

        if items.isEmpty { isLoading = true }

        // Fetch fresh data
        let fresh: [ShopeeXuItem] = (try? await APIClient.shared.request(.shopeeXu)) ?? []
        if !fresh.isEmpty {
            items = fresh
            await cache.save(fresh, for: AppCache.shopeeXu)
        }
        lastUpdatedAt = Date()
        isLoading = false
    }

    func startPolling() {
        stopPolling()
        refreshTimer = Timer.scheduledTimer(withTimeInterval: 300, repeats: true) { _ in
            Task { @MainActor [weak self] in
                await self?.load()
            }
        }
    }

    func stopPolling() {
        refreshTimer?.invalidate()
        refreshTimer = nil
    }

    func xuBadge(_ maxcoin: Int) -> (String, Color) {
        if maxcoin >= 10_000 { return ("KHỦNG", Color.tvDanger) }
        if maxcoin >= 5_000 { return ("XU CAO", Color.tvPrimary) }
        if maxcoin >= 2_000 { return ("ỔN", Color.tvSuccess) }
        return ("", .clear)
    }
}

struct ShopeeXuView: View {
    @Environment(\.dismiss) private var dismiss
    @State private var vm = ShopeeXuViewModel()
    @State private var selectedLiveItem: ShopeeXuItem?
    @State private var showInvalidLiveAlert = false

    var body: some View {
        VStack(spacing: 0) {
            heroSection
            controlsSection
            contentSection
        }
        .background(Color.tvBackground)
        .ignoresSafeArea(edges: .top)
        .navigationBarHidden(true)
        .task {
            await vm.load()
            vm.startPolling()
        }
        .onDisappear {
            vm.stopPolling()
        }
        .fullScreenCover(item: $selectedLiveItem) { item in
            if let redirectURL = item.affiliateRedirectURL {
                AffiliateRedirectView(
                    url: redirectURL,
                    productName: item.userName ?? "Shopee Live"
                )
            }
        }
        .alert("Live này hiện chưa có link vào", isPresented: $showInvalidLiveAlert) {
            Button("Đóng", role: .cancel) {}
        } message: {
            Text("Vui lòng thử shop khác hoặc chờ hệ thống cập nhật lại link live.")
        }
    }

    private var heroSection: some View {
        VStack(spacing: 12) {
            HStack {
                iconCircle(systemName: "chevron.left", size: 16) {
                    dismiss()
                }
                Spacer()
                iconCircle(systemName: "arrow.clockwise", size: 14) {
                    Task { await vm.load() }
                }
            }

            HStack(alignment: .bottom) {
                VStack(alignment: .leading, spacing: 4) {
                    HStack(spacing: 6) {
                        Image(systemName: "bitcoinsign.circle.fill")
                            .font(.system(size: 16, weight: .bold))
                        Text("SHOPEE XU")
                            .font(.system(size: 22, weight: .heavy))
                    }
                    .foregroundStyle(.white)

                    Text("Vào live để cào hạt gạo miễn phí mỗi ngày")
                        .font(.system(size: 12))
                        .foregroundStyle(.white.opacity(0.82))
                }

                Spacer()

                VStack(alignment: .trailing, spacing: 4) {
                    Text(compactNumber(vm.totalXu))
                        .font(.system(size: 20, weight: .black))
                        .foregroundStyle(.white)
                    Text("\(vm.totalShops) shop • \(vm.lastUpdatedText)")
                        .font(.system(size: 11, weight: .medium))
                        .foregroundStyle(.white.opacity(0.8))
                }
            }

            HStack(spacing: 8) {
                compactHeroPill(value: compactNumber(vm.totalXu), label: "Tổng hạt gạo")
                compactHeroPill(value: compactNumber(vm.averageXu), label: "TB/shop")
                compactHeroPill(value: "\(vm.filteredItems.count)", label: "Hiển thị")
            }

            HStack(spacing: 8) {
                Image(systemName: "sparkles")
                    .font(.system(size: 11, weight: .bold))
                Text("Chọn shop hạt gạo nhiều rồi nhấn Vào Live")
                    .font(.system(size: 12, weight: .medium))
                Spacer()
            }
            .foregroundStyle(.white.opacity(0.9))
            .padding(.horizontal, 12)
            .padding(.vertical, 10)
            .background(.white.opacity(0.14))
            .clipShape(RoundedRectangle(cornerRadius: 12))
        }
        .padding(.horizontal, 16)
        .padding(.top, 56)
        .padding(.bottom, 14)
        .background(
            LinearGradient(
                colors: [Color.tvPrimary, Color(red: 1, green: 0.55, blue: 0.15)],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
        )
    }

    private var controlsSection: some View {
        VStack(spacing: 10) {
            HStack(spacing: 10) {
                sortChip(.top)
                sortChip(.latest)
                filterMenu
            }
            .padding(.horizontal, 16)

            HStack(spacing: 8) {
                Text("\(vm.filteredItems.count) shop")
                    .font(.system(size: 12, weight: .semibold))
                    .foregroundStyle(Color.tvGray700)

                Spacer()

                Text(vm.selectedSort == .top ? "Đang ưu tiên shop nhiều hạt gạo" : "Đang ưu tiên shop mới")
                    .font(.system(size: 11, weight: .medium))
                    .foregroundStyle(Color.tvGray500)
            }
            .padding(.horizontal, 16)
        }
        .padding(.vertical, 10)
        .background(Color.tvCard)
    }

    @ViewBuilder
    private var contentSection: some View {
        ScrollView(showsIndicators: false) {
            if vm.isLoading && vm.items.isEmpty {
                LazyVGrid(columns: [GridItem(.flexible(), spacing: 10), GridItem(.flexible(), spacing: 10)], spacing: 10) {
                    ForEach(0..<6, id: \.self) { _ in
                        RoundedRectangle(cornerRadius: 18, style: .continuous)
                            .fill(Color.white)
                            .frame(height: 220)
                            .skeleton(isLoading: true)
                    }
                }
                .padding(16)
                .padding(.bottom, 100)
            } else if vm.filteredItems.isEmpty {
                VStack(spacing: 12) {
                    Image(systemName: "magnifyingglass.circle")
                        .font(.system(size: 42))
                        .foregroundStyle(Color.tvGray200)
                    Text("Không tìm thấy shop phù hợp")
                        .font(.system(size: 18, weight: .bold))
                        .foregroundStyle(Color.tvGray900)
                    Text("Thử đổi bộ lọc số hạt gạo để xem thêm live mới.")
                        .font(.system(size: 14))
                        .foregroundStyle(Color.tvGray500)
                        .multilineTextAlignment(.center)
                }
                .frame(maxWidth: .infinity)
                .padding(.vertical, 44)
                .padding(.horizontal, 24)
            } else {
                LazyVGrid(columns: [GridItem(.flexible(), spacing: 10), GridItem(.flexible(), spacing: 10)], spacing: 10) {
                    ForEach(Array(vm.filteredItems.enumerated()), id: \.element.id) { index, item in
                        shopXuCard(item: item, rank: index + 1)
                    }
                }
                .padding(16)
                .padding(.bottom, 100)
            }
        }
        .refreshable { await vm.load() }
    }

    private func shopXuCard(item: ShopeeXuItem, rank: Int) -> some View {
        let maxcoin = item.maxcoin ?? 0
        let badge = vm.xuBadge(maxcoin)
        let highlight = rank <= 2 || maxcoin >= 10_000

        return VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .top) {
                HStack(spacing: 8) {
                    Text("\(rank)")
                        .font(.system(size: 10, weight: .black))
                        .foregroundStyle(rank == 1 ? Color.tvGray900 : .white)
                        .frame(width: 24, height: 24)
                        .background(rank == 1 ? Color.tvWarning : (rank == 2 ? Color.tvGray400 : Color.tvGray700))
                        .clipShape(Circle())

                    HStack(spacing: 6) {
                        Circle()
                            .fill(Color.tvDanger)
                            .frame(width: 8, height: 8)
                    Text("LIVE")
                            .font(.system(size: 9, weight: .black))
                            .foregroundStyle(Color.tvDanger)
                    }
                    .padding(.horizontal, 8)
                    .padding(.vertical, 5)
                    .background(Color.tvDangerLight)
                    .clipShape(Capsule())
                }

                Spacer()

                if !badge.0.isEmpty {
                    Text(badge.0)
                        .font(.system(size: 9, weight: .black))
                        .foregroundStyle(.white)
                        .padding(.horizontal, 8)
                        .padding(.vertical, 5)
                        .background(
                            LinearGradient(
                                colors: [badge.1, badge.1.opacity(0.75)],
                                startPoint: .leading,
                                endPoint: .trailing
                            )
                        )
                        .clipShape(Capsule())
                }
            }

            VStack(spacing: 4) {
                ZStack {
                    Circle()
                        .fill(
                            RadialGradient(
                                colors: [Color.tvWarning.opacity(0.22), .clear],
                                center: .center,
                                startRadius: 6,
                                endRadius: 38
                            )
                        )
                        .frame(width: 58, height: 58)

                    Image(systemName: "bitcoinsign.circle.fill")
                        .font(.system(size: 30))
                        .foregroundStyle(Color.tvWarning)
                }

                Text(groupedNumber(maxcoin))
                    .font(.system(size: 28, weight: .black))
                    .foregroundStyle(highlight ? Color.tvPrimary : Color.tvGray900)
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)

                Text("hạt gạo")
                    .font(.system(size: 12, weight: .medium))
                    .foregroundStyle(Color.tvGray400)
            }
            .frame(maxWidth: .infinity)

            Divider()
                .overlay(Color.tvGray100)

            VStack(alignment: .leading, spacing: 6) {
                Label {
                    Text(item.userName ?? "Shop Shopee")
                        .font(.system(size: 15, weight: .bold))
                        .foregroundStyle(Color.tvGray900)
                        .lineLimit(2)
                } icon: {
                    Image(systemName: "storefront")
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundStyle(Color.tvGray400)
                }

                VStack(alignment: .leading, spacing: 4) {
                    metaInfo(icon: "clock", text: formatTime(item.startTime))
                    metaInfo(icon: "eye", text: "\(item.viewerCount) đang xem")
                    if let slot = item.slot {
                        metaInfo(icon: "rectangle.grid.1x2", text: "Slot \(slot)")
                    }
                }
                .font(.system(size: 11, weight: .medium))
            }

            Button {
                openShop(item)
            } label: {
                HStack(spacing: 8) {
                    Image(systemName: "sparkles")
                        .font(.system(size: 11, weight: .bold))
                    Text("Vào Live")
                        .font(.system(size: 14, weight: .black))
                }
                .foregroundStyle(.white)
                .frame(maxWidth: .infinity)
                .frame(height: 38)
                .background(
                    LinearGradient(
                        colors: [Color(red: 1, green: 0.29, blue: 0.31), Color.tvPrimary],
                        startPoint: .leading,
                        endPoint: .trailing
                    )
                )
                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
            }
        }
        .padding(12)
        .background(cardBackground(isHighlighted: highlight))
        .overlay(
            RoundedRectangle(cornerRadius: 18, style: .continuous)
                .stroke(highlight ? Color.tvWarning.opacity(0.45) : Color.tvGray100, lineWidth: 1)
        )
        .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
        .shadow(color: highlight ? Color.tvWarning.opacity(0.12) : Color.black.opacity(0.04), radius: 8, x: 0, y: 3)
    }

    private func iconCircle(systemName: String, size: CGFloat, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Image(systemName: systemName)
                .font(.system(size: size, weight: .semibold))
                .foregroundStyle(.white)
                .frame(width: 42, height: 42)
                .background(.white.opacity(0.18))
                .overlay(
                    Circle()
                        .stroke(.white.opacity(0.18), lineWidth: 1)
                )
                .clipShape(Circle())
        }
    }

    private func compactHeroPill(value: String, label: String) -> some View {
        VStack(spacing: 5) {
            Text(value)
                .font(.system(size: 16, weight: .black))
                .foregroundStyle(.white)
                .lineLimit(1)
                .minimumScaleFactor(0.75)

            Text(label)
                .font(.system(size: 10, weight: .medium))
                .foregroundStyle(.white.opacity(0.82))
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 10)
        .background(.white.opacity(0.16))
        .overlay(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .stroke(.white.opacity(0.12), lineWidth: 1)
        )
        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
    }

    private var filterMenu: some View {
        Menu {
            ForEach(vm.filters, id: \.0) { value, label in
                Button {
                    vm.selectedFilter = value
                } label: {
                    if vm.selectedFilter == value {
                        Label(label, systemImage: "checkmark")
                    } else {
                        Text(label)
                    }
                }
            }
        } label: {
            HStack(spacing: 7) {
                Image(systemName: "line.3.horizontal.decrease.circle")
                    .font(.system(size: 12, weight: .semibold))
                Text(filterTitle)
                    .font(.system(size: 13, weight: .bold))
                    .lineLimit(1)
                Image(systemName: "chevron.down")
                    .font(.system(size: 10, weight: .bold))
            }
            .foregroundStyle(Color.tvGray700)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 10)
            .background(Color.tvGray50)
            .overlay(
                RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .stroke(Color.tvGray200, lineWidth: 1)
            )
            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
        }
    }

    private var filterTitle: String {
        let label = vm.filters.first(where: { $0.0 == vm.selectedFilter })?.1 ?? "Tất cả"
        return "Lọc: \(label)"
    }

    private func sortChip(_ sort: ShopeeXuSortMode) -> some View {
        let isSelected = vm.selectedSort == sort

        return Button {
            withAnimation(.easeInOut(duration: 0.18)) {
                vm.selectedSort = sort
            }
        } label: {
            HStack(spacing: 7) {
                Image(systemName: sort.icon)
                    .font(.system(size: 12, weight: .semibold))
                Text(sort.title)
                    .font(.system(size: 13, weight: .bold))
            }
            .foregroundStyle(isSelected ? .white : Color.tvGray700)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 10)
            .background(
                isSelected
                    ? AnyShapeStyle(LinearGradient(colors: [Color.tvPrimary, Color(red: 1, green: 0.52, blue: 0.12)], startPoint: .leading, endPoint: .trailing))
                    : AnyShapeStyle(Color.tvGray50)
            )
            .overlay(
                RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .stroke(isSelected ? Color.clear : Color.tvGray200, lineWidth: 1)
            )
            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
        }
        .buttonStyle(.plain)
    }

    private func metaInfo(icon: String, text: String) -> some View {
        HStack(spacing: 5) {
            Image(systemName: icon)
                .foregroundStyle(Color.tvGray400)
            Text(text)
                .foregroundStyle(Color.tvGray500)
        }
    }

    private func cardBackground(isHighlighted: Bool) -> some ShapeStyle {
        if isHighlighted {
            return AnyShapeStyle(
                LinearGradient(
                    colors: [Color.white, Color.tvWarningLight.opacity(0.65), Color.white],
                    startPoint: .topLeading,
                    endPoint: .bottomTrailing
                )
            )
        }

        return AnyShapeStyle(Color.white)
    }

    private func groupedNumber(_ value: Int) -> String {
        let formatter = NumberFormatter()
        formatter.numberStyle = .decimal
        formatter.groupingSeparator = "."
        return formatter.string(from: NSNumber(value: value)) ?? "\(value)"
    }

    private func compactNumber(_ value: Int) -> String {
        if value >= 1_000_000 {
            return String(format: "%.1fM", Double(value) / 1_000_000)
        }
        if value >= 1_000 {
            return String(format: "%.1fK", Double(value) / 1_000)
        }
        return "\(value)"
    }

    private func formatTime(_ ts: Int?) -> String {
        guard let ts else { return "--:--" }
        let interval = ts > 1_000_000_000_000 ? Double(ts) / 1000 : Double(ts)
        let date = Date(timeIntervalSince1970: interval)
        let formatter = DateFormatter()
        formatter.dateFormat = "HH:mm"
        return formatter.string(from: date)
    }

    private func openShop(_ item: ShopeeXuItem) {
        if item.affiliateRedirectURL != nil {
            selectedLiveItem = item
            return
        }
        showInvalidLiveAlert = true
    }
}

#Preview {
    ShopeeXuView()
}
