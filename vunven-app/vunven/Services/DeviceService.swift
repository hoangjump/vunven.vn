import Foundation
import UIKit

private struct RegisteredDeviceDebug: Codable, Sendable {
    let id: Int?
    let userId: Int?
    let deviceId: String?
    let deviceName: String?
    let deviceType: String?
    let platform: String?
    let os: String?
    let appVersion: String?
    let pushToken: String?
    let pushProvider: String?
    let hasPushToken: Bool?
    let updatedAt: String?
}

@MainActor
final class DeviceService {
    static let shared = DeviceService()

    private let pushTokenKey = "\(Config.brandId).pendingPushToken"
    private let registeredTokenKey = "\(Config.brandId).registeredPushToken"
    private let deviceIdKey = "\(Config.brandId).stableDeviceId"
    private let defaults = UserDefaults.standard

    private init() {}

    func savePushToken(_ token: String) {
        defaults.set(token, forKey: pushTokenKey)
    }

    func registerCurrentDeviceIfPossible() async throws {
        guard KeychainService.shared.accessToken != nil else {
            log("Skip register: missing access token")
            return
        }
        guard let pushToken = defaults.string(forKey: pushTokenKey), !pushToken.isEmpty else {
            log("Skip register: missing APNs token")
            return
        }

        let device = UIDevice.current
        let deviceId = stableDeviceId()
        let body: [String: Any] = [
            "deviceId": deviceId,
            "platform": Config.platform,
            "deviceType": "mobile",
            "pushToken": pushToken,
            "pushProvider": "apns",
            "deviceName": device.name,
            "os": "\(device.systemName) \(device.systemVersion)",
            "appVersion": Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "",
        ]

        do {
            _ = try await sendLoggedDeviceRequest(.registerDevice(body: body), bodyForLog: body)
            defaults.set(pushToken, forKey: registeredTokenKey)
            await verifyRegisteredDevice(deviceId: deviceId)
        } catch {
            log("Register failed, attempting push-token update: \(error)")
            do {
                try await updatePushToken(deviceId: deviceId, pushToken: pushToken)
                defaults.set(pushToken, forKey: registeredTokenKey)
                await verifyRegisteredDevice(deviceId: deviceId)
            } catch {
                log("Push-token update failed: \(error)")
                throw error
            }
        }
    }

    func updatePushToken(deviceId: String, pushToken: String) async throws {
        _ = try await sendLoggedDeviceRequest(
            .updateDevicePushToken(deviceId: deviceId, pushToken: pushToken),
            bodyForLog: [
                "pushToken": pushToken,
                "pushProvider": "apns",
            ]
        )
    }

    func trustDevice(deviceId: String) async throws {
        try await APIClient.shared.requestVoid(.trustDevice(deviceId: deviceId))
    }

    func untrustDevice(deviceId: String) async throws {
        try await APIClient.shared.requestVoid(.untrustDevice(deviceId: deviceId))
    }

    func deleteDevice(deviceId: String) async throws {
        try await APIClient.shared.requestVoid(.deleteDevice(deviceId: deviceId))
    }

    private func stableDeviceId() -> String {
        if let existing = defaults.string(forKey: deviceIdKey), !existing.isEmpty {
            return existing
        }

        let value = UIDevice.current.identifierForVendor?.uuidString ?? UUID().uuidString
        defaults.set(value, forKey: deviceIdKey)
        return value
    }

    private func verifyRegisteredDevice(deviceId: String) async {
        do {
            let data = try await sendLoggedDeviceRequest(.myDevices, bodyForLog: nil)
            let response = try JSONDecoder().decode(APIResponse<[RegisteredDeviceDebug]>.self, from: data)
            let devices = response.data ?? []
            let matched = devices.first { $0.deviceId == deviceId }

            if let matched {
                let hasToken = matched.hasPushToken ?? !(matched.pushToken ?? "").isEmpty
                log(
                    "Verified /user-devices/my: deviceId=\(deviceId) platform=\(matched.platform ?? "nil") pushProvider=\(matched.pushProvider ?? "nil") hasPushToken=\(hasToken)"
                )
            } else {
                log("Verified /user-devices/my: deviceId=\(deviceId) not found. deviceCount=\(devices.count)")
            }
        } catch {
            log("Verify /user-devices/my failed: \(error)")
        }
    }

    private func sendLoggedDeviceRequest(_ endpoint: APIEndpoint, bodyForLog: [String: Any]?) async throws -> Data {
        guard let url = endpoint.url else {
            throw APIError.clientError("Invalid URL: \(endpoint.path)")
        }

        var request = URLRequest(url: url)
        request.httpMethod = endpoint.method.rawValue
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        request.setValue(Config.platform, forHTTPHeaderField: "X-Platform")
        request.setValue(Config.brandId, forHTTPHeaderField: "X-App-Brand")
        request.setValue(Config.sourceApp, forHTTPHeaderField: "X-Source-App")

        let hasBearer = KeychainService.shared.accessToken?.isEmpty == false
        if let token = KeychainService.shared.accessToken {
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }

        if let body = endpoint.body {
            request.httpBody = try JSONSerialization.data(withJSONObject: body)
        }

        log("Request \(endpoint.method.rawValue) \(url.absoluteString)")
        log("Authorization Bearer present: \(hasBearer)")
        if let bodyForLog {
            log("Request body: \(maskedJSON(bodyForLog))")
        }

        let data: Data
        let response: URLResponse
        do {
            (data, response) = try await URLSession.shared.data(for: request)
        } catch {
            log("Network error for \(endpoint.path): \(error)")
            throw APIError.networkError(error)
        }

        guard let http = response as? HTTPURLResponse else {
            log("Invalid response for \(endpoint.path)")
            throw APIError.unknown
        }

        log("Response \(http.statusCode) \(endpoint.path)")
        if !(200...201).contains(http.statusCode) {
            let rawBody = String(data: data, encoding: .utf8) ?? "<non-utf8 body>"
            log("Response body: \(rawBody)")
            throw APIError.serverError(http.statusCode)
        }

        return data
    }

    private func maskedJSON(_ body: [String: Any]) -> String {
        var copy = body
        if let token = copy["pushToken"] as? String {
            copy["pushToken"] = maskToken(token)
        }

        guard let data = try? JSONSerialization.data(withJSONObject: copy, options: [.sortedKeys]),
              let value = String(data: data, encoding: .utf8) else {
            return String(describing: copy)
        }
        return value
    }

    private func maskToken(_ token: String) -> String {
        guard token.count > 16 else { return "***" }
        return "\(token.prefix(8))...\(token.suffix(8))"
    }

    private func log(_ message: String) {
        NSLog("[PushDevice] %@", message)
    }
}
