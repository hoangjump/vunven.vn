import SwiftUI

struct CashbackSummaryCard: View {
    let summary: CashbackSummary
    var coinBalance: CoinBalance?
    var userCoinBalance: Int = 0

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Hạt gạo mua sắm")
                .font(.system(size: 15, weight: .bold))

            HStack(spacing: 8) {
                SummaryItem(
                    label: "Chờ duyệt",
                    value: (coinBalance?.pendingCoins ?? 0).riceGrains,
                    icon: "clock",
                    color: .tvWarning
                )
                SummaryItem(
                    label: "Đã duyệt",
                    value: (coinBalance?.totalEarned ?? userCoinBalance).riceGrains,
                    icon: "checkmark.circle",
                    color: .tvSuccess
                )
                SummaryItem(
                    label: "Tổng hạt gạo",
                    value: userCoinBalance.riceGrains,
                    icon: "star.circle",
                    color: .tvPrimary
                )
            }
        }
        .padding(16)
        .tvCard()
    }
}

struct SummaryItem: View {
    let label: String
    let value: String
    let icon: String
    let color: Color

    var body: some View {
        VStack(spacing: 6) {
            Image(systemName: icon)
                .font(.system(size: 14))
                .foregroundStyle(color)

            Text(value)
                .font(.system(size: 13, weight: .bold))
                .foregroundStyle(color)
                .lineLimit(1)
                .minimumScaleFactor(0.6)

            Text(label)
                .font(.system(size: 10))
                .foregroundStyle(Color.tvGray500)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 12)
        .background(color.opacity(0.06))
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }
}
