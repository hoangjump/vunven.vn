import SwiftUI

@Observable
final class Deal1KViewModel {
    var timeSlots: [FlashDealTimeSlot] = []
    var products: [FlashDealProduct] = []
    var selectedTimeSlot: Int? = nil
    var selectedPrice = "1K"
    var selectedType = "flash" // flash | super
    var isLoading = false
    var hasMore = true
    var page = 1
    var countdownSeconds = 0
    var countdownTimer: Timer?

    let priceTabs = [("1K", "1K"), ("9K", "9K"), ("29K", "29K"), ("ALL", "Tất cả")]

    var countdownDisplay: String {
        let h = countdownSeconds / 3600
        let m = (countdownSeconds % 3600) / 60
        let s = countdownSeconds % 60
        return String(format: "%02d : %02d : %02d", h, m, s)
    }

    var activeSlotLabel: String {
        guard let ts = selectedTimeSlot,
              let slot = timeSlots.first(where: { $0.startTime == ts }) else { return "" }
        let now = Int(Date().timeIntervalSince1970)
        if now >= slot.startTime && now < slot.endTime { return "Đang diễn ra" }
        if now < slot.startTime { return "Sắp diễn ra" }
        return "Đã kết thúc"
    }

    func load() async {
        let cache = CacheManager.shared

        // Load cached time slots for instant display
        if let cached: FlashDealTimeSlotsResponse = await cache.loadStale(for: AppCache.dealTimeSlots) {
            if timeSlots.isEmpty {
                timeSlots = cached.timeSlots
                if selectedTimeSlot == nil {
                    selectedTimeSlot = cached.defaultStartTime ?? cached.timeSlots.first?.startTime
                }
                // Load cached products too
                if let ts = selectedTimeSlot {
                    let descriptor = AppCache.dealProducts(
                        startTime: ts,
                        priceRange: selectedType == "super" ? "ALL" : selectedPrice
                    )
                    if let cachedProducts: FlashDealProductsResponse = await cache.loadStale(for: descriptor) {
                        products = cachedProducts.products
                        hasMore = cachedProducts.hasNext ?? false
                    }
                }
            }
        }

        // Show skeleton only if no cached data
        if timeSlots.isEmpty { isLoading = true }

        // Fetch fresh data
        if let response: FlashDealTimeSlotsResponse = try? await APIClient.shared.request(.flashDealTimeSlots) {
            timeSlots = response.timeSlots
            if selectedTimeSlot == nil {
                selectedTimeSlot = response.defaultStartTime ?? timeSlots.first?.startTime
            }
            await cache.save(response, for: AppCache.dealTimeSlots)
        }
        await loadProducts()
        startCountdown()
        isLoading = false
    }

    func loadProducts() async {
        guard let ts = selectedTimeSlot else { return }
        page = 1
        let priceRange = selectedType == "super" ? "ALL" : selectedPrice
        if let response: FlashDealProductsResponse = try? await APIClient.shared.request(
            .flashDealProducts(startTime: ts, priceRange: priceRange)
        ) {
            products = response.products
            hasMore = response.hasNext ?? false
            let descriptor = AppCache.dealProducts(startTime: ts, priceRange: priceRange)
            await CacheManager.shared.save(response, for: descriptor)
        }
    }

    var isLoadingMore = false

    func loadMore() async {
        guard hasMore, !isLoadingMore, let ts = selectedTimeSlot else { return }
        isLoadingMore = true
        page += 1
        let priceRange = selectedType == "super" ? "ALL" : selectedPrice
        if let response: FlashDealProductsResponse = try? await APIClient.shared.request(
            .flashDealProducts(startTime: ts, priceRange: priceRange, page: page)
        ) {
            products.append(contentsOf: response.products)
            hasMore = response.hasNext ?? false
        }
        isLoadingMore = false
    }

    func startCountdown() {
        countdownTimer?.invalidate()
        updateCountdown()
        countdownTimer = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { _ in
            Task { @MainActor [weak self] in self?.updateCountdown() }
        }
    }

    private func updateCountdown() {
        guard let ts = selectedTimeSlot,
              let slot = timeSlots.first(where: { $0.startTime == ts }) else { return }
        let now = Int(Date().timeIntervalSince1970)
        countdownSeconds = max(slot.endTime - now, 0)
    }

    func stopCountdown() {
        countdownTimer?.invalidate()
    }
}

struct Deal1KView: View {
    @Environment(\.dismiss) private var dismiss
    @State private var vm = Deal1KViewModel()
    @State private var selectedProduct: FlashDealProduct?

