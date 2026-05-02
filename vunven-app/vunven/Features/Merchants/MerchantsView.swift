import SwiftUI

@Observable
final class MerchantsViewModel {
    var merchants: [Merchant] = []
    var searchText = ""
    var isLoading = true
    var page = 1
    var hasMore = true
    var error: String?

    func load() async {
        isLoading = true
        error = nil
        page = 1

        do {
            merchants = try await APIClient.shared.request(
                .merchants(page: 1, limit: 20, search: searchText.isEmpty ? nil : searchText)
            )
            hasMore = merchants.count >= 20
        } catch {
            self.error = error.localizedDescription
        }
        isLoading = false
    }

    func loadMore() async {
        guard hasMore, !isLoading else { return }
        page += 1

        do {
            let more: [Merchant] = try await APIClient.shared.request(
                .merchants(page: page, limit: 20, search: searchText.isEmpty ? nil : searchText)
            )
            merchants.append(contentsOf: more)
            hasMore = more.count >= 20
        } catch {
            page -= 1
        }
    }
}

struct MerchantsView: View {
    @State private var vm = MerchantsViewModel()

    var body: some View {
        NavigationStack {
            ScrollView {
                LazyVGrid(columns: [
                    GridItem(.flexible(), spacing: 12),
                    GridItem(.flexible(), spacing: 12),
                ], spacing: 12) {
                    ForEach(vm.merchants) { merchant in
                        NavigationLink(value: merchant.merchantId) {
                            MerchantCard(merchant: merchant)
                        }
                        .buttonStyle(.plain)
                        .onAppear {
                            if merchant.merchantId == vm.merchants.last?.merchantId {
                                Task { await vm.loadMore() }
                            }
                        }
                    }
                }
                .padding(16)
            }
            .background(Color.tvBackground)
            .navigationTitle("Cửa hàng")
            .searchable(text: $vm.searchText, prompt: "Tìm cửa hàng...")
            .onSubmit(of: .search) { Task { await vm.load() } }
            .refreshable { await vm.load() }
            .task { await vm.load() }
            .navigationDestination(for: Int.self) { id in
                MerchantDetailView(merchantId: id)
            }
            .overlay {
                if vm.isLoading {
                    ProgressView()
                }
                if vm.merchants.isEmpty && !vm.isLoading && vm.error == nil {
                    EmptyStateView(
                        icon: "bag",
                        title: "Không tìm thấy",
                        message: "Thử thay đổi từ khóa tìm kiếm"
                    )
                }
            }
        }
    }
}

struct MerchantCard: View {
    let merchant: Merchant

    var body: some View {
        VStack(spacing: 10) {
            // Logo
            AsyncImage(url: URL(string: merchant.logoUrl ?? "")) { image in
                image.resizable().scaledToFit()
            } placeholder: {
                Image(systemName: "bag.fill")
                    .font(.title)
                    .foregroundStyle(Color.tvGray400)
            }
            .frame(width: 48, height: 48)
            .clipShape(RoundedRectangle(cornerRadius: 10))

            Text(merchant.displayName)
                .font(.caption)
                .fontWeight(.medium)
                .lineLimit(2)
                .multilineTextAlignment(.center)
                .foregroundStyle(Color.tvGray700)

            if merchant.displayRate > 0 {
                Text("Hoàn \(String(format: "%.0f", merchant.displayRate))%")
                    .font(.caption2)
                    .fontWeight(.bold)
                    .foregroundStyle(Color.tvPrimary)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 3)
                    .background(Color.tvPrimaryLight)
                    .clipShape(Capsule())
            }
        }
        .frame(maxWidth: .infinity)
        .padding(16)
        .tvCard()
    }
}

#Preview {
    MerchantsView()
        .environment(AuthManager())
}
