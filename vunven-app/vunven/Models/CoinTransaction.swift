import Foundation

struct CoinTransaction: Codable, Identifiable, Sendable {
    let id: Int
    let userId: Int?
    private let _amount: FlexibleDouble?
    private let _balanceAfter: FlexibleDouble?
    let type: String // cashback, bonus, withdraw, referral, adjustment
    let description: String?
    let createdAt: String?

    var amount: Int { Int(_amount?.value ?? 0) }
    var balanceAfter: Int { Int(_balanceAfter?.value ?? 0) }

    enum CodingKeys: String, CodingKey {
        case id, userId
        case _amount = "amount"
        case _balanceAfter = "balanceAfter"
        case type, description, createdAt
    }

    var isPositive: Bool { amount >= 0 }

    var typeDisplay: String {
        switch type {
        case "cashback": return "Hạt gạo thưởng"
        case "bonus": return "Nhiệm vụ"
        case "withdraw": return "Đổi thưởng"
        case "referral": return "Giới thiệu"
        case "adjustment": return "Điều chỉnh"
        default: return type
        }
    }

    var typeIcon: String {
        switch type {
        case "cashback": return "cart.fill"
        case "bonus": return "star.fill"
        case "withdraw": return "arrow.down.circle.fill"
        case "referral": return "person.2.fill"
        case "adjustment": return "wrench.fill"
        default: return "circle.fill"
        }
    }

    var typeColor: Color {
        switch type {
        case "cashback": return .tvPrimary
        case "bonus": return .tvWarning
        case "withdraw": return .tvDanger
        case "referral": return .tvInfo
        case "adjustment": return .tvGray500
        default: return .tvGray500
        }
    }
}

struct CoinTransactionsResponse: Codable, Sendable {
    let transactions: [CoinTransaction]
    let total: Int?
}

import SwiftUI
