import Foundation

struct PendingShortLinkHandoff: Codable, Equatable {
    let shortURL: String
    let originalURL: String?
    let createdAt: Date
}

enum ShareHandoffStore {
    static let appGroupID = "group.com.vunven.shared"
    static let pendingURLKey = "pendingURL"
    private static let pendingShortLinkKey = "shared.pendingShortLinkHandoff"

    private static var defaults: UserDefaults? {
        UserDefaults(suiteName: appGroupID)
    }

    static func savePendingShortLink(shortURL: String, originalURL: String?) {
        guard let defaults,
              let data = try? JSONEncoder().encode(
                PendingShortLinkHandoff(
                    shortURL: shortURL,
                    originalURL: originalURL,
                    createdAt: Date()
                )
              ) else {
            return
        }

        let pendingURL = originalURL?.isEmpty == false ? originalURL! : shortURL
        defaults.set(pendingURL, forKey: pendingURLKey)
        defaults.set(data, forKey: pendingShortLinkKey)
        defaults.synchronize()
    }

    static func savePendingShopeeShare(originalURL: String) {
        guard let defaults else { return }
        defaults.set(originalURL, forKey: pendingURLKey)
        defaults.synchronize()
    }

    static func consumePendingShortLink() -> PendingShortLinkHandoff? {
        if let pendingURL = consumePendingURL() {
            return PendingShortLinkHandoff(
                shortURL: pendingURL,
                originalURL: pendingURL,
                createdAt: Date()
            )
        }

        guard let defaults,
              let data = defaults.data(forKey: pendingShortLinkKey),
              let payload = try? JSONDecoder().decode(PendingShortLinkHandoff.self, from: data) else {
            return nil
        }

        defaults.removeObject(forKey: pendingShortLinkKey)
        defaults.synchronize()
        return payload
    }

    static func consumePendingURL() -> String? {
        guard let defaults,
              let url = defaults.string(forKey: pendingURLKey),
              !url.isEmpty else {
            return nil
        }

        defaults.removeObject(forKey: pendingURLKey)
        defaults.removeObject(forKey: pendingShortLinkKey)
        defaults.synchronize()
        return url
    }

    static func clearPendingShortLink() {
        defaults?.removeObject(forKey: pendingURLKey)
        defaults?.removeObject(forKey: pendingShortLinkKey)
        defaults?.synchronize()
    }
}
