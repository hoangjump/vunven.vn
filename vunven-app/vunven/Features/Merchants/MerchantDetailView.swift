import SwiftUI

@Observable
final class MerchantDetailViewModel {
    var merchant: Merchant?
    var isLoading = true
    var error: String?

    func load(id: Int) async {
        isLoading = true
        do {
            merchant = try await APIClient.shared.request(.merchantDetail(id))
        } catch {
            self.error = error.localizedDescription
        }
        isLoading = false
    }
}

struct MerchantDetailView: View {
    let merchantId: Int
    @State private var vm = MerchantDetailViewModel()

    var body: some View {
        ScrollView {
            if let merchant = vm.merchant {
                VStack(spacing: 20) {
                    // Header
                    VStack(spacing: 12) {
                        AsyncImage(url: URL(string: merchant.logoUrl ?? "")) { image in
                            image.resizable().scaledToFit()
                        } placeholder: {
                            Image(systemName: "bag.fill")
                                .font(.system(size: 40))
                                .foregroundStyle(Color.tvGray400)
                        }
                        .frame(width: 80, height: 80)
                        .clipShape(RoundedRectangle(cornerRadius: 16))
                        .shadow(color: .black.opacity(0.1), radius: 4)

                        Text(merchant.displayName)
                            .font(.title2)
                            .fontWeight(.bold)

                        if merchant.displayRate > 0 {
                            Text("Hạt gạo thưởng lên đến \(String(format: "%.0f", merchant.displayRate))%")
                                .font(.headline)
                                .foregroundStyle(Color.tvPrimary)
                        }
                    }
                    .padding(.top, 20)

                    // Info
                    if let desc = merchant.description, !desc.isEmpty {
                        Text(desc)
                            .font(.subheadline)
                            .foregroundStyle(Color.tvGray500)
                            .padding(16)
                            .tvCard()
                    }

                    // Stats
                    HStack(spacing: 16) {
                        InfoItem(label: "Lượt click", value: "\(merchant.clickCount ?? 0)")
                        InfoItem(label: "Danh mục", value: merchant.category?.categoryName ?? "Chung")
                    }
                    .padding(16)
                    .tvCard()
                }
                .padding(16)
            }
        }
        .background(Color.tvBackground)
        .navigationTitle(vm.merchant?.displayName ?? "Chi tiết")
        .navigationBarTitleDisplayMode(.inline)
        .task { await vm.load(id: merchantId) }
        .overlay {
            if vm.isLoading { ProgressView() }
            if let error = vm.error {
                ErrorRetryView(message: error) { Task { await vm.load(id: merchantId) } }
            }
        }
    }
}

struct InfoItem: View {
    let label: String
    let value: String

    var body: some View {
        VStack(spacing: 4) {
            Text(value)
                .font(.headline)
                .foregroundStyle(Color.tvGray700)
            Text(label)
                .font(.caption)
                .foregroundStyle(Color.tvGray500)
        }
        .frame(maxWidth: .infinity)
    }
}
