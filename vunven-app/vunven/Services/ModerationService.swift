import Foundation

enum ModerationTargetType: String, CaseIterable, Identifiable, Sendable {
    case post
    case comment
    case chatMessage = "chat_message"

    var id: String { rawValue }
}

enum ModerationReason: String, CaseIterable, Identifiable, Sendable {
    case spam
    case abuse
    case adult
    case scam
    case other

    var id: String { rawValue }

    var displayName: String {
        switch self {
        case .spam: return "Spam / quảng cáo rác"
        case .abuse: return "Quấy rối / xúc phạm"
        case .adult: return "Nội dung người lớn"
        case .scam: return "Lừa đảo"
        case .other: return "Khác"
        }
    }
}

struct ModerationService {
    func report(targetType: ModerationTargetType, targetId: Int, reason: ModerationReason, note: String?) async throws {
        try await APIClient.shared.requestVoid(.reportContent(
            targetType: targetType.rawValue,
            targetId: targetId,
            reason: reason.rawValue,
            note: note
        ))
    }

    func blockUser(_ userId: Int) async throws {
        try await APIClient.shared.requestVoid(.blockUser(userId))
    }

    func unblockUser(_ userId: Int) async throws {
        try await APIClient.shared.requestVoid(.unblockUser(userId))
    }
}
