import Foundation

struct UnreadCount: Codable, Sendable {
    let count: Int
}

struct NotificationService {
    func getNotifications(page: Int = 1, limit: Int = 20) async throws -> [UserNotification] {
        let response: PaginatedResponse<UserNotification> = try await APIClient.shared.request(
            .notifications(page: page, limit: limit)
        )
        return response.data
    }

    func getUnreadCount() async throws -> Int {
        let result: UnreadCount = try await APIClient.shared.request(.unreadCount)
        return result.count
    }

    func markRead(_ id: Int) async throws {
        try await APIClient.shared.requestVoid(.markRead(id))
    }

    func markAllRead() async throws {
        try await APIClient.shared.requestVoid(.markAllRead)
    }
}
