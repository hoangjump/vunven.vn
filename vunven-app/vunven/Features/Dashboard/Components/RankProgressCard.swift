import SwiftUI

struct RankProgressCard: View {
    let rankInfo: UserRankInfo

    let rankColor: Color
    let progress: Double

    init(rankInfo: UserRankInfo) {
        self.rankInfo = rankInfo
        self.rankColor = Color.rankColor(for: rankInfo.currentRank.code)
        self.progress = min(rankInfo.progress / 100, 1)
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                HStack(spacing: 8) {
                    ZStack {
                        Circle()
                            .fill(rankColor.opacity(0.12))
                            .frame(width: 32, height: 32)
                        Image(systemName: rankIcon)
                            .font(.system(size: 14))
                            .foregroundStyle(rankColor)
                    }

                    Text("Hạng thành viên")
                        .font(.system(size: 15, weight: .bold))
                }

                Spacer()

                Text(rankInfo.currentRank.nameVi ?? rankInfo.currentRank.name)
                    .font(.system(size: 14, weight: .bold))
                    .foregroundStyle(rankColor)
            }

            // Progress bar
            VStack(spacing: 8) {
                ZStack(alignment: .leading) {
                    // Track
                    RoundedRectangle(cornerRadius: 6)
                        .fill(Color.tvGray100)
                        .frame(height: 10)

                    // Fill with gradient
                    GeometryReader { geo in
                        RoundedRectangle(cornerRadius: 6)
                            .fill(
                                LinearGradient(
                                    colors: [rankColor.opacity(0.7), rankColor],
                                    startPoint: .leading,
                                    endPoint: .trailing
                                )
                            )
                            .frame(width: geo.size.width * progress, height: 10)
                    }
                    .frame(height: 10)

                    // Percentage label on bar
                    GeometryReader { geo in
                        let barWidth = geo.size.width * progress
                        if progress > 0.15 {
                            Text("\(Int(rankInfo.progress))%")
                                .font(.system(size: 8, weight: .bold))
                                .foregroundStyle(.white)
                                .position(x: barWidth - 14, y: 5)
                        }
                    }
                    .frame(height: 10)
                }

                // Bottom info
                HStack {
                    if let nextRank = rankInfo.nextRank {
                        HStack(spacing: 4) {
                            Image(systemName: "arrow.up.circle.fill")
                                .font(.system(size: 11))
                                .foregroundStyle(rankColor)
                            Text("Còn \(rankInfo.ordersToNextRank) đơn để lên **\(nextRank.nameVi ?? nextRank.name)**")
                                .font(.system(size: 12))
                                .foregroundStyle(Color.tvGray500)
                        }
                    } else {
                        HStack(spacing: 4) {
                            Image(systemName: "crown.fill")
                                .font(.system(size: 11))
                                .foregroundStyle(rankColor)
                            Text("Hạng cao nhất!")
                                .font(.system(size: 12, weight: .medium))
                                .foregroundStyle(rankColor)
                        }
                    }

                    Spacer()

                    Text("\(rankInfo.totalOrders) đơn")
                        .font(.system(size: 11))
                        .foregroundStyle(Color.tvGray400)
                }
            }
        }
        .padding(16)
        .tvCard()
    }

    private var rankIcon: String {
        switch rankInfo.currentRank.code {
        case "trainee": return "leaf"
        case "expert": return "star"
        case "elite": return "bolt.fill"
        case "champion": return "crown"
        case "master": return "crown.fill"
        default: return "star"
        }
    }
}
