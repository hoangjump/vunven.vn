import Foundation

struct Mission: Codable, Identifiable, Sendable {
    let missionId: Int
    let title: String
    let description: String?
    let instructions: String?
    let imageUrl: String?
    let rewardXu: Int
    let rewardDescription: String?
    let category: String?
    let maxPerUser: Int?
    let maxTotal: Int?
    let completedCount: Int?
    let requiresProof: Bool?
    let proofType: String?
    let startsAt: String?
    let expiresAt: String?
    let isActive: Bool?

    // User-specific (from GET /missions)
    let userStatus: String? // available, pending, completed, full
    let userSubmissions: Int?

    var id: Int { missionId }

    var isAvailable: Bool { userStatus == "available" || userStatus == nil }
    var isPending: Bool { userStatus == "pending" }
    var isCompleted: Bool { userStatus == "completed" }
}
