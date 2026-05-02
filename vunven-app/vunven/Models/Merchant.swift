import Foundation

struct Merchant: Codable, Identifiable, Sendable {
    let merchantId: Int
    let merchantName: String
    let logoUrl: String?
    let description: String?
    let websiteUrl: String?
    let categoryId: Int?
    let category: Category?
    private let _commissionRate: FlexibleDouble?
    let isActive: Bool?
    let isFeatured: Bool?
    let clickCount: Int?

    // API response aliases
    let id: Int?
    let name: String?
    let slug: String?
    private let _cashbackRate: FlexibleDouble?

    var displayId: Int { merchantId }
    var displayName: String { merchantName }
    var commissionRate: Double { _commissionRate?.value ?? 0 }
    var cashbackRate: Double { _cashbackRate?.value ?? 0 }
    var displayRate: Double { cashbackRate > 0 ? cashbackRate : commissionRate }

    enum CodingKeys: String, CodingKey {
        case merchantId, merchantName, logoUrl, description, websiteUrl
        case categoryId, category
        case _commissionRate = "commissionRate"
        case isActive, isFeatured, clickCount
        case id, name, slug
        case _cashbackRate = "cashbackRate"
    }
}

struct Category: Codable, Identifiable, Sendable {
    let categoryId: Int
    let categoryName: String
    let slug: String
    let iconUrl: String?
    let displayOrder: Int?
    let isActive: Bool?

    var id: Int { categoryId }
}
