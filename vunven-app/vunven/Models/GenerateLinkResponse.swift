import Foundation

/// Shopee: shortLink at top level
struct ShopeeGenerateLinkResponse: Codable, Sendable {
    let success: Bool?
    let shortLink: String?
    let shareCode: String?
    let originalUrl: String?
    let message: String?
}

/// TikTok/Lazada: data.shortUrl wrapped
struct GenerateLinkData: Codable, Sendable {
    let affiliateUrl: String?
    let shortUrl: String?
    let originalUrl: String?
    let url: String?
}

struct AccessTradeCampaignLink: Codable, Identifiable, Sendable {
    let slug: String
    let name: String
    let fallbackUrl: String?
    let coverImageUrl: String
    let categorySlug: String?
    let categoryName: String?
    let categoryEmoji: String?
    let categorySortOrder: Int?
    let cashbackLabel: String
    let sortOrder: Int

    var id: String { slug }

    var resolvedCategorySlug: String {
        guard let categorySlug, !categorySlug.isEmpty else { return "other" }
        return categorySlug
    }

    var resolvedCategoryName: String {
        guard let categoryName, !categoryName.isEmpty else { return "Khac" }
        return categoryName
    }

    var resolvedCategoryEmoji: String {
        guard let categoryEmoji, !categoryEmoji.isEmpty else { return "🏷️" }
        return categoryEmoji
    }

    var resolvedCategorySortOrder: Int {
        categorySortOrder ?? Int.max
    }
}

struct AccessTradeCampaignLinkGenerateResponse: Codable, Sendable {
    let success: Bool
    let shortLink: String?
    let slug: String
    let userRefCode: String?
    let message: String?
}

struct AccessTradeCampaignSection: Identifiable, Sendable {
    let slug: String
    let name: String
    let emoji: String
    let sortOrder: Int
    let items: [AccessTradeCampaignLink]

    var id: String { slug }
}

extension Array where Element == AccessTradeCampaignLink {
    func groupedCampaignSections(itemLimit: Int? = nil) -> [AccessTradeCampaignSection] {
        Dictionary(grouping: self, by: \.resolvedCategorySlug)
            .map { entry in
                let campaigns = entry.value
                let sortedItems = campaigns.sorted {
                    if $0.sortOrder != $1.sortOrder {
                        return $0.sortOrder < $1.sortOrder
                    }
                    return $0.name.localizedCaseInsensitiveCompare($1.name) == .orderedAscending
                }
                let firstItem = sortedItems[0]
                let limitedItems = itemLimit.map { Array(sortedItems.prefix($0)) } ?? sortedItems

                return AccessTradeCampaignSection(
                    slug: firstItem.resolvedCategorySlug,
                    name: firstItem.resolvedCategoryName,
                    emoji: firstItem.resolvedCategoryEmoji,
                    sortOrder: firstItem.resolvedCategorySortOrder,
                    items: limitedItems
                )
            }
            .sorted {
                if $0.sortOrder != $1.sortOrder {
                    return $0.sortOrder < $1.sortOrder
                }
                return $0.name.localizedCaseInsensitiveCompare($1.name) == .orderedAscending
            }
    }
}
