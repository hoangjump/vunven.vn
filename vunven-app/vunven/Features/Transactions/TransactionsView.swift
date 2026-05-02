import SwiftUI

@Observable
final class TransactionsViewModel {
    var transactions: [Transaction] = []
    var selectedStatus: TransactionStatus? = nil
    var selectedPlatform: String? = nil
    var isLoading = true
    var page = 1
    var hasMore = true
    var error: String?

    let platforms: [(String?, String, String)] = [
        (nil, "Tất cả", "bag.fill"),
        ("Shopee", "Shopee", "cart.fill"),
        ("TikTok Shop", "TikTok", "music.note"),
        ("Lazada", "Lazada", "bag.fill"),
    ]

    var filteredTransactions: [Transaction] {
        guard let platform = selectedPlatform else { return transactions }
        return transactions.filter { $0.merchant?.displayName == platform }
    }

    func load() async {
        isLoading = true
        error = nil
        page = 1

        do {
            let response: TransactionsResponse = try await APIClient.shared.request(
                .transactions(page: 1, limit: 50, status: selectedStatus?.rawValue)
            )
            transactions = response.data
            hasMore = transactions.count >= 50
        } catch {
            self.error = error.localizedDescription
        }
        isLoading = false
    }

    func loadMore() async {
        guard hasMore, !isLoading else { return }
        page += 1

        do {
            let response: TransactionsResponse = try await APIClient.shared.request(
                .transactions(page: page, limit: 50, status: selectedStatus?.rawValue)
            )
            transactions.append(contentsOf: response.data)
            hasMore = response.data.count >= 50
        } catch {
            page -= 1
        }
    }
}

struct TransactionsView: View {
    @Environment(AuthManager.self) private var authManager
    @State private var vm = TransactionsViewModel()
    @State private var showLogin = false
    @State private var selectedTx: Transaction?

    private let statuses: [TransactionStatus?] = [nil] + TransactionStatus.allCases

    var body: some View {
        NavigationStack {
            if !authManager.isAuthenticated {
                VStack(spacing: 16) {
                    Spacer()
                    Image(systemName: "clock.arrow.circlepath")
                        .font(.system(size: 48))
                        .foregroundStyle(Color.tvGray400)
                    Text("Đăng nhập để xem giao dịch")
                        .font(.headline)
                    PrimaryButton("Đăng nhập") { showLogin = true }
                        .padding(.horizontal, 40)
                    Spacer()
                }
                .navigationTitle("Giao dịch")
                .sheet(isPresented: $showLogin) { LoginView() }
            } else {
                VStack(spacing: 0) {
                    // Sticky filter bar
                    VStack(spacing: 10) {
                        // Platform filter
                        ScrollView(.horizontal, showsIndicators: false) {
                            HStack(spacing: 8) {
                                ForEach(vm.platforms, id: \.0) { platform, name, icon in
                                    let isSelected = vm.selectedPlatform == platform
                                    Button {
                                        vm.selectedPlatform = (vm.selectedPlatform == platform) ? nil : platform
                                    } label: {
                                        HStack(spacing: 5) {
                                            Image(systemName: icon)
                                                .font(.system(size: 11))
                                            Text(name)
                                                .font(.system(size: 13, weight: isSelected ? .bold : .medium))
                                        }
                                        .foregroundStyle(isSelected ? .white : Color.tvGray700)
                                        .padding(.horizontal, 14)
                                        .padding(.vertical, 7)
                                        .background(isSelected ? Color.tvPrimary : Color.tvGray100)
                                        .clipShape(Capsule())
                                    }
                                }
                            }
                            .padding(.horizontal, 16)
                        }

                        // Status filter
                        ScrollView(.horizontal, showsIndicators: false) {
                            HStack(spacing: 8) {
                                ForEach(statuses.indices, id: \.self) { index in
                                    let status = statuses[index]
                                    FilterChip(
                                        title: status?.displayName ?? "Tất cả",
                                        isSelected: vm.selectedStatus == status
                                    ) {
                                        vm.selectedStatus = status
                                        Task { await vm.load() }
                                    }
                                }
                            }
                            .padding(.horizontal, 16)
                        }
                    }
                    .padding(.vertical, 10)
                    .background(Color.tvBackground)

                    // List
                    ScrollView(showsIndicators: false) {
                        LazyVStack(spacing: 10) {
                            GroupedTransactionList(
                                transactions: vm.filteredTransactions,
                                onTap: { tx in selectedTx = tx }
                            )
                        }
                        .padding(.horizontal, 16)
                        .padding(.bottom, 100)
                    }
                    .refreshable { await vm.load() }
                }
                .background(Color.tvBackground)
                .navigationTitle("Giao dịch")
                .task { await vm.load() }
                .overlay {
                    if vm.isLoading { ProgressView() }
                    if vm.filteredTransactions.isEmpty && !vm.isLoading && vm.error == nil {
                        EmptyStateView(
                            icon: "clock.arrow.circlepath",
                            title: "Chưa có giao dịch",
                            message: "Mua sắm qua link nhận hạt gạo để bắt đầu"
                        )
                    }
                }
                .sheet(item: $selectedTx) { tx in
                    TransactionDetailSheet(transaction: tx)
                }
            }
        }
    }
}

