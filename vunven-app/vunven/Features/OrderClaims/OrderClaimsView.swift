import SwiftUI

// MARK: - Platform Enum

enum ClaimPlatform: String, CaseIterable {
    case shopee
    case lazada
    case tiktok

    var displayName: String {
        switch self {
        case .shopee: return "Shopee"
        case .lazada: return "Lazada"
        case .tiktok: return "TikTok Shop"
        }
    }

    var icon: String {
        switch self {
        case .shopee: return "cart.fill"
        case .lazada: return "bag.fill"
        case .tiktok: return "music.note"
        }
    }

    var color: Color {
        switch self {
        case .shopee: return .tvPrimary
        case .lazada: return .tvInfo
        case .tiktok: return Color(red: 0.0, green: 0.0, blue: 0.0)
        }
    }

    var orderPlaceholder: String {
        switch self {
        case .shopee: return "Nhập mã đơn hàng Shopee..."
        case .lazada: return "Nhập mã đơn hàng Lazada..."
        case .tiktok: return "Nhập mã đơn hàng TikTok Shop..."
        }
    }

    var guideTitle: String {
        "Hướng dẫn nhập đơn \(displayName)"
    }

    var guideAppName: String {
        switch self {
        case .shopee: return "Shopee"
        case .lazada: return "Lazada"
        case .tiktok: return "TikTok Shop"
        }
    }
}

// MARK: - ViewModel

@Observable
final class OrderClaimsViewModel {
    var orderSn = ""
    var claims: [OrderClaim] = []
    var isLoading = false
    var isSubmitting = false
    var submitSuccess = false
    var error: String?
    var page = 1
    var hasMore = true

    func load() async {
        isLoading = true
        error = nil
        page = 1
        if let response: OrderClaimsResponse = try? await APIClient.shared.request(.myOrderClaims(page: 1)) {
            claims = response.items
            hasMore = response.items.count >= 20
        }
        isLoading = false
    }

    func loadMore() async {
        guard hasMore else { return }
        page += 1
        if let response: OrderClaimsResponse = try? await APIClient.shared.request(.myOrderClaims(page: page)) {
            claims.append(contentsOf: response.items)
            hasMore = response.items.count >= 20
        }
    }

    func submit(platform: ClaimPlatform) async {
        let trimmed = orderSn.trimmingCharacters(in: .whitespacesAndNewlines).uppercased()
        guard !trimmed.isEmpty else {
            error = "Vui lòng nhập mã đơn hàng"
            return
        }

        isSubmitting = true
        error = nil
        submitSuccess = false

        do {
            let response: OrderClaimSubmitResponse = try await APIClient.shared.requestDirect(
                .submitOrderClaim(orderSn: trimmed, platform: platform.rawValue)
            )
            if response.success == true {
                submitSuccess = true
                orderSn = ""
                HapticManager.notification(.success)
                await load()
            } else {
                error = response.message ?? "Không thể nhập đơn"
            }
        } catch let apiError as APIError {
            if case .clientError(let msg) = apiError {
                error = msg
            } else {
                error = "Lỗi: \(apiError.localizedDescription)"
            }
        } catch {
            self.error = error.localizedDescription
        }

        isSubmitting = false

        if submitSuccess {
            Task { @MainActor in
                try? await Task.sleep(for: .seconds(3))
                submitSuccess = false
            }
        }
    }
}

// MARK: - Main View

struct OrderClaimsView: View {
    var embedded = false
    @State private var vm = OrderClaimsViewModel()
    @State private var selectedPlatform: ClaimPlatform = .shopee

    var body: some View {
        ScrollView(showsIndicators: false) {
            VStack(spacing: 20) {
                // Platform tabs
                platformTabs

                // Claim form for selected platform
                claimSection(platform: selectedPlatform)
            }
            .padding(.horizontal, 16)
            .padding(.top, 14)
            .padding(.bottom, 100)
        }
        .background(Color.tvBackground)
        .if(!embedded) { view in
            view
                .navigationTitle("Nhập đơn tích hạt gạo")
                .navigationBarTitleDisplayMode(.inline)
        }
        .task { await vm.load() }
        .refreshable { await vm.load() }
    }

