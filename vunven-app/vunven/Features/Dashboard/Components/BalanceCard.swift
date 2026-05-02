import SwiftUI

struct BalanceCard: View {
    let balance: Double
    let coinBalance: Int
    let rankCode: String

    var body: some View {
        VStack(spacing: 16) {
            HStack {
                VStack(alignment: .leading, spacing: 4) {
                    Text("Số dư")
                        .font(.subheadline)
                        .foregroundStyle(.white.opacity(0.8))
                    Text(balance.vnd)
                        .font(.system(size: 28, weight: .bold))
                        .foregroundStyle(.white)
                }
                Spacer()
                VStack(alignment: .trailing, spacing: 4) {
                    Image(systemName: "star.fill")
                        .foregroundStyle(.yellow)
                    Text(rankDisplayName)
                        .font(.caption)
                        .fontWeight(.medium)
                        .foregroundStyle(.white)
                }
            }

            HStack {
                StatPill(icon: "star.circle", label: "Hạt gạo", value: coinBalance.riceGrains)
                Spacer()
                StatPill(icon: "arrow.triangle.2.circlepath", label: "VND", value: Double(coinBalance).toVND.vnd)
            }
        }
        .padding(20)
        .background(
            LinearGradient(
                colors: [Color.tvPrimary, Color.tvPrimary.opacity(0.8)],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
        )
        .clipShape(RoundedRectangle(cornerRadius: 20))
        .shadow(color: Color.tvPrimary.opacity(0.3), radius: 12, x: 0, y: 6)
    }

    private var rankDisplayName: String {
        switch rankCode {
        case "trainee": return "Thực tập"
        case "expert": return "Chuyên gia"
        case "elite": return "Ưu tú"
        case "champion": return "Vô địch"
        case "master": return "Bậc thầy"
        default: return "Thực tập"
        }
    }
}

struct StatPill: View {
    let icon: String
    let label: String
    let value: String

    var body: some View {
        HStack(spacing: 6) {
            Image(systemName: icon)
                .font(.caption2)
            Text(value)
                .font(.caption)
                .fontWeight(.medium)
        }
        .foregroundStyle(.white.opacity(0.9))
        .padding(.horizontal, 10)
        .padding(.vertical, 6)
        .background(.white.opacity(0.15))
        .clipShape(Capsule())
    }
}

#Preview {
    BalanceCard(balance: 150000, coinBalance: 15000, rankCode: "expert")
        .padding()
}
