import Foundation

struct ReferralTierInfo: Codable, Sendable {
    let currentTier: ReferralTier?
    let nextTier: ReferralTier?
    let progress: Double?
    let totalReferrals: Int?
}

struct ReferralTier: Codable, Sendable {
    let id: Int?
    let name: String
    let minReferrals: Int
    let commissionRate: Double
    let bonusAmount: Double?
}

struct ReferralEarning: Codable, Identifiable, Sendable {
    let referralEarningId: Int
    let bonusAmount: Double
    let status: String
    let earnedAt: String?
    let referredUser: ReferredUser?

    var id: Int { referralEarningId }
}

struct ReferredUser: Codable, Sendable {
    let fullName: String?
    let email: String?
}

struct ReferralService {
    func getStats() async throws -> ReferralStats {
        try await APIClient.shared.request(.referralStats)
    }

    func getMyTier() async throws -> ReferralTierInfo {
        try await APIClient.shared.request(.referralMyTier)
    }
}
