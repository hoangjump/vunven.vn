import Foundation

struct AccountDeletionResult: Codable, Sendable {
    let status: String
    let scheduledDeletionAt: String?
}
