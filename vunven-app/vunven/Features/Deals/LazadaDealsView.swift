import SwiftUI

@Observable
final class LazadaDealsViewModel {
    var campaigns: [LazadaCampaign] = []
    var products: [LazadaProduct] = []
    var selectedCampaign: String? = nil
    var searchText = ""
    var isLoading = false
    var page = 1
    var hasMore = true

    func load() async {
        let cache = CacheManager.shared

        // Load cached data for instant display
        if campaigns.isEmpty, let cached: [LazadaCampaign] = await cache.loadStale(for: AppCache.lazadaCampaigns) {
            campaigns = cached
        }
        if products.isEmpty {
            let descriptor = AppCache.lazadaProducts(page: 1, campaign: selectedCampaign)
            if let cached: LazadaProductsResponse = await cache.loadStale(for: descriptor) {
                products = cached.products
                hasMore = cached.products.count >= 20
            }
        }

        if campaigns.isEmpty && products.isEmpty { isLoading = true }

        // Fetch fresh campaigns
        let freshCampaigns: [LazadaCampaign] = (try? await APIClient.shared.request(.lazadaCampaigns)) ?? []
        if !freshCampaigns.isEmpty {
            campaigns = freshCampaigns
            await cache.save(freshCampaigns, for: AppCache.lazadaCampaigns)
        }

        // Load products
        await loadProducts()
        isLoading = false
    }

    func loadProducts() async {
        page = 1
        let searchQuery = searchText.isEmpty ? nil : searchText
        if let response: LazadaProductsResponse = try? await APIClient.shared.request(
            .lazadaProducts(campaign: selectedCampaign, search: searchQuery)
        ) {
            products = response.products
            hasMore = products.count >= 20
            let descriptor = AppCache.lazadaProducts(page: 1, campaign: selectedCampaign)
            await CacheManager.shared.save(response, for: descriptor)
        }
    }

    func loadMore() async {
        guard hasMore else { return }
        page += 1
        if let response: LazadaProductsResponse = try? await APIClient.shared.request(
            .lazadaProducts(page: page, campaign: selectedCampaign, search: searchText.isEmpty ? nil : searchText)
        ) {
            products.append(contentsOf: response.products)
            hasMore = response.products.count >= 20
        }
    }
}

struct LazadaDealsView: View {
    @State private var vm = LazadaDealsViewModel()
    @State private var selectedProduct: LazadaProduct?

    var body: some View {
        VStack(spacing: 0) {
            // Search bar
            HStack(spacing: 8) {
                Image(systemName: "magnifyingglass")
                    .foregroundStyle(Color.tvGray400)
                TextField("Tìm sản phẩm Lazada...", text: $vm.searchText)
                    .font(.system(size: 14))
                    .textInputAutocapitalization(.never)
                    .onSubmit { Task { await vm.loadProducts() } }
            }
            .padding(10)
            .background(Color.tvGray50)
            .clipShape(RoundedRectangle(cornerRadius: 10))
            .padding(.horizontal, 16)
            .padding(.vertical, 8)

            // Campaign filter
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    campaignChip(name: "Tất cả", campaign: nil)
                    ForEach(vm.campaigns, id: \.name) { campaign in
                        campaignChip(name: campaign.displayName, campaign: campaign.name)
                    }
                }
                .padding(.horizontal, 16)
            }
            .padding(.bottom, 8)

            // Product grid
            ScrollView(showsIndicators: false) {
                LazyVGrid(columns: [GridItem(.flexible(), spacing: 10), GridItem(.flexible(), spacing: 10)], spacing: 10) {
                    ForEach(vm.products) { product in
                        lazadaProductCard(product)
                            .onAppear {
                                if product.id == vm.products.last?.id {
                                    Task { await vm.loadMore() }
                                }
                            }
                    }
                }
                .padding(.horizontal, 16)
                .padding(.bottom, 100)
            }
        }
        .background(Color.tvBackground)
        .navigationTitle("Deal Lazada")
        .task { await vm.load() }
        .overlay { if vm.isLoading && vm.products.isEmpty { ProgressView() } }
        .fullScreenCover(item: $selectedProduct) { product in
            AffiliateRedirectView(
                url: URL(string: product.goUrl)!,
                productName: product.title ?? "Sản phẩm Lazada"
            )
        }
    }

    private func campaignChip(name: String, campaign: String?) -> some View {
        let isSelected = vm.selectedCampaign == campaign
        return Button {
            vm.selectedCampaign = campaign
            Task { await vm.loadProducts() }
        } label: {
            Text(name)
                .font(.system(size: 13, weight: isSelected ? .bold : .medium))
                .foregroundStyle(isSelected ? .white : Color.tvGray700)
                .padding(.horizontal, 14)
                .padding(.vertical, 7)
                .background(isSelected ? Color(red: 0.1, green: 0.1, blue: 0.8) : Color.tvGray100)
                .clipShape(Capsule())
        }
    }

    private func lazadaProductCard(_ product: LazadaProduct) -> some View {
        Button {
            selectedProduct = product
        } label: {
            VStack(spacing: 8) {
                AsyncImage(url: URL(string: product.imageUrl ?? "")) { image in
                    image.resizable().scaledToFill()
                } placeholder: {
                    Color.tvGray100
                }
                .frame(height: 140)
                .clipShape(RoundedRectangle(cornerRadius: 8))

                Text(product.title ?? "Sản phẩm")
                    .font(.system(size: 12, weight: .medium))
                    .foregroundStyle(Color.tvGray900)
                    .lineLimit(2)
                    .multilineTextAlignment(.leading)
                    .frame(maxWidth: .infinity, alignment: .leading)

                HStack {
                    Text(product.price ?? "0đ")
                        .font(.system(size: 14, weight: .bold))
                        .foregroundStyle(Color.tvDanger)

                    Spacer()

                    if let discount = product.discountPercent, !discount.isEmpty {
                        Text("-\(discount)")
                            .font(.system(size: 10, weight: .bold))
                            .foregroundStyle(.white)
                            .padding(.horizontal, 5)
                            .padding(.vertical, 2)
                            .background(Color.tvDanger)
                            .clipShape(RoundedRectangle(cornerRadius: 4))
                    }
                }

                HStack {
                    if let commission = product.commission, !commission.isEmpty {
                        Text("HH \(commission)")
                            .font(.system(size: 10, weight: .medium))
                            .foregroundStyle(Color.tvSuccess)
                    }
                    Spacer()
                    if let sold = product.soldCount, !sold.isEmpty {
                        Text("Đã bán \(sold)")
                            .font(.system(size: 10))
                            .foregroundStyle(Color.tvGray400)
                    }
                }
            }
            .padding(10)
            .tvCard()
        }
    }
}

#Preview { NavigationStack { LazadaDealsView() } }
