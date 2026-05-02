import Foundation

struct ReferralStats: Codable, Sendable {
    let totalReferrals: Int
    private let _totalEarnings: FlexibleDouble?
    private let _pendingEarnings: FlexibleDouble?
    let referralCode: String

    var totalEarnings: Double { _totalEarnings?.value ?? 0 }
    var pendingEarnings: Double { _pendingEarnings?.value ?? 0 }

    enum CodingKeys: String, CodingKey {
        case totalReferrals
        case _totalEarnings = "totalEarnings"
        case _pendingEarnings = "pendingEarnings"
        case referralCode
    }
}
