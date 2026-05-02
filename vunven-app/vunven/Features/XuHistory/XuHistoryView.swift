import SwiftUI

@Observable
final class XuHistoryViewModel {
    var coinBalance: CoinBalance?
    var transactions: [CoinTransaction] = []
    var selectedType: String? = nil
    var isLoading = false
    var isLoadingMore = false
    var page = 1
    var hasMore = true

    let filterTabs: [(String?, String)] = [
        (nil, "Tất cả"),
        ("cashback", "Hạt gạo thưởng"),
        ("bonus", "Nhiệm vụ"),
        ("withdraw", "Đổi thưởng"),
        ("referral", "Giới thiệu"),
    ]

    func load() async {
        isLoading = true
        page = 1

        do {
            let bal: CoinBalance = try await APIClient.shared.requestDirect(.balance)
            coinBalance = bal
            #if DEBUG
            print("[XuHistory] coinBalance: \(bal.coinBalance), pending: \(bal.pendingCoins), earned: \(bal.totalEarned), vnd: \(bal.vndEquivalent)")
            #endif
        } catch {
            #if DEBUG
            print("[XuHistory] Balance error: \(error)")
            #endif
        }

        // /coins/transactions returns { transactions: [...] } without success wrapper
        if let response: CoinTransactionsResponse = try? await APIClient.shared.requestDirect(.coinTransactions(type: selectedType)) {
            transactions = response.transactions
            hasMore = transactions.count >= 20
        }
        isLoading = false
    }

    func loadMore() async {
        guard hasMore, !isLoadingMore else { return }
        isLoadingMore = true
        page += 1

        if let response: CoinTransactionsResponse = try? await APIClient.shared.requestDirect(.coinTransactions(page: page, type: selectedType)) {
            transactions.append(contentsOf: response.transactions)
            hasMore = response.transactions.count >= 20
        }
        isLoadingMore = false
    }

    func selectFilter(_ type: String?) async {
        selectedType = (selectedType == type) ? nil : type
        await load()
    }
}

struct XuHistoryView: View {
    @Environment(AuthManager.self) private var authManager
    @State private var vm = XuHistoryViewModel()

