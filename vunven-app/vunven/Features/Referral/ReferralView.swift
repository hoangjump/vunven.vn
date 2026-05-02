import SwiftUI

@Observable
final class ReferralViewModel {
    var stats: ReferralStats?
    var tierInfo: ReferralTierInfo?
    var isLoading = true
    var error: String?
    var showCopied = false

    private let service = ReferralService()

    func load() async {
        isLoading = true
        do {
            async let statsReq = service.getStats()
            async let tierReq = service.getMyTier()
            stats = try await statsReq
            tierInfo = try? await tierReq
        } catch {
            self.error = error.localizedDescription
        }
        isLoading = false
    }

    func copyCode() {
        guard let code = stats?.referralCode else { return }
        UIPasteboard.general.string = "\(Config.webBaseURL)/register?ref=\(code)"
        showCopied = true
        UINotificationFeedbackGenerator().notificationOccurred(.success)
        Task { @MainActor in
            try? await Task.sleep(for: .seconds(2))
            showCopied = false
        }
    }
}

struct ReferralView: View {
    @State private var vm = ReferralViewModel()

    var body: some View {
        ScrollView {
            VStack(spacing: 16) {
                // Referral Code Card
                if let stats = vm.stats {
                    VStack(spacing: 16) {
                        Image(systemName: "person.2.fill")
                            .font(.system(size: 40))
                            .foregroundStyle(Color.tvPrimary)

                        Text("Mã giới thiệu của bạn")
                            .font(.headline)

                        Text(stats.referralCode)
                            .font(.title)
                            .fontWeight(.bold)
                            .foregroundStyle(Color.tvPrimary)
                            .padding(.horizontal, 24)
                            .padding(.vertical, 12)
                            .background(Color.tvPrimaryLight)
                            .clipShape(RoundedRectangle(cornerRadius: 12))

                        Button {
                            vm.copyCode()
                        } label: {
                            HStack(spacing: 6) {
                                Image(systemName: vm.showCopied ? "checkmark" : "doc.on.doc")
                                Text(vm.showCopied ? "Đã sao chép!" : "Sao chép link giới thiệu")
                            }
                            .fontWeight(.medium)
                            .foregroundStyle(.white)
                            .padding(.horizontal, 24)
                            .padding(.vertical, 12)
                            .background(Color.tvPrimary)
                            .clipShape(Capsule())
                        }

                        // Share
                        if let code = vm.stats?.referralCode {
                            ShareLink(item: "\(Config.webBaseURL)/register?ref=\(code)") {
                                HStack(spacing: 6) {
                                    Image(systemName: "square.and.arrow.up")
                                    Text("Chia sẻ")
                                }
                                .fontWeight(.medium)
                                .foregroundStyle(Color.tvPrimary)
                            }
                        }
                    }
                    .padding(20)
                    .tvCard()

                    // Stats
                    HStack(spacing: 12) {
                        StatCard(label: "Bạn bè", value: "\(stats.totalReferrals)", icon: "person.2", color: .tvInfo)
                        StatCard(label: "Đã nhận", value: stats.totalEarnings.vnd, icon: "banknote", color: .tvSuccess)
                        StatCard(label: "Chờ duyệt", value: stats.pendingEarnings.vnd, icon: "clock", color: .tvWarning)
                    }
                }
            }
            .padding(16)
        }
        .background(Color.tvBackground)
        .navigationTitle("Giới thiệu bạn bè")
        .refreshable { await vm.load() }
        .task { await vm.load() }
        .overlay {
            if vm.isLoading { ProgressView() }
        }
    }
}

struct StatCard: View {
    let label: String
    let value: String
    let icon: String
    let color: Color

    var body: some View {
        VStack(spacing: 8) {
            Image(systemName: icon)
                .font(.title3)
                .foregroundStyle(color)
            Text(value)
                .font(.subheadline)
                .fontWeight(.bold)
                .lineLimit(1)
                .minimumScaleFactor(0.7)
            Text(label)
                .font(.caption2)
                .foregroundStyle(Color.tvGray500)
        }
        .frame(maxWidth: .infinity)
        .padding(12)
        .tvCard()
    }
}

#Preview {
    NavigationStack {
        ReferralView()
    }
}
