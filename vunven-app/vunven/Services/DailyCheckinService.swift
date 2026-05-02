import Foundation

// MARK: - Checkin Status (GET /daily-checkin/status)

struct CheckinStatus: Codable, Sendable {
    let today: String?
    let checkedInToday: Bool?
    let currentStreak: Int?
    let clickStatus: String?  // null = sẵn sàng, "pending" = chờ verify
    let clickLink: String?    // link đã generate nếu pending
    let completedToday: Int?
    let maxMissions: Int?
    let missionXu: Int?
    let pendingXu: Int?
    let weekDays: [CheckinWeekDay]?
    let nextMilestone: CheckinMilestone?
    let streakBonuses: [String: Int]?

    var isMaxed: Bool { (completedToday ?? 0) >= (maxMissions ?? 8) }
    var canDoMore: Bool { !isMaxed && clickStatus == nil }
    var isPending: Bool { clickStatus == "pending" }
}

struct CheckinWeekDay: Codable, Sendable {
    let date: String
    let dayLabel: String
    let checked: Bool
    let isToday: Bool
    let xu: Int
    let bonusXu: Int
}

struct CheckinMilestone: Codable, Sendable {
    let day: Int
    let xu: Int
}

// MARK: - Generate Link (POST /daily-checkin/generate-link)

struct CheckinLinkResult: Codable, Sendable {
    let affiliateLink: String?
    let affiliateUrl: String?
    let url: String?
    let subId3: String?
    let message: String?
    let missionNumber: Int?
    let completedToday: Int?
    let maxMissions: Int?
    let alreadyGenerated: Bool?
    let alreadyCheckedIn: Bool?

    var link: String? { affiliateLink ?? affiliateUrl ?? url }
}

// MARK: - Verify (POST /daily-checkin/verify)

struct CheckinVerifyResult: Codable, Sendable {
    let confirmed: Bool?
    let pendingXu: Int?
    let bonusXu: Int?
    let streakCount: Int?
    let streakBonus: Bool?
    let clickStatus: String?
    let missionNumber: Int?
    let completedToday: Int?
    let maxMissions: Int?
}

// MARK: - Service

struct DailyCheckinService {
    func getStatus() async throws -> CheckinStatus {
        try await APIClient.shared.request(.checkinStatus)
    }

    func generateLink() async throws -> CheckinLinkResult {
        try await APIClient.shared.request(.checkinGenerateLink)
    }

    func verify() async throws -> CheckinVerifyResult {
        try await APIClient.shared.request(.checkinVerify)
    }
}
