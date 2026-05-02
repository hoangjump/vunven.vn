import Foundation
import SwiftUI

enum OrderClaimStatus: String, Codable, Sendable {
    case pending
    case approved
    case rejected

    var displayName: String {
        switch self {
        case .pending: return "Chờ duyệt"
        case .approved: return "Đã duyệt"
        case .rejected: return "Từ chối"
        }
    }

    var color: Color {
        switch self {
        case .pending: return .tvWarning
        case .approved: return .tvSuccess
        case .rejected: return .tvDanger
        }
    }

    var icon: String {
        switch self {
        case .pending: return "clock.fill"
        case .approved: return "checkmark.circle.fill"
        case .rejected: return "xmark.circle.fill"
        }
    }
}

struct OrderClaim: Codable, Identifiable, Sendable {
    let id: Int
    let userId: Int?
    let orderSn: String
    let status: OrderClaimStatus
    let platform: String?
    private let _orderAmount: FlexibleDouble?
    private let _cashbackAmount: FlexibleDouble?
    private let _xuEarned: FlexibleDouble?
    let source: String?
    let failReason: String?
    let verifiedAt: String?
    let createdAt: String?

    var orderAmount: Double { _orderAmount?.value ?? 0 }
    var cashbackAmount: Double { _cashbackAmount?.value ?? 0 }
    var xuEarned: Int { Int(_xuEarned?.value ?? 0) }

    var platformDisplay: String {
        switch platform {
        case "lazada": return "Lazada"
        case "tiktok": return "TikTok"
        default: return "Shopee"
        }
    }

    var platformIcon: String {
        switch platform {
        case "lazada": return "bag.fill"
        case "tiktok": return "music.note"
        default: return "cart.fill"
        }
    }

    var platformColor: Color {
        switch platform {
        case "lazada": return .tvInfo
        case "tiktok": return .tvGray900
        default: return .tvPrimary
        }
    }

    enum CodingKeys: String, CodingKey {
        case id, userId, orderSn, status, platform
        case _orderAmount = "orderAmount"
        case _cashbackAmount = "cashbackAmount"
        case _xuEarned = "xuEarned"
        case source, failReason, verifiedAt, createdAt
    }
}

struct OrderClaimsResponse: Codable, Sendable {
    let data: [OrderClaim]?
    let claims: [OrderClaim]?
    let total: Int?

    var items: [OrderClaim] { data ?? claims ?? [] }
}

struct OrderClaimSubmitResponse: Codable, Sendable {
    let success: Bool?
    let message: String?
}
