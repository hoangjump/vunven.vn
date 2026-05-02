import Foundation

enum SharedSessionStore {
    static let appGroupID = "group.com.vunven.shared"
    private static let accessTokenKey = "shared.accessToken"
    private static let refreshTokenKey = "shared.refreshToken"

    private static var defaults: UserDefaults? {
        UserDefaults(suiteName: appGroupID)
    }

    static func save(accessToken: String?, refreshToken: String?) {
        guard let defaults else { return }

        if let accessToken, !accessToken.isEmpty {
            defaults.set(accessToken, forKey: accessTokenKey)
        } else {
            defaults.removeObject(forKey: accessTokenKey)
        }

        if let refreshToken, !refreshToken.isEmpty {
            defaults.set(refreshToken, forKey: refreshTokenKey)
        } else {
            defaults.removeObject(forKey: refreshTokenKey)
        }

        defaults.synchronize()
    }

    static func save(accessToken: String?) {
        guard let defaults else { return }

        if let accessToken, !accessToken.isEmpty {
            defaults.set(accessToken, forKey: accessTokenKey)
        } else {
            defaults.removeObject(forKey: accessTokenKey)
        }

        defaults.synchronize()
    }

    static func currentAccessToken() -> String? {
        defaults?.string(forKey: accessTokenKey)
    }

    static func currentRefreshToken() -> String? {
        defaults?.string(forKey: refreshTokenKey)
    }

    static func syncFromKeychain() {
        save(
            accessToken: KeychainService.shared.accessToken,
            refreshToken: KeychainService.shared.refreshToken
        )
    }

    static func clear() {
        save(accessToken: nil, refreshToken: nil)
    }
}
