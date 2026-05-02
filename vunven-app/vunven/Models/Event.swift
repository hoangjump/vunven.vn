import Foundation

struct GameEvent: Codable, Identifiable, Sendable {
    let id: Int
    let name: String
    let slug: String
    let shortDescription: String?
    let description: String?
    let type: String
    let status: String
    let bannerUrl: String?
    let thumbnailUrl: String?
    let startDate: String?
    let endDate: String?
    let isFeatured: Bool?
    let sortOrder: Int?
}
