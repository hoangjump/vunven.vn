import Foundation

struct ChatRoom: Codable, Identifiable, Sendable {
    let id: Int
    let name: String
    let description: String?
    let icon: String?
    let iconEmoji: String?
    let slug: String?
    let isActive: Bool?
    let sortOrder: Int?
    let onlineCount: Int?
}

struct ChatMessage: Codable, Identifiable, Sendable {
    let id: Int
    let roomId: Int?
    let userId: Int?
    let content: String
    let imageUrl: String?
    let createdAt: String?

    // WebSocket format (nested user object)
    let user: PostUser?

    // REST format (flat fields)
    let userName: String?
    let userRole: String?
    let userAvatar: String?

    var displayName: String { user?.fullName ?? userName ?? "Ẩn danh" }
    var displayAvatar: String? { user?.avatar ?? userAvatar }
    var displayRole: String? { user?.role ?? userRole }
}

/// Wrapper for REST response: { messages: [...], total: N }
struct ChatMessagesResponse: Codable, Sendable {
    let messages: [ChatMessage]
    let total: Int?
}
