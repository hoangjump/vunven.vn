import Foundation

struct SupportTicket: Codable, Identifiable, Sendable {
    let id: Int
    let userId: Int?
    let ticketNumber: String
    let subject: String
    let category: String
    let priority: String
    let status: String
    let attachments: [String]?
    let createdAt: String?
    let updatedAt: String?
    let closedAt: String?
    let replies: [TicketReply]?

    var statusDisplay: String {
        switch status {
        case "open": return "Mở"
        case "in_progress": return "Đang xử lý"
        case "waiting_user": return "Chờ phản hồi"
        case "resolved": return "Đã giải quyết"
        case "closed": return "Đã đóng"
        default: return status
        }
    }

    var statusColor: String {
        switch status {
        case "open": return "info"
        case "in_progress": return "warning"
        case "waiting_user": return "primary"
        case "resolved": return "success"
        case "closed": return "gray"
        default: return "gray"
        }
    }

    var categoryDisplay: String {
        switch category {
        case "general": return "Chung"
        case "cashback": return "Hạt gạo thưởng"
        case "withdrawal": return "Đổi thưởng"
        case "account": return "Tài khoản"
        case "order": return "Đơn hàng"
        case "technical": return "Kỹ thuật"
        case "other": return "Khác"
        default: return category
        }
    }
}

struct TicketReply: Codable, Identifiable, Sendable {
    let id: Int
    let ticketId: Int?
    let userId: Int?
    let message: String
    let isStaff: Bool?
    let isInternalNote: Bool?
    let attachments: [String]?
    let createdAt: String?
}
