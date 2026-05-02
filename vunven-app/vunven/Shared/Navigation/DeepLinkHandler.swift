import SwiftUI
import UIKit

private enum ShopeeShareHandoff {
    static let pasteboardName = "\(Config.bundleID).shopee-share-handoff"
    static let urlKey = "url"
    static let timestampKey = "timestamp"
    static let validLifetime: TimeInterval = 120

    static func consumeURL() -> String? {
        let pasteboardName = UIPasteboard.Name(pasteboardName)
        guard let pasteboard = UIPasteboard(name: pasteboardName, create: false),
              let item = pasteboard.items.first,
              let url = item[urlKey] as? String,
              let timestamp = item[timestampKey] as? Double,
              Date().timeIntervalSince1970 - timestamp <= validLifetime,
              !url.isEmpty else {
            return nil
        }

        pasteboard.items = []
        return url
    }
}

/// Handles Universal Links and deep links
/// Requires apple-app-site-association file on the brand domain.
///
/// Setup (when Apple Developer Account is ready):
/// 1. Enable "Associated Domains" capability in Xcode
/// 2. Add: applinks:vunven.vn
/// 3. Host apple-app-site-association at https://vunven.vn/.well-known/apple-app-site-association
///
/// File content:
/// {
///   "applinks": {
///     "apps": [],
///     "details": [{
///       "appID": "TEAM_ID.byvanhoang.com.vunven",
///       "paths": ["/s/*", "/merchants/*", "/referral/*", "/blog/*"]
///     }]
///   }
/// }

enum DeepLink {
    case shortUrl(String)
    case communityPost(Int)
    case announcement(Int?)
    case merchant(Int)
    case referral(String)
    case blog(String)
    case telegramConnect(String?)
    case shopeeSharedLink(String)
    case shareHandoff
    case transaction(Int)         // internal deep link
    case withdrawal               // internal deep link
    case notifications            // internal deep link

    /// Parse URL into DeepLink
    static func from(url: URL) -> DeepLink? {
        let path = url.path
        let components = path.split(separator: "/").map(String.init)
        let queryItems = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems
        let token = queryItems?.first(where: { $0.name == "token" })?.value
        let sharedURL = queryItems?.first(where: { $0.name == "url" })?.value

        if isShopeeShareURL(url, components: components) {
            if let sharedURL, !sharedURL.isEmpty {
                return .shopeeSharedLink(sharedURL)
            }

            if let handoffURL = ShopeeShareHandoff.consumeURL() {
                return .shopeeSharedLink(handoffURL)
            }
        }

        if isShareHandoffURL(url, components: components) {
            return .shareHandoff
        }

        if isTelegramConnectURL(url, components: components) {
            return .telegramConnect(token)
        }

        if isCommunityPostURL(url, components: components), let postId = communityPostID(from: url, components: components) {
            return .communityPost(postId)
        }

        if isAnnouncementURL(url, components: components) {
            return .announcement(announcementID(from: url, components: components))
        }

        if components.first == "s", let code = components[safe: 1] {
            return .shortUrl(code)
        }

        if components.first == "merchants", let idStr = components[safe: 1], let id = Int(idStr) {
            return .merchant(id)
        }

        if components.first == "blog", let slug = components[safe: 1] {
            return .blog(slug)
        }

        if path.contains("register"),
           let ref = queryItems?.first(where: { $0.name == "ref" })?.value {
            return .referral(ref)
        }

        return nil
    }

    private static func isTelegramConnectURL(_ url: URL, components: [String]) -> Bool {
        if components.count >= 2,
           components[0] == "connect",
           components[1] == "telegram" {
            return true
        }

        if url.scheme?.lowercased() == Config.urlScheme,
           url.host?.lowercased() == "connect",
           components.first == "telegram" {
            return true
        }

        return false
    }

    private static func isShopeeShareURL(_ url: URL, components: [String]) -> Bool {
        guard url.scheme?.lowercased() == Config.urlScheme,
              url.host?.lowercased() == "share" else {
            return false
        }

        return components.first?.lowercased() == "shopee"
    }

    private static func isShareHandoffURL(_ url: URL, components: [String]) -> Bool {
        guard url.scheme?.lowercased() == Config.urlScheme,
              url.host?.lowercased() == "share" else {
            return false
        }

        return components.first?.lowercased() == "handoff"
    }

    private static func isCommunityPostURL(_ url: URL, components: [String]) -> Bool {
        if url.scheme?.lowercased() == Config.urlScheme,
           url.host?.lowercased() == "community",
           components.first?.lowercased() == "posts" {
            return true
        }

        return components.count >= 3
            && components[0].lowercased() == "s"
            && components[1].lowercased() == "post"
    }

