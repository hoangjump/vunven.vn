import Foundation

struct MobileExtensionShortcutConfig: Codable, Sendable {
    let trackingSource: String?
    let facebookPostUrl: String?
}

struct MobileExtensionShortcut: Codable, Identifiable, Sendable {
    let id: Int
    let moduleKey: String
    let displayName: String?
    let placement: String?
    let renderType: String?
    let icon: String?
    let title: String?
    let subtitle: String?
    let actionType: String?
    let actionValue: String?
    let sortOrder: Int?
    let supportedPlatforms: [String]?
    let config: MobileExtensionShortcutConfig?
}

struct FacebookOfferModuleConfig: Codable, Sendable {
    let moduleKey: String
    let isEnabled: Bool
    let placement: String?
    let actionType: String?
    let actionValue: String?
    let supportedPlatforms: [String]?
    let platform: String?
    let title: String?
    let subtitle: String?
    let icon: String?
    let facebookPostUrl: String?
    let inputLabel: String?
    let inputPlaceholder: String?
    let submitLabel: String?
    let loadingLabel: String?
    let supportText: String?
    let successTitle: String?
    let copyLabel: String?
    let copiedLabel: String?
    let openFacebookCtaTitle: String?
    let openFacebookCtaSubtitle: String?
    let articleCtaTitle: String?
    let articleCtaSubtitle: String?
    let trackingNote: String?
    let trackingSource: String?
    let steps: [String]?
}

struct FacebookOfferGenerateLinkResult: Codable, Sendable {
    let originalLink: String?
    let shortLink: String?
    let affiliateLink: String?
    let facebookPostUrl: String?
    let trackingSource: String?
}
