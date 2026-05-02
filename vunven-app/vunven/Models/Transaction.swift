import Foundation

enum TransactionStatus: String, Codable, CaseIterable, Sendable {
    case pending
    case confirmed
    case approved
    case rejected
    case paid

    var displayName: String {
        switch self {
        case .pending: return "Chờ duyệt"
        case .confirmed: return "Đã xác nhận"
        case .approved: return "Đã duyệt"
        case .rejected: return "Từ chối"
        case .paid: return "Đã thanh toán"
        }
    }

    var colorName: String {
        switch self {
        case .pending: return "warning"
        case .confirmed: return "info"
        case .approved: return "success"
        case .rejected: return "danger"
        case .paid: return "success"
        }
    }
}

struct Transaction: Codable, Identifiable, Sendable {
    let transactionId: Int
    let userId: Int?
    let merchantId: Int?
    let merchant: Merchant?
    let orderId: String?
    let itemName: String?
    private let _orderAmount: FlexibleDouble?
    private let _cashbackAmount: FlexibleDouble?
    private let _cashbackRate: FlexibleDouble?
    let status: TransactionStatus
    let purchaseDate: String?
    let confirmedDate: String?
    let approvedDate: String?
    let rejectedDate: String?
    let estimatedApproveDate: String?
    let rejectionReason: String?
    let createdAt: String?

    var id: Int { transactionId }
    var orderAmount: Double { _orderAmount?.value ?? 0 }
    var cashbackAmount: Double { _cashbackAmount?.value ?? 0 }
    var cashbackRate: Double { _cashbackRate?.value ?? 0 }

    enum CodingKeys: String, CodingKey {
        case transactionId, userId, merchantId, merchant
        case orderId, itemName
        case _orderAmount = "orderAmount"
        case _cashbackAmount = "cashbackAmount"
        case _cashbackRate = "cashbackRate"
        case status, purchaseDate, confirmedDate, approvedDate
        case rejectedDate, estimatedApproveDate, rejectionReason, createdAt
    }
}

/// /cashback/transactions returns { data: { data: [...], total } }
struct TransactionsResponse: Codable, Sendable {
    let data: [Transaction]
    let total: Int?
}