// MARK: - Filter Chip

struct FilterChip: View {
    let title: String
    let isSelected: Bool
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(title)
                .font(.system(size: 12, weight: isSelected ? .semibold : .regular))
                .foregroundStyle(isSelected ? .white : Color.tvGray700)
                .padding(.horizontal, 12)
                .padding(.vertical, 6)
                .background(isSelected ? Color.tvPrimary : Color.tvGray100)
                .clipShape(Capsule())
        }
    }
}

// MARK: - Transaction Row

struct TransactionRow: View {
    let transaction: Transaction
    var groupCount: Int = 0
    var isSubItem: Bool = false
    var onTap: (() -> Void)? = nil

    private var xuAmount: Int { Int(transaction.cashbackAmount / Config.coinRate) }

    var body: some View {
        Button {
            onTap?()
        } label: {
            HStack(spacing: isSubItem ? 8 : 12) {
                if isSubItem {
                    RoundedRectangle(cornerRadius: 1)
                        .fill(Color.tvInfo)
                        .frame(width: 3, height: 40)
                }

                AsyncImage(url: URL(string: transaction.merchant?.logoUrl ?? "")) { image in
                    image.resizable().scaledToFit()
                } placeholder: {
                    Image(systemName: "bag.fill")
                        .foregroundStyle(Color.tvGray400)
                }
                .frame(width: isSubItem ? 32 : 40, height: isSubItem ? 32 : 40)
                .background(Color.tvGray50)
                .clipShape(RoundedRectangle(cornerRadius: 8))

                VStack(alignment: .leading, spacing: 3) {
                    HStack(spacing: 6) {
                        Text(transaction.itemName ?? transaction.merchant?.displayName ?? "Đơn hàng")
                            .font(.system(size: isSubItem ? 12 : 14, weight: .medium))
                            .foregroundStyle(Color.tvGray900)
                            .lineLimit(1)

                        if groupCount >= 2 {
                            Text("Gộp (\(groupCount) SP)")
                                .font(.system(size: 9, weight: .bold))
                                .foregroundStyle(Color.tvInfo)
                                .padding(.horizontal, 6)
                                .padding(.vertical, 2)
                                .background(Color.tvInfo.opacity(0.1))
                                .clipShape(Capsule())
                        }
                    }

                    HStack(spacing: 6) {
                        Text(transaction.merchant?.displayName ?? "")
                            .font(.system(size: 11))
                            .foregroundStyle(Color.tvGray500)

                        if let date = transaction.purchaseDate {
                            Text(formatShortDate(date))
                                .font(.system(size: 11))
                                .foregroundStyle(Color.tvGray400)
                        }
                    }
                }

                Spacer()

                VStack(alignment: .trailing, spacing: 4) {
                    Text("+\(xuAmount) \(Config.pointUnit)")
                        .font(.system(size: 14, weight: .bold))
                        .foregroundStyle(xuAmount > 0 ? Color.tvSuccess : Color.tvGray400)

                    StatusBadge(status: transaction.status)
                }
            }
            .padding(.horizontal, 12)
            .padding(.vertical, 10)
            .tvCard()
        }
    }

    private func formatShortDate(_ isoDate: String) -> String {
        let formatters: [ISO8601DateFormatter.Options] = [
            [.withInternetDateTime, .withFractionalSeconds],
            [.withInternetDateTime],
        ]
        for opt in formatters {
            let f = ISO8601DateFormatter()
            f.formatOptions = opt
            if let date = f.date(from: isoDate) {
                let df = DateFormatter()
                df.dateFormat = "dd/MM"
                return df.string(from: date)
            }
        }
        return ""
    }
}

// MARK: - Grouped Transaction List

struct GroupedTransactionList: View {
    let transactions: [Transaction]
    var onTap: ((Transaction) -> Void)? = nil