    var body: some View {
        ScrollView(showsIndicators: false) {
            VStack(spacing: 16) {
                // Balance card
                balanceCard

                // Filter tabs
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        ForEach(vm.filterTabs, id: \.0) { type, label in
                            let isSelected = vm.selectedType == type
                            Button {
                                Task { await vm.selectFilter(type) }
                            } label: {
                                Text(label)
                                    .font(.system(size: 13, weight: isSelected ? .bold : .medium))
                                    .foregroundStyle(isSelected ? .white : Color.tvGray700)
                                    .padding(.horizontal, 14)
                                    .padding(.vertical, 8)
                                    .background(isSelected ? Color.tvPrimary : Color.tvGray100)
                                    .clipShape(Capsule())
                            }
                        }
                    }
                }

                // Transactions
                if vm.transactions.isEmpty && !vm.isLoading {
                    VStack(spacing: 8) {
                        Image(systemName: "clock.arrow.circlepath")
                            .font(.system(size: 36))
                            .foregroundStyle(Color.tvGray200)
                        Text("Chưa có giao dịch hạt gạo")
                            .font(.system(size: 14))
                            .foregroundStyle(Color.tvGray400)
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 40)
                }

                LazyVStack(spacing: 0) {
                    ForEach(vm.transactions) { tx in
                        transactionRow(tx)
                            .onAppear {
                                if tx.id == vm.transactions.last?.id {
                                    Task { await vm.loadMore() }
                                }
                            }

                        if tx.id != vm.transactions.last?.id {
                            Divider().padding(.leading, 52)
                        }
                    }
                }
                .tvCard()

                if vm.isLoadingMore {
                    ProgressView().padding()
                }

                Spacer().frame(height: 100)
            }
            .padding(.horizontal, 16)
            .padding(.top, 8)
        }
        .background(Color.tvBackground)
        .navigationTitle("Lịch sử hạt gạo")
        .refreshable { await vm.load() }
        .task { await vm.load() }
        .overlay { if vm.isLoading && vm.transactions.isEmpty { ProgressView() } }
    }

    // MARK: - Balance Card

    private var balanceCard: some View {
        VStack(spacing: 14) {
            // Main balance
            HStack {
                VStack(alignment: .leading, spacing: 4) {
                    Text("Hạt gạo khả dụng")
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
                        Image(systemName: "banknote")
                            .font(.system(size: 13))
                        Text("Đổi thưởng")
                            .font(.system(size: 13, weight: .semibold))
                    }
                    .foregroundStyle(Color.tvPrimary)
                    .padding(.horizontal, 14)
                    .padding(.vertical, 8)
                    .background(.white)
                    .clipShape(Capsule())
                }
            }

            // Sub stats
            HStack(spacing: 12) {
                statPill(label: "Chờ duyệt", value: (vm.coinBalance?.pendingCoins ?? 0).riceGrains, icon: "clock")
                statPill(label: "Tổng đã nhận", value: (vm.coinBalance?.totalEarned ?? 0).riceGrains, icon: "arrow.down.circle")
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
    }

    private func statPill(label: String, value: String, icon: String) -> some View {
        HStack(spacing: 6) {
            Image(systemName: icon)
                .font(.system(size: 10))
            VStack(alignment: .leading, spacing: 1) {
                Text(label)
                    .font(.system(size: 9))
                Text(value)
                    .font(.system(size: 11, weight: .semibold))
            }
        }
        .foregroundStyle(.white.opacity(0.85))
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, 10)
        .padding(.vertical, 8)
        .background(.white.opacity(0.12))
        .clipShape(RoundedRectangle(cornerRadius: 10))
    }

    // MARK: - Transaction Row

    private func transactionRow(_ tx: CoinTransaction) -> some View {
        HStack(spacing: 12) {
            ZStack {
                RoundedRectangle(cornerRadius: 10)
                    .fill(tx.typeColor.opacity(0.1))
                    .frame(width: 38, height: 38)
                Image(systemName: tx.typeIcon)
                    .font(.system(size: 15))
                    .foregroundStyle(tx.typeColor)
            }

            VStack(alignment: .leading, spacing: 3) {
                Text(tx.description ?? tx.typeDisplay)
                    .font(.system(size: 13, weight: .medium))
                    .lineLimit(2)

                HStack(spacing: 6) {
                    Text(tx.typeDisplay)
                        .font(.system(size: 10))
                        .foregroundStyle(Color.tvGray400)
                    if let date = tx.createdAt {
                        Text(formatDate(date))
                            .font(.system(size: 10))
                            .foregroundStyle(Color.tvGray400)
                    }
                }
            }

            Spacer()

            VStack(alignment: .trailing, spacing: 2) {
                Text(tx.isPositive ? "+\(tx.amount.riceGrains)" : "\(tx.amount.riceGrains)")
                    .font(.system(size: 14, weight: .bold))
                    .foregroundStyle(tx.isPositive ? Color.tvSuccess : Color.tvDanger)

                // VND equivalent cho đổi thưởng
                if tx.type == "withdraw" {
                    Text("= \(Double(abs(tx.amount)).toVND.vnd)")
                        .font(.system(size: 10))
                        .foregroundStyle(Color.tvGray400)
                }
            }
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 10)
    }

    private func formatDate(_ isoDate: String) -> String {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        guard let date = formatter.date(from: isoDate) else { return "" }
        let df = DateFormatter()
        df.dateFormat = "dd/MM HH:mm"
        return df.string(from: date)
    }
}

#Preview {
    NavigationStack {
        XuHistoryView()
            .environment(AuthManager())
    }
}