    private static func communityPostID(from url: URL, components: [String]) -> Int? {
        if url.scheme?.lowercased() == Config.urlScheme,
           url.host?.lowercased() == "community" {
            return Int(components[safe: 1] ?? "")
        }

        return Int(components[safe: 2] ?? "")
    }

    private static func isAnnouncementURL(_ url: URL, components: [String]) -> Bool {
        if url.scheme?.lowercased() == Config.urlScheme,
           url.host?.lowercased() == "announcements" {
            return true
        }

        return components.first?.lowercased() == "announcements"
    }

    private static func announcementID(from url: URL, components: [String]) -> Int? {
        if url.scheme?.lowercased() == Config.urlScheme,
           url.host?.lowercased() == "announcements" {
            return Int(components.first ?? "")
        }

        return Int(components[safe: 1] ?? "")
    }
}

struct PendingShopeeSharedLink: Identifiable, Equatable {
    let id = UUID()
    let originalURL: String
    let autoOpenDestination: Bool

    init(originalURL: String, autoOpenDestination: Bool = false) {
        self.originalURL = originalURL
        self.autoOpenDestination = autoOpenDestination
    }
}

struct PendingShortLinkRedirect: Identifiable, Equatable {
    let id = UUID()
    let shortURL: String
}

struct PendingCommunityPost: Identifiable, Equatable {
    let id = UUID()
    let postId: Int
    let fallbackImageURL: String?
}

struct PendingAnnouncement: Identifiable, Equatable {
    let id = UUID()
    let announcementId: Int?
}

@Observable
@MainActor
final class DeepLinkRouter {
    var selectedTab = 0
    var merchantToOpen: Int?
    var showNotifications = false
    var showSecuritySettings = false
    var telegramConnectToken: String?
    var pendingShopeeSharedLink: PendingShopeeSharedLink?
    var pendingShortLinkRedirect: PendingShortLinkRedirect?
    var pendingCommunityPost: PendingCommunityPost?
    var pendingAnnouncement: PendingAnnouncement?

    func openShortLink(_ url: URL) -> Bool {
        guard VunVenShortLinkResolver.isVunVenShortLink(url) else {
            return false
        }

        pendingShortLinkRedirect = PendingShortLinkRedirect(shortURL: url.absoluteString)
        return true
    }

    func handle(_ deepLink: DeepLink) {
        switch deepLink {
        case .shortUrl(let code):
            pendingShortLinkRedirect = PendingShortLinkRedirect(
                shortURL: "\(Config.webBaseURL)/s/\(code)"
            )

        case .communityPost(let postId):
            openCommunityPost(postId: postId)

        case .announcement(let announcementId):
            openAnnouncement(announcementId: announcementId)

        case .merchant(let id):
            selectedTab = 1 // Merchants tab
            merchantToOpen = id

        case .referral:
            // Already logged in — go to referral page
            selectedTab = 4 // Profile tab

        case .blog:
            // Open in Safari for now
            break

        case .telegramConnect(let token):
            selectedTab = 4 // Profile tab
            telegramConnectToken = token
            showSecuritySettings = true

        case .shopeeSharedLink(let sharedURL):
            selectedTab = 0
            pendingShopeeSharedLink = PendingShopeeSharedLink(originalURL: sharedURL, autoOpenDestination: false)

        case .shareHandoff:
            if let payload = ShareHandoffStore.consumePendingShortLink() {
                selectedTab = 0
                if let originalURL = payload.originalURL, !originalURL.isEmpty {
                    pendingShortLinkRedirect = nil
                    pendingShopeeSharedLink = PendingShopeeSharedLink(originalURL: originalURL, autoOpenDestination: true)
                } else {
                    pendingShopeeSharedLink = nil
                    pendingShortLinkRedirect = PendingShortLinkRedirect(shortURL: payload.shortURL)
                }
            }

        case .transaction:
            selectedTab = 3 // Transactions tab

        case .withdrawal:
            selectedTab = 4 // Profile tab

        case .notifications:
            showNotifications = true
        }
    }

    func openCommunityPost(postId: Int, fallbackImageURL: String? = nil) {
        selectedTab = 2
        pendingCommunityPost = PendingCommunityPost(postId: postId, fallbackImageURL: fallbackImageURL)
    }

    func openAnnouncement(announcementId: Int?) {
        selectedTab = 0
        pendingAnnouncement = PendingAnnouncement(announcementId: announcementId)
    }

    func clearPendingShopeeSharedLink() {
        pendingShopeeSharedLink = nil
    }

    func clearPendingShortLinkRedirect() {
        pendingShortLinkRedirect = nil
    }

    func clearPendingCommunityPost() {
        pendingCommunityPost = nil
    }

    func clearPendingAnnouncement() {
        pendingAnnouncement = nil
    }
}
