import Foundation
import Security

final class KeychainService {
    static let shared = KeychainService()
    private let service = Config.bundleID

    private init() {}

    // MARK: - Token Properties

    var accessToken: String? {
        get { read(key: "accessToken") }
        set {
            if let newValue {
                save(key: "accessToken", value: newValue)
            } else {
                delete(key: "accessToken")
            }
        }
    }

    var refreshToken: String? {
        get { read(key: "refreshToken") }
        set {
            if let newValue {
                save(key: "refreshToken", value: newValue)
            } else {
                delete(key: "refreshToken")
            }
        }
    }

    var hasTokens: Bool {
        accessToken != nil && refreshToken != nil
    }

    func clearTokens() {
        accessToken = nil
        refreshToken = nil
    }

    // MARK: - Keychain Operations

    private func save(key: String, value: String) {
        guard let data = value.data(using: .utf8) else { return }

        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: key,
        ]

        // Delete existing
        SecItemDelete(query as CFDictionary)

        // Add new
        var newQuery = query
        newQuery[kSecValueData as String] = data
        newQuery[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlock
        SecItemAdd(newQuery as CFDictionary, nil)
    }

    private func read(key: String) -> String? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: key,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne,
        ]

        var result: AnyObject?
        let status = SecItemCopyMatching(query as CFDictionary, &result)

        guard status == errSecSuccess, let data = result as? Data else {
            return nil
        }

        return String(data: data, encoding: .utf8)
    }

    private func delete(key: String) {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: key,
        ]
        SecItemDelete(query as CFDictionary)
    }
}
