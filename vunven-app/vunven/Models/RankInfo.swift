import Foundation

struct RankConfig: Codable, Sendable {
    let code: String
    let name: String
    let nameVi: String?
    let minOrders: Int
    let cashbackMinPercent: Double?
    let cashbackMaxPercent: Double?
    let badgeColor: String?
    let badgeIcon: String?
    let avgCashback: Double?
    let cashbackBonus: Double?
}

struct UserRankInfo: Codable, Sendable {
    let currentRank: RankConfig
    let nextRank: RankConfig?
    let totalOrders: Int
    let ordersToNextRank: Int
    let progress: Double
}
