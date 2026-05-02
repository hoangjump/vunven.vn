import Foundation

enum NotificationType: String, Codable, Sendable {
    case cashback
    case withdrawal
    case system
    case promotion
}

struct NotificationMetadata: Codable, Sendable {
    let type: String?
    let postId: String?
    let announcementId: String?
    let deepLink: String?
    let webUrl: String?
    let imageUrl: String?

    enum CodingKeys: String, CodingKey {
        case type
        case postId
        case announcementId
        case deepLink
        case webUrl
        case imageUrl
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        type = Self.decodeString(for: .type, from: container)
        postId = Self.decodeString(for: .postId, from: container)
        announcementId = Self.decodeString(for: .announcementId, from: container)
        deepLink = Self.decodeString(for: .deepLink, from: container)
        webUrl = Self.decodeString(for: .webUrl, from: container)
        imageUrl = Self.decodeString(for: .imageUrl, from: container)
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encodeIfPresent(type, forKey: .type)
        try container.encodeIfPresent(postId, forKey: .postId)
        try container.encodeIfPresent(announcementId, forKey: .announcementId)
        try container.encodeIfPresent(deepLink, forKey: .deepLink)
        try container.encodeIfPresent(webUrl, forKey: .webUrl)
        try container.encodeIfPresent(imageUrl, forKey: .imageUrl)
    }

    private static func decodeString(
        for key: CodingKeys,
        from container: KeyedDecodingContainer<CodingKeys>
    ) -> String? {
        if let value = try? container.decode(String.self, forKey: key) {
            return value
        }
        if let value = try? container.decode(Int.self, forKey: key) {
            return String(value)
        }
        return nil
    }
}

struct UserNotification: Codable, Identifiable, Sendable {
    let notificationId: Int
    let userId: Int?
    let title: String
    let message: String
    let type: NotificationType
    let isRead: Bool
    let linkUrl: String?
    let metadata: NotificationMetadata?
    let createdAt: String?

    var id: Int { notificationId }
}
