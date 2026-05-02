import Foundation

struct Banner: Codable, Identifiable, Sendable {
    let bannerId: Int
    let title: String
    let imageUrl: String
    let linkUrl: String?
    let linkType: String? // web, deeplink, event, merchant
    let sortOrder: Int?

    var id: Int { bannerId }
}
