import Foundation

struct Coupon: Codable, Identifiable, Sendable {
    let id: Int
    let code: String
    let title: String
    let description: String?
    let imageUrl: String?
    let discountType: String // percentage, fixed, free_shipping, cashback_boost
    let discountValue: Double?
    let maxDiscount: Double?
    let minSpend: Double?
    let platform: String?
    let startsAt: String?
    let expiresAt: String?
    let isFeatured: Bool?
    let terms: String?

    var discountText: String {
        switch discountType {
        case "percentage":
            return "Giảm \(Int(discountValue ?? 0))%"
        case "fixed":
            return "Giảm \((discountValue ?? 0).vnd)"
        case "free_shipping":
            return "Miễn phí ship"
        case "cashback_boost":
            return "x\(Int(discountValue ?? 2)) hạt gạo thưởng"
        default:
            return "Giảm giá"
        }
    }

    var platformName: String {
        switch platform {
        case "shopee": return "Shopee"
        case "lazada": return "Lazada"
        case "tiktok": return "TikTok Shop"
        default: return ""
        }
    }
}

struct CouponClaim: Codable, Identifiable, Sendable {
    let id: Int
    let couponId: Int
    let userId: Int
    let status: String // saved, used, expired
    let claimedAt: String?
    let coupon: Coupon?
}

struct LeaderboardUser: Codable, Identifiable, Sendable {
    let userId: Int
    let fullName: String
    let avatar: String?
    let rankCode: String
    let totalOrders: Int
    private let _coinBalance: FlexibleDouble?

    var id: Int { userId }
    var coinBalance: Int { Int(_coinBalance?.value ?? 0) }

    enum CodingKeys: String, CodingKey {
        case userId, fullName, avatar, rankCode, totalOrders
        case _coinBalance = "coinBalance"
    }
}