    // MARK: - Platform Tabs

    private var platformTabs: some View {
        HStack(spacing: 0) {
            ForEach(ClaimPlatform.allCases, id: \.self) { platform in
                Button {
                    withAnimation(.easeInOut(duration: 0.2)) {
                        selectedPlatform = platform
                    }
                    HapticManager.impact(.light)
                } label: {
                    HStack(spacing: 6) {
                        Image(systemName: platform.icon)
                            .font(.system(size: 14))
                        Text(platform.displayName)
                            .font(.system(size: 14, weight: selectedPlatform == platform ? .semibold : .regular))
                    }
                    .foregroundStyle(selectedPlatform == platform ? Color.tvPrimary : Color.tvGray500)
                    .padding(.vertical, 10)
                }
                .frame(maxWidth: .infinity)
            }
        }
        .padding(.vertical, 6)
        .tvCard()
    }

    // MARK: - Claim Section (per platform)

    private func claimSection(platform: ClaimPlatform) -> some View {
        VStack(spacing: 20) {
            // Guide
            guideCard(platform: platform)

            // Input form
            inputCard(platform: platform)

            // Claims history
            historySection
        }
    }

    private func guideCard(platform: ClaimPlatform) -> some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 8) {
                Image(systemName: "info.circle.fill")
                    .font(.system(size: 16))
                    .foregroundStyle(Color.tvInfo)
                Text(platform.guideTitle)
                    .font(.system(size: 15, weight: .semibold))
                    .foregroundStyle(Color.tvGray900)
            }

            VStack(alignment: .leading, spacing: 10) {
                guideStep(number: "1", text: "Mở ứng dụng \(platform.guideAppName), vào \"Đơn mua\"")
                guideStep(number: "2", text: "Chọn đơn hàng đã mua qua link \(Config.appName)")
                guideStep(number: "3", text: "Sao chép mã đơn hàng")
                guideStep(number: "4", text: "Dán mã đơn vào ô bên dưới và nhấn \"Nhập đơn\"")
            }
        }
        .padding(16)
        .tvCard()
    }

    private func guideStep(number: String, text: String) -> some View {
        HStack(alignment: .top, spacing: 8) {
            Text(number)
                .font(.system(size: 11, weight: .bold))
                .foregroundStyle(.white)
                .frame(width: 20, height: 20)
                .background(Color.tvPrimary)
                .clipShape(Circle())

            Text(text)
                .font(.system(size: 13))
                .foregroundStyle(Color.tvGray700)
        }
    }

    private func inputCard(platform: ClaimPlatform) -> some View {
        VStack(spacing: 14) {
            HStack(spacing: 8) {
                Image(systemName: platform.icon)
                    .font(.system(size: 15))
                    .foregroundStyle(Color.tvGray400)

                TextField(platform.orderPlaceholder, text: $vm.orderSn)
                    .font(.system(size: 15))
                    .textInputAutocapitalization(.characters)
                    .autocorrectionDisabled()

                if !vm.orderSn.isEmpty {
                    Button {
                        vm.orderSn = ""
                    } label: {
                        Image(systemName: "xmark.circle.fill")
                            .font(.system(size: 16))
                            .foregroundStyle(Color.tvGray400)
                    }
                }
            }
            .padding(.horizontal, 14)
            .frame(height: 50)
            .background(Color.tvGray50)
            .clipShape(RoundedRectangle(cornerRadius: 12))

            if let error = vm.error {
                HStack(spacing: 4) {
                    Image(systemName: "exclamationmark.circle")
                        .font(.system(size: 12))
                    Text(error)
                        .font(.system(size: 12))
                }
                .foregroundStyle(Color.tvDanger)
                .frame(maxWidth: .infinity, alignment: .leading)
            }

            if vm.submitSuccess {
                HStack(spacing: 4) {
                    Image(systemName: "checkmark.circle.fill")
                        .font(.system(size: 12))
                    Text("Đã nhập đơn thành công! Chờ hệ thống xác minh.")
                        .font(.system(size: 12))
                }
                .foregroundStyle(Color.tvSuccess)
                .frame(maxWidth: .infinity, alignment: .leading)
            }

            PrimaryButton("Nhập đơn", isLoading: vm.isSubmitting) {
                Task { await vm.submit(platform: platform) }
            }
            .opacity(vm.orderSn.trimmingCharacters(in: .whitespaces).isEmpty ? 0.5 : 1)
            .disabled(vm.orderSn.trimmingCharacters(in: .whitespaces).isEmpty)
        }
        .padding(16)
        .tvCard()
    }

    private var historySection: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                Text("Lịch sử nhập đơn")
                    .font(.system(size: 15, weight: .semibold))
                    .foregroundStyle(Color.tvGray900)
                Spacer()
                Text("\(vm.claims.count) đơn")
                    .font(.system(size: 12))
                    .foregroundStyle(Color.tvGray500)
            }

            if vm.isLoading && vm.claims.isEmpty {
                ProgressView()
                    .frame(maxWidth: .infinity, minHeight: 100)
            } else if vm.claims.isEmpty {
                EmptyStateView(
                    icon: "doc.text",
                    title: "Chưa có đơn nào",
                    message: "Nhập mã đơn hàng để tích hạt gạo mua sắm"
                )
            } else {
                LazyVStack(spacing: 12) {
                    ForEach(vm.claims) { claim in
                        claimRow(claim)
                    }

                    if vm.hasMore {
                        ProgressView()
                            .frame(maxWidth: .infinity)
                            .task { await vm.loadMore() }
                    }
                }
            }
        }
    }

    private func claimRow(_ claim: OrderClaim) -> some View {
        HStack(spacing: 12) {
            Image(systemName: claim.status.icon)
                .font(.system(size: 22))
                .foregroundStyle(claim.status.color)

            VStack(alignment: .leading, spacing: 4) {
                HStack(spacing: 6) {
                    Text(claim.orderSn)
                        .font(.system(size: 13, weight: .semibold, design: .monospaced))
                        .foregroundStyle(Color.tvGray900)

                    // Platform badge
                    HStack(spacing: 3) {
                        Image(systemName: claim.platformIcon)
                            .font(.system(size: 9))
                        Text(claim.platformDisplay)
                            .font(.system(size: 10, weight: .medium))
                    }
                    .foregroundStyle(claim.platformColor)
                    .padding(.horizontal, 6)
                    .padding(.vertical, 2)
                    .background(claim.platformColor.opacity(0.1))
                    .clipShape(Capsule())
                }

                HStack(spacing: 8) {
                    if claim.orderAmount > 0 {
                        Text(claim.orderAmount.vnd)
                            .font(.system(size: 12))
                            .foregroundStyle(Color.tvGray500)
                    }
                    if claim.xuEarned > 0 {
                        Text("+\(claim.xuEarned) \(Config.pointUnit)")
                            .font(.system(size: 12, weight: .semibold))
                            .foregroundStyle(Color.tvPrimary)
                    }
                }

                if let reason = claim.failReason, !reason.isEmpty {
                    Text(reason)
                        .font(.system(size: 11))
                        .foregroundStyle(Color.tvDanger)
                }

                if let date = claim.createdAt {
                    Text(formatDate(date))
                        .font(.system(size: 11))
                        .foregroundStyle(Color.tvGray400)
                }
            }

            Spacer()

            Text(claim.status.displayName)
                .font(.system(size: 11, weight: .medium))
                .foregroundStyle(claim.status.color)
                .padding(.horizontal, 8)
                .padding(.vertical, 4)
                .background(claim.status.color.opacity(0.1))
                .clipShape(Capsule())
        }
        .padding(14)
        .tvCard()
    }

    // MARK: - Helpers

    private func formatDate(_ dateString: String) -> String {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        guard let date = formatter.date(from: dateString) else {
            formatter.formatOptions = [.withInternetDateTime]
            guard let date = formatter.date(from: dateString) else { return dateString }
            return formatOutput(date)
        }
        return formatOutput(date)
    }

    private func formatOutput(_ date: Date) -> String {
        let df = DateFormatter()
        df.dateFormat = "dd/MM/yyyy HH:mm"
        return df.string(from: date)
    }
}