    var body: some View {
        VStack(spacing: 0) {
            // Orange gradient header
            VStack(spacing: 14) {
                // Back button
                HStack {
                    Button { dismiss() } label: {
                        Image(systemName: "chevron.left")
                            .font(.system(size: 16, weight: .semibold))
                            .foregroundStyle(.white)
                            .frame(width: 32, height: 32)
                            .background(.white.opacity(0.2))
                            .clipShape(Circle())
                    }
                    Spacer()
                }

                // Title + countdown
                HStack(alignment: .bottom) {
                    VStack(alignment: .leading, spacing: 4) {
                        HStack(spacing: 6) {
                            Image(systemName: "bolt.fill")
                                .font(.system(size: 16))
                            Text("FLASH SALE")
                                .font(.system(size: 20, weight: .heavy))
                        }
                        .foregroundStyle(.white)

                        Text("Giá sốc từ 1K — Hạt gạo thưởng đến 30%")
                            .font(.system(size: 11))
                            .foregroundStyle(.white.opacity(0.8))
                    }
                    Spacer()

                    // Countdown boxes
                    HStack(spacing: 4) {
                        let h = vm.countdownSeconds / 3600
                        let m = (vm.countdownSeconds % 3600) / 60
                        let s = vm.countdownSeconds % 60

                        countdownBox(String(format: "%02d", h))
                        Text(":").font(.system(size: 14, weight: .bold)).foregroundStyle(.white)
                        countdownBox(String(format: "%02d", m))
                        Text(":").font(.system(size: 14, weight: .bold)).foregroundStyle(.white)
                        countdownBox(String(format: "%02d", s))
                    }
                }

                // Time slots — even tabs
                HStack(spacing: 0) {
                    ForEach(vm.timeSlots) { slot in
                        let isSelected = vm.selectedTimeSlot == slot.startTime
                        let now = Int(Date().timeIntervalSince1970)
                        let isActive = now >= slot.startTime && now < slot.endTime

                        Button {
                            vm.selectedTimeSlot = slot.startTime
                            vm.startCountdown()
                            Task { await vm.loadProducts() }
                        } label: {
                            VStack(spacing: 3) {
                                Text(slot.startTimeDisplay)
                                    .font(.system(size: 15, weight: isSelected ? .bold : .semibold))
                                    .foregroundStyle(isSelected ? Color.tvPrimary : .white)
                                Text(isActive ? "Đang diễn ra" : "Sắp diễn ra")
                                    .font(.system(size: 9, weight: .medium))
                                    .foregroundStyle(isSelected ? Color.tvPrimary.opacity(0.6) : .white.opacity(0.5))
                            }
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 10)
                            .background(isSelected ? Color.white : Color.clear)
                            .clipShape(RoundedRectangle(cornerRadius: 10))
                        }
                    }
                }
                .padding(3)
                .background(.white.opacity(0.15))
                .clipShape(RoundedRectangle(cornerRadius: 12))
            }
            .padding(.horizontal, 16)
            .padding(.top, 56)
            .padding(.bottom, 16)
            .background(
                LinearGradient(
                    colors: [Color.tvPrimary, Color(red: 1, green: 0.55, blue: 0.15)],
                    startPoint: .topLeading,
                    endPoint: .bottomTrailing
                )
            )

            // Type + Price tabs
            VStack(spacing: 8) {
                // Flash Sale / Siêu Rẻ
                HStack(spacing: 10) {
                    typeTab(label: "Flash Sale", icon: "bolt.fill", type: "flash")
                    typeTab(label: "Siêu Rẻ", icon: "flame.fill", type: "super")
                    Spacer()
                }
                .padding(.horizontal, 16)

                // Price filter (only for Flash Sale)
                if vm.selectedType == "flash" {
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            ForEach(vm.priceTabs, id: \.0) { value, label in
                                let isSelected = vm.selectedPrice == value
                                Button {
                                    vm.selectedPrice = value
                                    Task { await vm.loadProducts() }
                                } label: {
                                    Text(label)
                                        .font(.system(size: 13, weight: isSelected ? .bold : .medium))
                                        .foregroundStyle(isSelected ? .white : Color.tvDanger)
                                        .padding(.horizontal, 16)
                                        .padding(.vertical, 7)
                                        .background(isSelected ? Color.tvDanger : Color.tvDangerLight)
                                        .clipShape(Capsule())
                                }
                            }
                        }
                        .padding(.horizontal, 16)
                    }
                }
            }
            .padding(.vertical, 10)
            .background(Color.tvCard)

            // Product grid
            ScrollView(showsIndicators: false) {
                LazyVGrid(columns: [GridItem(.flexible(), spacing: 10), GridItem(.flexible(), spacing: 10)], spacing: 10) {
                    ForEach(vm.products) { product in
                        productCard(product)
                            .onAppear {
                                if product.id == vm.products.last?.id {
                                    Task { await vm.loadMore() }
                                }
                            }
                    }
                }
                .padding(16)
                .padding(.bottom, 100)
            }
            .background(Color.tvBackground)
        }
        .ignoresSafeArea(edges: .top)
        .navigationBarHidden(true)
        .task { await vm.load() }
        .onDisappear { vm.stopCountdown() }
        .overlay { if vm.isLoading && vm.products.isEmpty { ProgressView() } }
        .fullScreenCover(item: $selectedProduct) { product in
            AffiliateRedirectView(
                url: URL(string: product.productUrl)!,
                productName: product.productName
            )
        }
    }

    private func countdownBox(_ value: String) -> some View {
        Text(value)
            .font(.system(size: 14, weight: .bold, design: .monospaced))
            .foregroundStyle(.white)
            .frame(width: 30, height: 30)
            .background(.black.opacity(0.3))
            .clipShape(RoundedRectangle(cornerRadius: 6))
    }

    // MARK: - Type Tab

    private func typeTab(label: String, icon: String, type: String) -> some View {
        let isSelected = vm.selectedType == type
        return Button {
            vm.selectedType = type
            Task { await vm.loadProducts() }
        } label: {
            HStack(spacing: 5) {
                Image(systemName: icon)
                    .font(.system(size: 12))
                Text(label)
                    .font(.system(size: 13, weight: isSelected ? .bold : .medium))
            }
            .foregroundStyle(isSelected ? Color.tvPrimary : Color.tvGray500)
            .padding(.horizontal, 14)
            .padding(.vertical, 8)
            .background(isSelected ? Color.tvPrimaryLight : Color.tvGray50)
            .clipShape(Capsule())
        }
    }

    // MARK: - Product Card

    private func productCard(_ product: FlashDealProduct) -> some View {
        Button {
            selectedProduct = product
        } label: {
            VStack(spacing: 0) {
                // Image + discount badge + rating
                ZStack(alignment: .topTrailing) {
                    AsyncImage(url: URL(string: product.fullImageUrl)) { image in
                        image.resizable().scaledToFill()
                    } placeholder: {
                        Color.tvGray100
                    }
                    .frame(maxWidth: .infinity)
                    .frame(height: 160)
                    .clipped()

                    if product.discountPercent > 0 {
                        Text("-\(product.discountPercent)%")
                            .font(.system(size: 10, weight: .bold))
                            .foregroundStyle(.white)
                            .padding(.horizontal, 6)
                            .padding(.vertical, 3)
                            .background(Color.tvDanger)
                            .clipShape(RoundedRectangle(cornerRadius: 4))
                            .padding(6)
                    }

                    // Rating bottom-left
                    if !product.ratingDisplay.isEmpty {
                        HStack(spacing: 2) {
                            Image(systemName: "star.fill")
                                .font(.system(size: 8))
                            Text(product.ratingDisplay)
                                .font(.system(size: 9, weight: .bold))
                        }
                        .foregroundStyle(.white)
                        .padding(.horizontal, 5)
                        .padding(.vertical, 2)
                        .background(.black.opacity(0.5))
                        .clipShape(RoundedRectangle(cornerRadius: 4))
                        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomLeading)
                        .padding(6)
                    }
                }

                // Info
                VStack(alignment: .leading, spacing: 6) {
                    Text(product.productName.isEmpty ? "Sản phẩm" : product.productName)
                        .font(.system(size: 12, weight: .medium))
                        .foregroundStyle(Color.tvGray900)
                        .lineLimit(2)
                        .multilineTextAlignment(.leading)

                    HStack(spacing: 6) {
                        Text(product.price)
                            .font(.system(size: 15, weight: .bold))
                            .foregroundStyle(Color.tvDanger)

                        if product.priceBeforeDiscount > 0 {
                            let realPrice = product.priceBeforeDiscount > 1_000_000 ? Double(product.priceBeforeDiscount) / 100_000 : Double(product.priceBeforeDiscount)
                            Text(realPrice.vnd)
                                .font(.system(size: 10))
                                .foregroundStyle(Color.tvGray400)
                                .strikethrough()
                        }
                    }

                    // Stock
                    if product.stock > 0 {
                        HStack(spacing: 4) {
                            Image(systemName: "flame.fill")
                                .font(.system(size: 8))
                                .foregroundStyle(Color.tvDanger)
                            Text("Còn \(product.stock)")
                                .font(.system(size: 10))
                                .foregroundStyle(Color.tvGray500)
                        }
                    }

                    // Buy button
                    HStack(spacing: 4) {
                        Image(systemName: "cart.fill")
                            .font(.system(size: 11))
                        Text("Săn Deal")
                            .font(.system(size: 12, weight: .semibold))
                    }
                    .foregroundStyle(.white)
                    .frame(maxWidth: .infinity)
                    .frame(height: 32)
                    .background(
                        LinearGradient(
                            colors: [Color.tvPrimary, Color.tvDanger],
                            startPoint: .leading,
                            endPoint: .trailing
                        )
                    )
                    .clipShape(RoundedRectangle(cornerRadius: 8))
                }
                .padding(10)
            }
            .background(Color.tvCard)
            .clipShape(RoundedRectangle(cornerRadius: 12))
            .shadow(color: .black.opacity(0.04), radius: 6, x: 0, y: 2)
        }
    }
}

#Preview { Deal1KView() }