    private var grouped: [(key: String, items: [Transaction])] {
        var result: [(String, [Transaction])] = []
        var seen: Set<String> = []

        for tx in transactions {
            let base = tx.orderId?.components(separatedBy: "_").first ?? "\(tx.transactionId)"
            if !seen.contains(base) {
                seen.insert(base)
                let group = transactions.filter {
                    ($0.orderId?.components(separatedBy: "_").first ?? "\($0.transactionId)") == base
                }
                result.append((base, group))
            }
        }
        return result
    }

    var body: some View {
        ForEach(grouped, id: \.key) { group in
            ForEach(Array(group.items.enumerated()), id: \.element.id) { index, tx in
                TransactionRow(
                    transaction: tx,
                    groupCount: index == 0 && group.items.count >= 2 ? group.items.count : 0,
                    isSubItem: index > 0 && group.items.count >= 2,
                    onTap: { onTap?(tx) }
                )
            }
        }
    }
}

// MARK: - Transaction Detail Sheet

struct TransactionDetailSheet: View {
    let transaction: Transaction

    private var xuAmount: Int { Int(transaction.cashbackAmount / Config.coinRate) }
    private var baseOrderSn: String {
        transaction.orderId?.components(separatedBy: "_").first ?? ""
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 16) {
                    // Merchant + status header
                    VStack(spacing: 10) {
                        AsyncImage(url: URL(string: transaction.merchant?.logoUrl ?? "")) { image in
                            image.resizable().scaledToFit()
                        } placeholder: {
                            Image(systemName: "bag.fill")
                                .font(.system(size: 24))
                                .foregroundStyle(Color.tvGray400)
                        }
                        .frame(width: 56, height: 56)
                        .background(Color.tvGray50)
                        .clipShape(RoundedRectangle(cornerRadius: 12))

                        Text(transaction.merchant?.displayName ?? "Cửa hàng")
                            .font(.system(size: 16, weight: .bold))

                        StatusBadge(status: transaction.status)
                    }

                    // hạt gạo earned
                    VStack(spacing: 4) {
                        Text("+\(xuAmount) \(Config.pointUnit)")
                            .font(.system(size: 28, weight: .bold))
                            .foregroundStyle(xuAmount > 0 ? Color.tvSuccess : Color.tvGray400)
                        Text("≈ \(transaction.cashbackAmount.vnd)")
                            .font(.system(size: 13))
                            .foregroundStyle(Color.tvGray500)
                    }
                    .padding(.vertical, 8)

                    // Details
                    VStack(spacing: 0) {
                        detailRow(label: "Sản phẩm", value: transaction.itemName ?? "—")
                        Divider().padding(.leading, 16)
                        detailRow(label: "Mã đơn", value: "#\(baseOrderSn)")
                        Divider().padding(.leading, 16)
                        detailRow(label: "Giá trị đơn", value: transaction.orderAmount.vnd)
                        Divider().padding(.leading, 16)
                        if let date = transaction.purchaseDate {
                            detailRow(label: "Ngày mua", value: formatFullDate(date))
                            Divider().padding(.leading, 16)
                        }
                        if let date = transaction.approvedDate {
                            detailRow(label: "Ngày duyệt", value: formatFullDate(date))
                            Divider().padding(.leading, 16)
                        }
                        if let reason = transaction.rejectionReason, !reason.isEmpty {
                            detailRow(label: "Lý do từ chối", value: reason)
                        }
                    }
                    .tvCard()

                    Spacer().frame(height: 40)
                }
                .padding(16)
            }
            .background(Color.tvBackground)
            .navigationTitle("Chi tiết đơn hàng")
            .navigationBarTitleDisplayMode(.inline)
        }
        .presentationDetents([.medium, .large])
    }

    private func detailRow(label: String, value: String) -> some View {
        HStack {
            Text(label)
                .font(.system(size: 13))
                .foregroundStyle(Color.tvGray500)
            Spacer()
            Text(value)
                .font(.system(size: 13, weight: .medium))
                .foregroundStyle(Color.tvGray900)
                .lineLimit(2)
                .multilineTextAlignment(.trailing)
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 12)
    }

    private func formatFullDate(_ isoDate: String) -> String {
        let formatters: [ISO8601DateFormatter.Options] = [
            [.withInternetDateTime, .withFractionalSeconds],
            [.withInternetDateTime],
        ]
        for opt in formatters {
            let f = ISO8601DateFormatter()
            f.formatOptions = opt
            if let date = f.date(from: isoDate) {
                let df = DateFormatter()
                df.dateFormat = "dd/MM/yyyy HH:mm"
                return df.string(from: date)
            }
        }
        return ""
    }
}

#Preview {
    TransactionsView()
        .environment(AuthManager())
}
